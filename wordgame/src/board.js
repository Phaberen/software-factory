import { isValidWord } from './words.js';

export const ROWS = 6;
export const COLS = 5;

// Pure board state, no DOM. Functions return a new state; they never mutate.
export function createBoard() {
  return {
    rows: Array.from({ length: ROWS }, () => ''),
    current: 0,
    locked: Array.from({ length: ROWS }, () => false),
  };
}

export function isFinished(board) {
  return board.current >= ROWS;
}

export function typeLetter(board, ch) {
  if (isFinished(board) || typeof ch !== 'string' || !/^[a-zA-Z]$/.test(ch)) return board;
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

// Like submitRow, but the row must also be a word in the word list.
// An invalid or incomplete row returns the board unchanged, so no try is used.
export function submitGuess(board) {
  if (isFinished(board) || !isValidWord(board.rows[board.current])) return board;
  return submitRow(board);
}
