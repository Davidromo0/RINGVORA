import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VIRAL_NEWS_THRESHOLD,
  classifyViralTag,
  curateViralNewsFeed,
  isViralNewsItem,
  pickMegaEventName,
  scoreNewsVirality,
} from './viralNews';
import { createInitialCareer } from '../app/createInitialCareer';
import { simulateRivalEcosystemWeek } from './rivalAI';
import type { WorldNewsItem } from '../types/game';

function baseItem(overrides: Partial<WorldNewsItem>): WorldNewsItem {
  return {
    id: overrides.id ?? 'wn_test_1',
    week: overrides.week ?? 10,
    leagueId: overrides.leagueId ?? 'us_apex',
    leagueName: overrides.leagueName ?? 'Apex Pro Wrestling',
    country: overrides.country ?? 'US',
    scope: overrides.scope ?? 'internacional',
    category: overrides.category ?? 'historia_interna',
    headline: overrides.headline ?? 'Noticia de prueba',
    detail: overrides.detail ?? 'Detalle de prueba en el circuito mundial.',
    ...overrides,
  };
}

test('pickMegaEventName returns authentic regional PPV names without generic fallback', () => {
  const usName = pickMegaEventName('APW', 'Apex Pro', 4, 'US');
  const mxName = pickMegaEventName('CAL', 'Consejo Azteca', 8, 'MX');
  const jpName = pickMegaEventName('NPJ', 'Nippon Pro', 12, 'JP');
  const ukName = pickMegaEventName('BPW', 'British Pro', 16, 'UK');

  assert.ok(usName.startsWith('APW: '));
  assert.ok(mxName.startsWith('CAL: '));
  assert.ok(jpName.startsWith('NPJ: '));
  assert.ok(ukName.startsWith('BPW: '));
  assert.doesNotMatch(usName, /Gran Evento S\d+/);
  assert.doesNotMatch(mxName, /Gran Evento S\d+/);
  assert.doesNotMatch(jpName, /Gran Evento S\d+/);
  assert.doesNotMatch(ukName, /Gran Evento S\d+/);
});

test('scoreNewsVirality and isViralNewsItem elevate bombshells and filter mundane filler', () => {
  const leaderShift = baseItem({
    category: 'economia',
    eventKind: 'cambio_lider',
    headline: 'Terremoto mundial: APW asume el #1',
  });
  const longReignEnd = baseItem({
    category: 'campeonato',
    eventKind: 'fin_reinado',
    headline: 'Fin de una era en el título mundial',
  });
  const layoff = baseItem({
    category: 'crisis',
    eventKind: 'despido_masivo',
    headline: 'Recortes de emergencia: despiden a dos figuras',
  });
  const minorInjury = baseItem({
    category: 'lesion',
    headline: 'Baja leve en vestidor',
    detail: 'Estará fuera 1 sem. por golpe menor.',
  });
  const mundaneWrap = baseItem({
    category: 'historia_interna',
    headline: 'Rivalidad semanal',
    detail: 'Los luchadores cerraron su capítulo semanal sin grandes sorpresas.',
  });

  assert.ok(scoreNewsVirality(leaderShift) >= 90);
  assert.ok(isViralNewsItem(leaderShift));
  assert.equal(classifyViralTag(scoreNewsVirality(leaderShift), leaderShift), 'BOMBAZO');

  assert.ok(scoreNewsVirality(longReignEnd) >= 86);
  assert.ok(isViralNewsItem(longReignEnd));

  assert.ok(scoreNewsVirality(layoff) >= 80);
  assert.equal(classifyViralTag(scoreNewsVirality(layoff), layoff), 'ÚLTIMA HORA');

  assert.ok(scoreNewsVirality(minorInjury) < VIRAL_NEWS_THRESHOLD);
  assert.equal(isViralNewsItem(minorInjury), false);

  assert.ok(scoreNewsVirality(mundaneWrap) < 40);
  assert.equal(isViralNewsItem(mundaneWrap), false);
});

test('scoreNewsVirality infers scores cleanly for legacy news items without metadata', () => {
  const legacyHof = baseItem({
    category: 'historico',
    headline: 'Ingreso al Salón de la Fama',
    detail: 'La leyenda recibe el mayor honor del circuito.',
  });
  const legacyPrecontract = baseItem({
    category: 'fichaje',
    headline: 'Jugador sigue de cerca un precontrato',
    detail: 'Acuerdo sin costo de traspaso para un talento menor.',
  });

  assert.ok(scoreNewsVirality(legacyHof) >= 86);
  assert.equal(classifyViralTag(scoreNewsVirality(legacyHof), legacyHof), 'BOMBAZO');
  assert.ok(scoreNewsVirality(legacyPrecontract) < VIRAL_NEWS_THRESHOLD);
});

test('curateViralNewsFeed deduplicates, drops <40 filler, ranks bombshell first, and caps non-viral archive per week', () => {
  const items: WorldNewsItem[] = [
    baseItem({
      id: 'filler_1',
      week: 12,
      category: 'historia_interna',
      headline: 'Cierre rutinario',
      detail: 'cerraron su capítulo semanal.',
    }),
    baseItem({
      id: 'mid_1',
      week: 12,
      category: 'alianza',
      headline: 'Nueva alianza A',
      virality: 54,
    }),
    baseItem({
      id: 'mid_2',
      week: 12,
      category: 'alianza',
      headline: 'Nueva alianza B',
      virality: 52,
    }),
    baseItem({
      id: 'mid_3',
      week: 12,
      category: 'alianza',
      headline: 'Nueva alianza C',
      virality: 50,
    }),
    baseItem({
      id: 'viral_old',
      week: 11,
      category: 'campeonato',
      eventKind: 'fin_reinado',
      headline: 'Fin de reinado histórico',
      virality: 90,
    }),
    baseItem({
      id: 'viral_new',
      week: 12,
      category: 'economia',
      eventKind: 'cambio_lider',
      headline: 'Cambio de #1 mundial',
      virality: 95,
    }),
    baseItem({
      id: 'viral_new_dup_id',
      week: 12,
      category: 'economia',
      eventKind: 'cambio_lider',
      headline: 'Cambio de #1 mundial',
      virality: 95,
    }),
    baseItem({
      id: 'viral_new_id_but_same_headline',
      week: 12,
      category: 'economia',
      eventKind: 'cambio_lider',
      headline: '  cambio de #1 mundial  ',
      virality: 95,
    }),
  ];

  // Fix duplicate id test case explicitly
  items[6] = { ...items[6], id: 'viral_new' };

  const curated = curateViralNewsFeed(items, 50);

  // Portada must be newest week's highest-virality bombshell
  assert.equal(curated[0].id, 'viral_new');
  assert.equal(curated[0].viralTag, 'BOMBAZO');

  // Filler dropped and duplicates removed
  assert.equal(curated.some((i) => i.id === 'filler_1'), false);
  assert.equal(curated.filter((i) => i.headline.toLowerCase().includes('cambio de #1 mundial')).length, 1);

  // Only 2 non-viral archive items kept for week 12
  const week12NonViral = curated.filter((i) => i.week === 12 && (i.virality ?? 0) < VIRAL_NEWS_THRESHOLD);
  assert.equal(week12NonViral.length, 2);

  // Older week viral bombshell remains after week 12
  const oldIdx = curated.findIndex((i) => i.id === 'viral_old');
  assert.ok(oldIdx > 0);
});

test('simulateRivalEcosystemWeek triggers emergency layoff and viral despido_masivo news on distressed rival', () => {
  const career = createInitialCareer({
    name: 'Test Promo',
    shortCode: 'TST',
    country: 'MX',
    city: 'Ciudad de México',
    focus: 'espectaculo',
    primaryColor: '#10B981',
    campaignLength: 24,
    rosterQuality: 'equilibrado',
    difficulty: 'normal',
    managedCompanyId: 'mx_consejo',
  });

  // Pick a rival with >= 17 healthy non-champ candidates and put it into severe financial distress
  const targetIdx = career.leagues.findIndex((l) => l.roster.length >= 17);
  assert.ok(targetIdx >= 0, 'expected at least one rival with >= 17 wrestlers');

  const initialFreeAgentIds = new Set(career.freeAgents.map((w) => w.id));
  const targetLeagueId = career.leagues[targetIdx].id;
  const targetRosterBefore = career.leagues[targetIdx].roster.length;

  const leagues = career.leagues.map((l, idx) =>
    idx === targetIdx
      ? {
          ...l,
          budget: 50000,
          fans: Math.min(l.fans, 14000),
          lockerRoomMood: 'tenso' as const,
          roster: l.roster.map((w) => ({
            ...w,
            salary: Math.max(w.salary, 32000),
            injuredWeeks: 0,
            tagTeamId: null,
            specialReturnWeeks: undefined,
          })),
        }
      : l
  );

  const out = simulateRivalEcosystemWeek({
    leagues,
    freeAgents: career.freeAgents,
    retiredLegends: career.retiredLegends,
    playerCountry: career.brand.country,
    counterProgramActive: false,
    isPPV: false,
    diffRivalBoost: 0,
    week: 6,
    yearTick: false,
  });

  const updatedTarget = out.updatedLeagues.find((l) => l.id === targetLeagueId);
  assert.ok(updatedTarget);
  assert.ok(updatedTarget.roster.length >= 14, `roster dropped below floor: ${updatedTarget.roster.length}`);
  assert.ok(
    updatedTarget.roster.length < targetRosterBefore ||
      out.worldNewsItems.some((n) => n.leagueId === targetLeagueId && n.eventKind === 'despido_masivo'),
    'expected distressed rival to reduce payroll via emergency layoff'
  );

  const layoffNews = out.worldNewsItems.find(
    (n) => n.leagueId === targetLeagueId && n.eventKind === 'despido_masivo'
  );
  assert.ok(layoffNews, 'expected despido_masivo viral news item');
  assert.ok((layoffNews.virality ?? 0) >= VIRAL_NEWS_THRESHOLD);
  assert.equal(layoffNews.viralTag, 'ÚLTIMA HORA');
  assert.ok(layoffNews.wrestlerId, 'expected wrestlerId on despido_masivo news');

  const cutId = layoffNews.wrestlerId!;
  assert.equal(
    updatedTarget.roster.some((w) => w.id === cutId),
    false,
    'cut wrestler must be removed from distressed rival roster'
  );
  const inFreeAgents = out.updatedFreeAgents.some((w) => w.id === cutId);
  const signedByOtherRival = out.updatedLeagues.some(
    (l) => l.id !== targetLeagueId && l.roster.some((w) => w.id === cutId)
  );
  const inLegends = out.updatedLegends.some((w) => w.id === cutId);
  assert.ok(
    inFreeAgents || signedByOtherRival || inLegends,
    `expected cut wrestler ${cutId} to land in free agency, another rival, or retired legends (FA=${inFreeAgents}, rival=${signedByOtherRival}, legends=${inLegends}, addedFA=${out.updatedFreeAgents.filter((w) => !initialFreeAgentIds.has(w.id)).length})`
  );
});
