import { CORRECT, PRESENT, ABSENT, scoreGuess } from './scoring.js';

// The game's own palette. Used for board tiles and keyboard keys alike.
export const COLOURS = {
  [CORRECT]: '#1f9e89', // teal
  [PRESENT]: '#e8833a', // orange
  [ABSENT]: '#3f4a5a',  // slate
  untouched: '#d5dbe5', // light grey-blue
};

export const KEY_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACKSPACE'],
];

// Danish layout: Æ Ø Å go after P, L and M-row end, as on a Danish keyboard (Å after P, Æ Ø after L).
export const DANISH_KEY_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', 'Å'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Æ', 'Ø'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACKSPACE'],
];

export function keyRows(lang = 'en') {
  return lang === 'da' ? DANISH_KEY_ROWS : KEY_ROWS;
}

const RANK = { [ABSENT]: 1, [PRESENT]: 2, [CORRECT]: 3 };

// Best result found so far for each guessed letter, across all locked rows.
// Letters never guessed are not in the result (plain state).
export function keyStatuses(board, answer) {
  const out = {};
  board.rows.forEach((row, r) => {
    if (!board.locked[r]) return;
    const scores = scoreGuess(row, answer);
    [...row.toUpperCase()].forEach((ch, i) => {
      if ((RANK[scores[i]] || 0) > (RANK[out[ch]] || 0)) out[ch] = scores[i];
    });
  });
  return out;
}
