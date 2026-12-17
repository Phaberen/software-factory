# Software factory: report

*AI-agenter og automatisering, EK, fall 2026. [Name]*
Repository: https://github.com/Phaberen/software-factory (public)

## 1. Architecture and choice of agent and model

The factory turns a rough GitHub issue into a reviewed pull request. I write the
idea, an AI step in n8n rewrites it into a fixed specification, I approve it, a
coding agent builds it on its own branch, and I test and merge the pull request.
The product it builds is a word-guessing game, *Ordjagt* (`wordgame/`). The
factory is the graded part; the game is the task material.

```mermaid
flowchart LR
  GH[("GitHub<br/>issue = spec, label = state,<br/>comments = Q&A, PR = result")]
  N8N["n8n (Docker)<br/>4 workflows"]
  OL["Ollama<br/>qwen3:8b"]
  R["Runner (Python)"]
  AG["Claude Code<br/>headless"]
  GH <-- "GraphQL read,<br/>REST write" --> N8N
  N8N -- "refine prompt + JSON schema" --> OL
  N8N <-- "HTTP + bearer token" --> R
  R -- "claude -p, branch issue-N,<br/>30-min limit" --> AG
  R -- "push issue-N (only the runner)" --> GH
```

**GitHub is the only state.** The label is the state (Ideas, Refining, Ready for
approval, Approved, Building, Waiting for you, Stuck, Your QA, Done, plus
Flagged). Comments carry the specification, the agent's questions and my
answers. Bot comments are marked with an HTML comment (`<!-- factory -->`), so
the factory can tell its own comments from mine even though we share one GitHub
identity. Nothing lives only in n8n, so a restart loses nothing.

**n8n is the orchestrator.** GitHub cannot call a laptop, so four workflows
poll every minute: *Refine* (the AI step), *Start a task* (oldest Approved →
Building, one at a time), *Track PRs* (open PR → Your QA, merged → Done) and
*Collect results* (runner result → PR, question or Stuck). Each workflow reads
the whole board with one GraphQL query, one *Decide* Code node holds all the
rules, and plain HTTP nodes carry them out. The rules are in one readable place,
and the n8n canvas still shows every side effect.

**The runner** (`runner/runner.py`, Python standard library) does what n8n
cannot: it checks out `issue-N` in its own clone, starts the agent with the
specification, enforces a 30-minute limit, commits and pushes, and reports
done / question / stuck. It answers n8n at once and works in a background thread;
n8n polls for results.

**Agent and model.** The coding agent is Claude Code in headless mode
(`claude -p`), which ran Claude Sonnet 5.5 in every run. I chose it because it
already has file editing, tests and a permission system, so I build the system
around an agent instead of an agent. Across 17 runs it averaged about 29 seconds
and 13 turns per run. Claude Code reports an API-equivalent cost of $2.12 in
total, about $0.12 per run; on my subscription there was no per-run bill, but
the number shows the price at API rates. The AI step uses **qwen3:8b** locally
through Ollama: free, private and fast enough (about 15 s per refinement once
loaded, about 90 s cold), but weak at following detailed feedback (section 5).
Using a small local model for the cheap, frequent step and a strong model only
for the actual coding keeps the cost low.

## 2. Specification template and AI step

Every task the agent gets has the same sections (`factory/spec-template.md`):
**Task, Why, In scope / Out of scope, Constraints, Depends on, Acceptance
criteria (AC1…), How to test, Open questions**, plus **Advice** (size S/M/L,
risks, ready / needs answers / split) that is shown to me but not sent to the
agent. *Why* lets the agent make small choices in the right direction;
*Out of scope* and *Constraints* (which folders, no new dependencies) keep the
diff reviewable; numbered, checkable criteria are what I test in QA and what the
agent writes tests for; *Open questions* make the AI ask before code exists.

The prompt (`factory/prompts/refine.md`) gives qwen the repository layout and
nine rules. The design follows one principle: **the prompt asks, the schema
enforces, the code checks.** n8n calls Ollama with a JSON schema
(`format`), so the answer always parses; `maxItems: 8` enforces the criteria
limit that the model ignored as plain text; n8n removes duplicate criteria and
warns in the comment when the cap is hit. Early tests showed qwen inventing
wrong exact values (a wrong square in a chess rule), so rule 3 forbids invented
values and asks for rules or properties instead.

Example: the idea *"Score a guess against the answer: correct, present or
absent. Repeated letters must be handled properly."* (#3) became six criteria,
including *"AC5: The scoring logic correctly handles cases where the answer
contains multiple instances of a letter"*, with size M, a risk note on repeated
letters, and "ready". The agent built a two-pass scorer with tests for exactly
those cases.

## 3. Implementation overview

- `n8n/workflows/01-04*.json`: the four workflows, imported with
  `scripts/n8n-import.sh`. A changed workflow is reviewed as JSON and imported by
  hand; that import is part of my quality check.
- `runner/runner.py`: HTTP API (`/health`, `POST /tasks` → 202 or 409 when busy,
  `GET /results`, `POST /results/N/ack`), bearer token, 127.0.0.1 only.
- **Advanced core 1, the runner does not trust "done":** after a DONE it checks
  that the branch has a change, runs the test suite itself, and flags a PR that
  changes or deletes existing tests or `.github/` with the label **Flagged**. A
  missing change or failing tests turn DONE into Stuck. The test result and the
  changed files go into the PR body.
- **Basic A and B:** `FACTORY_MODE=A` makes Start post "start the agent" and
  `python runner/runner.py manual N` runs it by hand; B is the HTTP runner. I ran
  everything in B.
- **Extensions built by the factory itself:** `scripts/metrics.py` (#23) prints
  cost, turns, duration, status and denied commands per run and the first-run
  success rate; #24 adds the denied commands to the runner's result.

## 4. Evaluation

I ran **16 tasks** (#1, #3–#12, #20–#24) with 17 agent runs: 14 game features
and 2 factory features. The full log with every intervention is `docs/evaluation-log.md`.
From task #4 on, on my instruction, Claude acted as the human (review, comments,
approval, browser QA with Playwright, merge) so the task list could be finished
in one session; the log marks this.

| Measure | Result |
|---|---|
| Tasks merged | 16 of 16 |
| Done on the agent's first run | 15 of 16 (94 %); the other one asked a question first |
| Agent questions | 1 (#5) |
| Stuck | 0 |
| Refine rounds per task | 1–4, average about 2 |
| Tasks whose spec needed my comment | 11 of 16 |
| Agent time per run | 12–63 s, cost $0.06–0.21 |

**Where it worked.** Once a specification was right, the agent was reliable:
every run except one ended DONE with passing tests, and browser QA found no
broken feature. It also behaved well at the edges: it said honestly when it had
not opened the page, when it put tests outside the allowed folders, and when it
could not run Python.

**Where it stopped.** The one question was a good one (#5): the keyboard needed
colours, but no earlier task had added a secret word or board colours. The
dependency order in my idea list had a gap, and the agent caught it instead of
guessing. It also proposed Wordle's exact colours; I answered with the game's
own palette.

**Where I had to step in: mostly the AI step.**
- qwen returned version 2 of #4 *unchanged*, ignoring my comment. Cause: the
  prompt only said to use *answers to its questions*, and my comment was buried
  in a "discussion" block. Fix: feedback is binding (rule 8), and n8n now puts
  "Human feedback" last, where a small model follows it best. Version 3 of #6
  then applied two comments correctly.
- qwen could not state the hard-mode rule (#9) in four rounds. It kept "only
  confirmed letters may be used" and once wrote the same two criteria three
  times; my duplicate filter missed this because qwen numbers its own criteria
  ("AC1:", "AC3:"). I fixed the filter, approved the best version and posted the
  rule as a note, which Start passes to the agent as feedback. The agent built it
  correctly from my example.
- qwen changes scope and criteria when asked, but almost never *Constraints*
  (#20, #23, #24 kept the wrong folders). The same "approve plus note" step
  handled it.
- Unless told otherwise, qwen copied the famous game ("WORDLE 3/6", green and
  yellow). The game got its own name and palette.

**Factory bugs found by running tasks.** The Collect workflow used a filter
operator n8n does not have, so every result was dropped (#1). Two state labels
at once could block Start (#1), so Approved now wins. The runner read `.env`
values with their inline comments, which would have broken the token. And the
agent's `cd wordgame && npm test` was denied by the allow-list in every one of
the first 8 runs, because a compound command does not match `Bash(npm test:*)`;
the runner's own test run hid this. After naming one allowed command in the
agent instructions, denials dropped to 0 in all later runs.

**QA mattered.** Two problems were only visible in the browser or in the data:
the daily game restarted on reload, so the daily word could be replayed to pad
the statistics (it became task #20), and the agent's summary for #10 claimed 22
Danish words with æ/ø/å when the list has about 70.

## 5. Permissions and safety

- **Only I approve.** n8n never sets Approved, except to resume a task after I
  answered the agent's question. Only issues by the owner account enter.
- **Allow-list.** The agent runs with `--permission-mode dontAsk` and may only
  read and edit files, run `npm test` / `node`, and run read-only git. It is
  denied commit, push, checkout, reset, `gh`, `curl`, `wget`, `npm install`,
  WebFetch and WebSearch.
- **Only the runner pushes, and only to `issue-N`.** Nothing reaches `main`
  without a merge.
- **Don't trust "done"** (verify, tests, Flagged) and a **30-minute kill** of the
  agent's whole process tree.
- n8n and the runner listen on 127.0.0.1; the runner needs a bearer token; the
  GitHub token is fine-grained to this repository.

**Known gaps.** The agent still runs on my machine, as me. `Bash(node:*)` lets it
run any Node script, which could reach the network or files outside the clone,
so the curl/WebFetch ban is weaker than it looks. Moving the clone outside my
study folder stopped it from reading ancestor `CLAUDE.md` files, but my global
`~/.claude/CLAUDE.md` still loaded even with a separate config directory and
home. The advanced step that closes these gaps, the agent in a container on a
closed Docker network with only the runner holding the GitHub token, is not
built.

## 6. Reflection and future work

The bottleneck was never the coding agent; it was the specification. A strong
agent with a precise task finished in under a minute, while a small local model
needed up to four rounds to state one rule. If I built it again I would keep
qwen for the template work but give the human an "edit spec" path from the
start (the note-after-approval step I ended up using), and check constraints in
code instead of trusting the model. The second lesson is that every layer needs
its own check: the runner's test run caught what the agent could not run, my
browser QA caught what the tests did not cover, and the agent's own question
caught a gap in my plan.

Future work: the container sandbox; showing denied commands in the PR (the n8n
part of #24); Python on the allow-list so factory tasks can run their own tests;
an AI review of each PR by a different model; and a review of the Danish word
list by a native speaker.
