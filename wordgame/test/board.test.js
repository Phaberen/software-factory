import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBoard, typeLetter, deleteLetter, submitRow, isFinished } from '../src/board.js';

const typeWord = (b, w) => [...w].reduce(typeLetter, b);

test('AC1: starts with 6 empty rows, first row active', () => {
  const b = createBoard();
  assert.equal(b.rows.length, 6);
  assert.ok(b.rows.every((r) => r === ''));
  assert.equal(b.current, 0);
});

test('AC2: typing fills the current row, max 5, letters only', () => {
  let b = typeWord(createBoard(), 'crane');
  assert.equal(b.rows[0], 'CRANE');
  b = typeLetter(b, 'x');
  assert.equal(b.rows[0], 'CRANE');
  assert.equal(typeLetter(createBoard(), '1').rows[0], '');
});

test('AC3: backspace deletes last letter, no-op when empty', () => {
  const b = deleteLetter(typeWord(createBoard(), 'cr'));
  assert.equal(b.rows[0], 'C');
  assert.equal(deleteLetter(createBoard()).rows[0], '');
});

test('AC4: enter needs a full row, then locks it and advances', () => {
  const partial = typeWord(createBoard(), 'cran');
  assert.equal(submitRow(partial).current, 0);
  const b = submitRow(typeWord(createBoard(), 'crane'));
  assert.equal(b.current, 1);
  assert.equal(b.locked[0], true);
  const b2 = deleteLetter(typeLetter(b, 'a'));
  assert.equal(b2.rows[0], 'CRANE');
  assert.equal(b2.rows[1], '');
});

test('does not mutate previous state', () => {
  const b = createBoard();
  typeLetter(b, 'a');
  assert.equal(b.rows[0], '');
});

test('board finishes after 6 submitted rows', () => {
  let b = createBoard();
  for (let i = 0; i < 6; i++) b = submitRow(typeWord(b, 'crane'));
  assert.ok(isFinished(b));
  assert.equal(typeLetter(b, 'a'), b);
});
