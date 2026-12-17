import { dateKey } from './modes.js';

// True when `now` falls on a later local calendar day than `loadedDate`,
// the date the current daily word was loaded for.
export function isNewDay(loadedDate, now = new Date()) {
  return dateKey(now) !== dateKey(loadedDate);
}
