import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadColourBlind, saveColourBlind, MARKS } from '../src/colourblind.js';

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) };
}

test('defaults to off', () => {
  assert.equal(loadColourBlind(fakeStorage()), false);
});

test('preference persists', () => {
  const s = fakeStorage();
  saveColourBlind(s, true);
  assert.equal(loadColourBlind(s), true);
  saveColourBlind(s, false);
  assert.equal(loadColourBlind(s), false);
});

test('broken storage does not throw', () => {
  const bad = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
  assert.equal(loadColourBlind(bad), false);
  assert.doesNotThrow(() => saveColourBlind(bad, true));
});

test('marks are three distinct symbols', () => {
  assert.equal(new Set(Object.values(MARKS)).size, 3);
});
