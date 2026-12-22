import test from 'node:test';
import assert from 'node:assert/strict';
import { es } from './es';
import { en } from './en';
import { formatCurrency, formatDate, formatNumber, getLocale, setLocale, t } from './index';

test('i18n: es and en have identical keys and no empty values', () => {
  const esKeys = Object.keys(es).sort();
  const enKeys = Object.keys(en).sort();
  assert.deepEqual(enKeys, esKeys, 'es and en translation keys must match exactly');

  for (const key of esKeys) {
    const esVal = es[key as keyof typeof es];
    const enVal = en[key as keyof typeof en];
    assert.ok(typeof esVal === 'string' && esVal.trim().length > 0, `Empty es value for ${key}`);
    assert.ok(typeof enVal === 'string' && enVal.trim().length > 0, `Empty en value for ${key}`);
  }
});

test('i18n: interpolation replaces params and switches locales cleanly', () => {
  const prev = getLocale();
  try {
    setLocale('es');
    assert.equal(t('settings.about.version', { version: '1.0.0' }), 'Versión 1.0.0');
    assert.equal(t('saves.backupsBtn', { count: 2 }), 'Copias (2/3)');

    setLocale('en');
    assert.equal(t('settings.about.version', { version: '1.0.0' }), 'Version 1.0.0');
    assert.equal(t('saves.backupsBtn', { count: 2 }), 'Backups (2/3)');

    // Unknown placeholder stays intact safely
    assert.equal(t('sim.start', {}), 'Simulate {weeks} wks');
  } finally {
    setLocale(prev);
  }
});

test('i18n: formatNumber, formatCurrency and formatDate respect active locale', () => {
  assert.equal(formatNumber(1234567, undefined, 'en'), '1,234,567');
  assert.match(formatNumber(1234567, undefined, 'es'), /1[.\s]234[.\s]567/);
  assert.equal(formatCurrency(-25000, 'en'), '-$25,000');
  const d = new Date('2026-06-15T12:00:00Z');
  assert.ok(formatDate(d, { month: 'short', year: 'numeric' }, 'en').length > 0);
  assert.ok(formatDate(d, { month: 'short', year: 'numeric' }, 'es').length > 0);
});
