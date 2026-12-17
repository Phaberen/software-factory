// Milliseconds from `now` until the next local midnight. Built from calendar
// fields, so a 23- or 25-hour day (summer-time change) is handled correctly.
export function msUntilNextDay(now = new Date()) {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return Math.max(0, next.getTime() - now.getTime());
}

// "Next word in 5:02:09": hours have no padding, minutes and seconds have two digits.
export function formatCountdown(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const p = (n) => String(n).padStart(2, '0');
  return `Next word in ${h}:${p(m)}:${p(s)}`;
}
