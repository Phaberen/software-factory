import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('AC1: shake animation lasts 400 ms', () => {
  assert.match(html, /\.row\.shake\s*\{\s*animation:\s*shake 400ms/);
  assert.match(html, /@keyframes shake/);
});

test('AC2: short guess shows Not enough letters', () => {
  assert.ok(html.includes("'Not enough letters'"));
});

test('AC3: shake is skipped for reduced motion', () => {
  assert.match(html, /prefers-reduced-motion: reduce\) \{ \.row\.shake \{ animation: none/);
  assert.match(html, /function shakeRow\(r\) \{\s*if \(prefersReducedMotion\(\)\) return;/);
});
