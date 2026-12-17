import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DANISH_WORD_LIST } from '../src/words-da.js';
import { isValidWord } from '../src/words.js';
import { createBoard, typeLetter, submitGuess, WON } from '../src/board.js';
import { keyRows, keyStatuses } from '../src/keyboard.js';
import { scoreGuess } from '../src/scoring.js';
import { dailyWord, practiceWord } from '../src/modes.js';

const type = (b, s, lang = 'da') => [...s].reduce((x, c) => typeLetter(x, c, lang), b);

test('AC4: Danish list has a few hundred 5-letter words incl. æ ø å', () => {
  assert.ok(DANISH_WORD_LIST.size >= 200);
  for (const w of DANISH_WORD_LIST) assert.equal([...w].length, 5, w);
  for (const ch of 'ÆØÅ') assert.ok([...DANISH_WORD_LIST].some((w) => w.includes(ch)), ch);
});

test('AC2: Danish keyboard has Æ Ø Å, English does not', () => {
  const da = keyRows('da').flat();
  for (const ch of 'ÆØÅ') assert.ok(da.includes(ch));
  assert.ok(!keyRows('en').flat().includes('Æ'));
});

test('AC7: æøå typeable in Danish mode only', () => {
  assert.equal(type(createBoard(), 'æøå').rows[0], 'ÆØÅ');
  assert.equal(type(createBoard(), 'æ', 'en').rows[0], '');
});

test('AC5/AC6: Danish words validate, win, score and colour keys', () => {
  assert.ok(isValidWord('besøg', DANISH_WORD_LIST));
  assert.ok(!isValidWord('besøg'));
  const b = submitGuess(type(createBoard(), 'besøg'), 'BESØG', DANISH_WORD_LIST);
  assert.equal(b.status, WON);
  assert.deepEqual(scoreGuess('ÆBLER', 'BÆLTE').slice(0, 2), ['present', 'present']);
  assert.equal(keyStatuses(b, 'BESØG')['Ø'], 'correct');
  const w = dailyWord(new Date(2026, 0, 1), DANISH_WORD_LIST);
  assert.ok(DANISH_WORD_LIST.has(w));
  assert.ok(DANISH_WORD_LIST.has(practiceWord(new Date(2026, 0, 1), () => 0.5, DANISH_WORD_LIST)));
});

test('AC1: index.html has the language switch', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /data-lang="da"/);
  assert.match(html, /data-lang="en"/);
});
