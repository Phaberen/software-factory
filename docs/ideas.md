# Ideas for the word game

Rough tasks for the factory, written the way they go into an issue with the
label **Ideas**. The AI step turns each one into a full specification.

Create them in this order and in one go, so the issue numbers match the `#`
references below (pull requests share the same number series, so an early PR
would shift them).

| # | Title | Rough description | Depends on |
|---|---|---|---|
| 1 | Game board | Show 6 rows of 5 letter boxes. Typing fills the current row, Backspace deletes, Enter submits the row. | none |
| 2 | Colour rules | Score a guess against the answer: each letter is correct (right spot), present (in the word, wrong spot) or absent. Repeated letters must be handled properly. | none |
| 3 | Word list | Only real 5-letter English words can be guessed. A word that is not in the list is rejected and does not use a try. | #2 |
| 4 | On-screen keyboard | A clickable keyboard under the board that shows the best colour found so far for each letter. | #1, #2 |
| 5 | Win and lose | The game ends when the word is guessed or after 6 tries. Show a message and reveal the answer when you lose. | #1, #2 |
| 6 | Daily word and practice mode | One daily word that is the same for everyone on the same date, and a practice mode with a random word. | #3, #5 |
| 7 | Statistics | Games played, win percentage, current and best streak, and how many tries each win took. Kept in the browser between visits. | #5 |
| 8 | Hard mode | When it is on, every next guess must use the letters you have already found (correct letters in the same spot). | #2 |
| 9 | Danish mode | Play in Danish with æ, ø and å, on the board and the keyboard, with a Danish word list. | #3, #4 |
| 10 | Share result | Copy the result as a grid of coloured squares (no letters) to the clipboard. | #5 |
| 11 | Hint button | A button that suggests a good next guess based on what you know so far. Easy to explain, not necessarily optimal. | #2, #3 |

Some ideas are vague on purpose (Danish word list source, what a "good" hint is),
so the AI step and the agent have something to ask about.

Factory tasks can also go through the factory, e.g. "Metrics: count first-run
successes, questions, stuck tasks and time per task".
