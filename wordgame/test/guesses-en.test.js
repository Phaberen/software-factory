import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GUESSES_EN } from '../src/data/guesses-en.js';
import { WORD_LIST, GUESS_LIST_EN, isValidWord } from '../src/words.js';
import { DANISH_WORD_LIST } from '../src/words-da.js';
import { createBoard, typeLetter, submitGuess } from '../src/board.js';
import { dailyWord, practiceWord } from '../src/modes.js';
import { suggestHint } from '../src/hint.js';

const type = (b, s) => [...s].reduce((x, c) => typeLetter(x, c), b);
const guess = (word, list = WORD_LIST) => submitGuess(type(createBoard(), word), 'CRANE', list);
const accepted = (b) => b.current === 1;

test('AC1: a word from the guess list is accepted in English mode', () => {
  assert.ok(accepted(guess('goofy')));
  assert.ok(accepted(guess('goofy', undefined)));
  assert.ok(accepted(guess('aahed')));
});

test('AC1: every word in the guess list is accepted', () => {
  const words = GUESSES_EN.trim().split(/\s+/);
  assert.equal(words.length, 15921);
  for (const w of words) assert.ok(GUESS_LIST_EN.has(w.toUpperCase()), w);
});

test('AC2: common words remain valid guesses', () => {
  for (const w of WORD_LIST) assert.ok(GUESS_LIST_EN.has(w), w);
  assert.ok(accepted(guess('crane')));
});

test('AC3: words in neither list are rejected', () => {
  assert.ok(!accepted(guess('zzzzz')));
  assert.ok(!accepted(guess('qxqxq', undefined)));
  assert.ok(!GUESS_LIST_EN.has('ZZZZZ'));
});

test('AC4: answers, practice words and hints stay on the common list', () => {
  const before = WORD_LIST.size;
  assert.ok(!WORD_LIST.has('GOOFY'));
  assert.ok(WORD_LIST.size < GUESS_LIST_EN.size);
  assert.equal(WORD_LIST.size, before);
  for (let d = 1; d <= 28; d++) assert.ok(WORD_LIST.has(dailyWord(new Date(2026, 0, d))));
  for (const r of [0, 0.3, 0.5, 0.99]) assert.ok(WORD_LIST.has(practiceWord(new Date(2026, 0, 1), () => r)));
  const b = submitGuess(type(createBoard(), 'goofy'), 'PLANT', WORD_LIST);
  assert.ok(WORD_LIST.has(suggestHint(b, 'PLANT', WORD_LIST)));
});

test('Danish mode is unchanged', () => {
  assert.ok(!accepted(guess('goofy', DANISH_WORD_LIST)));
  assert.ok(!isValidWord('goofy'));
});
