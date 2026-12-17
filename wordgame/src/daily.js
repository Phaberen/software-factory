import { createBoard, typeLetter, submitGuess, ROWS } from './board.js';
import { dateKey } from './modes.js';

export const DAILY_PREFIX = 'wordgame.daily.';

// One key per date and language, since each language has its own daily word.
export function dailyKey(date = new Date(), lang = 'en') {
  return `${DAILY_PREFIX}${dateKey(date)}.${lang}`;
}

// Saves the submitted (locked) guesses of a daily board. Finished state is
// derived from the guesses on load, so nothing else needs storing.
export function saveDaily(storage, date, lang, board) {
  try {
    const guesses = board.rows.filter((_, i) => board.locked[i]);
    storage.setItem(dailyKey(date, lang), JSON.stringify(guesses));
  } catch {
    // Storage may be full or blocked; the game still works without it.
  }
}

// Rebuilds a board from the saved guesses for this date, or a fresh board
// when nothing valid is saved. Replaying through submitGuess re-derives
// won/lost, so a finished game stays finished.
export function loadDaily(storage, date, lang, answer, list) {
  try {
    const raw = JSON.parse(storage.getItem(dailyKey(date, lang)));
    if (!Array.isArray(raw) || raw.length > ROWS) return createBoard();
    let board = createBoard();
    for (const guess of raw) {
      if (typeof guess !== 'string') return createBoard();
      for (const ch of guess) board = typeLetter(board, ch, lang);
      const next = submitGuess(board, answer, list);
      if (next === board) return createBoard();
      board = next;
    }
    return board;
  } catch {
    return createBoard();
  }
}

// Removes saved daily games from earlier dates.
export function pruneDaily(storage, date = new Date()) {
  try {
    const today = `${DAILY_PREFIX}${dateKey(date)}.`;
    const stale = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && k.startsWith(DAILY_PREFIX) && !k.startsWith(today)) stale.push(k);
    }
    for (const k of stale) storage.removeItem(k);
  } catch {
    // Ignore storage problems.
  }
}
