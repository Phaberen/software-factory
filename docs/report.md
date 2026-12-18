# Software factory: report

*AI-agenter og automatisering, EK, fall 2026. [Name]*
Repository: https://github.com/Phaberen/software-factory (public)

## 1. Architecture, agent and model

The factory turns a short idea in a GitHub issue into a pull request that I
review. A local AI step writes the specification, I approve it, a coding agent
builds it on its own branch, and I test and merge the result. The factory builds
a word-guessing game, *Ordjagt*, in `wordgame/`.

```mermaid
flowchart LR
  ME(("Me"))
  GH[("GitHub<br/>issues, labels,<br/>comments, PRs")]
  N8N["n8n in Docker<br/>4 workflows"]
  OL["Ollama<br/>qwen3:8b"]
  R["Runner<br/>Python"]
  AG["Claude Code<br/>headless"]
  ME -- "ideas, comments,<br/>Approved, merge" --> GH
  GH <-- "read every minute,<br/>write labels, comments, PRs" --> N8N
  N8N -- "prompt + JSON schema" --> OL
  N8N <-- "HTTP + token" --> R
  R -- "claude -p on branch issue-N" --> AG
  R -- "push issue-N" --> GH
```

The four parts each have one job:

- **GitHub** holds all the state. The issue is the task, the label is the state,
  the comments are the specification and the questions, and the pull request is
  the result. Nothing lives only in n8n, so a restart loses nothing.
- **n8n** is the orchestrator. GitHub cannot call my laptop, so four workflows
  poll every minute: *Refine*, *Start a task*, *Track PRs* and *Collect results*.
  Each workflow reads the whole board with one GraphQL query. One *Decide* Code
  node holds the rules, and plain HTTP nodes carry them out. The rules are in one
  place, and the canvas still shows every action.
- **The runner** (`runner/runner.py`, Python standard library only) does what n8n
  cannot. It checks out `issue-N`, starts the agent, stops it after 30 minutes,
  checks the work, commits and pushes. It answers n8n at once and works in the
  background; n8n polls for the result.
- **The coding agent** is Claude Code in headless mode (`claude -p`). It ends
  every run with `STATUS: DONE`, `QUESTION` or `STUCK`.

Bot comments carry a hidden marker (`<!-- factory -->`). The factory and I use
the same GitHub account, so the marker is how n8n tells its own comments from
mine.

The states follow the brief. Only I set **Approved**.

```mermaid
stateDiagram-v2
  [*] --> Ideas
  Ideas --> Refining: n8n
  Refining --> ReadyForApproval: qwen writes the spec
  ReadyForApproval --> Refining: I comment
  ReadyForApproval --> Approved: I approve
  Approved --> Building: n8n, one at a time
  Building --> WaitingForYou: agent asks
  WaitingForYou --> Approved: I answer
  Building --> Stuck: fail or 30 min
  Stuck --> Approved: I retry
  Stuck --> Done: I close
  Building --> YourQA: PR opened
  YourQA --> Approved: I send it back
  YourQA --> Done: I merge or close
  Done --> [*]
```

**Why these models.** Claude Code already has file editing, tests and a
permission system, so I build the system around an agent instead of building an
agent. It ran Claude Sonnet 5.5 in every run: on average 26 seconds and 13 turns
per run, and $4.82 in total at API prices (about $0.12 per run). I paid through
my subscription, so the number shows the price, not a bill. The agent has
limits too: it cannot see the page in a browser, the allow-list blocked its
compound shell commands, and the sign-in token expires. The AI step uses
**qwen3:8b** in Ollama: free, private, and about 15 s per refinement (90 s when
the model is cold). It is also the weakest part of the factory (section 4).

## 2. Specification template and AI step

**The template** (`factory/spec-template.md`). Every task has the same sections,
in the same order:

- **Task** and **Why**: the goal, and the reason. *Why* lets the agent make small
  choices in the right direction.
- **In scope / Out of scope**: stops the agent from doing extra work that I then
  must review.
- **Constraints**: which folder it may change, and no new dependencies. This keeps
  the diff small.
- **Depends on**: game tasks have an order (the keyboard needs the colour rules).
- **Acceptance criteria** (AC1, AC2, ...): each one can pass or fail. The agent
  writes tests for them, and I check them in QA.
- **How to test** and **Open questions**: the AI asks before any code exists.
- **Advice** (size S/M/L, risks, ready / needs answers / split): shown to me,
  not sent to the agent. The AI advises; it never approves.

**The prompt** (`factory/prompts/refine.md`) gives qwen the repository layout
and nine rules. The design follows one idea: **the prompt asks, the schema
enforces, the code checks.**

- n8n sends a JSON schema with the request, so the answer always parses.
- qwen ignored "at most 8 criteria" as text, so the schema has `maxItems: 8`.
- qwen repeated criteria, so n8n removes duplicates.
- qwen invented wrong exact values in early tests, so rule 3 forbids them.
- qwen ignored my comments, so rule 8 makes feedback binding, and n8n puts it
  last in the message, where a small model follows it best.

**Example.** The idea for #3 was: *"Score a guess against the answer: correct,
present or absent. Repeated letters must be handled properly."* qwen returned
six criteria, including *"AC5: The scoring logic correctly handles cases where
the answer contains multiple instances of a letter"*, with size M, a risk note
on repeated letters, and "ready". The agent built a two-pass scorer with tests
for exactly those cases.

## 3. Implementation

- **Workflows**: `n8n/workflows/01-04*.json`, imported with
  `scripts/n8n-import.sh`. A changed workflow is reviewed as JSON and imported
  by hand. That import is part of my QA.
- **Runner API**: `/health`, `POST /tasks` (202, or 409 when busy),
  `GET /results`, `POST /results/N/ack`. It needs a bearer token and listens
  only on 127.0.0.1.
- **Basic A and B**: `FACTORY_MODE=A` makes n8n post "start the agent", and
  `python runner/runner.py manual N` runs it by hand. B is the HTTP runner. All
  tasks ran in B.
- **Advanced 1, don't trust "done"**: after DONE, the runner checks that the
  branch has a change and runs the tests itself. No change or failing tests
  turn DONE into Stuck. A PR that changes existing tests or `.github/` gets the
  label **Flagged**. The real test result goes into the PR.
- **Extensions built by the factory itself**: `scripts/metrics.py` (#23) prints
  cost, turns, time, status and denied commands per run. #24 and #53 show the
  agent's denied commands in the PR. #54 makes the runner also run Python tests.

```mermaid
sequenceDiagram
  participant N as n8n
  participant R as Runner
  participant A as Claude Code
  participant G as GitHub
  N->>R: POST /tasks (issue N + spec)
  R-->>N: 202 accepted
  R->>A: claude -p on branch issue-N
  A-->>R: STATUS: DONE
  R->>R: change on branch? tests pass? tests or .github changed?
  R->>G: push issue-N
  N->>R: GET /results
  N->>G: open PR with test result (+ Flagged), label Your QA
```

## 4. Evaluation

I ran **38 tasks** with 39 agent runs, in two rounds: 34 game features and 4
factory features (#23, #24, #53, #54). Every run is in `docs/evaluation-log.md`,
and the numbers come from `scripts/metrics.py`. I did #1 and #3 myself. From #4
on, on my instruction, Claude acted as me (review, comments, approval, browser
QA with Playwright and merge), so the task list could be finished in one day.
It used my GitHub account, so GitHub shows my name; the log marks which tasks
this was.

| Measure | Result |
|---|---|
| Tasks merged | 38 of 38 |
| Done on the agent's first run | 37 of 38 (97 %) |
| Questions from the agent | 1 (#5) |
| Stuck | 0 |
| Refine rounds per task | 1-4 |
| Specs that needed a new version | 14 of 38 |
| Agent time and cost per run | 7-63 s, $0.05-0.21 |

**Where it worked.** When the specification was right, the agent was reliable.
Every run but one ended DONE with passing tests. The agent was also honest: it
said when it had not opened the page, when it put tests outside the allowed
folders, and when it could not run Python. In #70 it corrected my proposed
colour, because the contrast numbers were too low.

**Where it stopped.** The one question (#5) was a good one. The keyboard needed
colours, but no earlier task had added a secret word or board colours. My idea
order had a gap, and the agent asked instead of guessing.

**Where I stepped in: mostly the AI step.**

- qwen returned #4 version 2 *unchanged* and ignored my comment. After rule 8,
  version 3 of #6 applied two comments correctly.
- qwen could not state the hard-mode rule (#9) in four rounds. I approved the
  best version and posted the rule as a note, which n8n passes to the agent.
  The agent built it correctly.
- qwen ignored most requests to change *Constraints* (#20, #23, #24). The
  "approve plus note" step fixed it. In round 2 it worked when the comment
  started with "Change the constraint:" (#40, #41).
- The 8-criteria cap made qwen drop words from the list in #42.
- The agent has no internet, so it could not get a large word list. I added the
  15,921-word English guess list myself (PR #35), and the factory then wired it
  in (#36).
- qwen copied the famous game ("WORDLE 3/6", green and yellow) unless told not
  to. The game got its own name and colours.

**Factory bugs found by real tasks.**

- The Collect workflow dropped every result (an unknown filter operator), and
  two state labels at once blocked Start. Both were found in #1.
- The allow-list denied `cd wordgame && npm test` in all of the first 8 runs.
  The runner's own test run hid this. After the agent instructions named one
  allowed test command, the next 14 runs had no denials. Later, 5 runs had a
  denied shell edit (for example `sed -i`), and the agent used its Edit tool
  instead.
- **Flagged** fired on #46, #47 and #66, where the agent only changed imports in
  the tests. The label warns; I decide.

**QA mattered.** Many problems showed only in the browser or the data:

- A reload restarted the daily game, so the daily word could be replayed (#20).
- The agent's summary for #10 said 22 Danish words have æ/ø/å, but about 70 do.
- A refused guess showed no message (#55), and the keyboard did not fit a phone
  screen (#39, #57).
- The share text said "hard" for games that were not in Hard Mode (#66).
- The browser kept old modules in its cache, so QA needs a hard reload.

**Not tested.** No task failed and no PR was sent back. The Stuck path, the
30-minute limit and the send-back path never ran on a real task. The denied
commands in the PR (#53) and the runner's Python tests (#54) need a runner
restart, so no real task has used them yet.

## 5. Permissions and safety

What the agent may do without me:

- Read and edit files in its own clone.
- Run `npm test`, `node` and read-only git commands.

What it may not do (`--permission-mode dontAsk` with an allow-list):

- Commit, push, check out, reset, or use `gh`.
- Use `curl`, `wget`, `npm install`, WebFetch or WebSearch.

The other controls:

- **Only I approve.** n8n sets Approved only to resume a task after I answer
  the agent's question. Only issues from my account enter the factory. The
  factory cannot tell if a person or another agent uses my account: in the
  evaluation, Claude approved on my instruction (section 4).
- **Only the runner pushes**, and only to `issue-N`. Nothing reaches `main`
  without my merge.
- **Don't trust "done"**: change check, tests, Flagged, and a 30-minute kill of
  the agent's whole process tree.
- n8n and the runner listen on 127.0.0.1. The GitHub token is fine-grained to
  this one repository.

**Known gaps.** The agent still runs on my machine, as me. `Bash(node:*)` lets it
run any Node script, which can reach the network, so the curl ban is weaker than
it looks. The runner runs the tests that the agent wrote (`npm test`, and since
#54 Python tests), on my machine and outside the allow-list, so a test file can
do what the agent itself may not. My global `~/.claude/CLAUDE.md` still loads for the agent, even with a
separate config folder. The fix is advanced part 2: the agent in a container on
a closed Docker network, with only the runner holding the token. I did not
build it.

## 6. Reflection and future work

The bottleneck was never the coding agent. It was the specification. A strong
agent with a precise task finished in under a minute, while a small local model
needed up to four rounds to state one rule. If I built it again, I would give
myself an "edit the spec" step from the start (the note I ended up using), and
check constraints in code instead of trusting the model. A stronger model for
the AI step is also worth testing. Its cost would be small next to the coding
cost, but the task text would then leave my machine.

The second lesson is that every layer needs its own check. The runner's tests
caught what the agent could not run, my browser QA caught what the tests did not
cover, and the agent's question caught a gap in my plan.

**Future work:**

- The container sandbox (advanced part 2).
- Python on the agent's allow-list. The runner runs Python tests (#54), but
  the agent cannot run them itself.
- An AI review of each PR by a different model.
- A review of the Danish word list by a native speaker.
