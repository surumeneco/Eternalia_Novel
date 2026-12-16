"""Run a real CM-12 Red on the pinned base, then the guarded delta on the branch."""
from pathlib import Path
import json
import os
import subprocess
import sys
import time
from urllib.request import urlopen

work = Path("Lifecycle/Works/InProgress/eternalia.author.tag-selection-order")
manifest = work / "work.json"
repo, = json.loads(manifest.read_text())["repositories"]
executor = Path(os.environ["RUNNER_TEMP"]) / "cat-tdd/.cat-system/scripts/cat_flow.py"


def stage(command, *args, expect="passed"):
    result = subprocess.run([sys.executable, str(executor), command, "--work", str(manifest), *args],
                            stdout=subprocess.PIPE, text=True)
    data = json.loads(result.stdout)
    verdict = data.get("verdict", data.get("status"))
    print(command, *args, verdict, flush=True)
    if result.returncode or (expect and verdict != expect):
        print(result.stdout, flush=True)
        raise SystemExit(2)
    return data


def check(entry, verdict="passed"):
    processes = []
    try:
        for script, url in [("apps/api/dist/main.js", os.environ["HTTP_API_URL"] + "/api/health"),
                            ("apps/web/.output/server/index.mjs", os.environ["HTTP_BASE_URL"] + "/")]:
            p = subprocess.Popen(["node", script], stdout=subprocess.DEVNULL)
            processes.append(p)
            for _ in range(60):
                if p.poll() is not None:
                    raise SystemExit("Server exited: " + script)
                try:
                    with urlopen(url, timeout=3) as response:
                        if response.status == 200:
                            break
                except OSError:
                    time.sleep(1)
            else:
                raise SystemExit("Server did not start: " + script)
        return stage("run", "--id", entry + "-selection", "--execute", expect=verdict)
    finally:
        for p in processes:
            p.terminate()
            p.wait(timeout=10)


def main():
    if os.getenv("HTTP_ACCEPTANCE_DISPOSABLE_DB") != "1" or os.getenv("GITHUB_ACTIONS") != "true":
        raise SystemExit("Requires isolated Actions checkout and disposable database")
    paths = repo["production_paths"]
    base = repo["base_ref"]
    subprocess.run(["git", "merge-base", "--is-ancestor", base, "HEAD"], check=True)
    subprocess.run(["git", "diff", "--exit-code", "HEAD", "--", *paths], check=True)
    changed = subprocess.check_output(["git", "diff", "--name-only", base, "HEAD", "--", *paths], text=True)
    if changed:
        subprocess.run(["git", "restore", "--source=" + base, "--worktree", "--", *paths], check=True)
    subprocess.run(["npm", "run", "build"], check=True)
    subprocess.run(["node", "scripts/seed-http-acceptance.mjs"], check=True)
    stage("validate")
    stage("conformance", "--kind", "process-closure")
    stage("compile", "--kind", "model", "--check")
    stage("conformance", "--kind", "model-conformance")
    stage("compile", "--kind", "vectors", "--check")
    stage("obligations", "--check")
    stage("compile", "--kind", "queue", "--check")
    stage("compile", "--kind", "tests", "--check")
    red = check("red", "inconclusive")
    print("Red:", red["reason"], flush=True)
    # The initial observation requires human/semantic review of the named failure.
    if not changed:
        raise SystemExit("No production delta yet. Inspect the Red report before implementation.")
    reports = list((work / ".cat-flow").rglob("*.xml"))
    report, = [r.read_text() for r in reports if "case.shared" in r.read_text()]
    for label in ("設定", "メモ"):
        if 'CM-12 ' + label not in report or 'expected false to be true' not in report:
            raise SystemExit("Unrecognized Red. Inspect the browser observations and test failure.")
    stage("guard", "--stage", "implementation", "--phase", "start")
    subprocess.run(["git", "restore", "--source=HEAD", "--worktree", "--", *paths], check=True)
    stage("guard", "--stage", "implementation", "--phase", "finish")
    subprocess.run(["git", "diff", "--exit-code", "HEAD", "--", *paths], check=True)
    subprocess.run(["npm", "run", "build"], check=True)
    green = check("green")
    stage("queue-state", "--evidence", green["evidence"], expect=None)
    stage("compile", "--kind", "regression")
    check("regression")
    stage("conformance", "--kind", "implementation-conformance")


if __name__ == "__main__":
    main()
