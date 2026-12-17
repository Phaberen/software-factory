import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isNewDay } from '../src/newday.js';

test('AC1: same day is not a new day', () => {
  assert.equal(isNewDay(new Date(2026, 4, 1, 0, 0, 0), new Date(2026, 4, 1, 23, 59, 59)), false);
});

test('AC1: crossing midnight is a new day', () => {
  assert.equal(isNewDay(new Date(2026, 4, 1, 23, 59, 59), new Date(2026, 4, 2, 0, 0, 0)), true);
});

test('AC1: month and year rollover', () => {
  assert.equal(isNewDay(new Date(2026, 11, 31, 12), new Date(2027, 0, 1, 0, 0, 1)), true);
});

test('AC2: a page left open for several days is a new day', () => {
  assert.equal(isNewDay(new Date(2026, 4, 1, 10), new Date(2026, 4, 4, 10)), true);
});
