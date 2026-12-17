import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBoard, typeLetter, submitGuess } from '../src/board.js';
import { suggestHint } from '../src/hint.js';
import { scoreGuess } from '../src/scoring.js';
import { WORD_LIST } from '../src/words.js';

function play(answer, guesses) {
  let b = createBoard();
  for (const g of guesses) {
    for (const ch of g) b = typeLetter(b, ch);
    b = submitGuess(b, answer, WORD_LIST);
  }
  return b;
}

test('no hint before the first guess', () => {
  assert.equal(suggestHint(createBoard(), 'CRANE', WORD_LIST), null);
});

test('hint is a valid word that was not already guessed', () => {
  const b = play('PLANT', ['ABOUT', 'CRANE']);
  const h = suggestHint(b, 'PLANT', WORD_LIST);
  assert.ok(WORD_LIST.has(h));
  assert.ok(!['ABOUT', 'CRANE'].includes(h));
});

test('hint fits earlier clues', () => {
  const answer = 'PLANT';
  const b = play(answer, ['ABOUT', 'CRANE']);
  const h = suggestHint(b, answer, WORD_LIST);
  for (const g of ['ABOUT', 'CRANE']) {
    assert.deepEqual(scoreGuess(g, h), scoreGuess(g, answer));
  }
});

test('hint keeps known correct letters in place', () => {
  const b = play('PLANT', ['PLAIN']);
  const h = suggestHint(b, 'PLANT', WORD_LIST);
  assert.equal(h.slice(0, 3), 'PLA');
});

test('hint does not use letters known to be absent', () => {
  const b = play('PLANT', ['ABOUT']);
  const h = suggestHint(b, 'PLANT', WORD_LIST);
  assert.ok(!h.includes('B') && !h.includes('O') && !h.includes('U'));
});
