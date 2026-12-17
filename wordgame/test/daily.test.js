import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dailyKey, saveDaily, loadDaily, loadDailyHinted, loadDailyHard, pruneDaily } from '../src/daily.js';
import { createBoard, typeLetter, submitGuess, PLAYING, WON, LOST } from '../src/board.js';
import { dailyWord } from '../src/modes.js';
import { WORD_LIST } from '../src/words.js';

function memStore() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    key: (i) => [...m.keys()][i] ?? null,
    get length() { return m.size; },
  };
}

const date = new Date(2026, 11, 17);
const answer = dailyWord(date, WORD_LIST);
const wrong = [...WORD_LIST].filter((w) => w !== answer);

function play(words) {
  let b = createBoard();
  for (const w of words) {
    for (const ch of w) b = typeLetter(b, ch);
    b = submitGuess(b, answer, WORD_LIST);
  }
  return b;
}

test('key is based on the date', () => {
  assert.match(dailyKey(date, 'en'), /2026-12-17/);
  assert.notEqual(dailyKey(date, 'en'), dailyKey(new Date(2026, 11, 18), 'en'));
});

test('guesses are saved and restored', () => {
  const s = memStore();
  const b = play([wrong[0], wrong[1]]);
  saveDaily(s, date, 'en', b);
  const r = loadDaily(s, date, 'en', answer, WORD_LIST);
  assert.deepEqual(r, b);
  assert.equal(r.status, PLAYING);
});

test('a won game stays won', () => {
  const s = memStore();
  saveDaily(s, date, 'en', play([wrong[0], answer]));
  assert.equal(loadDaily(s, date, 'en', answer, WORD_LIST).status, WON);
});

test('a lost game stays lost', () => {
  const s = memStore();
  saveDaily(s, date, 'en', play(wrong.slice(0, 6)));
  assert.equal(loadDaily(s, date, 'en', answer, WORD_LIST).status, LOST);
});

test('next date starts fresh', () => {
  const s = memStore();
  saveDaily(s, date, 'en', play([answer]));
  const next = new Date(2026, 11, 18);
  assert.deepEqual(loadDaily(s, next, 'en', dailyWord(next, WORD_LIST), WORD_LIST), createBoard());
});

test('bad saved data gives a fresh board', () => {
  const s = memStore();
  s.setItem(dailyKey(date, 'en'), 'not json');
  assert.deepEqual(loadDaily(s, date, 'en', answer, WORD_LIST), createBoard());
  s.setItem(dailyKey(date, 'en'), JSON.stringify(['ZZZZZ']));
  assert.deepEqual(loadDaily(s, date, 'en', answer, WORD_LIST), createBoard());
});

test('hint use is saved and restored with the guesses', () => {
  const s = memStore();
  const b = play([wrong[0]]);
  saveDaily(s, date, 'en', b);
  assert.equal(loadDailyHinted(s, date, 'en'), false);
  saveDaily(s, date, 'en', b, true);
  assert.equal(loadDailyHinted(s, date, 'en'), true);
  assert.deepEqual(loadDaily(s, date, 'en', answer, WORD_LIST), b);
});

test('old saves (plain array) still load, without a hint', () => {
  const s = memStore();
  s.setItem(dailyKey(date, 'en'), JSON.stringify([wrong[0]]));
  assert.deepEqual(loadDaily(s, date, 'en', answer, WORD_LIST), play([wrong[0]]));
  assert.equal(loadDailyHinted(s, date, 'en'), false);
  assert.equal(loadDailyHinted(memStore(), date, 'en'), false);
});

test('hard mode flag is saved, restored, and keeps the hint flag', () => {
  const s = memStore();
  const b = play([wrong[0]]);
  saveDaily(s, date, 'en', b, false, true);
  assert.equal(loadDailyHard(s, date, 'en'), true);
  assert.equal(loadDailyHinted(s, date, 'en'), false);
  assert.deepEqual(loadDaily(s, date, 'en', answer, WORD_LIST), b);
  saveDaily(s, date, 'en', b, true, true);
  assert.equal(loadDailyHard(s, date, 'en'), true);
  assert.equal(loadDailyHinted(s, date, 'en'), true);
  saveDaily(s, date, 'en', b, true, false);
  assert.equal(loadDailyHard(s, date, 'en'), false);
});

test('old saves load as not hard', () => {
  const s = memStore();
  s.setItem(dailyKey(date, 'en'), JSON.stringify([wrong[0]]));
  assert.equal(loadDailyHard(s, date, 'en'), false);
  s.setItem(dailyKey(date, 'en'), JSON.stringify({ guesses: [wrong[0]], hinted: true }));
  assert.equal(loadDailyHard(s, date, 'en'), false);
  assert.equal(loadDailyHinted(s, date, 'en'), true);
  assert.equal(loadDailyHard(memStore(), date, 'en'), false);
});

test('prune removes only older dates', () => {
  const s = memStore();
  s.setItem('wordgame.stats', '{}');
  s.setItem(dailyKey(new Date(2026, 11, 16), 'en'), '[]');
  s.setItem(dailyKey(date, 'en'), '[]');
  pruneDaily(s, date);
  assert.equal(s.getItem(dailyKey(new Date(2026, 11, 16), 'en')), null);
  assert.equal(s.getItem(dailyKey(date, 'en')), '[]');
  assert.equal(s.getItem('wordgame.stats'), '{}');
});
