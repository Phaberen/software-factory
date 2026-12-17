export const STORAGE_KEY = 'wordgame.stats';

export function emptyStats() {
  return { played: 0, wins: 0, currentStreak: 0, bestStreak: 0, winTries: [] };
}

// Returns new stats after one finished game. tries is only used for wins.
export function recordGame(stats, won, tries) {
  const next = { ...stats, played: stats.played + 1 };
  if (won) {
    next.wins = stats.wins + 1;
    next.currentStreak = stats.currentStreak + 1;
    next.bestStreak = Math.max(stats.bestStreak, next.currentStreak);
    next.winTries = [...stats.winTries, tries];
  } else {
    next.currentStreak = 0;
  }
  return next;
}

// Only daily games count: any other mode returns the same stats object untouched.
export function recordGameForMode(stats, mode, won, tries) {
  return mode === 'daily' ? recordGame(stats, won, tries) : stats;
}

// (wins / played) * 100, rounded to a whole number. 0 when nothing was played.
export function winPercentage(stats) {
  return stats.played === 0 ? 0 : Math.round((stats.wins / stats.played) * 100);
}

// One row per try count 1..maxTries: wins and bar width as a percentage (the largest count is 100).
export function guessDistribution(winTries, maxTries = 6) {
  const counts = Array.from({ length: maxTries }, () => 0);
  for (const t of winTries) {
    if (Number.isInteger(t) && t >= 1 && t <= maxTries) counts[t - 1]++;
  }
  const max = Math.max(...counts);
  return counts.map((count, i) => ({
    tries: i + 1,
    count,
    percent: max === 0 ? 0 : (count / max) * 100,
  }));
}

// Reads stats from a localStorage-like object; falls back to empty on any problem.
export function loadStats(storage) {
  try {
    const raw = JSON.parse(storage.getItem(STORAGE_KEY));
    const ok = raw && ['played', 'wins', 'currentStreak', 'bestStreak'].every(
      (k) => Number.isInteger(raw[k]) && raw[k] >= 0) && Array.isArray(raw.winTries);
    return ok ? { ...emptyStats(), ...raw } : emptyStats();
  } catch {
    return emptyStats();
  }
}

export function saveStats(storage, stats) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Storage may be full or blocked; the game still works without it.
  }
}
