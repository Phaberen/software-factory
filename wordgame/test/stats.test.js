import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyStats, recordGame, winPercentage, loadStats, saveStats } from '../src/stats.js';

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
}

test('AC1: games played increments after each game', () => {
  let s = emptyStats();
  s = recordGame(s, true, 3);
  s = recordGame(s, false);
  assert.equal(s.played, 2);
});

test('AC2: win percentage', () => {
  assert.equal(winPercentage(emptyStats()), 0);
  let s = emptyStats();
  s = recordGame(s, true, 2);
  s = recordGame(s, false);
  s = recordGame(s, false);
  s = recordGame(s, true, 4);
  assert.equal(winPercentage(s), 50);
});

test('AC3/AC4: current and best streak', () => {
  let s = emptyStats();
  s = recordGame(s, true, 1);
  s = recordGame(s, true, 1);
  assert.equal(s.currentStreak, 2);
  assert.equal(s.bestStreak, 2);
  s = recordGame(s, false);
  assert.equal(s.currentStreak, 0);
  assert.equal(s.bestStreak, 2);
  s = recordGame(s, true, 1);
  assert.equal(s.currentStreak, 1);
  assert.equal(s.bestStreak, 2);
});

test('AC5: tries for each win are recorded, losses are not', () => {
  let s = emptyStats();
  s = recordGame(s, true, 4);
  s = recordGame(s, false);
  s = recordGame(s, true, 2);
  assert.deepEqual(s.winTries, [4, 2]);
});

test('recordGame does not mutate its input', () => {
  const s = emptyStats();
  recordGame(s, true, 3);
  assert.deepEqual(s, emptyStats());
});

test('AC6: stats persist through storage', () => {
  const st = fakeStorage();
  const s = recordGame(emptyStats(), true, 5);
  saveStats(st, s);
  assert.deepEqual(loadStats(st), s);
});

test('AC6: missing or corrupt storage gives empty stats', () => {
  const st = fakeStorage();
  assert.deepEqual(loadStats(st), emptyStats());
  st.setItem('wordgame.stats', 'not json');
  assert.deepEqual(loadStats(st), emptyStats());
  st.setItem('wordgame.stats', '{"played":"x"}');
  assert.deepEqual(loadStats(st), emptyStats());
});
