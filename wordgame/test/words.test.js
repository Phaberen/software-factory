import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isValidWord } from '../src/words.js';
import { createBoard, typeLetter, submitGuess } from '../src/board.js';

const typeWord = (b, w) => [...w].reduce(typeLetter, b);

test('AC1: word not in list is rejected and uses no try', () => {
  const b = typeWord(createBoard(), 'zzzzz');
  const after = submitGuess(b);
  assert.equal(after, b);
  assert.equal(after.current, 0);
  assert.equal(after.locked[0], false);
});

test('AC2: valid word is accepted and uses a try', () => {
  const after = submitGuess(typeWord(createBoard(), 'crane'));
  assert.equal(after.current, 1);
  assert.equal(after.locked[0], true);
});

test('AC3: wrong length is rejected and uses no try', () => {
  const b = typeWord(createBoard(), 'cran');
  assert.equal(submitGuess(b).current, 0);
  assert.equal(isValidWord('cranes'), false);
  assert.equal(isValidWord(''), false);
  assert.equal(isValidWord(null), false);
});

test('validation is case-insensitive', () => {
  assert.equal(isValidWord('Crane'), true);
});
