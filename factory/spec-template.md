# Specification template

Every task the coding agent gets follows this template. The AI step in n8n
(`factory/prompts/refine.md`) rewrites a rough Ideas issue into it, and the
runner hands it to the agent unchanged. Same information, same order, every time.

| Section | What goes in it | Why it is there |
|---|---|---|
| **Task** | One or two sentences: what to build or change. | The agent needs a goal it can restate. |
| **Why** | The user value or the reason. | Lets the agent make small choices the spec did not foresee, in the right direction. |
| **In scope / Out of scope** | Bullet lists. | Stops the agent from "helpfully" doing extra work that then needs review. |
| **Constraints** | Folder it may touch, language, no new dependencies, style. | Keeps every change reviewable and inside `wordgame/` (or `runner/`, `n8n/` for factory tasks). |
| **Depends on** | Issue numbers that must be Done first, or "none". | Game tasks have an order (the keyboard colours need the scoring rules). |
| **Acceptance criteria** | Numbered `AC1`, `AC2`, ... Each one checkable: a test can pass or fail on it. | This is what I check in Your QA, and what the AI review compares against. |
| **How to test** | The command (`cd wordgame && npm test`) and what to try by hand. | The agent must run it; I repeat it before merging. |
| **Open questions** | Questions for me. Empty when the task is ready. | The AI asks instead of guessing, before any code is written. |

The AI step also gives **advice** that is *not* part of the spec: a size
estimate (S/M/L), risks, and a recommendation (`ready`, `needs answers`,
`split it`). It never approves. Only I set the label **Approved**.

## Rendered example

```markdown
### Task
Score a guess against the answer: mark each letter correct, present or absent.

### Why
Every other part of the game (board colours, keyboard, hard mode, hints) uses this rule.

### In scope
- A pure function `scoreGuess(guess, answer)` in `wordgame/src/score.js`
- Tests for it in `wordgame/test/score.test.js`

### Out of scope
- Drawing the colours on the board (#1) and the keyboard (#4)

### Constraints
- Only files in `wordgame/`. Plain JavaScript (ES modules), no dependencies.
- No DOM code in `src/`, so it can be tested in Node.

### Depends on
none

### Acceptance criteria
- AC1: A guess equal to the answer is marked correct in all 5 positions.
- AC2: A letter in the answer but in another position is marked present.
- AC3: A letter that appears once in the answer is marked correct or present at most once, even if the guess contains it twice.
- AC4: When a repeated guess letter is both in the right spot and elsewhere, the right spot wins.
- AC5: Upper and lower case are treated the same.

### How to test
`cd wordgame && npm test` (all ACs).

### Open questions
- (none)
```
