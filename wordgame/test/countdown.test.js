import { test } from 'node:test';
import assert from 'node:assert/strict';
import { msUntilNextDay, formatCountdown } from '../src/countdown.js';

test('AC3: time until local midnight', () => {
  assert.equal(msUntilNextDay(new Date(2026, 4, 1, 18, 47, 51)), (5 * 3600 + 12 * 60 + 9) * 1000);
  assert.equal(msUntilNextDay(new Date(2026, 4, 1, 23, 59, 59)), 1000);
});

test('AC3: at exactly midnight a full day remains (new day started)', () => {
  assert.equal(msUntilNextDay(new Date(2026, 4, 1, 0, 0, 0)), 24 * 3600 * 1000);
});

test('AC3: month and year rollover', () => {
  assert.equal(msUntilNextDay(new Date(2026, 11, 31, 23, 0, 0)), 3600 * 1000);
});

test('AC3: summer-time change days are 23 or 25 hours long', () => {
  // Compare against the calendar rather than assuming a timezone: whatever the
  // zone, the result must land exactly on the next local midnight.
  for (const [y, m, d] of [[2026, 2, 29], [2026, 9, 25], [2026, 2, 8], [2026, 10, 1]]) {
    const now = new Date(y, m, d, 0, 30, 0);
    const target = new Date(now.getTime() + msUntilNextDay(now));
    assert.equal(target.getHours(), 0);
    assert.equal(target.getMinutes(), 0);
    assert.equal(target.getDate(), new Date(y, m, d + 1).getDate());
  }
});

test('AC1: format as hours:minutes:seconds', () => {
  assert.equal(formatCountdown((5 * 3600 + 12 * 60 + 9) * 1000), 'Next word in 5:12:09');
});

test('format pads minutes and seconds to two digits', () => {
  assert.equal(formatCountdown((5 * 3600 + 2 * 60 + 9) * 1000), 'Next word in 5:02:09');
  assert.equal(formatCountdown(0), 'Next word in 0:00:00');
  assert.equal(formatCountdown(24 * 3600 * 1000), 'Next word in 24:00:00');
});

test('format rounds partial seconds up and never goes negative', () => {
  assert.equal(formatCountdown(1500), 'Next word in 0:00:02');
  assert.equal(formatCountdown(-5), 'Next word in 0:00:00');
});
