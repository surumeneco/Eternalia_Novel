"""Run a real CM-12 Red on the pinned base, then the guarded delta on the branch."""
from pathlib import Path
import json
import os
import subprocess
import sys
from xml.etree import ElementTree as ET

work = Path("Lifecycle/Works/InProgress/eternalia.author.tip-tag-storage")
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
    return stage("run", "--id", entry + "-storage", "--execute", expect=verdict)


def main():
    if os.getenv("GITHUB_ACTIONS") != "true":
        raise SystemExit("Requires isolated Actions checkout")
    paths = repo["production_paths"]
    base = repo["base_ref"]
    subprocess.run(["git", "merge-base", "--is-ancestor", base, "HEAD"], check=True)
    subprocess.run(["git", "diff", "--exit-code", "HEAD", "--", *paths], check=True)
    changed = subprocess.check_output(["git", "diff", "--name-only", base, "HEAD", "--", *paths], text=True)
    if changed:
        subprocess.run(["git", "restore", "--source=" + base, "--worktree", "--", *paths], check=True)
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
    # The initial observation requires human/semantic review of the named storage failure.
    if not changed:
        raise SystemExit("No production delta yet. Inspect the storage Red report before implementation.")
    reports = list((work / ".cat-flow").rglob("*.xml"))
    report, = [ET.parse(r) for r in reports if "case.storage" in r.read_text()]
    case, = report.findall(".//testcase")
    failure = case.find("failure")
    if case.get("name") != "eternalia.author.tip-tag-storage CAT symbolic contract > case.storage" or (
        failure is None or not failure.get("message", "").startswith("expected false to be true")
    ):
        raise SystemExit("Unexpected failure, no implementation permitted")
    observations = case.findtext("system-out") or ""
    for count, result in [(256, 'ordered'), (257, 'rejected'), (1024, 'rejected')]:
        row = json.dumps(dict(count=count, created=result, edited=result), separators=(',', ':'))
        if 'CM-12 storage ' + row not in observations:
            raise SystemExit("Unrecognized storage Red. Inspect the named test and concrete failing counts.")
    stage("guard", "--stage", "implementation", "--phase", "start")
    subprocess.run(["git", "restore", "--source=HEAD", "--worktree", "--", *paths], check=True)
    stage("guard", "--stage", "implementation", "--phase", "finish")
    subprocess.run(["git", "diff", "--exit-code", "HEAD", "--", *paths], check=True)
    green = check("green")
    stage("queue-state", "--evidence", green["evidence"], expect=None)
    stage("compile", "--kind", "regression")
    check("regression")
    stage("conformance", "--kind", "implementation-conformance")


if __name__ == "__main__":
    main()
