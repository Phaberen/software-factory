#!/usr/bin/env python3
"""Print metrics for the factory's agent runs.

Usage: python scripts/metrics.py [log_dir]
Default log_dir is runner/state/logs (relative to the repository root).

Log file name: issue-<number>-<unix time>.json
File content: the agent's JSON, a blank line, "STDERR:" and the error text.
"""
import json
import os
import re
import sys

NAME_RE = re.compile(r"^issue-(\d+)-(\d+)\.json$")
STATUS_RE = re.compile(r"^STATUS:\s*(\w+)", re.MULTILINE)

DEFAULT_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "runner", "state", "logs",
)


def parse_log(path):
    """Return a dict with the metrics of one log file, or None if unusable."""
    name = os.path.basename(path)
    match = NAME_RE.match(name)
    if not match:
        return None
    with open(path, encoding="utf-8") as f:
        text = f.read()
    text = text.split("\n\nSTDERR:")[0]
    try:
        data = json.loads(text)
    except ValueError:
        return None
    result = data.get("result") or ""
    statuses = STATUS_RE.findall(result)
    status = statuses[-1].lower() if statuses else "unknown"
    return {
        "issue": int(match.group(1)),
        "time": int(match.group(2)),
        "status": status,
        "cost": float(data.get("total_cost_usd") or 0),
        "turns": int(data.get("num_turns") or 0),
        "duration": float(data.get("duration_ms") or 0) / 1000.0,
        "denied": len(data.get("permission_denials") or []),
    }


def read_logs(log_dir):
    runs = []
    for name in os.listdir(log_dir):
        if name.endswith(".json"):
            run = parse_log(os.path.join(log_dir, name))
            if run is not None:
                runs.append(run)
    runs.sort(key=lambda r: (r["issue"], r["time"]))
    return runs


def first_run_share(runs):
    """Return (done_first, number_of_issues)."""
    first = {}
    for run in runs:  # runs are sorted by time within each issue
        if run["issue"] not in first:
            first[run["issue"]] = run
    done = sum(1 for r in first.values() if r["status"] == "done")
    return done, len(first)


def format_report(runs):
    lines = []
    for r in runs:
        lines.append(
            "issue %d  %s  cost $%.2f  turns %d  duration %.1fs  denied %d"
            % (r["issue"], r["status"], r["cost"], r["turns"],
               r["duration"], r["denied"])
        )
    lines.append(
        "TOTAL  runs %d  cost $%.2f  turns %d  duration %.1fs  denied %d"
        % (len(runs),
           sum(r["cost"] for r in runs),
           sum(r["turns"] for r in runs),
           sum(r["duration"] for r in runs),
           sum(r["denied"] for r in runs))
    )
    done, total = first_run_share(runs)
    percent = 100.0 * done / total if total else 0.0
    lines.append(
        "Done on first run: %d of %d issues (%.0f%%)" % (done, total, percent)
    )
    return lines


def main(argv):
    log_dir = argv[1] if len(argv) > 1 else DEFAULT_DIR
    if not os.path.isdir(log_dir):
        print("Log directory not found: %s" % log_dir)
        return 1
    for line in format_report(read_logs(log_dir)):
        print(line)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
