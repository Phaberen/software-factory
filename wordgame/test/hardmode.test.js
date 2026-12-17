import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBoard, typeLetter, submitGuess } from '../src/board.js';

const LIST = new Set(['CRANE', 'TRACE', 'BRACE', 'BRAKE', 'BRINK', 'ABOUT', 'ARBOR']);
const typeWord = (b, w) => [...w].reduce((x, c) => typeLetter(x, c), b);
const guess = (b, w, hard = true) => submitGuess(typeWord(b, w), 'CRANE', LIST, hard);
const afterTrace = () => guess(createBoard(), 'trace');

test('AC1: correct letter moved to another spot is rejected, no try used', () => {
  // TRACE vs CRANE: R is correct in spot 2. ARBOR moves R, so it is refused.
  const b = guess(afterTrace(), 'arbor');
  assert.equal(b.current, 1);
});

test('AC2: present letter missing from the guess is rejected, no try used', () => {
  // C is present after TRACE; BRAKE has no C.
  const b = guess(afterTrace(), 'brake');
  assert.equal(b.current, 1);
});

test('AC2: guess breaking several rules is rejected', () => {
  assert.equal(guess(afterTrace(), 'brink').current, 1);
});

test('AC3: guess with new letters that keeps correct and present letters is accepted', () => {
  const b = guess(afterTrace(), 'brace');
  assert.equal(b.current, 2);
});

test('hard mode off: the same guesses are accepted', () => {
  assert.equal(guess(afterTrace(), 'brake', false).current, 2);
});

test('hard mode applies to every earlier guess, not just the last', () => {
  let b = guess(createBoard(), 'trace');
  b = guess(b, 'brace');
  assert.equal(b.current, 2);
  assert.equal(guess(b, 'brake').current, 2);
});
