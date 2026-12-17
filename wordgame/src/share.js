import { scoreGuess } from './scoring.js';

export const GAME_NAME = 'Ordjagt';
export const SQUARES = { correct: '🟦', present: '🟧', absent: '⬛' };

// Pure: turns a finished board into shareable text.
// First line: "Ordjagt 3/6" for a win, "Ordjagt X/6" for a loss; then one line of squares per guess.
export function shareText(board, answer, maxRows = board.rows.length) {
  const guesses = board.rows.filter((_, i) => board.locked[i]);
  const header = `${GAME_NAME} ${board.status === 'won' ? guesses.length : 'X'}/${maxRows}`;
  const lines = guesses.map((g) =>
    scoreGuess(g, answer).map((s) => SQUARES[s] ?? SQUARES.absent).join(''));
  return [header, ...lines].join('\n');
}
