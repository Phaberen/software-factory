import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tileLabel, announceGuess } from '../src/announce.js';
import { scoreGuess } from '../src/scoring.js';

test('announcement format matches the spec', () => {
  assert.equal(
    announceGuess('CRANE', ['absent', 'present', 'correct', 'absent', 'absent']),
    'C absent, R present, A correct, N absent, E absent');
});

test('announcement uses real scores', () => {
  const text = announceGuess('crane', scoreGuess('crane', 'crane'));
  assert.equal(text, 'C correct, R correct, A correct, N correct, E correct');
});

test('tile label has letter and result for submitted tiles', () => {
  assert.equal(tileLabel('A', 'correct'), 'A correct');
  assert.equal(tileLabel('R', 'present'), 'R present');
  assert.equal(tileLabel('C', 'absent'), 'C absent');
});

test('typing and empty tiles only get the letter, if any', () => {
  assert.equal(tileLabel('A', ''), 'A');
  assert.equal(tileLabel('A', undefined), 'A');
  assert.equal(tileLabel('', 'correct'), '');
  assert.equal(tileLabel(undefined, undefined), '');
});
