import assert from 'node:assert/strict';
import test from 'node:test';
import {
  APP_THEMES,
  DEFAULT_THEME_ID,
  getThemeMeta,
  normalizeThemeId,
} from './theme.ts';

test('APP_THEMES provides 6 unique high-contrast themes including default and dark mode', () => {
  assert.equal(APP_THEMES.length, 6);
  const ids = new Set(APP_THEMES.map((t) => t.id));
  assert.equal(ids.size, 6);
  assert.ok(ids.has(DEFAULT_THEME_ID));
  assert.ok(APP_THEMES.some((t) => t.isDark));
  assert.ok(APP_THEMES.some((t) => !t.isDark));
});

test('normalizeThemeId falls back to default for empty or unknown values', () => {
  assert.equal(normalizeThemeId(undefined), DEFAULT_THEME_ID);
  assert.equal(normalizeThemeId(''), DEFAULT_THEME_ID);
  assert.equal(normalizeThemeId('pelangi'), DEFAULT_THEME_ID);
  assert.equal(normalizeThemeId('biru_langit'), 'biru_langit');
  assert.equal(normalizeThemeId('  MALAM '), 'malam');
});

test('getThemeMeta returns accurate metadata for each theme', () => {
  const lavender = getThemeMeta('lavender');
  assert.equal(lavender.label, 'Ungu Lavender');
  assert.equal(lavender.isDark, false);

  const malam = getThemeMeta('malam');
  assert.equal(malam.isDark, true);
});
