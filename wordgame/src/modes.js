import { WORD_LIST } from './words.js';

// Sorted so selection does not depend on the order words were written in the list.
const sortedCache = new WeakMap();
function sorted(list) {
  if (!sortedCache.has(list)) sortedCache.set(list, [...list].sort());
  return sortedCache.get(list);
}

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
// An alternative list (e.g. Danish) can be passed in; default is English.
export function dailyWord(date = new Date(), list = WORD_LIST) {
  const words = sorted(list);
  return words[hash(dateKey(date)) % words.length];
}

// Random word from the list, never the daily word. rng is injectable for tests.
export function practiceWord(date = new Date(), rng = Math.random, list = WORD_LIST) {
  const daily = dailyWord(date, list);
  const choices = sorted(list).filter((w) => w !== daily);
  return choices[Math.floor(rng() * choices.length) % choices.length];
}
