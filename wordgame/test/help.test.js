import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldShowHelp, markHelpSeen } from '../src/help.js';

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) };
}

test('help shows on first visit', () => {
  assert.equal(shouldShowHelp(fakeStorage()), true);
});

test('help does not show again once seen', () => {
  const s = fakeStorage();
  markHelpSeen(s);
  assert.equal(shouldShowHelp(s), false);
});

test('broken storage does not throw', () => {
  const bad = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
  assert.equal(shouldShowHelp(bad), true);
  assert.doesNotThrow(() => markHelpSeen(bad));
});
