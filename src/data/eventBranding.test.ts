import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  EVENT_BRANDS,
  FLAGSHIP_BRAND_KEYS,
  getAllEventBrands,
  getCountryTourAccent,
  getEventBrand,
  resolveEventBrandKey,
} from './eventBranding';
import type { SpecialShowType, ThemedShowId, TournamentFormat } from '../types/game';

test('every flagship event brand points to an existing generated image asset', () => {
  assert.equal(FLAGSHIP_BRAND_KEYS.length, 6);
  for (const key of FLAGSHIP_BRAND_KEYS) {
    const spec = getEventBrand(key);
    assert.ok(spec.logoImagePath, `${key} should have a generated logoImagePath`);
    const diskPath = path.resolve(process.cwd(), spec.logoImagePath.replace(/^\//, ''));
    assert.equal(fs.existsSync(diskPath), true, `Missing image file on disk for ${key}: ${diskPath}`);
  }
});

test('all event brands define complete copyright-safe identity, colors, and animation metadata', () => {
  const all = getAllEventBrands();
  assert.ok(all.length >= 16);
  const banned = /wrestlemania|royal rumble|king of the ring|night of champions|summer ?slam/i;

  for (const brand of all) {
    assert.ok(brand.name.length > 0);
    assert.ok(brand.kicker.length > 0);
    assert.ok(brand.tagline.length > 0);
    assert.match(brand.primaryHex, /^#[0-9a-f]{6}$/i);
    assert.match(brand.secondaryHex, /^#[0-9a-f]{6}$/i);
    assert.ok(brand.animationClass.startsWith('evt-anim-'));
    assert.ok(brand.stingerDurationMs >= 1500 && brand.stingerDurationMs <= 3500);
    assert.equal(banned.test(`${brand.name} ${brand.kicker} ${brand.tagline}`), false, `Trademarked text leaked in ${brand.key}`);
  }
});

test('resolveEventBrandKey maps every special show type, themed show, and tournament format', () => {
  const showTypes: SpecialShowType[] = [
    'semanal',
    'ppv',
    'tematico',
    'gira_internacional',
    'aniversario',
    'magno_evento',
  ];
  for (const showType of showTypes) {
    const key = resolveEventBrandKey({
      showType,
      themeId: showType === 'tematico' ? 'jaula_de_acero' : undefined,
    });
    assert.ok(EVENT_BRANDS[key], `Missing brand for showType=${showType}`);
  }

  const themes: ThemedShowId[] = [
    'jaula_de_acero',
    'choque_aereo',
    'noche_hardcore',
    'noche_de_campeones',
    'clasico_tecnico',
    'retorno_de_leyendas',
  ];
  for (const themeId of themes) {
    assert.equal(resolveEventBrandKey({ showType: 'tematico', themeId }), themeId);
  }

  const formats: TournamentFormat[] = [
    'eliminatoria',
    'round_robin',
    'king_of_the_ring',
    'royal_rumble',
    'tag_team',
  ];
  for (const tournamentFormat of formats) {
    assert.equal(resolveEventBrandKey({ tournamentFormat }), tournamentFormat);
  }

  assert.equal(resolveEventBrandKey({ showType: 'magno_evento' }), 'magno_evento');
  assert.equal(resolveEventBrandKey({ showType: 'ppv' }), 'ppv');
  assert.equal(getCountryTourAccent('JP')?.code, 'JP');
  assert.equal(getCountryTourAccent('MX')?.code, 'MX');
});
