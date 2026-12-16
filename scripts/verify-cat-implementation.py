"""Re-evaluate a confirmed Work in a fresh CI checkout, preserving historical receipts."""
import json
import subprocess
import sys
from pathlib import Path


def verify(executor, manifest):
    work = json.loads(manifest.read_bytes())
    folder = manifest.parent
    compilation = work["compilation"]
    queue = folder / compilation["queue"]
    if queue.exists() or (folder / ".cat-flow").exists():
        raise SystemExit("Use a fresh checkout without previous verification records")
    if work["specification"]["status"] != "confirmed" or compilation["allow_draft"]:
        raise SystemExit("Verification requires a confirmed specification")

    def run(command, *args):
        proc = subprocess.run([sys.executable, str(executor), command, "--work", str(manifest), *args],
                              stdout=subprocess.PIPE, text=True)
        if proc.returncode:
            print(proc.stdout, flush=True)
            proc.check_returncode()
        result = json.loads(proc.stdout)
        if command == "queue-state":
            return result
        verdict = result.get("verdict", result.get("status"))
        print(command, *args, verdict, flush=True)
        if command == "conformance" and args[-1] == "implementation-conformance":
            print(json.dumps(result, ensure_ascii=False, indent=2), flush=True)
        if verdict != "passed":
            # cat_flow can exit 0 for an inconclusive result. Do not accept it.
            print(result.get("reason", result.get("stderr", "Missing pass verdict")), flush=True)
            raise SystemExit(2)
        return result

    run("validate")
    run("conformance", "--kind", "process-closure")
    run("compile", "--kind", "model", "--check")
    run("conformance", "--kind", "model-conformance")
    run("compile", "--kind", "vectors", "--check")
    run("obligations", "--check")
    run("compile", "--kind", "queue")
    checks = work["checks"]
    initial = json.loads(queue.read_bytes())["items"]
    if not initial or any(item["status"] == "done" for item in initial):
        raise SystemExit("Expected a fresh, nonempty verification queue")
    for item in initial:
        current, = [row for row in json.loads(queue.read_bytes())["items"] if row["status"] == "current"]
        if current["id"] != item["id"]:
            raise SystemExit("Queue order changed")
        check, = [c for c in checks if c["stage"] == "green" and len(c["test_ids"]) == 1
                  and c["test_ids"][0].endswith(" > " + item["vector_ref"])]
        run("compile", "--kind", "tests")
        run("run", "--id", check["id"], "--execute")
        receipt = folder / ".cat-flow" / "evidence" / (check["id"] + ".json")
        run("queue-state", "--evidence", str(receipt))

    suite = run("compile", "--kind", "regression")
    regression, = [c for c in checks if c["stage"] == "regression"]
    if sorted(regression["test_ids"]) != sorted(suite["test_ids"]):
        raise SystemExit("Regression targets differ from the canonical selection")
    run("run", "--id", regression["id"], "--execute")
    for check in checks:
        if check["stage"] == "implementation-conformance":
            run("run", "--id", check["id"], "--execute")
    run("conformance", "--kind", "implementation-conformance")


if __name__ == "__main__":
    verify(Path(sys.argv[1]), Path(sys.argv[2]))
