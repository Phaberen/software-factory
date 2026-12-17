import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shareText } from '../src/share.js';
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

test('unlocked rows are ignored', () => {
  const b = boardWith(['CRANE'], 'won');
  b.rows[1] = 'AB';
  assert.equal(shareText(b, 'CRANE').split('\n').length, 2);
});
