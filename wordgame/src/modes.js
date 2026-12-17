import { WORD_LIST } from './words.js';

// Sorted so selection does not depend on the order words were written in the list.
const SORTED = [...WORD_LIST].sort();

// Calendar date (not time) as YYYY-MM-DD, in the player's local time zone.
export function dateKey(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

// FNV-1a hash of a string -> unsigned 32-bit int.
function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

// Same date -> same word, for every player and every session.
export function dailyWord(date = new Date()) {
  return SORTED[hash(dateKey(date)) % SORTED.length];
}

// Random word from the list, never the daily word. rng is injectable for tests.
export function practiceWord(date = new Date(), rng = Math.random) {
  const daily = dailyWord(date);
  const choices = SORTED.filter((w) => w !== daily);
  return choices[Math.floor(rng() * choices.length) % choices.length];
}
