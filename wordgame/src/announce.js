// Pure helpers for screen reader text. Results are the full words
// correct, present, absent (see scoring.js).

// aria-label of one tile. Only a submitted tile gets a result; a tile that is
// empty or still being typed gets just its letter (empty string if none).
export function tileLabel(letter, result) {
  const l = letter ?? '';
  if (!l) return '';
  return result ? `${l} ${result}` : l;
}

// "C absent, R present, A correct, N absent, E absent"
export function announceGuess(guess, scores) {
  return Array.from(String(guess).toUpperCase())
    .map((ch, i) => `${ch} ${scores[i]}`)
    .join(', ');
}
