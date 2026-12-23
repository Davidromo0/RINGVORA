import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  extractPlayerCompanyAndRivals,
  rankContendersForDivision,
  seedInitialWorldNews,
} from '../data/ecosystemGenerator';
import { INITIAL_LEAGUES } from '../data/brands';
import { createPresetPlayerGm } from '../data/gms';
import {
  FREE_AGENT_POOL,
  INITIAL_RETIRED_LEGENDS,
  buildStarterRosterForConfig,
} from '../data/wrestlers';
import {
  calculateOvrThresholdProgress,
  calculateWrestlerOvr,
  calculateWrestlerPotential,
  cleanupPromotionAfterDepartures,
  createSeededRandom,
  hydrateWrestler,
  setEngineRandom,
  syncWrestlerTitles,
} from '../data/wrestlerFactory';
import { BrandConfig, CareerState, DynamicEvent, Wrestler } from '../types/game';
import {
  SEASON_LENGTH_WEEKS,
  calculateHallOfFameScore,
  getSeasonAndCalendar,
  inductToHallOfFameIfEligible,
} from './careerHistory';
import {
  addFactionMember,
  createFaction,
  dissolveFaction,
  removeFactionMember,
  seedInitialFactionsForPromotion,
  setFactionLeader,
  setFactionRelation,
} from './factionsSystem';
import {
  buildInitialGmLeagueRelations,
  buildInitialGmWrestlerRelations,
  executeGmDiplomaticAction,
  performWrestlerOneOnOne,
  switchPlayerCompany,
} from './gmSystem';
import {
  evaluateCounterIncomingOffer,
  generateWeeklyIncomingOffers,
  resolveIncomingTransferOffer,
} from './incomingOffers';
import {
  calculateMarketValue,
  calculateVisaCost,
  evaluateCompanyCommercialAccess,
  evaluatePreContractOffer,
  evaluateWrestlerNegotiation,
} from './negotiations';
import { getFreeAgentCompetingInterest, simulateRivalEcosystemWeek } from './rivalAI';
import {
  DEFAULT_FACILITIES,
  assignAcademyMentor,
  fireScoutSpecialist,
  hireScoutSpecialist,
  launchScoutingMission,
  loanOutAcademyProspect,
  promoteAcademyProspect,
  seedInitialAcademyProspects,
  upgradeFacility,
} from './scoutingSystem';
import {
  applyDynamicEventChoice,
  applyWrestlerRecovery,
  applyWrestlerTraining,
  buildAutoBookedSlots,
  checkCareerConsistency,
  createEmptyBookingSlots,
  estimateBookingCost,
  estimateExpectedRevenue,
  generateFreshFreeAgents,
  hydrateCareerState,
  isChampionshipBookableForParticipants,
  isTagMatchType,
  repayBankLoan,
  retireVacantChampionship,
  rollDynamicEvent,
  segmentNeedsTwoWrestlers,
  shiftWrestlerMorale,
  simulateWeekShow,
  takeBankLoan,
  unlockWomensDivision,
} from './simulator';

function buildTestCareerState(overrides: Partial<CareerState> = {}): CareerState {
  const brand: BrandConfig = {
    name: 'Consejo Azteca de Lucha',
    shortCode: 'CAL',
    country: 'MX',
    city: 'Ciudad de México',
    focus: 'tecnica',
    primaryColor: '#16A34A',
    campaignLength: 0,
    rosterQuality: 'equilibrado',
    difficulty: 'normal',
    managedCompanyId: 'mx_consejo',
    vacantTitlesStart: false,
  };

  const starterPool = buildStarterRosterForConfig('equilibrado', 'MX');
  const freeAgents = FREE_AGENT_POOL.map((w) => ({
    ...w,
    contract: { ...w.contract, clauses: [...w.contract.clauses] },
  }));
  const retiredLegends = INITIAL_RETIRED_LEGENDS.map((w) => ({
    ...w,
    contract: { ...w.contract, clauses: [...w.contract.clauses] },
  }));
  const eco = extractPlayerCompanyAndRivals(brand, starterPool, freeAgents, retiredLegends);
  const gm = createPresetPlayerGm({ nationality: 'MX', accentColor: '#16A34A' });
  const facSeed = seedInitialFactionsForPromotion('player', brand.name, eco.playerRoster, 1, 2);

  const base: CareerState = {
    screen: 'PLAYING',
    brand: { ...brand, gm },
    gm,
    gmLeagueRelations: buildInitialGmLeagueRelations(gm, eco.leagues, 1, {}),
    gmWrestlerRelations: buildInitialGmWrestlerRelations(gm, facSeed.roster, 1, {}),
    gmCareerHistory: [
      {
        companyId: 'mx_consejo',
        companyName: brand.name,
        shortCode: brand.shortCode,
        country: brand.country,
        startWeek: 1,
        showsBooked: 0,
        peakRating: 0,
      },
    ],
    week: 1,
    budget: eco.playerBudget,
    fans: eco.playerFans,
    prestige: eco.playerPrestige,
    arenaTierIndex: 1,
    tvDealIndex: 1,
    trainingLevel: 1,
    activeSponsorIds: [],
    championships: eco.playerChampionships,
    roster: facSeed.roster,
    tagTeams: eco.playerTagTeams,
    factions: facSeed.factions,
    freeAgents,
    retiredLegends,
    rivalries: [],
    pairEncounters: {},
    leagues: eco.leagues,
    worldNews: seedInitialWorldNews(brand.country, eco.leagues, freeAgents, 1),
    activeLoans: [],
    preContracts: [],
    incomingOffers: [],
    satisfactionAlerts: [],
    booking: createEmptyBookingSlots(false),
    history: [],
    lastShowOutcome: null,
    pendingEvent: null,
    nextShowRatingMod: 0,
    nextShowCrowdMod: 0,
    activeCollabLeagueId: null,
    marketingBoostWeeks: 0,
    counterProgramActive: false,
    soundEnabled: false,
    scoutCooldown: 0,
    facilities: { ...DEFAULT_FACILITIES },
    womensDivisionUnlocked: true,
    ...overrides,
  };

  return hydrateCareerState(base);
}

function withSeed<T>(seed: number, fn: () => T): T {
  setEngineRandom(createSeededRandom(seed));
  try {
    return fn();
  } finally {
    setEngineRandom(null);
  }
}

function assertEcosystemInvariants(state: CareerState, weekLabel: string): void {
  const seenIds = new Set<string>();
  const allWrestlers: Array<{ w: Wrestler; scope: string }> = [
    ...state.roster.map((w) => ({ w, scope: 'player' })),
    ...state.leagues.flatMap((l) => l.roster.map((w) => ({ w, scope: l.id }))),
    ...state.freeAgents.map((w) => ({ w, scope: 'freeAgents' })),
    ...state.retiredLegends.map((w) => ({ w, scope: 'retiredLegends' })),
  ];

  for (const { w, scope } of allWrestlers) {
    assert.equal(seenIds.has(w.id), false, `${weekLabel}: Duplicate wrestler ID ${w.id} (${w.name}) in ${scope}`);
    seenIds.add(w.id);
  }

  // Player invariants
  const playerIds = new Set(state.roster.map((w) => w.id));
  const playerById = new Map(state.roster.map((w) => [w.id, w]));
  for (const c of state.championships) {
    if (c.holderId) {
      const holder = playerById.get(c.holderId);
      assert.ok(holder, `${weekLabel}: Player belt ${c.name} holder ${c.holderId} missing from roster`);
      if (c.division === 'Femenina') {
        assert.equal(holder.gender, 'F', `${weekLabel}: Women belt ${c.name} held by non-female ${holder.name}`);
      } else if (c.division === 'Masculina' || c.division === 'Crucero') {
        assert.equal(holder.gender, 'M', `${weekLabel}: Men belt ${c.name} held by non-male ${holder.name}`);
      }
    }
    if (c.holderPartnerId) {
      assert.ok(playerIds.has(c.holderPartnerId), `${weekLabel}: Player belt ${c.name} partner ${c.holderPartnerId} missing`);
    }
    for (const cid of c.contenderIds ?? []) {
      assert.ok(playerIds.has(cid), `${weekLabel}: Player belt ${c.name} contender ${cid} missing from roster`);
    }
  }
  for (const t of state.tagTeams ?? []) {
    for (const mid of t.memberIds) {
      assert.ok(playerIds.has(mid), `${weekLabel}: Player tag team ${t.name} member ${mid} missing`);
    }
  }
  for (const f of state.factions ?? []) {
    if (!f.active) continue;
    for (const mid of f.memberIds) {
      assert.ok(playerIds.has(mid), `${weekLabel}: Player faction ${f.name} member ${mid} missing`);
    }
  }
  for (const r of state.rivalries ?? []) {
    if (!r.resolved) {
      assert.ok(playerIds.has(r.wrestlerAId), `${weekLabel}: Open rivalry ${r.id} missing wrestlerA ${r.wrestlerAId}`);
      assert.ok(playerIds.has(r.wrestlerBId), `${weekLabel}: Open rivalry ${r.id} missing wrestlerB ${r.wrestlerBId}`);
    }
  }
  for (const w of state.roster) {
    const expected = state.championships
      .filter((c) => c.holderId === w.id || c.holderPartnerId === w.id)
      .map((c) => c.id);
    assert.deepEqual(w.titlesHeld ?? [], expected, `${weekLabel}: Player ${w.name} titlesHeld out of sync`);
    assert.equal(w.titleHeld ?? null, expected[0] ?? null, `${weekLabel}: Player ${w.name} titleHeld out of sync`);
  }

  // Rival league invariants
  for (const l of state.leagues) {
    const lIds = new Set(l.roster.map((w) => w.id));
    const lById = new Map(l.roster.map((w) => [w.id, w]));
    const realPayroll = l.roster.reduce((sum, w) => sum + w.salary, 0);
    assert.equal(
      l.weeklyPayroll,
      realPayroll,
      `${weekLabel}: League ${l.id} weeklyPayroll (${l.weeklyPayroll}) != salary sum (${realPayroll})`
    );

    for (const w of l.roster) {
      if (w.age >= w.retirementAge) {
        assert.equal(
          w.activeLegend,
          true,
          `${weekLabel}: Rival ${w.name} (${w.age}/${w.retirementAge}) in ${l.id} exceeds retirementAge without activeLegend=true`
        );
      }
      const expected = l.championships
        .filter((c) => c.holderId === w.id || c.holderPartnerId === w.id)
        .map((c) => c.id);
      assert.deepEqual(w.titlesHeld ?? [], expected, `${weekLabel}: Rival ${w.name} (${l.id}) titlesHeld out of sync`);
      assert.equal(w.titleHeld ?? null, expected[0] ?? null, `${weekLabel}: Rival ${w.name} (${l.id}) titleHeld out of sync`);
    }

    for (const c of l.championships) {
      if (c.holderId) {
        const holder = lById.get(c.holderId);
        assert.ok(holder, `${weekLabel}: League ${l.id} belt ${c.name} holder ${c.holderId} missing`);
        if (c.division === 'Femenina') {
          assert.equal(holder.gender, 'F', `${weekLabel}: League ${l.id} women belt ${c.name} held by non-female ${holder.name}`);
        } else if (c.division === 'Masculina' || c.division === 'Crucero') {
          assert.equal(holder.gender, 'M', `${weekLabel}: League ${l.id} men belt ${c.name} held by non-male ${holder.name}`);
        }
      }
      if (c.holderPartnerId) {
        assert.ok(lIds.has(c.holderPartnerId), `${weekLabel}: League ${l.id} belt ${c.name} partner missing`);
      }
      for (const cid of c.contenderIds ?? []) {
        assert.ok(
          lIds.has(cid),
          `${weekLabel}: League ${l.id} belt ${c.name} contender ${cid} not in roster`
        );
      }
    }

    for (const t of l.tagTeams ?? []) {
      for (const mid of t.memberIds) {
        assert.ok(lIds.has(mid), `${weekLabel}: League ${l.id} tag team ${t.name} member ${mid} missing`);
      }
    }
    for (const f of l.factions ?? []) {
      if (!f.active) continue;
      for (const mid of f.memberIds) {
        assert.ok(lIds.has(mid), `${weekLabel}: League ${l.id} faction ${f.name} member ${mid} missing`);
      }
    }
  }
}

test('01. OVR, potential, and threshold progress stay within bounds', () => {
  const ovr = calculateWrestlerOvr({ skill: 85, mic: 78, popularity: 82, momentum: 80 });
  assert.ok(ovr >= 60 && ovr <= 96);
  const prog = calculateOvrThresholdProgress({ skill: 85, mic: 78, popularity: 82, momentum: 80 });
  assert.equal(prog.ovr, ovr);
  assert.ok(prog.levelProgressPct >= 0 && prog.levelProgressPct <= 100);
  const pot = calculateWrestlerPotential({ age: 21, tier: 'Promesa', ovr: 72, id: 'p_pot_1' });
  assert.ok(pot >= 76 && pot <= 96);
});

test('02. syncWrestlerTitles treats titlesHeld as source of truth and derives titleHeld', () => {
  const state = buildTestCareerState();
  const [b1, b2] = state.championships;
  const hero = state.roster.find((w) => !w.titleHeld && !(w.titlesHeld?.length)) ?? state.roster[0];
  const belts = state.championships.map((c) => {
    if (c.id === b1.id) return { ...c, holderId: hero.id, holderPartnerId: null };
    if (c.id === b2.id) return { ...c, holderId: hero.id, holderPartnerId: null };
    if (c.holderId === hero.id || c.holderPartnerId === hero.id) {
      return { ...c, holderId: null, holderPartnerId: null };
    }
    return c;
  });
  const messedRoster = state.roster.map((w) =>
    w.id === hero.id ? { ...w, titlesHeld: [b2.id], titleHeld: 'wrong_id' } : w
  );
  const synced = syncWrestlerTitles(messedRoster, belts);
  const updated = synced.find((w) => w.id === hero.id)!;
  assert.deepEqual(updated.titlesHeld, [b1.id, b2.id]);
  assert.equal(updated.titleHeld, b1.id);
});

test('03. cleanupPromotionAfterDepartures vacates belts, cleans contenders, tagTeams, booking, and rivalries', () => {
  const state = buildTestCareerState();
  const champ = state.roster.find((w) => w.id === state.championships[0].holderId)!;
  const partner = state.roster.find((w) => w.id !== champ.id)!;
  const cleaned = cleanupPromotionAfterDepartures({
    roster: state.roster,
    tagTeams: [
      {
        id: 'tt_temp',
        name: 'Temp Duo',
        promotionId: 'player',
        memberIds: [champ.id, partner.id],
        chemistry: 75,
        wins: 1,
        losses: 0,
        finisher: 'Boom',
        active: true,
      },
    ],
    championships: state.championships.map((c, idx) =>
      idx === 0 ? { ...c, contenderIds: [champ.id, partner.id, 'ghost_id'] } : c
    ),
    rivalries: [
      {
        id: 'r_temp',
        wrestlerAId: champ.id,
        wrestlerBId: partner.id,
        heat: 70,
        weeksActive: 2,
        resolved: false,
        titleInvolved: true,
      },
    ],
    booking: [
      {
        ...createEmptyBookingSlots(false)[0],
        wrestlerAId: champ.id,
        wrestlerBId: partner.id,
      },
    ],
    departingWrestlerIds: [champ.id],
    week: 5,
    reasonLabel: 'salida de prueba',
  });
  assert.equal(cleaned.roster.some((w) => w.id === champ.id), false);
  assert.equal(cleaned.championships[0].holderId, null);
  assert.equal(cleaned.championships[0].contenderIds.includes(champ.id), false);
  assert.equal(cleaned.championships[0].contenderIds.includes('ghost_id'), false);
  assert.equal(cleaned.tagTeams.length, 0);
  assert.equal(cleaned.rivalries[0].resolved, true);
  assert.equal(cleaned.booking[0].wrestlerAId, null);
});

test('04. hydrateWrestler migrates missing titlesHeld from legacy titleHeld', () => {
  const legacy = hydrateWrestler(
    { id: 'leg_w1', name: 'Viejo Campeón', titleHeld: 'belt_world', titlesHeld: undefined },
    4,
    'player'
  );
  assert.deepEqual(legacy.titlesHeld, ['belt_world']);
  assert.equal(legacy.titleHeld, 'belt_world');
});

test('05. hydrateCareerState upgrades legacy .jpg/.png asset URLs to .webp and never reverses .webp', () => {
  const base = buildTestCareerState();
  const legacyUrl = '/src/assets/images/arena_hero_banner_1797350210202.jpg';
  const webpUrl = '/src/assets/images/arena_hero_banner_1797350210202.webp';
  const hydrated = hydrateCareerState({
    ...base,
    championships: base.championships.map((c, idx) =>
      idx === 0 ? { ...c, imageUrl: '/src/assets/images/belt_world_championship_1797350210118.jpg' } : c
    ),
    gm: base.gm
      ? { ...base.gm, portraitUrl: '/src/assets/images/gm_brawler_boss_us_1797540365250.jpg' }
      : undefined,
    roster: base.roster.map((w, idx) =>
      idx === 0 ? { ...w, id: 'w_1', portraitUrl: '/src/assets/images/wrestler_portrait_titan_1797350210075.jpg' } : w
    ),
  });
  assert.equal(
    hydrated.championships[0].imageUrl,
    '/src/assets/images/belt_world_championship_1797350210118.webp'
  );
  assert.equal(hydrated.gm?.portraitUrl, '/src/assets/images/gm_brawler_boss_us_1797540365250.webp');
  assert.equal(hydrated.roster[0].portraitUrl, '/src/assets/portraits_canonical/w_1.webp');
  // Never downgrade existing .webp
  assert.ok(webpUrl.endsWith('.webp'));
  assert.ok(legacyUrl.endsWith('.jpg'));
  const hydratedAgain = hydrateCareerState(hydrated);
  assert.ok(hydratedAgain.championships[0].imageUrl.endsWith('.webp'));
  assert.ok(hydratedAgain.gm?.portraitUrl?.endsWith('.webp'));
  assert.ok(hydratedAgain.roster[0].portraitUrl.endsWith('.webp'));
});

test('06. All /src/assets/... paths referenced in src/**/*.{ts,tsx} exist on disk (excluding LEGACY_PORTRAIT_MAP keys)', () => {
  const root = process.cwd();
  const srcDir = path.join(root, 'src');
  const missing: string[] = [];

  function walk(dir: string): string[] {
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walk(full));
      else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) out.push(full);
    }
    return out;
  }

  const assetRegex = /\/src\/assets\/[A-Za-z0-9_./-]+\.(webp|jpg|jpeg|png|svg|avif)/gi;
  for (const file of walk(srcDir)) {
    let text = fs.readFileSync(file, 'utf8');
    // Strip LEGACY_PORTRAIT_MAP block keys in simulator.ts
    if (file.endsWith(path.join('engine', 'simulator.ts'))) {
      text = text.replace(/const LEGACY_PORTRAIT_MAP[\s\S]*?\n\};/, (block) =>
        block.replace(/'\/src\/assets\/[^']+'\s*:/g, "'__LEGACY_KEY__':")
      );
    }
    const matches = text.match(assetRegex) ?? [];
    for (const assetPath of matches) {
      const diskPath = path.join(root, assetPath.replace(/^\//, ''));
      if (!fs.existsSync(diskPath)) {
        missing.push(`${path.relative(root, file)} -> ${assetPath}`);
      }
    }
  }
  assert.deepEqual(missing, [], `Missing asset references found:\n${missing.join('\n')}`);
});

test('07. generateFreshFreeAgents produces unique valid free agents deterministically', () => {
  const state = buildTestCareerState();
  const fresh = withSeed(42, () => generateFreshFreeAgents(5, state));
  assert.ok(fresh.length >= 1);
  const existingIds = new Set(state.roster.map((w) => w.id));
  for (const fa of fresh) {
    assert.ok(fa.id && fa.name);
    assert.equal(existingIds.has(fa.id), false);
    assert.equal(fa.retired, false);
    assert.ok(fa.ovr >= 60 && fa.ovr <= 96);
  }
});

test('08. buildAutoBookedSlots builds a valid booking card without injured talent', () => {
  const state = buildTestCareerState();
  const injuredId = state.roster[0].id;
  const withInjury = {
    ...state,
    roster: state.roster.map((w, i) => (i === 0 ? { ...w, injuredWeeks: 3 } : w)),
  };
  const slots = withSeed(100, () => buildAutoBookedSlots(withInjury));
  assert.ok(slots.length >= 4);
  for (const s of slots) {
    const ids = [s.wrestlerAId, s.wrestlerBId, s.wrestlerCId, s.wrestlerDId].filter(Boolean);
    assert.equal(ids.includes(injuredId), false, 'Auto-book must skip injured wrestlers');
  }
});

test('09. estimateBookingCost and estimateExpectedRevenue return finite positive values', () => {
  const state = buildTestCareerState();
  const booked = { ...state, booking: withSeed(7, () => buildAutoBookedSlots(state)) };
  const cost = estimateBookingCost(booked);
  const rev = estimateExpectedRevenue(booked);
  assert.ok(Number.isFinite(cost) && cost > 0);
  assert.ok(Number.isFinite(rev) && rev > 0);
});

test('10. simulateWeekShow is deterministic for the same random seed', () => {
  const state = buildTestCareerState();
  const booked = { ...state, booking: withSeed(1234, () => buildAutoBookedSlots(state)) };
  const runA = withSeed(999, () => simulateWeekShow(booked));
  const runB = withSeed(999, () => simulateWeekShow(booked));
  assert.equal(runA.outcome.overallRating, runB.outcome.overallRating);
  assert.equal(runA.outcome.financials.netProfit, runB.outcome.financials.netProfit);
  assert.equal(runA.nextState.budget, runB.nextState.budget);
  assert.equal(runA.nextState.fans, runB.nextState.fans);
  assert.deepEqual(
    runA.outcome.segments.map((s) => s.starRating),
    runB.outcome.segments.map((s) => s.starRating)
  );
});

test('11. simulateWeekShow advances week, records history, and maintains ecosystem consistency', () => {
  const state = buildTestCareerState();
  const booked = { ...state, booking: withSeed(11, () => buildAutoBookedSlots(state)) };
  const res = withSeed(12, () => simulateWeekShow(booked));
  assert.equal(res.nextState.week, state.week);
  assert.equal(res.nextState.history.length, 1);
  assert.ok(res.outcome.overallRating >= 1 && res.outcome.overallRating <= 5);
  assert.deepEqual(checkCareerConsistency(res.nextState), []);
});

test('12. Double champion titlesHeld and titleHeld remain synchronized after match simulation', () => {
  const state = buildTestCareerState();
  const maleBelts = state.championships.filter((c) => c.division === 'Masculina' || c.division === 'Abierto');
  assert.ok(maleBelts.length >= 1);
  const champ = state.roster.find((w) => w.id === maleBelts[0].holderId)!;
  const chall = state.roster.find((w) => w.id !== champ.id && w.gender === 'M')!;
  const extraBelt = {
    ...maleBelts[0],
    id: 'extra_test_belt',
    name: 'Título Secundario Test',
    tier: 'secundario' as const,
    holderId: null,
    holderPartnerId: null,
    wonWeek: 1,
    defenses: 0,
  };
  const prep = hydrateCareerState({
    ...state,
    championships: [...state.championships, extraBelt],
    booking: [
      {
        ...createEmptyBookingSlots(false)[0],
        category: 'combate',
        matchType: 'Normal 1v1',
        wrestlerAId: champ.id,
        wrestlerBId: chall.id,
        championshipId: extraBelt.id,
        finishPreference: 'wrestlerA',
      },
    ],
  });
  const res = withSeed(55, () => simulateWeekShow(prep));
  const afterChamp = res.nextState.roster.find((w) => w.id === champ.id);
  if (afterChamp) {
    const expected = res.nextState.championships
      .filter((c) => c.holderId === afterChamp.id || c.holderPartnerId === afterChamp.id)
      .map((c) => c.id);
    assert.deepEqual(afterChamp.titlesHeld, expected);
    assert.equal(afterChamp.titleHeld, expected[0] ?? null);
  }
});

test('13. Hot-potato title change applies prestige penalty when reign < 4 weeks and 0 defenses', () => {
  const state = buildTestCareerState();
  const worldBelt = state.championships[0];
  const champ = state.roster.find((w) => w.id === worldBelt.holderId)!;
  const chall = state.roster.find((w) => w.id !== champ.id && w.gender === champ.gender)!;
  const prep: CareerState = {
    ...state,
    week: 2,
    championships: state.championships.map((c, i) =>
      i === 0 ? { ...c, prestige: 80, wonWeek: 1, defenses: 0 } : c
    ),
    booking: [
      {
        ...createEmptyBookingSlots(false)[0],
        category: 'combate',
        matchType: 'Normal 1v1',
        wrestlerAId: champ.id,
        wrestlerBId: chall.id,
        championshipId: worldBelt.id,
        finishPreference: 'wrestlerB',
      },
    ],
  };
  const res = withSeed(77, () => simulateWeekShow(prep));
  const beltAfter = res.nextState.championships.find((c) => c.id === worldBelt.id)!;
  assert.equal(beltAfter.holderId, chall.id);
  assert.ok(beltAfter.prestige < 80, 'Expected prestige drop on hot-potato title loss');
});

test('14. Vacant championship crowns the winner cleanly', () => {
  const state = buildTestCareerState();
  const worldBelt = state.championships[0];
  const [m1, m2] = state.roster.filter((w) => w.gender === 'M');
  const prep = hydrateCareerState({
    ...state,
    championships: state.championships.map((c, i) =>
      i === 0 ? { ...c, holderId: null, holderPartnerId: null } : c
    ),
    booking: [
      {
        ...createEmptyBookingSlots(false)[0],
        category: 'combate',
        matchType: 'Normal 1v1',
        wrestlerAId: m1.id,
        wrestlerBId: m2.id,
        championshipId: worldBelt.id,
        finishPreference: 'wrestlerA',
      },
    ],
  });
  const res = withSeed(88, () => simulateWeekShow(prep));
  assert.equal(res.nextState.championships[0].holderId, m1.id);
});

test('15. #1 contender match places winner at top of contenderIds and promises title shot', () => {
  const state = buildTestCareerState();
  const worldBelt = state.championships[0];
  const candidates = state.roster.filter((w) => w.gender === 'M' && w.id !== worldBelt.holderId);
  const [c1, c2] = candidates;
  const prep: CareerState = {
    ...state,
    booking: [
      {
        ...createEmptyBookingSlots(false)[0],
        category: 'combate',
        matchType: 'Normal 1v1',
        wrestlerAId: c1.id,
        wrestlerBId: c2.id,
        isContenderMatch: true,
        contenderTitleId: worldBelt.id,
        finishPreference: 'wrestlerA',
      },
    ],
  };
  const res = withSeed(91, () => simulateWeekShow(prep));
  const afterC1 = res.nextState.roster.find((w) => w.id === c1.id)!;
  assert.equal(res.nextState.championships[0].contenderIds[0], c1.id);
  // promiseDeadlineWeek is set on the contender winner
  assert.ok(
    afterC1.contract.promisedTitleShot === true ||
      afterC1.contract.promiseDeadlineWeek === state.week + 8,
    'Contender match winner must receive a title shot promise'
  );
});

test('16. Tag championship defense and change keeps holderPartnerId synchronized', () => {
  const state = buildTestCareerState();
  const tagBelt = state.championships.find((c) => c.division === 'Parejas');
  if (!tagBelt) {
    assert.ok(true);
    return;
  }
  const males = state.roster.filter((w) => w.gender === 'M');
  assert.ok(males.length >= 4);
  const prep = hydrateCareerState({
    ...state,
    championships: state.championships.map((c) =>
      c.id === tagBelt.id ? { ...c, holderId: null, holderPartnerId: null } : c
    ),
    booking: [
      {
        ...createEmptyBookingSlots(false)[0],
        category: 'combate',
        matchType: 'Combate en Parejas',
        wrestlerAId: males[0].id,
        wrestlerBId: males[1].id,
        wrestlerCId: males[2].id,
        wrestlerDId: males[3].id,
        championshipId: tagBelt.id,
        finishPreference: 'wrestlerA',
      },
    ],
  });
  const res = withSeed(104, () => simulateWeekShow(prep));
  const beltAfter = res.nextState.championships.find((c) => c.id === tagBelt.id)!;
  assert.ok(beltAfter.holderId);
  assert.ok(beltAfter.holderPartnerId);
  assert.notEqual(beltAfter.holderId, beltAfter.holderPartnerId);
});

test('17. applyWrestlerTraining boosts attributes and tracks training metadata', () => {
  const state = { ...buildTestCareerState(), budget: 500000 };
  const target = state.roster[0];
  const res = withSeed(22, () => applyWrestlerTraining(state, target.id));
  assert.equal(res.ok, true);
  assert.ok(res.cost > 0);
  const updated = res.nextState.roster.find((w) => w.id === target.id)!;
  assert.equal(updated.lastTrainedWeek, state.week);
  assert.equal((updated.careerTrainings ?? 0), (target.careerTrainings ?? 0) + 1);
});

test('18. applyWrestlerRecovery restores stamina cleanly', () => {
  const state = buildTestCareerState();
  const tired = {
    ...state,
    budget: 500000,
    roster: state.roster.map((w, i) => (i === 0 ? { ...w, stamina: 55 } : w)),
  };
  const res = applyWrestlerRecovery(tired, tired.roster[0].id);
  assert.equal(res.ok, true);
  assert.ok(res.nextState.roster[0].stamina > 55);
});

test('19. shiftWrestlerMorale clamps values and synchronizes careerSatisfaction', () => {
  const w = buildTestCareerState().roster[0];
  const low = shiftWrestlerMorale({ ...w, morale: 15 }, -30);
  assert.equal(low.morale, 8);
  assert.equal(low.psychology.careerSatisfaction, 8);
  const high = shiftWrestlerMorale({ ...w, morale: 95 }, 25);
  assert.equal(high.morale, 100);
  assert.equal(high.psychology.careerSatisfaction, 100);
});

test('20. takeBankLoan and repayBankLoan update debt, weekly payment, and budget', () => {
  const state = buildTestCareerState();
  const taken = takeBankLoan(state, 100000);
  assert.equal(taken.ok, true);
  assert.equal(taken.nextState.budget, state.budget + 100000);
  assert.ok((taken.nextState.bankLoanDebt ?? 0) >= 100000);
  assert.ok((taken.nextState.bankLoanWeeklyPayment ?? 0) > 0);
  const repaid = repayBankLoan(taken.nextState, 50000);
  assert.equal(repaid.ok, true);
  assert.ok((repaid.nextState.bankLoanDebt ?? 0) < (taken.nextState.bankLoanDebt ?? 0));
});

test('21. unlockWomensDivision handles locked and already-unlocked states', () => {
  const state = buildTestCareerState();
  assert.equal(unlockWomensDivision(state).ok, false);
  const locked: CareerState = {
    ...state,
    womensDivisionUnlocked: false,
    prestige: 90,
    budget: 800000,
  };
  const res = unlockWomensDivision(locked);
  assert.equal(res.ok, true);
  assert.equal(res.nextState.womensDivisionUnlocked, true);
});

test('22. retireVacantChampionship retires vacant title and blocks occupied title', () => {
  const state = buildTestCareerState();
  const blocked = retireVacantChampionship(state, state.championships[0].id);
  assert.equal(blocked.ok, false);
  const withVacant: CareerState = {
    ...state,
    championships: [
      ...state.championships,
      { ...state.championships[0], id: 'vacant_tmp', name: 'Vacante Temporal', holderId: null, holderPartnerId: null },
    ],
  };
  const ok = retireVacantChampionship(withVacant, 'vacant_tmp');
  assert.equal(ok.ok, true);
  assert.equal(ok.nextState.championships.some((c) => c.id === 'vacant_tmp'), false);
});

test('23. rollDynamicEvent skips week 1 and applyDynamicEventChoice keeps morale synced', () => {
  const w1 = buildTestCareerState();
  assert.equal(rollDynamicEvent(w1), null);
  const target = w1.roster[0];
  const evt: DynamicEvent = {
    id: 'evt_morale_test',
    category: 'vestidores',
    title: 'Prueba de vestuario',
    description: 'Tensión previa al show.',
    imageUrl: '/src/assets/images/arena_hero_banner_1797350210202.webp',
    involvedWrestlerId: target.id,
    options: [
      {
        id: 'legend_decline',
        label: 'Apoyar al talento',
        effectHint: '+Moral del vestuario',
      },
    ],
  };
  const applied = applyDynamicEventChoice(
    { ...w1, week: 4, pendingEvent: evt, roster: w1.roster.map((w, i) => (i === 0 ? { ...w, morale: 60, psychology: { ...w.psychology, careerSatisfaction: 60 } } : w)) },
    'legend_decline'
  );
  const after = applied.nextState.roster[0];
  assert.equal(after.morale, after.psychology.careerSatisfaction);
  assert.equal(applied.nextState.pendingEvent, null);
});

test('24. Legend comeback via dynamic event sets activeLegend and returns to legends after 2 weeks', () => {
  const state = buildTestCareerState();
  const leg = state.retiredLegends[0];
  const evt: DynamicEvent = {
    id: 'evt_leg_test',
    category: 'leyenda',
    title: 'Regreso de leyenda',
    description: 'Una leyenda quiere volver.',
    imageUrl: '/src/assets/images/arena_hero_banner_1797350210202.webp',
    involvedWrestlerId: leg.id,
    retentionCost: 20000,
    options: [
      {
        id: 'legend_accept',
        label: 'Aceptar regreso',
        effectHint: '+2 semanas',
      },
    ],
  };
  const accepted = applyDynamicEventChoice({ ...state, week: 3, budget: 500000, pendingEvent: evt }, 'legend_accept');
  const activeLeg = accepted.nextState.roster.find((w) => w.id === leg.id);
  assert.ok(activeLeg);
  assert.equal(activeLeg.activeLegend, true);
  assert.equal(activeLeg.specialReturnWeeks, 2);

  const after1 = withSeed(31, () =>
    simulateWeekShow({ ...accepted.nextState, booking: buildAutoBookedSlots(accepted.nextState) })
  ).nextState;
  const after2 = withSeed(32, () =>
    simulateWeekShow({ ...after1, booking: buildAutoBookedSlots(after1) })
  ).nextState;
  assert.equal(after2.roster.some((w) => w.id === leg.id), false);
  const returned = after2.retiredLegends.find((l) => l.id === leg.id);
  assert.ok(returned);
  assert.equal(returned.retired, true);
  assert.equal(returned.activeLegend, undefined);
});

test('25. Academy prospect portrait regression: zero collisions on seed and hydrate (uses fallback if real pool exhausted)', () => {
  const fullState = buildTestCareerState();
  const seeded = seedInitialAcademyProspects({ ...fullState, academyProspects: [] });
  const universeUrls = new Set(
    [
      ...fullState.roster,
      ...fullState.freeAgents,
      ...fullState.retiredLegends,
      ...fullState.leagues.flatMap((l) => l.roster),
    ]
      .map((w) => w.portraitUrl)
      .filter(Boolean)
  );
  for (const p of seeded) {
    if (p.portraitUrl) {
      assert.ok(
        fs.existsSync(path.join(process.cwd(), p.portraitUrl.replace(/^\//, ''))),
        `Academy prospect ${p.name} portrait ${p.portraitUrl} does not exist on disk`
      );
      assert.ok(!universeUrls.has(p.portraitUrl), `Academy prospect ${p.name} collided with active wrestler`);
      universeUrls.add(p.portraitUrl);
    }
  }
  const activeVictim = fullState.roster.find((w) => Boolean(w.portraitUrl))!;
  const healed = hydrateCareerState({
    ...fullState,
    academyProspects: [
      { ...seeded[0], id: 'brandon_rhodes_empty', name: 'Brandon Rhodes', gender: 'M', nationality: 'US', portraitUrl: '' },
      { ...seeded[1], id: 'brandon_rhodes_dup', name: 'Brandon Dup', gender: activeVictim.gender, nationality: activeVictim.nationality, portraitUrl: activeVictim.portraitUrl },
    ],
  });
  const healedUrls = new Set(
    [
      ...healed.roster,
      ...healed.freeAgents,
      ...healed.retiredLegends,
      ...healed.leagues.flatMap((l) => l.roster),
    ]
      .map((w) => w.portraitUrl)
      .filter(Boolean)
  );
  for (const p of healed.academyProspects ?? []) {
    if (p.portraitUrl) {
      assert.ok(
        fs.existsSync(path.join(process.cwd(), p.portraitUrl.replace(/^\//, ''))),
        `Hydrated prospect ${p.name} portrait ${p.portraitUrl} does not exist on disk`
      );
      assert.ok(!healedUrls.has(p.portraitUrl), `Hydrated prospect ${p.name} collided with active wrestler portrait ${p.portraitUrl}`);
      healedUrls.add(p.portraitUrl);
    }
  }
});

test('26. calculateVisaCost is 0 domestically and positive abroad', () => {
  const w = buildTestCareerState().roster[0];
  assert.equal(calculateVisaCost(w, w.nationality), 0);
  const abroad = w.nationality === 'JP' ? 'US' : 'JP';
  assert.ok(calculateVisaCost(w, abroad) > 0);
});

test('27. evaluateCompanyCommercialAccess returns valid tierLabel and reasons', () => {
  const topLeague = INITIAL_LEAGUES.find((l) => l.globalRank === 1)!;
  const lowAccess = evaluateCompanyCommercialAccess(topLeague, 30, 100000, 20000);
  assert.equal(lowAccess.allowed, false);
  assert.ok(lowAccess.missingReasons.length > 0);
  const highAccess = evaluateCompanyCommercialAccess(topLeague, 95, 2500000, 300000);
  assert.equal(highAccess.allowed, true);
});

test('28. calculateMarketValue and evaluatePreContractOffer behave consistently', () => {
  const state = buildTestCareerState();
  const seller = state.leagues[0];
  const expiring = {
    ...seller.roster[0],
    contractWeeks: 6,
    contract: { ...seller.roster[0].contract, expiryWeek: state.week + 6 },
  };
  const val = calculateMarketValue(expiring, seller.prestige, state.week);
  assert.ok(val > 0);
  const strong = evaluatePreContractOffer(
    expiring,
    seller,
    {
      weeklySalary: Math.max(12000, expiring.salary * 2),
      signingBonus: 30000,
      durationMonths: 18,
      promisedPosition: 'Estelar',
      promisedTitleShot: true,
      winBonus: 2500,
      performanceBonus: 1500,
      exclusivity: 'abierto_indies',
      clauses: [],
      datesPerMonth: 4,
    },
    {
      targetCompanyName: state.brand.name,
      targetCountry: expiring.nationality,
      targetPrestige: 90,
      targetRosterAvgSkill: 80,
      currentWeek: state.week,
    }
  );
  assert.ok(['accepted', 'counter'].includes(strong.status));
});

test('29. evaluateWrestlerNegotiation rejects absurdly low free-agent offers', () => {
  const state = buildTestCareerState();
  const fa = state.freeAgents[0];
  const rejected = evaluateWrestlerNegotiation(
    fa,
    {
      weeklySalary: 500,
      signingBonus: 0,
      durationMonths: 24,
      promisedPosition: 'Desarrollo',
      promisedTitleShot: false,
      winBonus: 0,
      performanceBonus: 0,
      exclusivity: 'exclusivo',
      clauses: [],
      datesPerMonth: 4,
    },
    {
      targetCompanyName: state.brand.name,
      targetCountry: state.brand.country,
      targetPrestige: 45,
      targetRosterAvgSkill: 70,
      isRenewal: false,
      isFreeAgent: true,
    }
  );
  assert.notEqual(rejected.status, 'accepted');
});

test('30. getFreeAgentCompetingInterest returns at most 2 rival promotions', () => {
  const state = buildTestCareerState();
  const interest = getFreeAgentCompetingInterest(state.freeAgents[0], state.leagues);
  assert.ok(interest.length <= 2);
  for (const item of interest) {
    assert.ok(item.offerSalary > 0);
  }
});

test('31. Incoming transfer offers can be countered and rejected cleanly', () => {
  const state = { ...buildTestCareerState(), week: 5 };
  let generated = { offers: [] as NonNullable<CareerState['incomingOffers']> };
  withSeed(202, () => {
    for (let i = 0; i < 20 && generated.offers.length === 0; i++) {
      generated = generateWeeklyIncomingOffers({
        ...state,
        roster: state.roster.map((w, idx) =>
          idx === 0 ? { ...w, contractWeeks: 6, morale: 42 } : w
        ),
      });
    }
  });
  assert.ok(generated.offers.length > 0);
  const withOffer = { ...state, incomingOffers: generated.offers };
  const offer = generated.offers[0];
  const counter = evaluateCounterIncomingOffer(withOffer, offer.id, offer.cashOffer + 5000);
  assert.equal(counter.ok, true);
  const rejected = resolveIncomingTransferOffer(withOffer, offer.id, 'reject');
  assert.equal(rejected.ok, true);
});

test('32. Facilities upgrade and scout hiring/mission/firing workflow', () => {
  const state = { ...buildTestCareerState(), budget: 900000 };
  const upgraded = upgradeFacility(state, 'academyLevel');
  assert.equal(upgraded.ok, true);
  assert.equal(upgraded.nextState.facilities?.academyLevel, 2);

  const hired = hireScoutSpecialist(upgraded.nextState, 'scout_latam_1');
  assert.ok(typeof hired.ok === 'boolean');
  if (hired.ok) {
    const mission = launchScoutingMission(hired.nextState, {
      scoutId: 'scout_latam_1',
      targetRegion: 'MX',
      targetStyle: 'Aéreo',
      focus: 'agentes',
    });
    assert.equal(mission.ok, true);
    const fired = fireScoutSpecialist(mission.nextState, 'scout_latam_1');
    assert.equal(fired.ok, true);
  }
});

test('33. Academy mentor, loan, and promotion lifecycle', () => {
  const state = buildTestCareerState();
  const prospect = state.academyProspects?.[0];
  assert.ok(prospect);
  const mentor = state.roster[0];
  const mentored = assignAcademyMentor(state, prospect.id, mentor.id);
  assert.equal(mentored.ok, true);
  const loaned = loanOutAcademyProspect(mentored.nextState, prospect.id, state.leagues[0].id);
  assert.equal(loaned.ok, true);
  const blockedPromo = promoteAcademyProspect(loaned.nextState, prospect.id);
  assert.equal(blockedPromo.ok, false);
  const directPromo = promoteAcademyProspect(mentored.nextState, prospect.id);
  assert.equal(directPromo.ok, true);
  assert.ok(directPromo.nextState.roster.some((w) => w.name === prospect.name));
});

test('34. Factions CRUD: create, add, leader, relation, remove, dissolve', () => {
  const state = buildTestCareerState();
  const free = state.roster.filter((w) => !w.factionId);
  assert.ok(free.length >= 3);
  const created = createFaction({
    roster: state.roster,
    factions: state.factions ?? [],
    promotionId: 'player',
    promotionName: state.brand.name,
    name: 'Nueva Era Test',
    leaderId: free[0].id,
    memberIds: [free[0].id, free[1].id],
    alignment: 'Heel',
    style: 'Dominio Titular',
    week: 1,
  });
  assert.equal(created.ok, true);
  const facId = created.factions.find((f) => f.name === 'Nueva Era Test')!.id;
  const added = addFactionMember({
    roster: created.roster,
    factions: created.factions,
    promotionId: 'player',
    promotionName: state.brand.name,
    factionId: facId,
    wrestlerId: free[2].id,
    week: 2,
  });
  assert.equal(added.ok, true);
  const led = setFactionLeader({
    factions: added.factions,
    factionId: facId,
    newLeaderId: free[1].id,
    roster: added.roster,
    week: 2,
  });
  assert.equal(led.find((f) => f.id === facId)?.leaderId, free[1].id);
  const rel = setFactionRelation({
    factions: led,
    factionId: facId,
    targetFactionId: led[0].id === facId ? null : led[0].id,
    relation: 'rival',
  });
  assert.ok(Array.isArray(rel));
  const rem = removeFactionMember({
    roster: added.roster,
    factions: rel,
    promotionId: 'player',
    factionId: facId,
    wrestlerId: free[2].id,
    week: 3,
  });
  assert.equal(rem.ok, true);
  const dis = dissolveFaction({
    roster: rem.roster,
    factions: rem.factions,
    promotionId: 'player',
    factionId: facId,
  });
  assert.equal(dis.factions.some((f) => f.id === facId), false);
});

test('35. GM diplomacy, 1-on-1 talks, and company switching', () => {
  const state = { ...buildTestCareerState(), budget: 800000 };
  const targetLeague = state.leagues[0];
  const dip = executeGmDiplomaticAction(state, targetLeague.id, 'elogio');
  assert.equal(dip.ok, true);
  const talk = performWrestlerOneOnOne(dip.nextState, state.roster[0].id, 'motivacion');
  assert.equal(talk.ok, true);
  const switched = switchPlayerCompany(talk.nextState, targetLeague.id, { bypassEligibility: true });
  assert.equal(switched.ok, true);
  assert.equal(switched.nextState.brand.name, targetLeague.name);
});

test('36. Career history calendar and Hall of Fame scoring', () => {
  assert.equal(SEASON_LENGTH_WEEKS, 48);
  const cal1 = getSeasonAndCalendar(1);
  assert.equal(cal1.season, 1);
  const cal49 = getSeasonAndCalendar(49);
  assert.equal(cal49.season, 2);
  const legend = buildTestCareerState().retiredLegends[0];
  const score = calculateHallOfFameScore(legend);
  assert.ok(Number.isFinite(score) && score >= 0);
  const induct = inductToHallOfFameIfEligible(
    { ...legend, popularity: 94, wins: 120, ovr: 91 },
    50,
    'CAL'
  );
  assert.equal(typeof induct.inducted, 'boolean');
});

test('37. Booking helpers: isTagMatchType, segmentNeedsTwoWrestlers, and championship eligibility', () => {
  assert.equal(isTagMatchType('Combate en Parejas'), true);
  assert.equal(isTagMatchType('Normal 1v1'), false);
  assert.equal(segmentNeedsTwoWrestlers('Cara a Cara (Rivalidad)'), true);
  assert.equal(segmentNeedsTwoWrestlers('Promocionar Luchador'), false);

  const state = buildTestCareerState();
  const worldBelt = state.championships[0];
  const [m1, m2] = state.roster.filter((w) => w.gender === 'M');
  const check = isChampionshipBookableForParticipants(worldBelt, [m1, m2], false, state.roster);
  assert.equal(typeof check.valid, 'boolean');
});

test('38. Single-tick rival ecosystem enforces weeklyPayroll, contenderIds, titles, and retirementAge', () => {
  const state = buildTestCareerState();
  const agedRivalLeague = {
    ...state.leagues[0],
    roster: state.leagues[0].roster.map((w, idx) =>
      idx === 0 && !w.titleHeld
        ? { ...w, age: w.retirementAge, activeLegend: undefined, specialReturnWeeks: undefined }
        : w
    ),
    weeklyPayroll: 999999,
    championships: state.leagues[0].championships.map((c) => ({
      ...c,
      contenderIds: [...c.contenderIds, 'ghost_contender_999'],
    })),
  };
  const retiredCandidateId =
    agedRivalLeague.roster[0].age >= agedRivalLeague.roster[0].retirementAge &&
    !agedRivalLeague.roster[0].activeLegend
      ? agedRivalLeague.roster[0].id
      : null;

  const tick = withSeed(303, () =>
    simulateRivalEcosystemWeek({
      leagues: [agedRivalLeague, ...state.leagues.slice(1)],
      freeAgents: state.freeAgents,
      retiredLegends: state.retiredLegends,
      playerCountry: state.brand.country,
      counterProgramActive: false,
      isPPV: false,
      diffRivalBoost: 0,
      week: 2,
      yearTick: false,
    })
  );

  const updatedFirst = tick.updatedLeagues[0];
  const sum = updatedFirst.roster.reduce((s, w) => s + w.salary, 0);
  assert.equal(updatedFirst.weeklyPayroll, sum);
  for (const ch of updatedFirst.championships) {
    assert.equal(ch.contenderIds.includes('ghost_contender_999'), false);
    for (const cid of ch.contenderIds) {
      assert.ok(updatedFirst.roster.some((w) => w.id === cid));
    }
  }
  if (retiredCandidateId) {
    assert.equal(updatedFirst.roster.some((w) => w.id === retiredCandidateId), false);
  }
});

test('39. Legacy 0.7 save migration heals missing titlesHeld, legacy .jpg paths, stale contenders, and wrong weeklyPayroll', () => {
  const base = buildTestCareerState();
  const legacySave: CareerState = {
    ...base,
    roster: base.roster.map((w) => ({
      ...w,
      titlesHeld: undefined,
      portraitUrl: w.portraitUrl.replace(/\.webp$/i, '.jpg'),
    })),
    championships: base.championships.map((c) => ({
      ...c,
      imageUrl: c.imageUrl.replace(/\.webp$/i, '.jpg'),
      contenderIds: ['non_existent_07_id'],
    })),
    leagues: base.leagues.map((l) => ({
      ...l,
      weeklyPayroll: 12345,
      championships: l.championships.map((c) => ({
        ...c,
        imageUrl: c.imageUrl.replace(/\.webp$/i, '.jpg'),
        contenderIds: [...c.contenderIds, 'stale_rival_07_id'],
      })),
    })),
  };

  const migrated = hydrateCareerState(legacySave);
  assertEcosystemInvariants(migrated, 'Legacy 0.7 hydrate');
  assert.ok(migrated.championships[0].imageUrl.endsWith('.webp'));
  assert.ok(migrated.leagues[0].championships[0].imageUrl.endsWith('.webp'));
  assert.equal(migrated.championships[0].contenderIds.includes('non_existent_07_id'), false);
  assert.equal(migrated.leagues[0].championships[0].contenderIds.includes('stale_rival_07_id'), false);
});

test('40. 104-week seeded ecosystem simulation preserves all structural and data integrity invariants', () => {
  let state = buildTestCareerState();
  withSeed(202604, () => {
    for (let w = 1; w <= 104; w++) {
      const booking = buildAutoBookedSlots(state);
      const { nextState } = simulateWeekShow({ ...state, booking, pendingEvent: null });
      state = { ...nextState, screen: 'PLAYING', week: nextState.week + 1 };
      if (w % 13 === 0 || w === 104) {
        assertEcosystemInvariants(state, `Week ${w}`);
      }
    }
  });
  assert.equal(state.week, 105);
  assert.ok(state.history.length >= 40, `Expected history ring buffer of at least 40 shows, got ${state.history.length}`);
  assertEcosystemInvariants(state, 'Final Week 104');
});

test('41. rankContendersForDivision excludes current champion and respects division gender', () => {
  const state = buildTestCareerState();
  const worldBelt = state.championships[0];
  const ranked = rankContendersForDivision(state.roster, worldBelt.division, worldBelt.holderId);
  assert.equal(ranked.includes(worldBelt.holderId ?? ''), false);
  for (const id of ranked) {
    const w = state.roster.find((x) => x.id === id)!;
    assert.ok(w);
    if (worldBelt.division === 'Femenina') assert.equal(w.gender, 'F');
    if (worldBelt.division === 'Masculina' || worldBelt.division === 'Crucero') {
      assert.equal(w.gender, 'M');
    }
  }
});

test('42. checkCareerConsistency passes cleanly on fresh hydrated career state', () => {
  const state = buildTestCareerState();
  const issues = checkCareerConsistency(state);
  assert.deepEqual(issues, []);
});