import test from 'node:test';
import assert from 'node:assert/strict';
import { guessDistribution } from '../src/stats.js';

test('one row per try count 1..6 with counts', () => {
  const d = guessDistribution([3, 4, 3, 1]);
  assert.deepEqual(d.map((r) => r.tries), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(d.map((r) => r.count), [1, 0, 2, 1, 0, 0]);
});

test('longest bar is full width and others are proportional', () => {
  const d = guessDistribution([3, 4, 3, 1]);
  assert.equal(d[2].percent, 100);
  assert.equal(d[0].percent, 50);
  assert.equal(d[1].percent, 0);
});

test('no wins gives zero-width bars', () => {
  assert.ok(guessDistribution([]).every((r) => r.count === 0 && r.percent === 0));
});
