import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CANONICAL_CHARACTERS } from '../data/characterCatalog';
import { createVisualRng, hashVisualSeed } from './rng';
import {
  clearVisualEventListeners,
  emitVisualEvent,
  onVisualEvent,
} from './visualEvents';
import {
  MAX_STAGGER_ITEMS,
  MOTION_DURATION,
  staggerDelayFor,
} from './motionPresets';
import {
  QUALITY_MATRIX,
  resolveQualityCapabilities,
  stepAdaptiveQuality,
  type FpsMonitorState,
} from './quality';
import { LruCacheIndex } from './assetCache';
import {
  ASSET_MANIFEST,
  getCompanyLogoAsset,
  getFullBodyRender,
  getPlaceholderSilhouette,
  hasFullBodyRender,
} from './assetManifest';
import { normalizeAudioBusVolumes } from '../audio/buses';
import { buildMatchChoreography, getBeatAtTime } from './choreography';
import type { SegmentOutcome } from '../types/game';
import { INITIAL_LEAGUES } from '../data/brands';
import { extractPlayerCompanyAndRivals } from '../data/ecosystemGenerator';
import {
  FREE_AGENT_POOL,
  INITIAL_RETIRED_LEGENDS,
  buildStarterRosterForConfig,
} from '../data/wrestlers';

test('visualRng is deterministic for the same seed and differs across seeds', () => {
  const a = createVisualRng('show_42_main');
  const b = createVisualRng('show_42_main');
  const c = createVisualRng('show_43_main');
  const seqA = [a.next(), a.next(), a.int(1, 100), a.range(0, 10)];
  const seqB = [b.next(), b.next(), b.int(1, 100), b.range(0, 10)];
  const seqC = [c.next(), c.next(), c.int(1, 100), c.range(0, 10)];
  assert.deepEqual(seqA, seqB);
  assert.notDeepEqual(seqA, seqC);
  assert.equal(hashVisualSeed('abc'), hashVisualSeed('abc'));
});

test('visualEvents dispatches and unsubscribes cleanly', () => {
  clearVisualEventListeners();
  const seen: string[] = [];
  const off = onVisualEvent('contract:stamp', (e) => seen.push(e.label ?? 'ok'));
  emitVisualEvent({ type: 'contract:stamp', label: 'signed' });
  off();
  emitVisualEvent({ type: 'contract:stamp', label: 'ignored' });
  assert.deepEqual(seen, ['signed']);
});

test('motion stagger caps delay at MAX_STAGGER_ITEMS (12)', () => {
  assert.equal(MAX_STAGGER_ITEMS, 12);
  assert.ok(MOTION_DURATION.micro >= 0.12 && MOTION_DURATION.micro <= 0.22);
  assert.ok(MOTION_DURATION.panel >= 0.25 && MOTION_DURATION.panel <= 0.4);
  assert.equal(staggerDelayFor(12), staggerDelayFor(99));
  assert.equal(staggerDelayFor(-3), 0);
});

test('adaptive visual quality drops below 40fps for 2s and upgrades cautiously', () => {
  let state: FpsMonitorState = { currentLevel: 'high', lowFpsDurationMs: 0, highFpsDurationMs: 0, lastFps: 60 };
  state = stepAdaptiveQuality(state, 32, 1000);
  assert.equal(state.currentLevel, 'high');
  state = stepAdaptiveQuality(state, 35, 1100);
  assert.equal(state.currentLevel, 'medium');

  let med: FpsMonitorState = { currentLevel: 'medium', lowFpsDurationMs: 0, highFpsDurationMs: 0, lastFps: 59 };
  med = stepAdaptiveQuality(med, 60, 2000);
  med = stepAdaptiveQuality(med, 60, 2000);
  assert.equal(med.currentLevel, 'medium');
  med = stepAdaptiveQuality(med, 60, 2000);
  assert.equal(med.currentLevel, 'high');
});

test('resolveQualityCapabilities enforces reduceMotion and reduceFlashes', () => {
  const reduced = resolveQualityCapabilities('high', 'high', true, false);
  assert.equal(reduced.level, 'minimal');
  assert.equal(reduced.particles, false);
  assert.equal(reduced.ropeTransition, false);

  const noFlash = resolveQualityCapabilities('high', 'high', false, true);
  assert.equal(noFlash.level, 'high');
  assert.equal(noFlash.flashEffects, false);
  assert.equal(QUALITY_MATRIX.high.particles, true);
});

test('LruCacheIndex enforces max entries and max byte caps', () => {
  const cache = new LruCacheIndex(3, 100);
  assert.deepEqual(cache.touch('a', 40), []);
  assert.deepEqual(cache.touch('b', 40), []);
  assert.deepEqual(cache.touch('c', 15), []);
  // Adding d pushes bytes > 100 and count > 3 -> evicts oldest ('a')
  const ev = cache.touch('d', 40);
  assert.ok(ev.includes('a'));
  assert.equal(cache.has('a'), false);
  assert.equal(cache.has('d'), true);
});

test('ASSET_MANIFEST entries all exist on disk and cover 11 official logos', () => {
  const root = process.cwd();
  const officialIds = [
    'us_apex', 'us_pacific', 'us_ironclad', 'us_lonestar',
    'mx_consejo', 'mx_vertigo', 'mx_furia',
    'jp_nippon', 'jp_osaka', 'uk_britannia', 'ca_maple',
  ];
  for (const id of officialIds) {
    const logo = getCompanyLogoAsset(id);
    assert.ok(logo, `Missing logo manifest entry for ${id}`);
    assert.ok(fs.existsSync(path.join(root, logo.replace(/^\//, ''))), `Missing logo file: ${logo}`);
  }
  for (const gender of ['M', 'F'] as const) {
    const sil = getPlaceholderSilhouette(gender);
    assert.ok(sil && fs.existsSync(path.join(root, sil.replace(/^\//, ''))));
  }
  const allPaths = [
    ...Object.values(ASSET_MANIFEST.logos),
    ...Object.values(ASSET_MANIFEST.textures),
    ...Object.values(ASSET_MANIFEST.placeholders),
    ...ASSET_MANIFEST.arenas,
    ...ASSET_MANIFEST.belts,
    ...ASSET_MANIFEST.gms,
    ...ASSET_MANIFEST.portraits,
    ...ASSET_MANIFEST.rosterPortraits,
    ...ASSET_MANIFEST.others,
  ];
  assert.ok(allPaths.length >= 300);
  for (const rel of allPaths) {
    assert.ok(fs.existsSync(path.join(root, rel.replace(/^\//, ''))), `Asset missing on disk: ${rel}`);
  }
  assert.ok(ASSET_MANIFEST.icons.length >= 100);
  for (const name of ASSET_MANIFEST.icons) {
    assert.ok(
      fs.existsSync(path.join(root, 'src', 'assets', 'icons', `${name}.png`)),
      `Icon PNG missing: ${name}.png`
    );
  }
  const gmRenderEntries = Object.entries(ASSET_MANIFEST.gmFullBodyRenders);
  assert.equal(gmRenderEntries.length, 12, 'Expected 12 exclusive GM full-body renders');
  for (const [id, paths] of gmRenderEntries) {
    const fullAbs = path.join(root, paths.full.replace(/^\//, ''));
    const thumbAbs = path.join(root, paths.thumb.replace(/^\//, ''));
    assert.ok(fs.existsSync(fullAbs), `Missing GM full render for ${id}`);
    assert.ok(fs.existsSync(thumbAbs), `Missing GM thumb render for ${id}`);
    assert.ok(fs.statSync(fullAbs).size <= 450 * 1024, `GM full render too large for ${id}`);
    assert.ok(fs.statSync(thumbAbs).size <= 90 * 1024, `GM thumb render too large for ${id}`);
  }
});

test('normalizeAudioBusVolumes clamps out-of-range values and uses master fallback', () => {
  const v = normalizeAudioBusVolumes({ music: 150, sfx: -10, crowd: 42 }, 65);
  assert.equal(v.master, 65);
  assert.equal(v.music, 100);
  assert.equal(v.sfx, 0);
  assert.equal(v.crowd, 42);
  assert.equal(v.ui, 70);
});

test('getFullBodyRender enforces strict identity approval and returns null for pending/missing', () => {
  assert.equal(hasFullBodyRender('cal_1'), true);
  assert.ok(getFullBodyRender('cal_1', 'full')?.endsWith('.webp'));
  assert.equal(hasFullBodyRender('leg_1'), true);
  assert.equal(hasFullBodyRender('non_existent_wrestler'), false);
  assert.equal(getFullBodyRender('non_existent_wrestler', 'full'), null);
  assert.equal(getFullBodyRender('non_existent_wrestler', 'thumb'), null);
  assert.equal(getFullBodyRender(undefined), null);
});

test('all active full-body renders exist on disk, are approved, and stay under 450 KB / 90 KB budgets', () => {
  const root = process.cwd();
  const entries = Object.entries(ASSET_MANIFEST.fullBodyRenders);
  assert.ok(entries.length >= 18, `Expected at least 18 approved Tier S renders, got ${entries.length}`);
  for (const [id, paths] of entries) {
    assert.equal(paths.identityStatus, 'approved', `Non-approved render leaked into manifest for ${id}`);
    assert.ok(!ASSET_MANIFEST.rejectedRenderIds.includes(id), `Rejected render ${id} leaked into active manifest`);
    const fullAbs = path.join(root, paths.full.replace(/^\//, ''));
    const thumbAbs = path.join(root, paths.thumb.replace(/^\//, ''));
    assert.ok(fs.existsSync(fullAbs), `Missing full render for ${id}`);
    assert.ok(fs.existsSync(thumbAbs), `Missing thumb render for ${id}`);
    assert.ok(fs.statSync(fullAbs).size <= 450 * 1024, `Full render too large for ${id}`);
    assert.ok(fs.statSync(thumbAbs).size <= 90 * 1024, `Thumb render too large for ${id}`);
  }
  const rejectedDir = path.join(root, 'src', 'assets', 'renders', '_rejected', 'full');
  assert.ok(fs.existsSync(rejectedDir), 'Archived _rejected/full directory should exist');
  const rejectedFiles = fs.readdirSync(rejectedDir).filter((f) => f.endsWith('.webp'));
  assert.ok(rejectedFiles.length >= 13, 'Archived rejected v1.1 mismatch renders should remain preserved in _rejected/full/');
});

test('render-factory queue.json is generated from closed 206-character catalog at 100% coverage', () => {
  const queuePath = path.join(process.cwd(), 'docs', 'render-factory', 'queue.json');
  assert.ok(fs.existsSync(queuePath));
  const queue = JSON.parse(fs.readFileSync(queuePath, 'utf8'));
  assert.equal(queue.stats.totalUniqueWrestlers, 206);
  assert.equal(queue.stats.doneFullBody, 206);
  assert.equal(queue.stats.coveragePercent, 100);
  assert.equal(queue.items.length, 206);
  const cal1 = queue.items.find((x: { id: string }) => x.id === 'cal_1');
  assert.ok(cal1 && cal1.status === 'done');
});

const SAMPLE_MATCH_SEG: SegmentOutcome = {
  slotIndex: 3,
  slotLabel: 'Evento Estelar',
  category: 'combate',
  matchOrPromoName: 'Campeonato Mundial',
  participants: ['El Jaguar Solís', 'Relámpago Solís'],
  winnerName: 'El Jaguar Solís',
  starRating: 4.5,
  crowdReaction: 'Ovación de pie',
  storyNarrative: 'Combate memorable',
  highlights: ['Tope suicida'],
  titleChanged: 'Campeonato Mundial CAL',
  rivalryHeatDelta: 12,
};

test('buildMatchChoreography is deterministic for same showSeed and never mutates segment', () => {
  const snapshot = JSON.stringify(SAMPLE_MATCH_SEG);
  const a = buildMatchChoreography(SAMPLE_MATCH_SEG, 'week_7');
  const b = buildMatchChoreography(SAMPLE_MATCH_SEG, 'week_7');
  assert.deepEqual(a, b);
  assert.equal(JSON.stringify(SAMPLE_MATCH_SEG), snapshot);
  assert.equal(a.winnerSide, -1);
  assert.equal(a.isTitleChange, true);
  assert.equal(a.isClassic, true);
});

test('buildMatchChoreography includes 1-2-3 count and confetti celebration for title changes', () => {
  const c = buildMatchChoreography(SAMPLE_MATCH_SEG, 'week_7');
  const counts = c.beats.filter((b) => b.phase === 'count').map((b) => b.countNumber);
  assert.deepEqual(counts, [1, 2, 3]);
  const last = c.beats[c.beats.length - 1];
  assert.equal(last.phase, 'celebration');
  assert.equal(last.fxKind, 'confetti');
});

test('getBeatAtTime resolves start, middle, and clamped finished states cleanly', () => {
  const c = buildMatchChoreography(SAMPLE_MATCH_SEG, 'week_7');
  const start = getBeatAtTime(c, 0);
  assert.equal(start.index, 0);
  assert.equal(start.finished, false);
  const end = getBeatAtTime(c, c.totalDurationMs + 5000);
  assert.equal(end.finished, true);
  assert.equal(end.progress, 1);
});

test('buildMatchChoreography handles promo segments with concise two-beat flow', () => {
  const promo: SegmentOutcome = {
    ...SAMPLE_MATCH_SEG,
    category: 'segmento',
    participants: ['El Jaguar Solís'],
    titleChanged: undefined,
    starRating: 3.5,
  };
  const c = buildMatchChoreography(promo, 'week_8');
  assert.equal(c.isPromo, true);
  assert.equal(c.beats.length, 2);
});

test('extractPlayerCompanyAndRivals keeps ALL 206 canonical characters aligned with zero duplicates', () => {
  assert.equal(CANONICAL_CHARACTERS.length, 206);
  const canonicalUrls = new Set<string>();
  for (const c of CANONICAL_CHARACTERS) {
    assert.equal(c.portraitUrl, `/src/assets/portraits_canonical/${c.id}.webp`);
    assert.equal(canonicalUrls.has(c.portraitUrl), false, `Duplicate canonical portraitUrl ${c.portraitUrl} on ${c.id}`);
    canonicalUrls.add(c.portraitUrl);
  }

  for (const league of INITIAL_LEAGUES) {
    const starterPool = buildStarterRosterForConfig('equilibrado', league.country);
    const freeAgents = FREE_AGENT_POOL.map((w) => ({
      ...w,
      avatar: { ...w.avatar },
      contract: { ...w.contract, clauses: [...w.contract.clauses] },
    }));
    const legends = INITIAL_RETIRED_LEGENDS.map((w) => ({
      ...w,
      avatar: { ...w.avatar },
      contract: { ...w.contract, clauses: [...w.contract.clauses] },
    }));
    const eco = extractPlayerCompanyAndRivals(
      {
        name: league.name,
        shortCode: league.shortCode,
        country: league.country,
        city: league.city,
        focus: 'tecnica',
        primaryColor: league.accentColor,
        campaignLength: 0,
        rosterQuality: 'equilibrado',
        difficulty: 'normal',
        managedCompanyId: league.id,
        vacantTitlesStart: false,
      },
      starterPool,
      freeAgents,
      legends
    );
    const allWrestlers = [
      ...eco.playerRoster,
      ...eco.leagues.flatMap((l) => l.roster),
      ...freeAgents,
      ...legends,
    ];
    const seen = new Set<string>();
    for (const w of allWrestlers) {
      if (!w.portraitUrl) continue;
      assert.equal(seen.has(w.portraitUrl), false, `Duplicate portrait ${w.portraitUrl} in takeover ${league.id}`);
      seen.add(w.portraitUrl);
    }
    const byId = new Map(allWrestlers.map((w) => [w.id, w]));

    for (const c of CANONICAL_CHARACTERS) {
      if (c.pool === 'starter') continue; // Custom starters only appear in custom careers
      const w = byId.get(c.id);
      assert.ok(w, `Missing canonical wrestler ${c.id} for takeover ${league.id}`);
      assert.equal(w.name, c.name, `Name drift for ${c.id} in takeover ${league.id}`);
      assert.equal(w.age, c.age, `Age drift for ${c.id} in takeover ${league.id}`);
      assert.equal(
        w.portraitUrl,
        c.portraitUrl,
        `Portrait drift for ${c.id} (${w.name}) in takeover ${league.id}`
      );
    }
  }

  for (const quality of ['novato', 'equilibrado', 'estelar'] as const) {
    const starterPool = buildStarterRosterForConfig(quality, 'MX');
    const freeAgents = FREE_AGENT_POOL.map((w) => ({
      ...w,
      avatar: { ...w.avatar },
      contract: { ...w.contract, clauses: [...w.contract.clauses] },
    }));
    const legends = INITIAL_RETIRED_LEGENDS.map((w) => ({
      ...w,
      avatar: { ...w.avatar },
      contract: { ...w.contract, clauses: [...w.contract.clauses] },
    }));
    const eco = extractPlayerCompanyAndRivals(
      {
        name: 'Custom Test Fed',
        shortCode: 'CTF',
        country: 'MX',
        city: 'CDMX',
        focus: 'tecnica',
        primaryColor: '#E5A93C',
        campaignLength: 0,
        rosterQuality: quality,
        difficulty: 'normal',
        managedCompanyId: undefined,
        vacantTitlesStart: false,
      },
      starterPool,
      freeAgents,
      legends
    );
    const allWrestlers = [
      ...eco.playerRoster,
      ...eco.leagues.flatMap((l) => l.roster),
      ...freeAgents,
      ...legends,
    ];
    const seen = new Set<string>();
    for (const w of allWrestlers) {
      if (!w.portraitUrl) continue;
      assert.equal(seen.has(w.portraitUrl), false, `Duplicate portrait ${w.portraitUrl} in custom ${quality}`);
      seen.add(w.portraitUrl);
    }
    const byId = new Map(allWrestlers.map((w) => [w.id, w]));
    for (const c of CANONICAL_CHARACTERS) {
      const w = byId.get(c.id);
      if (!w) continue;
      assert.equal(
        w.portraitUrl,
        c.portraitUrl,
        `Portrait drift for ${c.id} (${w.name}) in custom ${quality}`
      );
    }
  }
});
