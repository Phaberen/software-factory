import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreGuess, CORRECT as C, PRESENT as P, ABSENT as A } from '../src/scoring.js';

test('AC1: right spot is correct', () => {
  assert.deepEqual(scoreGuess('crane', 'crane'), [C, C, C, C, C]);
});

test('AC2: wrong spot is present', () => {
  assert.deepEqual(scoreGuess('nacre', 'crane'), [P, P, P, P, C]);
});

test('AC3: not in word is absent', () => {
  assert.deepEqual(scoreGuess('pious', 'crane'), [A, A, A, A, A]);
});

test('AC4/AC6: repeated guess letters limited by answer count', () => {
  // answer's only E is claimed by the correct E at the end
  assert.deepEqual(scoreGuess('geese', 'crane'), [A, A, A, A, C]);
  assert.deepEqual(scoreGuess('eerie', 'crane'), [A, A, P, A, C]);
});

test('AC5: answer with multiple instances of a letter', () => {
  // answer has two L's
  assert.deepEqual(scoreGuess('llama', 'hello'), [P, P, A, A, A]);
  assert.deepEqual(scoreGuess('label', 'hello'), [P, A, A, P, P]);
  assert.deepEqual(scoreGuess('allot', 'hello'), [A, P, C, P, A]);
});

test('correct match takes priority over earlier present', () => {
  // guess's first A is wrong spot but answer's only A is matched later
  assert.deepEqual(scoreGuess('aabbb', 'cabdd'), [A, C, C, A, A]);
});
