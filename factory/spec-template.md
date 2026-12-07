# Specification template

Every task the coding agent gets follows this template. The AI step in n8n
(`factory/prompts/refine.md`) rewrites a rough Ideas issue into it, and the
runner hands it to the agent unchanged. Same information, same order, every time.

| Section | What goes in it | Why it is there |
|---|---|---|
| **Task** | One or two sentences: what to build or change. | The agent needs a goal it can restate. |
| **Why** | The user value or the reason. | Lets the agent make small choices the spec did not foresee, in the right direction. |
| **In scope / Out of scope** | Bullet lists. | Stops the agent from "helpfully" doing extra work that then needs review. |
| **Constraints** | Folder it may touch, language, no new dependencies, style. | Keeps every change reviewable and inside `chess/` (or `runner/`, `n8n/` for factory tasks). |
| **Depends on** | Issue numbers that must be Done first, or "none". | Chess tasks have an order (opponents need the rules). |
| **Acceptance criteria** | Numbered `AC1`, `AC2`, ... Each one checkable: a test can pass or fail on it. | This is what I check in Your QA, and what the AI review compares against. |
| **How to test** | The command (`cd chess && npm test`) and what to try by hand. | The agent must run it; I repeat it before merging. |
| **Open questions** | Questions for me. Empty when the task is ready. | The AI asks instead of guessing, before any code is written. |

The AI step also gives **advice** that is *not* part of the spec: a size
estimate (S/M/L), risks, and a recommendation (`ready`, `needs answers`,
`split it`). It never approves. Only I set the label **Approved**.

## Rendered example

```markdown
### Task
Show a chessboard with all pieces in their start positions, for two players on one machine.

### Why
Everything else in the chess game builds on a board that can be drawn and clicked.

### In scope
- 8x8 board in `chess/index.html`, pieces as Unicode symbols
- Click a piece, click a square: the piece moves (no rule checks yet)

### Out of scope
- Move legality, check, castling (issue #4, #5)

### Constraints
- Only files in `chess/`. Plain HTML/CSS/JS (ES modules), no dependencies.
- Board state in a module `chess/src/board.js` that has no DOM code, so it can be tested in Node.

### Depends on
none

### Acceptance criteria
- AC1: `createBoard()` returns the standard start position (32 pieces on the right squares).
- AC2: `movePiece(board, "e2", "e4")` returns a new board with the pawn on e4 and e2 empty.
- AC3: Opening `chess/index.html` shows the board with white at the bottom.

### How to test
`cd chess && npm test` (AC1, AC2). Open `chess/index.html` in a browser (AC3).

### Open questions
- (none)
```
