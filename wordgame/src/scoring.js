export const CORRECT = 'correct';
export const PRESENT = 'present';
export const ABSENT = 'absent';

// Scores a guess against the answer. Returns an array of colours, one per letter.
// Correct matches are claimed first; remaining answer letters are then handed out
// left to right as "present", so repeated letters never over-count.
export function scoreGuess(guess, answer) {
  const g = String(guess).toUpperCase();
  const a = String(answer).toUpperCase();
  const result = Array.from({ length: g.length }, () => ABSENT);
  const remaining = {};

  for (let i = 0; i < g.length; i++) {
    if (g[i] === a[i]) result[i] = CORRECT;
    else if (a[i] !== undefined) remaining[a[i]] = (remaining[a[i]] || 0) + 1;
  }
  for (let i = 0; i < g.length; i++) {
    if (result[i] === CORRECT) continue;
    if (remaining[g[i]] > 0) {
      result[i] = PRESENT;
      remaining[g[i]]--;
    }
  }
  return result;
}
