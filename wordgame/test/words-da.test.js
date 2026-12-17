import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DANISH_WORD_LIST } from '../src/words-da.js';

const REMOVED = ['HÅNDE', 'JÆGTE', 'BØRNE', 'BARNE', 'FELLE', 'HAMME', 'HEMME', 'FUNDE', 'PAKET', 'FEDER', 'RADER'];

test('AC1: removed non-Danish words are not in the Danish list', () => {
  for (const w of REMOVED) assert.ok(!DANISH_WORD_LIST.has(w), w);
});

test('AC2: no word appears twice in the Danish word list source', () => {
  const src = readFileSync(new URL('../src/words-da.js', import.meta.url), 'utf8');
  const body = src.match(/`([^`]*)`/)[1];
  const words = body.trim().split(/\s+/).map((w) => w.toUpperCase());
  const dupes = words.filter((w, i) => words.indexOf(w) !== i);
  assert.deepEqual(dupes, []);
  for (const w of REMOVED) assert.ok(!words.includes(w), w);
});
