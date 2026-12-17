"""Factory runner: starts the coding agent for one task and reports back to n8n.

It does only what n8n cannot do: check out branch issue-N in its own clone,
start the coding agent with the task as its prompt, check the result, commit,
push, and report done / question / stuck. One task at a time, 30-minute limit.

    python runner/runner.py serve          # basic B: HTTP API for n8n
    python runner/runner.py manual 12      # basic A: prepare issue-12 and start the agent by hand

HTTP API (every call needs "Authorization: Bearer $RUNNER_TOKEN"):
    GET  /health                -> {"busy": false, "current": null}
    POST /tasks                 {"number", "title", "spec", "feedback"} -> 202, or 409 when busy
    GET  /results               -> finished results n8n has not acknowledged
    POST /results/<n>/ack       -> forget the result for issue n

Python standard library only.
"""

from __future__ import annotations

import json
import os
import re
import shutil
import signal
import subprocess
import sys
import threading
import time
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent  # the factory repo (your reviewed checkout)


def load_env(path: Path) -> None:
    """Read KEY=VALUE lines from .env into os.environ (without overriding real env vars)."""
    if not path.exists():
        return
    for line in path.read_text("utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            value = re.split(r"\s+#", value, maxsplit=1)[0]  # drop an inline comment, as compose does
            os.environ.setdefault(key.strip(), value.strip().strip('"'))


load_env(ROOT / ".env")

HOST = os.environ.get("RUNNER_HOST", "127.0.0.1")
PORT = int(os.environ.get("RUNNER_PORT", "8765"))
TOKEN = os.environ.get("RUNNER_TOKEN", "")
TIMEOUT_S = int(os.environ.get("RUNNER_TIMEOUT_MIN", "30")) * 60
# The clone lives outside this repo (and any folder with a CLAUDE.md above it), so the headless
# agent does not pick up ancestor CLAUDE.md files.
WORK_ROOT = Path.home() / "factory-work"
WORKDIR = Path(os.environ.get("RUNNER_WORKDIR", WORK_ROOT / "software-factory"))
# With a token from `claude setup-token`, the agent gets its own config dir, so the user's
# ~/.claude/CLAUDE.md, settings and plugins do not load either. Without it, the agent shares them.
AGENT_TOKEN = os.environ.get("CLAUDE_CODE_OAUTH_TOKEN", "")
AGENT_CONFIG_DIR = Path(os.environ.get("AGENT_CONFIG_DIR", WORK_ROOT / "claude-config"))
STATE = ROOT / "runner" / "state" / "results.json"
LOGS = ROOT / "runner" / "state" / "logs"
VERIFY = os.environ.get("RUNNER_VERIFY", "1") == "1"
TEST_DIR = os.environ.get("RUNNER_TEST_DIR", "wordgame")  # where "npm test" runs when verifying
REPO = os.environ.get("FACTORY_REPO", "")  # owner/name

# What the agent may do without asking. Everything else is denied in headless mode.
ALLOWED_TOOLS = [
    "Read", "Edit", "Write", "Glob", "Grep",
    "Bash(npm test:*)", "Bash(node --test:*)", "Bash(node:*)",
    "Bash(git status:*)", "Bash(git diff:*)", "Bash(git log:*)", "Bash(ls:*)",
]
DISALLOWED_TOOLS = [
    "Bash(git push:*)", "Bash(git commit:*)", "Bash(git checkout:*)", "Bash(git reset:*)",
    "Bash(curl:*)", "Bash(wget:*)", "Bash(gh:*)", "Bash(npm install:*)", "WebFetch", "WebSearch",
]

STATUS_RE = re.compile(r"^STATUS:\s*(DONE|QUESTION|STUCK)\s*$", re.M)


def log(msg: str) -> None:
    print(f"[runner {datetime.now():%H:%M:%S}] {msg}", flush=True)


def git(*args: str, cwd: Path = WORKDIR, check: bool = True) -> str:
    out = subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True, encoding="utf-8")
    if check and out.returncode != 0:
        raise RuntimeError(f"git {' '.join(args)} failed: {out.stderr.strip()}")
    return out.stdout.strip()


# ---------------------------------------------------------------- prompt


def build_prompt(number: int, title: str, spec: str, feedback: str = "") -> str:
    template = (ROOT / "factory" / "agent-instructions.md").read_text("utf-8")
    if feedback.strip():
        feedback = "\n## Answers and review comments from the human (newest last)\n\n" + feedback.strip() + "\n"
    return (template.replace("{{number}}", str(number)).replace("{{title}}", title)
            .replace("{{spec}}", spec.strip()).replace("{{feedback}}", feedback))


def parse_agent_output(text: str) -> dict:
    """Find the agent's final STATUS block. No STATUS line counts as stuck."""
    matches = list(STATUS_RE.finditer(text))
    if not matches:
        return {"status": "stuck", "reason": "The agent ended without a STATUS line.\n\n" + text[-1500:]}
    m = matches[-1]
    status = m.group(1).lower()
    rest = text[m.end():].strip()
    field = {"done": "SUMMARY", "question": "QUESTION", "stuck": "REASON"}[status]
    body = re.sub(rf"^{field}:\s*", "", rest, flags=re.M).strip() or text[:m.start()].strip()[-1500:]
    key = {"done": "summary", "question": "question", "stuck": "reason"}[status]
    return {"status": status, key: body}


# ---------------------------------------------------------------- the run


def prepare_branch(number: int) -> str:
    """Fresh clone state on branch issue-N: continue the remote branch if it exists."""
    branch = f"issue-{number}"
    if not (WORKDIR / ".git").exists():
        url = git("remote", "get-url", "origin", cwd=ROOT)
        WORKDIR.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["git", "clone", url, str(WORKDIR)], check=True)
    git("fetch", "origin", "--prune")
    git("reset", "--hard")
    git("clean", "-fd")
    remote = git("ls-remote", "--heads", "origin", branch)
    git("checkout", "-B", branch, f"origin/{branch}" if remote else "origin/main")
    return branch


def kill_tree(proc: subprocess.Popen) -> None:
    if os.name == "nt":
        subprocess.run(["taskkill", "/PID", str(proc.pid), "/T", "/F"], capture_output=True)
    else:
        os.killpg(proc.pid, signal.SIGKILL)


MAX_DENIED_LISTED = 5


def summarize_denials(data: dict) -> dict:
    """Count the tool calls the allow-list denied; list the first few, in the order denied."""
    denials = data.get("permission_denials") or []
    listed = []
    for d in denials[:MAX_DENIED_LISTED]:
        tool_input = d.get("tool_input") or {}
        listed.append(str(tool_input.get("command") or tool_input.get("file_path") or d.get("tool_name", "")))
    return {"count": len(denials), "first": listed}


def run_agent(prompt: str, number: int) -> tuple[str, dict]:
    """Start Claude Code headless in the work clone. Returns (final text, metadata)."""
    claude = shutil.which("claude")
    if not claude:
        raise RuntimeError("claude CLI not found on PATH")
    cmd = [claude, "-p", "--output-format", "json", "--permission-mode", "dontAsk",
           "--allowedTools", *ALLOWED_TOOLS, "--disallowedTools", *DISALLOWED_TOOLS]
    if os.environ.get("AGENT_MODEL"):
        cmd += ["--model", os.environ["AGENT_MODEL"]]
    kwargs = {"start_new_session": True} if os.name != "nt" else {}
    env = os.environ.copy()
    if AGENT_TOKEN:
        AGENT_CONFIG_DIR.mkdir(parents=True, exist_ok=True)
        env["CLAUDE_CONFIG_DIR"] = str(AGENT_CONFIG_DIR)
    proc = subprocess.Popen(cmd, cwd=WORKDIR, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                            stderr=subprocess.PIPE, text=True, encoding="utf-8", **kwargs)
    try:
        out, err = proc.communicate(prompt, timeout=TIMEOUT_S)
    except subprocess.TimeoutExpired:
        kill_tree(proc)
        proc.communicate()
        return "", {"timeout": True}
    LOGS.mkdir(parents=True, exist_ok=True)
    (LOGS / f"issue-{number}-{int(time.time())}.json").write_text(out + "\n\nSTDERR:\n" + err, "utf-8")
    try:
        data = json.loads(out)
    except json.JSONDecodeError:
        return out + err, {"exit_code": proc.returncode}
    meta = {k: data.get(k) for k in ("total_cost_usd", "num_turns", "duration_ms", "is_error")}
    meta["denied"] = summarize_denials(data)
    return data.get("result") or "", meta


PYTHON_TEST_DIRS = ("runner", "scripts")  # folders whose changes run "python -m unittest discover"
PYTHON_TEST_TIMEOUT_S = 120
NO_TESTS_EXIT_CODE = 5  # unittest (Python 3.12+) exit code when a folder has no tests


def python_test_dirs(changed_files: list[str]) -> list[str]:
    """Which folders' Python tests to run, given the changed file paths (always in PYTHON_TEST_DIRS order)."""
    return [d for d in PYTHON_TEST_DIRS
            if any(f.replace("\\", "/").startswith(d + "/") for f in changed_files)]


def run_python_tests(folder: str) -> dict:
    """Run 'python -m unittest discover' in one folder. A timeout counts as a failure."""
    cwd = WORKDIR / folder
    if not cwd.is_dir():
        return {"dir": folder, "passed": True, "timed_out": False, "output": "folder does not exist, skipped"}
    try:
        t = subprocess.run([sys.executable, "-m", "unittest", "discover"], cwd=cwd, capture_output=True,
                           text=True, encoding="utf-8", timeout=PYTHON_TEST_TIMEOUT_S)
    except subprocess.TimeoutExpired:
        return {"dir": folder, "passed": False, "timed_out": True,
                "output": f"Timed out after {PYTHON_TEST_TIMEOUT_S} s"}
    passed = t.returncode in (0, NO_TESTS_EXIT_CODE)
    return {"dir": folder, "passed": passed, "timed_out": False, "output": (t.stdout + t.stderr)[-3000:]}


def merge_tests(npm_tests: dict | None, python_results: list[dict]) -> dict | None:
    """Combine npm and Python results into the one 'tests' entry that n8n shows under 'Runner check'."""
    if not python_results:
        return npm_tests
    parts = [f"== npm test ==\n{npm_tests['output']}"] if npm_tests else []
    for r in python_results:
        verdict = "TIMEOUT" if r["timed_out"] else ("passed" if r["passed"] else "FAILED")
        parts.append(f"== python -m unittest discover ({r['dir']}/): {verdict} ==\n{r['output']}")
    passed = all(r["passed"] for r in python_results) and (npm_tests is None or npm_tests["passed"])
    return {"passed": passed, "output": "\n\n".join(parts)[-3000:]}


def verify(branch: str) -> dict:
    """Advanced: do not trust the agent. Check for a change, run the tests, flag risky files."""
    files, risky = [], []
    for line in git("diff", "--name-status", "origin/main...HEAD").splitlines():
        status, path = line[0], line.split("\t")[-1]
        files.append(path)
        is_test = re.search(r"(^|/)tests?/|\.test\.[jt]s$", path) is not None
        # Changing or deleting an *existing* test, or anything in .github/, needs a human look.
        if (is_test and status in "MDR") or path.startswith(".github/"):
            risky.append(path)
    result = {"changed_files": files, "flagged_files": risky, "tests": None}
    test_dir = WORKDIR / TEST_DIR
    if VERIFY and (test_dir / "package.json").exists():
        npm = shutil.which("npm") or "npm"
        t = subprocess.run([npm, "test"], cwd=test_dir, capture_output=True, text=True,
                           encoding="utf-8", timeout=300)
        result["tests"] = {"passed": t.returncode == 0, "output": (t.stdout + t.stderr)[-3000:]}
    if VERIFY:
        python_results = [run_python_tests(d) for d in python_test_dirs(files)]
        result["python_tests"] = python_results
        result["tests"] = merge_tests(result["tests"], python_results)
    return result


def run_task(task: dict) -> dict:
    number, title = int(task["number"]), task.get("title", "")
    started = time.time()
    result = {"number": number, "branch": f"issue-{number}", "title": title}
    try:
        branch = prepare_branch(number)
        prompt = build_prompt(number, title, task.get("spec", ""), task.get("feedback", ""))
        log(f"#{number}: agent started on {branch}")
        text, meta = run_agent(prompt, number)
        result["denied"] = meta.pop("denied", {"count": 0, "first": []})
        result["agent"] = meta
        if meta.get("timeout"):
            result.update(status="stuck", reason=f"The agent ran longer than {TIMEOUT_S // 60} minutes and was stopped.")
        else:
            result.update(parse_agent_output(text))

        git("add", "-A")
        if git("status", "--porcelain"):
            git("-c", "user.name=factory-runner", "-c", "user.email=runner@factory.local",
                "commit", "-m", f"issue-{number}: {title}\n\nWritten by the coding agent, committed by the factory runner.")

        if result["status"] == "done":
            check = verify(branch)
            result["verify"] = check
            if not check["changed_files"]:
                result.update(status="stuck", reason="The agent said DONE, but there is no change on the branch.")
            elif check["tests"] and not check["tests"]["passed"]:
                result.update(status="stuck", reason="The agent said DONE, but the tests fail when the runner runs them.")
        if git("rev-list", "--count", "origin/main..HEAD") != "0":
            git("push", "-u", "origin", branch)  # only the runner pushes
    except Exception as exc:  # noqa: BLE001 - any failure is a stuck task, reported to n8n
        result.update(status="stuck", reason=f"Runner error: {exc}")
    result["duration_s"] = round(time.time() - started)
    result["finished_at"] = datetime.now(timezone.utc).isoformat()
    log(f"#{number}: {result['status']} after {result['duration_s']} s")
    return result


# ---------------------------------------------------------------- state + HTTP


class Runner:
    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.current: int | None = None
        self.results: dict[str, dict] = json.loads(STATE.read_text("utf-8")) if STATE.exists() else {}

    def save(self) -> None:
        STATE.parent.mkdir(parents=True, exist_ok=True)
        STATE.write_text(json.dumps(self.results, indent=2), "utf-8")

    def start(self, task: dict) -> bool:
        with self.lock:
            if self.current is not None:
                return False
            self.current = int(task["number"])
        threading.Thread(target=self._work, args=(task,), daemon=True).start()
        return True

    def _work(self, task: dict) -> None:
        result = run_task(task)
        with self.lock:
            self.results[str(result["number"])] = result
            self.current = None
            self.save()

    def ack(self, number: str) -> None:
        with self.lock:
            self.results.pop(number, None)
            self.save()


RUNNER = Runner()


class Handler(BaseHTTPRequestHandler):
    def _send(self, code: int, body: object) -> None:
        data = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _authorized(self) -> bool:
        if TOKEN and self.headers.get("Authorization") == f"Bearer {TOKEN}":
            return True
        self._send(401, {"error": "missing or wrong token"})
        return False

    def do_GET(self) -> None:  # noqa: N802
        if not self._authorized():
            return
        if self.path == "/health":
            self._send(200, {"busy": RUNNER.current is not None, "current": RUNNER.current})
        elif self.path == "/results":
            with RUNNER.lock:
                self._send(200, list(RUNNER.results.values()))
        else:
            self._send(404, {"error": "not found"})

    def do_POST(self) -> None:  # noqa: N802
        if not self._authorized():
            return
        length = int(self.headers.get("Content-Length") or 0)
        try:
            body = json.loads(self.rfile.read(length) or b"{}")
        except json.JSONDecodeError:
            return self._send(400, {"error": "invalid JSON"})
        if self.path == "/tasks":
            if not str(body.get("number", "")).isdigit() or not body.get("spec"):
                return self._send(400, {"error": "number and spec are required"})
            if RUNNER.start(body):
                return self._send(202, {"started": int(body["number"])})
            return self._send(409, {"error": "busy", "current": RUNNER.current})
        m = re.fullmatch(r"/results/(\d+)/ack", self.path)
        if m:
            RUNNER.ack(m.group(1))
            return self._send(200, {"acked": int(m.group(1))})
        self._send(404, {"error": "not found"})

    def log_message(self, fmt: str, *args: object) -> None:
        log(f"{self.command} {self.path} -> {args[1] if len(args) > 1 else ''}")


def serve() -> None:
    if not TOKEN:
        sys.exit("Set RUNNER_TOKEN in .env first (n8n sends it as a Bearer token).")
    log(f"listening on http://{HOST}:{PORT}  workdir={WORKDIR}  timeout={TIMEOUT_S // 60} min")
    if not AGENT_TOKEN:
        log("warning: no CLAUDE_CODE_OAUTH_TOKEN in .env, so the agent loads your own ~/.claude "
            "(global CLAUDE.md, settings). Run `claude setup-token` and add the token to .env.")
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()


# ---------------------------------------------------------------- basic A


def task_from_github(number: int) -> tuple[str, str, str]:
    """Read the issue: title, the latest refined spec, and human comments after it."""
    if not REPO:
        sys.exit("Set FACTORY_REPO=owner/name in .env")
    gh = shutil.which("gh") or "gh"
    issue = json.loads(subprocess.run([gh, "api", f"repos/{REPO}/issues/{number}"],
                                      capture_output=True, text=True, check=True, encoding="utf-8").stdout)
    comments = json.loads(subprocess.run([gh, "api", "--paginate", f"repos/{REPO}/issues/{number}/comments"],
                                         capture_output=True, text=True, check=True, encoding="utf-8").stdout)
    spec, feedback = issue.get("body") or "", []
    for c in comments:
        body = c["body"]
        if "<!-- factory:spec -->" in body:
            m = re.search(r"<!-- spec:start -->(.*?)<!-- spec:end -->", body, re.S)
            spec, feedback = (m.group(1) if m else body), []
        elif "<!-- factory" not in body:
            feedback.append(body)
    return issue["title"], spec, "\n\n---\n\n".join(feedback)


def manual(number: int) -> None:
    title, spec, feedback = task_from_github(number)
    branch = f"issue-{number}"
    git("fetch", "origin", cwd=ROOT)
    exists = git("ls-remote", "--heads", "origin", branch, cwd=ROOT)
    git("checkout", "-B", branch, f"origin/{branch}" if exists else "origin/main", cwd=ROOT)
    out = ROOT / ".factory" / f"task-{number}.md"
    out.parent.mkdir(exist_ok=True)
    out.write_text(build_prompt(number, title, spec, feedback), "utf-8")
    print(f"On branch {branch}. Task written to {out}.")
    print("Starting Claude Code. Answer its questions in the session; when it is done,")
    print(f"commit, push the branch and open a pull request from {branch} to main.")
    claude = shutil.which("claude") or "claude"
    subprocess.run([claude, f"Read .factory/task-{number}.md and do the task it describes."], cwd=ROOT)


if __name__ == "__main__":
    if len(sys.argv) >= 2 and sys.argv[1] == "serve":
        serve()
    elif len(sys.argv) == 3 and sys.argv[1] == "manual":
        manual(int(sys.argv[2]))
    else:
        sys.exit(__doc__)
