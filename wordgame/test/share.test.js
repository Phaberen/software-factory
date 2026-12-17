import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shareText, dayNumber, shareLabel } from '../src/share.js';
import { createBoard } from '../src/board.js';

function boardWith(guesses, status) {
  const b = createBoard();
  guesses.forEach((g, i) => { b.rows[i] = g; b.locked[i] = true; });
  return { ...b, current: guesses.length, status };
}

test('win shows tries and one line per guess', () => {
  const text = shareText(boardWith(['CRANE', 'APPLE'], 'won'), 'APPLE');
  const lines = text.split('\n');
  assert.equal(lines[0], 'Ordjagt 2/6');
  assert.equal(lines.length, 3);
  assert.equal(lines[2], '🟦🟦🟦🟦🟦');
  assert.equal(lines[1], '⬛⬛🟧⬛🟦');
});

test('loss shows X/6', () => {
  const g = ['CRANE', 'CRANE', 'CRANE', 'CRANE', 'CRANE', 'CRANE'];
  const text = shareText(boardWith(g, 'lost'), 'APPLE');
  assert.equal(text.split('\n')[0], 'Ordjagt X/6');
  assert.equal(text.split('\n').length, 7);
});

test('dayNumber counts local days from 1 December 2026', () => {
  assert.equal(dayNumber(new Date(2026, 11, 1, 0, 0)), 1);
  assert.equal(dayNumber(new Date(2026, 11, 17, 23, 59)), 17);
  assert.equal(dayNumber(new Date(2027, 0, 1)), 32);
});

test('labels for daily and practice headers', () => {
  const b = boardWith(['CRANE', 'APPLE'], 'won');
  const d = new Date(2026, 11, 17);
  assert.equal(shareText(b, 'APPLE', 6, shareLabel('daily', d)).split('\n')[0], 'Ordjagt #17 2/6');
  assert.equal(shareText(b, 'APPLE', 6, shareLabel('practice', d)).split('\n')[0], 'Ordjagt practice 2/6');
  const lost = boardWith(['CRANE', 'CRANE', 'CRANE', 'CRANE', 'CRANE', 'CRANE'], 'lost');
  assert.equal(shareText(lost, 'APPLE', 6, '#17').split('\n')[0], 'Ordjagt #17 X/6');
});

test('squares are the same with or without a label', () => {
  const b = boardWith(['CRANE', 'APPLE'], 'won');
  assert.deepEqual(shareText(b, 'APPLE', 6, '#17').split('\n').slice(1), shareText(b, 'APPLE').split('\n').slice(1));
});

test('unlocked rows are ignored', () => {
  const b = boardWith(['CRANE'], 'won');
  b.rows[1] = 'AB';
  assert.equal(shareText(b, 'CRANE').split('\n').length, 2);
});
