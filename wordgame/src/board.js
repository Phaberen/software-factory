import { isValidWord, WORD_LIST, GUESS_LIST_EN } from './words.js';
import { scoreGuess, CORRECT, PRESENT } from './scoring.js';

export const ROWS = 6;
export const COLS = 5;

export const PLAYING = 'playing';
export const WON = 'won';
export const LOST = 'lost';

// Pure board state, no DOM. Functions return a new state; they never mutate.
export function createBoard() {
  return {
    rows: Array.from({ length: ROWS }, () => ''),
    current: 0,
    locked: Array.from({ length: ROWS }, () => false),
    status: PLAYING,
  };
}

export function isFinished(board) {
  return board.status === WON || board.status === LOST || board.current >= ROWS;
}

const EN_LETTER = /^[a-zA-Z]$/;
const DA_LETTER = /^[a-zA-ZæøåÆØÅ]$/;

// lang is 'en' (default) or 'da'; Danish also accepts æ, ø and å.
export function typeLetter(board, ch, lang = 'en') {
  const re = lang === 'da' ? DA_LETTER : EN_LETTER;
  if (isFinished(board) || typeof ch !== 'string' || !re.test(ch)) return board;
  if (board.rows[board.current].length >= COLS) return board;
  const rows = board.rows.slice();
  rows[board.current] += ch.toUpperCase();
  return { ...board, rows };
}

export function deleteLetter(board) {
  if (isFinished(board) || board.rows[board.current].length === 0) return board;
  const rows = board.rows.slice();
  rows[board.current] = rows[board.current].slice(0, -1);
  return { ...board, rows };
}

export function submitRow(board) {
  if (isFinished(board) || board.rows[board.current].length !== COLS) return board;
  const locked = board.locked.slice();
  locked[board.current] = true;
  return { ...board, locked, current: board.current + 1 };
}

// Hard mode: against every earlier locked guess, a letter scored correct must be
// in the same spot, and a letter scored present must appear somewhere. New
// letters are always allowed.
export function followsHardMode(board, guess, answer) {
  const g = String(guess).toUpperCase();
  for (let r = 0; r < board.current; r++) {
    if (!board.locked[r]) continue;
    const prev = board.rows[r];
    const scores = scoreGuess(prev, answer);
    for (let i = 0; i < prev.length; i++) {
      if (scores[i] === CORRECT && g[i] !== prev[i]) return false;
      if (scores[i] === PRESENT && !g.includes(prev[i])) return false;
    }
  }
  return true;
}

// Like submitRow, but the row must also be a word in the word list.
// An invalid or incomplete row returns the board unchanged, so no try is used.
// If an answer is given, a correct guess wins and using the 6th try loses.
export function submitGuess(board, answer, list, hardMode = false) {
  // English mode (the common list, or no list) accepts the large guess list too.
  // Answers, practice words and hints still use the list passed in by the caller.
  const guessList = list === undefined || list === WORD_LIST ? GUESS_LIST_EN : list;
  if (isFinished(board) || !isValidWord(board.rows[board.current], guessList)) return board;
  const guess = board.rows[board.current];
  if (hardMode && answer !== undefined && !followsHardMode(board, guess, answer)) return board;
  const next = submitRow(board);
  if (answer === undefined) return next;
  if (guess.toUpperCase() === String(answer).toUpperCase()) return { ...next, status: WON };
  if (next.current >= ROWS) return { ...next, status: LOST };
  return next;
}
