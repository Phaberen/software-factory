# Software factory

Final project for *AI-agenter og automatisering* (EK, fall 2026). I write a rough
task as a GitHub issue, an AI step in n8n turns it into a precise specification,
I approve it, a coding agent (Claude Code) builds it on its own branch, and I
review the pull request. The factory builds a word-guessing game in [`wordgame/`](wordgame/)
and, where it can, its own next features.

**Only I move a task to Approved. The AI advises, it never approves.**

```mermaid
flowchart LR
  GH[("GitHub<br/>issues = specs, labels = states,<br/>comments = Q&A, PRs = results")]
  N8N["n8n (Docker)<br/>4 workflows + AI step"]
  OL["Ollama<br/>qwen3:8b"]
  R["Runner (Python)<br/>runner/runner.py"]
  AG["Coding agent<br/>Claude Code, headless"]
  GH <-- "GraphQL board read,<br/>REST labels/comments/PRs" --> N8N
  N8N -- "refine prompt<br/>(JSON schema)" --> OL
  N8N <-- "HTTP + token:<br/>task / results" --> R
  R -- "claude -p, branch issue-N,<br/>30 min limit" --> AG
  R -- "push issue-N<br/>(only the runner)" --> GH
```

More detail: [docs/architecture.md](docs/architecture.md).

## What is where

| Path | What |
|---|---|
| [`factory/spec-template.md`](factory/spec-template.md) | The specification template every task follows, and why |
| [`factory/prompts/refine.md`](factory/prompts/refine.md) | The prompt for the AI step in n8n (n8n reads it from this folder) |
| [`factory/agent-instructions.md`](factory/agent-instructions.md) | What the coding agent is told, around the spec |
| [`n8n/workflows/`](n8n/workflows/) | The four n8n workflows as JSON |
| [`runner/runner.py`](runner/runner.py) | The runner: HTTP API for n8n, starts the agent, checks and pushes its work |
| [`wordgame/`](wordgame/) | The product the factory builds: a word-guessing game |
| [`docs/ideas.md`](docs/ideas.md) | The rough task ideas for the game, in dependency order |
| [`docs/evaluation-log.md`](docs/evaluation-log.md) | Every task run through the factory, and where I stepped in |

## States

| Label | Set by | Workflow |
|---|---|---|
| Ideas | me | |
| Refining | n8n | 1 · Refine (AI step) |
| Ready for approval | n8n | 1 · Refine |
| **Approved** | **only me** (n8n only after I answer a question) | |
| Building | n8n, one task at a time | 2 · Start a task |
| Waiting for you | n8n, when the agent asks | 4 · Collect results |
| Stuck | n8n: failed, no change, failing tests, or > 30 min | 2 / 4 |
| Your QA | n8n, when there is a PR | 3 · Track PRs / 4 |
| Done | n8n, PR merged or issue closed | 3 · Track PRs |
| Flagged | n8n: the PR changes existing tests or `.github/` | 4 |

## Run it

Needs Docker, Ollama (`ollama pull qwen3:8b`), Python 3.11+, Node 20+, the `gh` CLI and Claude Code.

```bash
cp .env.example .env                 # set FACTORY_REPO, FACTORY_OWNER, a random RUNNER_TOKEN
scripts/setup-labels.sh owner/name   # the 10 labels
docker compose up -d                 # n8n on http://localhost:5678 (create the owner account)
scripts/n8n-credential.sh            # GitHub credential from a fine-grained token
scripts/n8n-import.sh                # import the 4 workflows, then publish them in n8n
python runner/runner.py serve        # basic B: the runner on 127.0.0.1:8765
```

Basic A instead of B: set `FACTORY_MODE=A`, skip the runner, and start the
agent yourself with `python runner/runner.py manual <issue>` when a task is Building.

Changing a workflow: the agent edits the JSON in a PR, I review it, merge, and
run `scripts/n8n-import.sh`. That manual import is part of my quality check.
