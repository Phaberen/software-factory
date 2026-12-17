export const THEME_KEY = 'wordgame.theme';

// Returns 'dark', 'light', or null when nothing is saved (follow the system).
export function loadTheme(storage) {
  try {
    const v = storage.getItem(THEME_KEY);
    return v === 'dark' || v === 'light' ? v : null;
  } catch { return null; }
}

export function saveTheme(storage, theme) {
  try { storage.setItem(THEME_KEY, theme === 'dark' ? 'dark' : 'light'); } catch { /* storage unavailable */ }
}

// A saved choice wins; otherwise follow the system preference.
export function resolveTheme(saved, systemPrefersDark) {
  if (saved === 'dark' || saved === 'light') return saved;
  return systemPrefersDark ? 'dark' : 'light';
}
