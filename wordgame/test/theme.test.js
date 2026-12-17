import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTheme, saveTheme, resolveTheme } from '../src/theme.js';

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) };
}

test('no saved choice means null', () => {
  assert.equal(loadTheme(fakeStorage()), null);
});

test('choice persists', () => {
  const s = fakeStorage();
  saveTheme(s, 'dark');
  assert.equal(loadTheme(s), 'dark');
  saveTheme(s, 'light');
  assert.equal(loadTheme(s), 'light');
});

test('garbage in storage is ignored', () => {
  const s = fakeStorage();
  s.setItem('wordgame.theme', 'purple');
  assert.equal(loadTheme(s), null);
});

test('broken storage does not throw', () => {
  const bad = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
  assert.equal(loadTheme(bad), null);
  assert.doesNotThrow(() => saveTheme(bad, 'dark'));
});

test('system preference used when nothing saved', () => {
  assert.equal(resolveTheme(null, true), 'dark');
  assert.equal(resolveTheme(null, false), 'light');
});

test('saved choice overrides system preference', () => {
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
});
