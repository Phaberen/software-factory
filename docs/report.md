# Software factory: report

*AI-agenter og automatisering, EK, fall 2026. [Name]*
Repository: https://github.com/Phaberen/software-factory (public)

## 1. Architecture, agent and model

The factory turns a short idea in a GitHub issue into a pull request that I
review. A local AI step writes the specification, and I approve it. A coding
agent builds the task on its own branch. I test the result and merge it. The
factory builds a word-guessing game, *Ordjagt*, in `wordgame/`.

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

- **GitHub** holds all the state. The label is the state, the comments hold the
  specification and the questions, and the pull request is the result. A
  restart of n8n loses nothing.
- **n8n** is the orchestrator. GitHub cannot call my laptop, so four workflows
  read the board every minute: *Refine*, *Start a task*, *Track PRs* and
  *Collect results*. In each workflow, one *Decide* Code node holds the rules,
  and plain HTTP nodes do the actions.
- **The runner** (`runner/runner.py`, Python standard library) does what n8n
  cannot do. It checks out `issue-N`, starts the agent and checks the work. Then
  it commits and pushes. It stops the agent after 30 minutes.
- **The coding agent** is Claude Code in headless mode (`claude -p`). It ends
  each run with `STATUS: DONE`, `QUESTION` or `STUCK`.

Bot comments have a hidden marker (`<!-- factory -->`). The factory and I use
the same GitHub account, so n8n uses the marker to find its own comments.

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
  Building --> YourQA: PR opened
  YourQA --> Approved: I send it back
  YourQA --> Done: I merge or close
  Done --> [*]
```

**Why these models.** Claude Code already has file editing, tests and a
permission system. So I built a system around an agent, not a new agent. All
runs used Claude Sonnet 5.5. A run took 26 seconds and 13 turns on average. The
total price was $4.82 at API prices, approximately $0.12 per run. My
subscription paid, so this number is a price, not a bill. The agent cannot see
the page in a browser, and its sign-in token expires. The AI step uses
**qwen3:8b** in Ollama. It is free and private, and it needs approximately 15 s
for each specification. It is also the weakest part of the factory (section 4).

## 2. Specification template and AI step

**The template** (`factory/spec-template.md`) has the same sections for each
task:

- **Task** and **Why**. *Why* helps the agent to make small choices correctly.
- **In scope / Out of scope**. This stops extra work that I must review.
- **Constraints**: the folders that the agent may change, and no new
  dependencies. This keeps the diff small.
- **Depends on**: the order of the tasks.
- **Acceptance criteria** (AC1, AC2 ...). Each criterion can pass or fail. The
  agent writes tests for them, and I check them in QA.
- **How to test** and **Open questions**. The AI asks before code exists.
- **Advice** (size, risks, ready or not). Only I see it. The AI advises, but it
  never approves.

**The prompt** (`factory/prompts/refine.md`) gives qwen the repository layout
and nine rules. One principle controls the design: **the prompt asks, the
schema enforces, the code checks.**

- n8n sends a JSON schema with the request, so the answer always parses.
- qwen ignored "at most 8 criteria" as text, so the schema has `maxItems: 8`.
- qwen repeated criteria, so n8n removes duplicates.
- qwen invented wrong exact values, so rule 3 forbids them.
- qwen ignored my comments, so rule 8 makes my feedback binding. n8n puts the
  feedback last in the message, because a small model follows the last part
  best.

**Example.** The idea for #3 was: *"Score a guess against the answer: correct,
present or absent. Repeated letters must be handled properly."* qwen returned
six criteria, for example *"AC5: The scoring logic correctly handles cases where
the answer contains multiple instances of a letter"*. It also gave size M and a
risk note on repeated letters. The agent built a two-pass scorer with tests for
these cases.

## 3. Implementation

- **Workflows**: `n8n/workflows/01-04*.json`. I review a changed workflow as
  JSON and import it by hand. That import is part of my QA.
- **Runner API**: `/health`, `POST /tasks` (202, or 409 when busy),
  `GET /results` and `POST /results/N/ack`. It needs a bearer token and listens
  only on 127.0.0.1.
- **Basic A and B**: in mode A, n8n posts "start the agent", and I run
  `python runner/runner.py manual N`. Mode B is the HTTP runner. All tasks ran
  in mode B.
- **Advanced part 1, do not trust "done"**: after DONE, the runner makes sure
  that the branch has a change, and it runs the tests itself. If there is no
  change or a test fails, DONE becomes Stuck. If the agent changed existing
  tests or `.github/`, the PR gets the label **Flagged**. The real test result
  goes into the PR.
- **Extensions that the factory built for itself**: `scripts/metrics.py` (#23)
  shows the cost, turns, time and denied commands of each run. #24 and #53 show
  the denied commands in the PR. #54 makes the runner also run Python tests.

## 4. Evaluation

I ran **38 tasks** with 39 agent runs, in two rounds: 34 game tasks and 4
factory tasks. `docs/evaluation-log.md` has a row for each task, and the numbers
come from `scripts/metrics.py`. I did #1 and #3 myself. From #4, on my
instruction, Claude did my part: review, comments, approval, browser QA with
Playwright, and merge. It used my GitHub account, so GitHub shows my name. The
log shows which tasks this was.

| Measure | Result |
|---|---|
| Tasks merged | 38 of 38 |
| Done on the agent's first run | 37 of 38 (97 %) |
| Questions from the agent | 1 (#5) |
| Stuck | 0 |
| Specifications that needed a new version | 14 of 38 |
| Time and cost per run | 7-63 s, $0.05-0.21 |

**Where it worked.** When the specification was correct, the agent was
reliable. All runs but one ended DONE with passing tests. The agent also told
the truth about its limits: it said when it did not open the page and when it
could not run Python. In #70, it changed my proposed colour, because the
contrast was too low. I checked its numbers, and it was correct.

**Where it stopped.** The one question (#5) was a good question. The keyboard
needed colours, but no earlier task had added them. My task order had a gap,
and the agent asked instead of guessing.

**Where I stepped in: mostly in the AI step.**

- qwen returned #4 version 2 *unchanged*. After rule 8, it applied my comments.
- qwen could not write the Hard Mode rule (#9) in four rounds. I approved the
  best version and posted the rule as a note. n8n gives this note to the agent,
  and the agent built the rule correctly.
- qwen usually did not change *Constraints* (#20, #23, #24). It did change them
  when my comment started with "Change the constraint:" (#40, #41).
- The limit of 8 criteria made qwen drop words from a list (#42).
- The agent has no internet, so I added a list of 15,921 English words myself.
  The factory then used it (#36).

**What the real tasks found.**

- Factory bugs: the Collect workflow dropped every result, and two state
  labels blocked Start (#1). The allow-list blocked `cd wordgame && npm test` in
  the first 8 runs. After the agent instructions named one allowed command, the
  blocked commands stopped.
- Game bugs from my browser QA: the daily word could be replayed (#20), a
  refused guess showed no message (#55), and the keyboard did not fit a phone
  (#39, #57).
- **Flagged** marked #46, #47 and #66, but the agent had only changed imports in
  the tests. The label warns, and I decide.

**Not tested.** No task failed, and I sent no PR back. So the Stuck path, the
30-minute limit and the send-back path did not run on a real task. #53 and #54
need a runner restart, so no real task has used them yet.

## 5. Permissions and safety

The agent runs with `--permission-mode dontAsk` and an allow-list. It may read
and edit files, run `npm test` and `node`, and run read-only git commands. It
may not commit, push, check out, reset, or use `gh`, `curl`, `wget`,
`npm install`, WebFetch or WebSearch.

- **Only I approve.** n8n sets Approved only to continue a task after I answer
  the agent's question. Only issues from my account go into the factory. The
  factory cannot know if a person or an agent uses my account (section 4).
- **Only the runner pushes**, and only to `issue-N`. Nothing goes to `main`
  without my merge.
- **Do not trust "done"**: the change check, the tests, Flagged, and the
  30-minute stop of the agent's whole process tree.
- n8n and the runner listen only on 127.0.0.1. The GitHub token works only on
  this repository.

**Known gaps.** The agent runs on my machine, as my user. `Bash(node:*)` lets it
run any Node script, which can use the network. The runner runs the tests that
the agent wrote, outside the allow-list, so a test file can do what the agent
may not do. My global `~/.claude/CLAUDE.md` also loads for the agent. Advanced
part 2 closes these gaps: the agent in a container on a closed Docker network.
I did not build it.

## 6. Reflection and future work

The bottleneck was the specification, not the coding agent. With a precise
task, the agent finished in less than one minute. The small local model needed
up to four rounds to write one rule. If I built the factory again, I would add
an "edit the specification" step from the start, and check the constraints in
code. A stronger model for the AI step would cost little, but then the task text
leaves my machine.

Each layer also needs its own check. The runner's tests found what the agent
could not run. My browser QA found what the tests did not cover. The agent's
question found a gap in my plan.

**Future work:** the container sandbox, Python on the agent's allow-list, an AI
review of each PR by a different model, and a review of the Danish word list by
a native speaker.
