# Software factory: report

*AI-agenter og automatisering, EK, fall 2026. Magnus Faber*
Repository: https://github.com/Phaberen/software-factory (public)

## 1. Architecture, agent and model

The factory turns a short idea in a GitHub issue into a pull request (PR) that I
review. It builds a word-guessing game, *Ordjagt*, in `wordgame/`.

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

| Part | Job |
|---|---|
| GitHub | Holds all the state: label = state, comments = spec and questions, PR = result |
| n8n | Reads the board every minute and moves each task to its next state |
| Runner | Checks out `issue-N`, starts the agent, checks the work, pushes |
| Claude Code | Builds the task and ends with `DONE`, `QUESTION` or `STUCK` |
| qwen3:8b | Writes the specification from my idea |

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

**Choice of models**

| | Claude Code (Sonnet 5.5) | qwen3:8b (Ollama) |
|---|---|---|
| Why | Has file editing, tests and permissions. I build around an agent, not a new agent | Free, private, runs on my laptop |
| Speed | 26 s and 13 turns per run on average | About 15 s per spec (90 s cold) |
| Cost | $4.82 for 39 runs at API prices (my subscription paid) | $0 |
| Limits | Cannot see the page in a browser. Its token expires | Weak at following feedback (section 4) |

## 2. Specification template and AI step

**Template** (`factory/spec-template.md`):

| Section | Why it is there |
|---|---|
| Task, Why | *Why* helps the agent to make small choices correctly |
| In scope, Out of scope | Stops extra work that I must review |
| Constraints | Folders that the agent may change, no new dependencies. Keeps the diff small |
| Depends on | The order of the tasks |
| Acceptance criteria (AC1...) | Each one can pass or fail. The agent tests them, I check them in QA |
| How to test, Open questions | The AI asks before code exists |
| Advice (size, risks, ready?) | Only I see it. The AI advises, it never approves |

**Prompt** (`factory/prompts/refine.md`). The prompt gives the repository layout
and nine rules. In short:

1. Keep the human's intent. If the idea is too big, recommend `split`.
2. Each criterion must be checkable by a test or one manual step.
3. Do not invent exact values. Describe the rule instead.
4. Write 3 to 8 criteria. Never repeat one.
5. Prefer criteria on pure functions in `wordgame/src/`.
6. Constraints always name the folder and "no new dependencies".
7. If something important is unclear, ask (at most 3 questions).
8. The human's feedback is binding. Never return the previous version unchanged.
9. `depends_on` lists only issue numbers that the human gave.

**Design principle: the prompt asks, the schema enforces, the code checks.**

| Problem with qwen | Fix |
|---|---|
| Answer did not always parse | n8n sends a JSON schema |
| Ignored "at most 8 criteria" | `maxItems: 8` in the schema |
| Repeated criteria | n8n removes duplicates |
| Invented wrong exact values | Rule 3 |
| Ignored my comments | Rule 8, and n8n puts my feedback last in the message |

**Example output** (#3, shortened). My idea: *"Score a guess against the
answer: correct, present or absent. Repeated letters must be handled properly."*

```text
Task: Implement colour rules for scoring guesses against the answer
Constraints: Implement in wordgame/src/. No new dependencies
AC1: A letter that is in the correct spot is marked with the correct colour
AC4: Repeated letters in the guess are marked correctly based on their
     occurrence in the answer
AC5: The scoring logic correctly handles cases where the answer contains
     multiple instances of a letter
Advice: size M, risk: repeated letters, ready
```

The agent built a two-pass scorer, with tests for these cases.

## 3. Implementation

| Level | Status |
|---|---|
| Basic A (I start the agent by hand) | Done: `FACTORY_MODE=A` and `runner.py manual N` |
| Basic B (HTTP runner) | Done. All 38 tasks ran in mode B |
| Advanced 1: do not trust "done" | Done |
| Advanced 2: agent in a container | Not built |
| Extensions | Metrics (#23), denied commands in the PR (#24, #53), Python tests (#54). The factory built all of them |

**n8n features that I use:** schedule triggers, a GitHub credential, GraphQL and
REST calls, one *Decide* Code node per workflow for all the rules, the Ollama
call with a JSON schema, and `onError` so that a stopped runner does not break
the workflow. I review each changed workflow as JSON and import it by hand.

**Runner:** a bearer token, only on 127.0.0.1. `POST /tasks` answers 202 at once
(409 when busy), and n8n gets the result later with `GET /results`.

**Do not trust "done"**, after the agent says DONE:

- No change on the branch: DONE becomes Stuck.
- The runner runs the tests itself. A failure: DONE becomes Stuck.
- The agent changed existing tests or `.github/`: the PR gets the label
  **Flagged**.
- The real test result goes into the PR.

## 4. Evaluation

I ran **38 tasks** (34 game, 4 factory) with 39 agent runs, in two rounds.
`docs/evaluation-log.md` has a row for each task, and `scripts/metrics.py` gives
the numbers. I did #1 and #3. From #4, on my instruction, Claude did my part:
review, comments, approval, browser QA with Playwright, and merge.

| Measure | Result |
|---|---|
| Tasks merged | 38 of 38 |
| Done on the first run | 37 of 38 (97 %) |
| Questions from the agent | 1 (#5) |
| Stuck | 0 |
| Specs that needed a new version | 14 of 38 |
| Time and cost per run | 7-63 s, $0.05-0.21 |

**Where it worked**

- With a correct spec, all runs but one ended DONE with passing tests.
- The agent told the truth about its limits: no browser, no Python.
- In #70 it changed my colour, because the contrast was too low. It was correct.

**Where it stopped**

- One question (#5): the keyboard needed colours, but no earlier task had added
  them. My task order had a gap, and the agent asked instead of guessing.

**Where I stepped in: mostly in the AI step**

- qwen returned #4 version 2 unchanged. Rule 8 fixed this.
- qwen could not write the Hard Mode rule in 4 rounds (#9). I approved the best
  version and posted the rule as a note. n8n gives the note to the agent.
- qwen usually kept wrong *Constraints*. It changed them when my comment started
  with "Change the constraint:" (#40, #41).
- The limit of 8 criteria made qwen drop words from a list (#42).
- The agent has no internet. I added a list of 15,921 English words myself.

**What the real tasks found**

| Found | Example |
|---|---|
| Factory bugs | Collect dropped every result (#1). The allow-list blocked the agent's test command in the first 8 runs |
| Game bugs, by my browser QA | Daily word could be replayed (#20). No message for a refused word (#55). Keyboard too wide for a phone (#39) |
| False alarms | Flagged on #46, #47, #66: only imports changed. The label warns, I decide |

**Not tested:** Stuck, the 30-minute limit and "send back" never ran on a real
task. #53 and #54 need a runner restart before a task uses them.

## 5. Permissions and safety

| The agent may | The agent may not |
|---|---|
| Read and edit files in its clone | Commit, push, check out, reset |
| Run `npm test` and `node` | Use `gh`, `curl`, `wget`, `npm install` |
| Run read-only git commands | Use WebFetch or WebSearch |

- **Only I approve.** n8n sets Approved only after I answer a question from the
  agent. Only issues from my account enter.
- **Only the runner pushes**, and only to `issue-N`. Nothing reaches `main`
  without my merge.
- **Do not trust "done"** (section 3), and a 30-minute stop of the agent's
  whole process tree.
- n8n and the runner listen only on 127.0.0.1. The GitHub token works only on
  this repository.

**Known gaps**

- The agent runs on my machine, as my user.
- `Bash(node:*)` lets it run any Node script, also one that uses the network.
- The runner runs the agent's tests outside the allow-list. A test file can do
  what the agent may not do.
- My global `~/.claude/CLAUDE.md` loads for the agent.
- Advanced 2 (a container on a closed network) closes these gaps. I did not
  build it.

## 6. Reflection and future work

- **The bottleneck was the spec, not the agent.** With a precise task, the agent
  finished in less than one minute. qwen needed up to 4 rounds for one rule.
- **Each layer needs its own check.** The runner's tests found what the agent
  could not run. My browser QA found what the tests missed. The agent's question
  found a gap in my plan.
- **The approval gate cannot see who approves.** In the evaluation, an agent
  approved with my account. A real factory needs a separate account for each
  person and each bot.
- **Next time:** an "edit the spec" step from the start, and a code check of the
  constraints.

**Future work:** the container sandbox, Python on the agent's allow-list, an AI
review of each PR by a second model, and a native speaker's review of the Danish
word list.
