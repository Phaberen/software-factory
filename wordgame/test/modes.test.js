import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dailyWord, practiceWord, dateKey } from '../src/modes.js';
import { WORD_LIST } from '../src/words.js';

test('AC1/AC5: daily word depends on the date, not the time', () => {
  const morning = new Date(2026, 4, 1, 0, 0, 1);
  const night = new Date(2026, 4, 1, 23, 59, 59);
  assert.equal(dateKey(morning), '2026-05-01');
  assert.equal(dailyWord(morning), dailyWord(night));
});

test('AC2: daily word is in the word list and stable across calls', () => {
  for (let d = 1; d <= 60; d++) {
    const date = new Date(2026, 0, d);
    assert.ok(WORD_LIST.has(dailyWord(date)));
    assert.equal(dailyWord(date), dailyWord(new Date(2026, 0, d)));
  }
});

test('AC5: different dates produce a variety of words', () => {
  const seen = new Set();
  for (let d = 1; d <= 60; d++) seen.add(dailyWord(new Date(2026, 0, d)));
  assert.ok(seen.size > 20);
});

test('AC3/AC6: practice word is in the list and never the daily word', () => {
  const date = new Date(2026, 4, 1);
  const daily = dailyWord(date);
  for (let i = 0; i < 500; i++) {
    const w = practiceWord(date);
    assert.ok(WORD_LIST.has(w));
    assert.notEqual(w, daily);
  }
  assert.notEqual(practiceWord(date, () => 0.999999), daily);
  assert.notEqual(practiceWord(date, () => 0), daily);
});

test('practice word is random', () => {
  const seen = new Set();
  for (let i = 0; i < 100; i++) seen.add(practiceWord(new Date(2026, 4, 1)));
  assert.ok(seen.size > 10);
});
