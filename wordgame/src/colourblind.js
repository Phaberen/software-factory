export const COLOURBLIND_KEY = 'wordgame.colourBlind';

// Marks shown next to each letter status when colour-blind mode is on.
export const MARKS = { correct: '✓', present: '★', absent: '✗' };

export function loadColourBlind(storage) {
  try { return storage.getItem(COLOURBLIND_KEY) === '1'; } catch { return false; }
}

export function saveColourBlind(storage, on) {
  try { storage.setItem(COLOURBLIND_KEY, on ? '1' : '0'); } catch { /* storage unavailable */ }
}
