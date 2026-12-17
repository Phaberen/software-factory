import { scoreGuess } from './scoring.js';

export const GAME_NAME = 'Ordjagt';
export const SQUARES = { correct: '🟦', present: '🟧', absent: '⬛' };

// Day #1 is 1 December 2026 (local calendar).
export const EPOCH = { year: 2026, month: 11, day: 1 };

// Number of the local calendar day, counted from EPOCH (#1). Uses UTC maths on
// the local year/month/day so daylight saving changes cannot shift it.
export function dayNumber(date = new Date()) {
  const start = Date.UTC(EPOCH.year, EPOCH.month, EPOCH.day);
  const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((today - start) / 86400000) + 1;
}

// Label after the game name: "#17" for a daily game, "practice" for practice.
export function shareLabel(mode, date = new Date()) {
  return mode === 'daily' ? `#${dayNumber(date)}` : mode === 'practice' ? 'practice' : '';
}

// Pure: turns a finished board into shareable text.
// First line: "Ordjagt #17 3/6" (daily), "Ordjagt practice 3/6", or "X/6" for a loss;
// then one line of squares per guess. Without a label the header is "Ordjagt 3/6".
// Options { hard, hint } append " hard" and " hint" (in that order) to the header.
export function shareText(board, answer, maxRows = board.rows.length, label = '', { hard = false, hint = false } = {}) {
  const guesses = board.rows.filter((_, i) => board.locked[i]);
  const name = label ? `${GAME_NAME} ${label}` : GAME_NAME;
  const header = `${name} ${board.status === 'won' ? guesses.length : 'X'}/${maxRows}${hard ? ' hard' : ''}${hint ? ' hint' : ''}`;
  const lines = guesses.map((g) =>
    scoreGuess(g, answer).map((s) => SQUARES[s] ?? SQUARES.absent).join(''));
  return [header, ...lines].join('\n');
}
