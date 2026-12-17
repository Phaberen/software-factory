import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNotice, NOTICE_MS } from '../src/notice.js';

function fakeTimers() {
  const t = { pending: null, ms: null, cleared: 0 };
  t.set = (fn, ms) => { t.pending = fn; t.ms = ms; return 1; };
  t.clear = () => { t.pending = null; t.cleared++; };
  return t;
}

test('notice stays for about 2 seconds, then goes away', () => {
  const t = fakeTimers();
  let changes = 0;
  const n = createNotice(() => changes++, t.set, t.clear);
  n.show('Not in word list.');
  assert.equal(n.text, 'Not in word list.');
  assert.equal(t.ms, 2000);
  assert.equal(NOTICE_MS, 2000);
  t.pending();
  assert.equal(n.text, '');
  assert.equal(changes, 2);
});

test('a newer notice replaces the older one and restarts the timer', () => {
  const t = fakeTimers();
  const n = createNotice(() => {}, t.set, t.clear);
  n.show('Not in word list.');
  n.show('Hard Mode message');
  assert.equal(n.text, 'Hard Mode message');
  assert.equal(t.cleared, 1);
});

test('clear removes the notice at once', () => {
  const t = fakeTimers();
  const n = createNotice(() => {}, t.set, t.clear);
  n.show('x');
  n.clear();
  assert.equal(n.text, '');
  assert.equal(t.pending, null);
});
