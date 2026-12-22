import assert from 'node:assert/strict';
import test from 'node:test';
import { enforceUniqueAvatarsAndPhotos } from '../data/avatars';
import { INITIAL_CHAMPIONSHIPS } from '../data/brands';
import { getPortraitEntry } from '../data/portraits';
import { deriveDivision } from '../data/wrestlerFactory';
import {
  FREE_AGENT_POOL,
  INITIAL_RETIRED_LEGENDS,
  STARTER_ROSTER,
  buildStarterRosterForConfig,
} from '../data/wrestlers';
import {
  buildOfficialCompaniesEcosystem,
  extractPlayerCompanyAndRivals,
} from '../data/ecosystemGenerator';
import { getSmartOpponentRecommendations } from './bookingAdvisor';
import { generateWeeklyIncomingOffers } from './incomingOffers';
import { buildNegotiationProfile, evaluateWrestlerNegotiation } from './negotiations';
import { createEmptyBookingSlots, isWrestlerEligibleForChampionship } from './simulator';
import {
  applyTagMatchProgression,
  hydrateTagTeamStats,
  renameTagTeam,
  swapTagTeamMember,
} from './tagTeamSystem';
import { BrandConfig, CareerState, Championship, Rivalry, TagTeam, Wrestler } from '../types/game';
import { computeNegotiationPreview } from '../utils/shortlist';

function cloneWrestler(base: Wrestler, overrides: Partial<Wrestler> = {}): Wrestler {
  return {
    ...base,
    psychology: { ...base.psychology },
    satisfactionLog: { ...base.satisfactionLog },
    ...overrides,
  };
}

test('Portrait assignment keeps zero duplicates and strict gender match across universe rosters', () => {
  const starter = STARTER_ROSTER.map((w) => ({ ...w }));
  const fa = FREE_AGENT_POOL.map((w) => ({ ...w }));
  const legends = INITIAL_RETIRED_LEGENDS.map((w) => ({ ...w }));
  const leagues = buildOfficialCompaniesEcosystem(1);
  const leagueRosters = leagues.map((l) => l.roster);

  enforceUniqueAvatarsAndPhotos([starter, ...leagueRosters, fa, legends]);

  const all = [starter, ...leagueRosters, fa, legends].flat();
  assert.ok(all.length >= 250, `Expected full universe, got ${all.length}`);

  const seen = new Set<string>();
  for (const w of all) {
    if (!w.portraitUrl) continue; // Overflow slots render deterministic studio fallback in WrestlerAvatar.tsx
    assert.equal(seen.has(w.portraitUrl), false, `Duplicate portrait URL ${w.portraitUrl} on ${w.name}`);
    seen.add(w.portraitUrl);
    const entry = getPortraitEntry(w.portraitUrl);
    assert.ok(entry, `Portrait ${w.portraitUrl} not found in catalog for ${w.name}`);
    assert.equal(entry.gender, w.gender === 'F' ? 'F' : 'M', `Gender mismatch for ${w.name}`);
  }
  assert.ok(seen.size >= 250, `Expected >=250 unique portraits assigned, got ${seen.size}`);
});

test('Divisions unified by gender: Crucero accepts all men and blocks women', () => {
  assert.equal(deriveDivision('M', 'Aéreo', 80), 'Masculina');
  assert.equal(deriveDivision('M', 'Powerhouse', 85), 'Masculina');
  assert.equal(deriveDivision('F', 'Técnico', 82), 'Femenina');

  const malePowerhouse = cloneWrestler(STARTER_ROSTER[0], {
    id: 'm_pow',
    gender: 'M',
    division: 'Masculina',
    style: 'Powerhouse',
  });
  const maleBrawler = cloneWrestler(STARTER_ROSTER[0], {
    id: 'm_brw',
    gender: 'M',
    division: 'Masculina',
    style: 'Brawler',
  });
  const femaleTech = cloneWrestler(STARTER_ROSTER[0], {
    id: 'f_tech',
    gender: 'F',
    division: 'Femenina',
    style: 'Técnico',
  });

  const legacyCruiserTitle: Championship = {
    ...INITIAL_CHAMPIONSHIPS[0],
    id: 'c_cru',
    name: 'Campeonato Crucero Legacy',
    division: 'Crucero',
  };
  const womenTitle: Championship = {
    ...legacyCruiserTitle,
    id: 'c_wom',
    division: 'Femenina',
  };

  assert.equal(isWrestlerEligibleForChampionship(malePowerhouse, legacyCruiserTitle), true);
  assert.equal(isWrestlerEligibleForChampionship(maleBrawler, legacyCruiserTitle), true);
  assert.equal(isWrestlerEligibleForChampionship(femaleTech, legacyCruiserTitle), false);
  assert.equal(isWrestlerEligibleForChampionship(femaleTech, womenTitle), true);
  assert.equal(isWrestlerEligibleForChampionship(malePowerhouse, womenTitle), false);
});

test('Negotiation salary monotonicity, early renewal anchoring, and 3-level voices', () => {
  const wrestler = cloneWrestler(STARTER_ROSTER[0], {
    contractWeeks: 30, // Early renewal
    salary: 6000,
    skill: 84,
    popularity: 85,
  });

  const earlyProfile = buildNegotiationProfile(wrestler, {
    targetPrestige: 70,
    targetCountry: wrestler.nationality,
    isRenewal: true,
  });
  assert.ok(
    earlyProfile.expectedSalary <= Math.round((wrestler.salary * 1.18) / 100) * 100 + 100,
    `Early renewal expectedSalary ${earlyProfile.expectedSalary} should anchor near current salary ${wrestler.salary}`
  );

  const baseOffer = {
    signingBonus: 8000,
    durationMonths: 12,
    promisedPosition: earlyProfile.preferredPosition,
    promisedTitleShot: false,
    winBonus: 1200,
    clauses: [] as [],
    datesPerMonth: 4,
  };

  const lowPreview = computeNegotiationPreview(
    wrestler,
    { ...baseOffer, weeklySalary: 3500 },
    earlyProfile,
    { targetPrestige: 70, targetCountry: wrestler.nationality, isRenewal: true, isFreeAgent: false }
  );
  const midPreview = computeNegotiationPreview(
    wrestler,
    { ...baseOffer, weeklySalary: 6800 },
    earlyProfile,
    { targetPrestige: 70, targetCountry: wrestler.nationality, isRenewal: true, isFreeAgent: false }
  );
  const highPreview = computeNegotiationPreview(
    wrestler,
    { ...baseOffer, weeklySalary: 14000 },
    earlyProfile,
    { targetPrestige: 70, targetCountry: wrestler.nationality, isRenewal: true, isFreeAgent: false }
  );

  assert.ok(midPreview.moodScore > lowPreview.moodScore, 'Mid salary mood must exceed low salary');
  assert.ok(highPreview.moodScore >= midPreview.moodScore, 'High salary mood must exceed mid salary');
  assert.ok(midPreview.acceptancePct > lowPreview.acceptancePct, 'Acceptance % must rise with salary');
  assert.ok(highPreview.acceptancePct >= midPreview.acceptancePct);
  assert.ok(midPreview.privateThought.length > 10);
  assert.ok(midPreview.spokenQuote.length > 10);

  const decision = evaluateWrestlerNegotiation(
    wrestler,
    { ...baseOffer, weeklySalary: 14000, performanceBonus: 1000, exclusivity: 'abierto_indies' },
    {
      targetCompanyName: 'Test Promo',
      targetCountry: wrestler.nationality,
      targetPrestige: 75,
      targetRosterAvgSkill: 78,
      isRenewal: true,
      isFreeAgent: false,
    }
  );
  assert.equal(decision.status, 'accepted');
  assert.equal(decision.isEarlyRenewal, true);
  assert.ok(decision.privateThought && decision.privateThought.length > 10);
  assert.ok(decision.spokenQuote && decision.spokenQuote.length > 10);
});

test('Smart booking advisor ranks active rivalries first and detects no-history', () => {
  const anchor = cloneWrestler(STARTER_ROSTER[0], {
    id: 'a1',
    gender: 'M',
    alignment: 'Face',
    style: 'Técnico',
    charisma: 60,
  });
  const rival = cloneWrestler(STARTER_ROSTER[1], { id: 'r1', gender: 'M', alignment: 'Heel', style: 'Powerhouse' });
  const stranger = cloneWrestler(STARTER_ROSTER[2], {
    id: 's1',
    gender: 'M',
    alignment: 'Face',
    style: 'Brawler',
    charisma: 55,
  });
  const female = cloneWrestler(STARTER_ROSTER[3], { id: 'f1', gender: 'F', alignment: 'Heel', style: 'Aéreo' });

  const rivalries: Rivalry[] = [
    {
      id: 'riv_1',
      wrestlerAId: 'a1',
      wrestlerBId: 'r1',
      heat: 88,
      weeksActive: 5,
      resolved: false,
      titleInvolved: false,
      stage: 'climax',
    },
  ];

  const recs = getSmartOpponentRecommendations({
    anchor,
    candidates: [anchor, rival, stranger, female],
    rivalries,
    currentWeek: 6,
  });

  assert.equal(recs.some((r) => r.wrestler.id === 'f1'), false, 'Should exclude opposite gender');
  assert.equal(recs[0].wrestler.id, 'r1');
  assert.equal(recs[0].badge, 'Rivalidad activa');
  const strangerRec = recs.find((r) => r.wrestler.id === 's1');
  assert.ok(strangerRec);
  assert.equal(strangerRec.priorEncounters, 0);
  assert.equal(strangerRec.badge, 'Sin historia previa');
});

test('Dynamic tag team system: organic formation, progression, rename, swap, legacy hydration', () => {
  const legacyTeam: TagTeam = {
    id: 'legacy_1',
    name: 'Legacy Duo',
    promotionId: 'player',
    memberIds: ['m1', 'm2'],
    chemistry: 70,
    wins: 2,
    losses: 1,
    finisher: 'Old Finish',
    active: true,
  };

  const m1 = cloneWrestler(STARTER_ROSTER[0], {
    id: 'm1',
    gender: 'M',
    alignment: 'Face',
    style: 'Aéreo',
    psychology: { ...STARTER_ROSTER[0].psychology, ego: 90 },
  });
  const m2 = cloneWrestler(STARTER_ROSTER[1], {
    id: 'm2',
    gender: 'M',
    alignment: 'Heel',
    style: 'Powerhouse',
    psychology: { ...STARTER_ROSTER[1].psychology, ego: 88 },
  });
  const m3 = cloneWrestler(STARTER_ROSTER[2], { id: 'm3', gender: 'M', alignment: 'Face', style: 'Técnico' });
  const m4 = cloneWrestler(STARTER_ROSTER[2], { id: 'm4', gender: 'M', alignment: 'Face', style: 'Brawler' });

  const hydrated = hydrateTagTeamStats(legacyTeam, m1, m2);
  assert.equal(hydrated.sharedMatches, 3);
  assert.equal(hydrated.styleLabel, 'Alianza Inesperada');

  const winRes = applyTagMatchProgression({
    tagTeams: [legacyTeam],
    sides: [
      { members: [m1, m2], won: true },
      { members: [m3, m4], won: false },
    ],
    rating: 4.1,
    week: 5,
    titleWonName: 'Campeonato Mundial de Parejas',
  });
  const updatedLegacy = winRes.tagTeams.find((t) => t.id === 'legacy_1')!;
  assert.equal(updatedLegacy.wins, 3);
  assert.equal(updatedLegacy.titlesWon, 1);
  assert.ok(updatedLegacy.chemistry > legacyTeam.chemistry);
  assert.equal(updatedLegacy.titleHistory?.length, 1);

  const orgRes = applyTagMatchProgression({
    tagTeams: [],
    sides: [
      { members: [m3, m4], won: true },
      { members: [m1, m2], won: false },
    ],
    rating: 4.0,
    week: 6,
  });
  assert.ok(orgRes.createdTeam, 'Strong winning free duo should organically form a permanent team');
  assert.equal(orgRes.newsItems.length, 1);

  const renamed = renameTagTeam(orgRes.createdTeam!, 'Furia Total', 'Tormenta Doble', 7);
  assert.equal(renamed.name, 'Furia Total');
  assert.equal(renamed.finisher, 'Tormenta Doble');

  const swapped = swapTagTeamMember(renamed, 1, m1, m3, 8);
  assert.deepEqual(swapped.memberIds, ['m3', 'm1']);
  assert.ok((swapped.history?.length ?? 0) >= 2);
});

test('Incoming offers include enriched role, importance, and wrestler willingness metadata', () => {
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

  const roster = eco.playerRoster.map((w, i) =>
    cloneWrestler(w, {
      contractWeeks: i === 0 ? 6 : 24,
      morale: i === 0 ? 40 : 75,
      psychology: { ...w.psychology, careerSatisfaction: i === 0 ? 40 : 75 },
    })
  );

  const career: CareerState = {
    screen: 'PLAYING',
    brand,
    week: 6,
    budget: eco.playerBudget,
    fans: eco.playerFans,
    prestige: eco.playerPrestige,
    arenaTierIndex: 1,
    tvDealIndex: 1,
    trainingLevel: 1,
    activeSponsorIds: [],
    championships: eco.playerChampionships,
    roster,
    tagTeams: eco.playerTagTeams,
    freeAgents,
    retiredLegends,
    rivalries: [],
    pairEncounters: {},
    leagues: eco.leagues,
    activeLoans: [],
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
    incomingOffers: [],
  };

  let foundOffer = false;
  for (let attempt = 0; attempt < 15 && !foundOffer; attempt++) {
    const res = generateWeeklyIncomingOffers(career);
    if (res.offers.length > 0) {
      foundOffer = true;
      const o = res.offers[0];
      assert.ok(o.proposedRole, 'Offer must specify proposedRole');
      assert.ok(o.buyerImportance, 'Offer must specify buyerImportance');
      assert.ok(o.wrestlerInterest, 'Offer must specify wrestlerInterest');
      assert.equal(typeof o.wrestlerAcceptancePct, 'number');
      assert.ok(o.wrestlerOpinion && o.wrestlerOpinion.length > 10);
    }
  }
  assert.ok(foundOffer, 'Should generate at least one enriched incoming offer across 15 tries');
});
