import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('AC1: gear button sits next to the ? button', () => {
  assert.match(html, /id="help-open"[^]*?id="settings-open"/);
  const group = html.match(/<div id="top-buttons">([^]*?)<\/div>/)[1];
  assert.match(group, /help-open/);
  assert.match(group, /settings-open/);
});

test('AC3: language, hard mode and colour-blind live inside the settings panel', () => {
  const panel = html.match(/<div id="settings-panel"[^]*?<button type="button" id="settings-close">/)[0];
  assert.match(panel, /data-lang="en"/);
  assert.match(panel, /data-lang="da"/);
  assert.match(panel, /id="hard-mode"/);
  assert.match(panel, /id="colourblind-mode"/);
});

test('AC5: mode controls stay outside the settings panel', () => {
  const panelStart = html.indexOf('id="settings-overlay"');
  const modes = html.indexOf('id="modes"');
  assert.ok(modes < panelStart);
  assert.match(html, /id="new-practice"/);
});

test('AC4: close button, Escape and outside click close the panel; typing is ignored while open', () => {
  assert.match(html, /settings-close'\)\.addEventListener\('click', closeSettings\)/);
  assert.match(html, /e\.target === settingsOverlay/);
  assert.match(html, /!settingsOverlay\.hidden\) \{\s*if \(e\.key === 'Escape'\) closeSettings\(\);\s*return;/);
});

test('settings overlay is drawn on top like the help panel', () => {
  assert.match(html, /#settings-overlay \{ position: fixed; inset: 0; z-index: 1000;/);
});
