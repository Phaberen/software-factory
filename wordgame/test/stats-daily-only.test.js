import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyStats, recordGameForMode, winPercentage, loadStats } from '../src/stats.js';

const base = { played: 4, wins: 2, currentStreak: 2, bestStreak: 3, winTries: [3, 4] };

test('AC1: a won daily game raises the win percentage', () => {
  const s = recordGameForMode({ ...base, wins: 1, currentStreak: 0 }, 'daily', true, 3);
  assert.equal(winPercentage({ ...base, wins: 1 }), 25);
  assert.equal(winPercentage(s), 40);
});

test('AC2/AC4: practice games change no number, win or loss', () => {
  const before = JSON.parse(JSON.stringify(base));
  assert.deepEqual(recordGameForMode(base, 'practice', true, 2), before);
  assert.deepEqual(recordGameForMode(base, 'practice', false, 6), before);
  assert.equal(winPercentage(recordGameForMode(base, 'practice', true, 2)), winPercentage(base));
});

test('AC3: previously saved stats load unchanged', () => {
  const store = { getItem: () => JSON.stringify(base) };
  assert.deepEqual(loadStats(store), base);
  assert.deepEqual(loadStats({ getItem: () => null }), emptyStats());
});
