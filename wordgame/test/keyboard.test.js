import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBoard, typeLetter, submitGuess } from '../src/board.js';
import { keyStatuses, COLOURS, KEY_ROWS } from '../src/keyboard.js';

const guess = (b, w) => submitGuess([...w].reduce(typeLetter, b));

test('AC1-3: letters get correct / present / absent', () => {
  const s = keyStatuses(guess(createBoard(), 'crane'), 'CRATE');
  assert.equal(s.C, 'correct');
  assert.equal(s.A, 'correct');
  assert.equal(s.E, 'correct');
  assert.equal(s.N, 'absent');
  const t = keyStatuses(guess(createBoard(), 'about'), 'BREAD');
  assert.equal(t.B, 'present');
  assert.equal(t.A, 'present');
  assert.equal(t.O, 'absent');
});

test('AC4: unguessed letters and unsubmitted rows are plain', () => {
  let b = [...'crane'].reduce(typeLetter, createBoard());
  assert.deepEqual(keyStatuses(b, 'CRATE'), {});
  b = submitGuess(b);
  assert.equal(keyStatuses(b, 'CRATE').Z, undefined);
});

test('AC6: keeps the best result across guesses', () => {
  // A is present after "about" vs ALARM? no: A is correct in position 0 there.
  // BRAIN vs ABOUT: B present first, then correct in the second guess.
  let b = guess(createBoard(), 'brain');
  assert.equal(keyStatuses(b, 'ABOUT').B, 'present');
  b = guess(b, 'about');
  assert.equal(keyStatuses(b, 'ABOUT').B, 'correct');
  // a later weaker result never downgrades a key
  const c = guess(guess(createBoard(), 'about'), 'brain');
  assert.equal(keyStatuses(c, 'ABOUT').A, 'correct');
});

test('invalid words are refused, so they do not colour keys', () => {
  const b = guess(createBoard(), 'zzzzz');
  assert.deepEqual(keyStatuses(b, 'CRATE'), {});
});

test('palette and layout', () => {
  assert.equal(COLOURS.correct, '#1f9e89');
  assert.equal(COLOURS.present, '#e8833a');
  assert.equal(COLOURS.absent, '#3f4a5a');
  assert.equal(COLOURS.untouched, '#d5dbe5');
  const keys = KEY_ROWS.flat();
  for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') assert.ok(keys.includes(ch));
  assert.ok(keys.includes('ENTER') && keys.includes('BACKSPACE'));
});
