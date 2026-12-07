# Architecture

## Parts

| Part | Runs where | Job | Holds which secret |
|---|---|---|---|
| **GitHub** | github.com | Everything the factory knows: issue = spec, label = state, comments = questions/answers, PR = result | |
| **n8n** | Docker, port 5678 bound to 127.0.0.1 | Orchestrator. Polls GitHub every minute (GitHub cannot call a laptop), runs the AI step, sets labels, writes comments, opens PRs | fine-grained GitHub token (this repo only: issues, PRs, contents read) |
| **AI step** | Ollama on the host (`qwen3:8b`), called from n8n | Rewrites a rough idea into the spec template, asks questions, advises | none |
| **Runner** | Python on the host, 127.0.0.1:8765 | Checks out `issue-N` in its own clone, starts the agent, checks the result, commits, pushes, reports done / question / stuck | `RUNNER_TOKEN` (shared with n8n); pushes with my git credentials |
| **Coding agent** | Claude Code, headless (`claude -p`) in the runner's clone | Does the work | none of its own: cannot commit, push, use `gh`, or reach the web |

n8n reaches Ollama and the runner at `host.docker.internal`, not `localhost`.

## n8n workflows

Each workflow reads the whole board with **one GraphQL query** (issues, labels,
comments, label events, PRs). A single **Decide** Code node holds the rules for
that workflow, and plain HTTP nodes carry them out. The rules are in one place,
so they're easy to read and test, and n8n's graph shows the side effects.

1. **Refine (AI step)**, every minute. Ideas → Refining → AI → comment → Ready for approval.
   A comment from me on Ready for approval → refine again with the discussion.
   Waiting for you + my answer → Approved. A task left in Refining for over 10 minutes is retried.
   One refinement per run, because the local model is slow.
2. **Start a task**, every minute. If nothing is Building: the oldest Approved → Building.
   Basic A: a comment tells me to start the agent. Basic B: POST to the runner; if the runner
   is down → Stuck.
3. **Track PRs**, every minute. Open PR from `issue-N` while Building → Your QA.
   PR merged or closed → Done and the issue is closed. An issue closed some other way → Done.
4. **Collect results** (basic B), every minute. GET runner results. done → open the PR
   (`Closes #N`, the agent's summary, the runner's own test result, Flagged warning) → Your QA;
   question → comment → Waiting for you; stuck → Stuck. Then acknowledge the result.

## Bot comments vs. my comments

The factory and I use the same GitHub identity, so the factory marks its own
comments with an HTML comment (`<!-- factory -->`, `<!-- factory:spec -->`,
`<!-- factory:question -->`). Anything without a marker is mine. The refined spec
sits between `<!-- spec:start -->` and `<!-- spec:end -->`, so the runner always
gets the latest approved version and not the discussion around it.

## Safety (what the agent may do without me)

- **Approved is mine.** n8n only moves a task to Approved after I've answered the agent's question.
- **Only my issues.** Issues written by anyone else are ignored (`FACTORY_OWNER`).
- **Allow-list, not deny-list.** The agent runs with `--permission-mode dontAsk` and an
  explicit allow-list: read/edit files, run `npm test` / `node`, read-only git. It is denied
  `git commit/push/checkout/reset`, `gh`, `curl`, `npm install`, WebFetch, WebSearch.
- **Only the runner pushes**, and only to `issue-N`. Nothing reaches `main` without my merge.
- **Don't trust "done".** The runner checks that there is a change and runs the tests itself.
  If either fails → Stuck. A PR that changes existing tests or `.github/` gets **Flagged**.
- **30-minute limit.** The runner kills the agent's whole process tree → Stuck.
- **Workflow changes are imported by hand** after review (`scripts/n8n-import.sh`).
- The runner and n8n only listen on 127.0.0.1, and the runner needs a bearer token.
- **Known gap (basic B):** the agent still runs on my machine as me. The advanced step
  is a container on a closed Docker network that can reach the model and nothing else.
