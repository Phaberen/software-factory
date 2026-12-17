import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBoard, typeLetter, submitGuess, isFinished, PLAYING, WON, LOST } from '../src/board.js';

const typeWord = (b, w) => [...w].reduce(typeLetter, b);
const guess = (b, w, a) => submitGuess(typeWord(b, w), a);

test('AC1: correct guess wins and ends the game', () => {
  const b = guess(createBoard(), 'crane', 'CRANE');
  assert.equal(b.status, WON);
  assert.ok(isFinished(b));
  assert.equal(typeLetter(b, 'a'), b);
});

test('AC2: 6 wrong guesses lose', () => {
  let b = createBoard();
  for (let i = 0; i < 5; i++) { b = guess(b, 'about', 'CRANE'); assert.equal(b.status, PLAYING); }
  b = guess(b, 'about', 'CRANE');
  assert.equal(b.status, LOST);
  assert.ok(isFinished(b));
});

test('winning on the last try is a win', () => {
  let b = createBoard();
  for (let i = 0; i < 5; i++) b = guess(b, 'about', 'CRANE');
  assert.equal(guess(b, 'crane', 'CRANE').status, WON);
});

test('AC7: word not in list is rejected and uses no try', () => {
  const b = guess(createBoard(), 'zzzzz', 'CRANE');
  assert.equal(b.current, 0);
  assert.equal(b.status, PLAYING);
});
