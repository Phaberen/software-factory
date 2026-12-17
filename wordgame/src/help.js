export const HELP_KEY = 'wordgame.helpSeen';

// True when the player has never dismissed the help panel (first visit).
export function shouldShowHelp(storage) {
  try { return storage.getItem(HELP_KEY) !== '1'; } catch { return true; }
}

export function markHelpSeen(storage) {
  try { storage.setItem(HELP_KEY, '1'); } catch { /* storage unavailable */ }
}
