import { createBoard, typeLetter, submitGuess, ROWS } from './board.js';
import { dateKey } from './modes.js';

export const DAILY_PREFIX = 'wordgame.daily.';

// One key per date and language, since each language has its own daily word.
export function dailyKey(date = new Date(), lang = 'en') {
  return `${DAILY_PREFIX}${dateKey(date)}.${lang}`;
}

// Saves the submitted (locked) guesses of a daily board. Finished state is
// derived from the guesses on load, so nothing else needs storing.
// Without a hint the save is a plain array of guesses (the old format); after a
// hint it is { guesses, hinted: true }. loadDaily accepts both.
export function saveDaily(storage, date, lang, board, hinted = false) {
  try {
    const guesses = board.rows.filter((_, i) => board.locked[i]);
    storage.setItem(dailyKey(date, lang), JSON.stringify(hinted ? { guesses, hinted: true } : guesses));
  } catch {
    // Storage may be full or blocked; the game still works without it.
  }
}

function readSaved(storage, date, lang) {
  const raw = JSON.parse(storage.getItem(dailyKey(date, lang)));
  if (Array.isArray(raw)) return { guesses: raw, hinted: false };
  if (raw && typeof raw === 'object' && Array.isArray(raw.guesses)) {
    return { guesses: raw.guesses, hinted: raw.hinted === true };
  }
  return null;
}

// True when the Hint button was used in the saved daily game.
export function loadDailyHinted(storage, date, lang) {
  try {
    return readSaved(storage, date, lang)?.hinted === true;
  } catch {
    return false;
  }
}

// Rebuilds a board from the saved guesses for this date, or a fresh board
// when nothing valid is saved. Replaying through submitGuess re-derives
// won/lost, so a finished game stays finished.
export function loadDaily(storage, date, lang, answer, list) {
  try {
    const saved = readSaved(storage, date, lang);
    const raw = saved?.guesses;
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
