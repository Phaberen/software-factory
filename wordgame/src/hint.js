import { scoreGuess } from './scoring.js';

// A hint is the first word (alphabetically) from the list that has not been
// guessed yet and still fits everything the player has learned: if it were the
// answer, every earlier guess would have got exactly the colours it got.
// Easy to explain, not optimal. Returns null when there is nothing to suggest.
export function suggestHint(board, answer, list) {
  const used = [];
  for (let r = 0; r < board.current; r++) if (board.locked[r]) used.push(board.rows[r].toUpperCase());
  if (used.length === 0) return null;
  const seen = new Set(used);
  const clues = used.map((g) => scoreGuess(g, answer).join());
  for (const word of [...list].sort()) {
    if (seen.has(word)) continue;
    if (used.every((g, i) => scoreGuess(g, word).join() === clues[i])) return word;
  }
  return null;
}
