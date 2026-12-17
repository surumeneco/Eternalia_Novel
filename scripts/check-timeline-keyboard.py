"""Run a real TL-03/04 Red on the pinned base, then the guarded delta on the branch."""
from pathlib import Path
import json
import os
import subprocess
import sys
import time
from urllib.request import urlopen

work = Path("Lifecycle/Works/InProgress/eternalia.reader.timeline-keyboard")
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
        if entry == "layout":
            tests = Path("apps/web/browser-acceptance")
            probe = tests / "timeline-vue.test.mjs"
            if probe.exists():
                raise SystemExit("Unexpected existing probe")
            source = subprocess.check_output(["git", "show", "f70435465ffff6dbe73208cb2d648325f43ca26b:preview/timeline-vue.test.mjs"])
            if subprocess.check_output(["git", "hash-object", "--stdin"], input=source).decode().strip() != "e51b7ea711c3096abf307126244f645a8b1b9d53":
                raise SystemExit("Preview measurement changed")
            try:
                probe.write_bytes(source)
                subprocess.run(["node", "--test", "--test-concurrency=1", str(probe),
                                str(tests / "timeline-period-filter.test.mjs"),
                                str(tests / "timeline-comparison-empty.test.mjs")], check=True)
            finally:
                probe.unlink()
            return
        os.environ["RD12_MEASUREMENTS"] = str(Path(os.environ["RUNNER_TEMP"]) / "rd12" / entry)
        return stage("run", "--id", entry, "--execute", expect=verdict)
    finally:
        for p in processes:
            p.terminate()
            p.wait(timeout=10)



def git(*args):
    return subprocess.check_output(["git", "--literal-pathspecs", *args], text=True).strip()


def review(kind, red):
    # Distinguish the actual visibility defect from broken fixture, focus or test setup.
    folder = Path(os.environ["RD12_MEASUREMENTS"])
    observed = json.loads((folder / (kind + ".json")).read_bytes())
    assert [x["width"] for x in observed] == [320, 390, 768, 1280]
    rows = [r for x in observed for r in x["rows"]]
    focus = "基準入力" if kind == "option" else "リンク"
    assert len(rows) == (92 if kind == "option" else 188)
    assert all(r["match"] and r["retained"] and r["focus"] == focus for r in rows)
    hidden = sum(not r["visible"] for r in rows)
    print(folder.name, "hidden", hidden, "of", len(rows), flush=True)
    if red:
        reports = [p.read_text() for p in (work / ".cat-flow").rglob("*.xml")]
        assert hidden and any("case.focus." + kind in r and "expected false to be true" in r for r in reports)
    else:
        assert not hidden


def main():
    if os.getenv("HTTP_ACCEPTANCE_DISPOSABLE_DB") != "1" or os.getenv("GITHUB_ACTIONS") != "true":
        raise SystemExit("Requires isolated Actions checkout and disposable database")
    page = "apps/web/app/pages/series/[id]/timeline/index.vue"
    base = repo["base_ref"]
    git("merge-base", "--is-ancestor", base, "HEAD")
    git("diff", "--exit-code", "HEAD", "--", page)
    changes = git("rev-list", "--reverse", "--first-parent", base + "..HEAD", "--", page).splitlines()
    if len(changes) > 2:
        raise SystemExit("Review the two scoped page revisions before replay")
    git("restore", "--source=" + base, "--worktree", "--", page)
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
    for i, kind in enumerate(["option", "link"]):
        if i:
            stage("compile", "--kind", "tests")
        red = check("red-" + kind, "inconclusive")
        print("Red:", red["reason"], flush=True)
        review(kind, True)
        if i >= len(changes):
            raise SystemExit("Review named visibility failure before changing " + kind)
        stage("guard", "--stage", "implementation", "--phase", "start")
        git("restore", "--source=" + changes[i], "--worktree", "--", page)
        stage("guard", "--stage", "implementation", "--phase", "finish")
        subprocess.run(["npm", "run", "build", "-w", "@eternalia/web"], check=True)
        green = check("green-" + kind)
        review(kind, False)
        stage("queue-state", "--evidence", green["evidence"], expect=None)
    git("diff", "--exit-code", "HEAD", "--", page)
    stage("compile", "--kind", "regression")
    check("regression-all")
    check("layout")
    subprocess.run(["npm", "run", "typecheck", "-w", "@eternalia/web"], check=True)
    stage("conformance", "--kind", "implementation-conformance")


if __name__ == "__main__":
    main()
