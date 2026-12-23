import { INITIAL_LEAGUES, ROSTER_QUALITY_MODES, SPONSOR_BRANDS, calculateStartingBudget } from '../data/brands';
import { extractPlayerCompanyAndRivals, seedInitialWorldNews } from '../data/ecosystemGenerator';
import { createPresetPlayerGm } from '../data/gms';
import { FREE_AGENT_POOL, INITIAL_RETIRED_LEGENDS, buildStarterRosterForConfig } from '../data/wrestlers';
import { ensureWrestlerCareerData } from '../engine/careerHistory';
import { seedInitialFactionsForPromotion } from '../engine/factionsSystem';
import { buildInitialGmLeagueRelations, buildInitialGmWrestlerRelations } from '../engine/gmSystem';
import { START_SCENARIOS } from '../engine/metaGame';
import { seedInitialRivalStories } from '../engine/rivalAI';
import { DEFAULT_FACILITIES, seedInitialAcademyProspects } from '../engine/scoutingSystem';
import {
  createEmptyBookingSlots,
  estimateBookingCost,
  estimateExpectedRevenue,
  hydrateCareerState,
  isFourWayMatchType,
  isTagMatchType,
  isTripleMatchType,
  segmentNeedsTwoWrestlers,
} from '../engine/simulator';
import { BrandConfig, CareerState, SaveSlotMeta, Wrestler } from '../types/game';
import type { GmOfficeTab } from '../components/GmOfficeModal';
import {
  getActiveSaveSlotId,
  listSaveSlots,
  loadLatestSavedCareer,
  migrateLegacySaveIfNeeded,
} from '../utils/saveManager';

export type DrawerHistoryEntry =
  | { kind: 'wrestler'; wrestler: Wrestler; isOwned: boolean; label: string }
  | { kind: 'league'; leagueId: string; label: string }
  | { kind: 'championship'; championshipId: string; label: string }
  | { kind: 'gmOffice'; tab: GmOfficeTab; label: string }
  | { kind: 'search'; label: string };

export function createInitialCareer(brand: BrandConfig): CareerState {
  const qualityCfg =
    ROSTER_QUALITY_MODES.find((q) => q.id === brand.rosterQuality) ?? ROSTER_QUALITY_MODES[1];
  const customStarterPool = buildStarterRosterForConfig(brand.rosterQuality, brand.country);
  const freeAgents = FREE_AGENT_POOL.map((w) => ({
    ...w,
    avatar: { ...w.avatar },
    contract: { ...w.contract, clauses: [...w.contract.clauses] },
  }));
  const retiredLegends = INITIAL_RETIRED_LEGENDS.map((w) => ({
    ...w,
    avatar: { ...w.avatar },
    contract: { ...w.contract, clauses: [...w.contract.clauses] },
  }));

  const eco = extractPlayerCompanyAndRivals(
    brand,
    customStarterPool,
    freeAgents,
    retiredLegends
  );

  const isTakeover = Boolean(brand.managedCompanyId);
  const scenario =
    isTakeover && brand.scenarioId
      ? START_SCENARIOS.find((s) => s.id === brand.scenarioId && s.companyMode === 'oficial') ?? null
      : null;
  const baseStartingBudget = isTakeover ? eco.playerBudget : qualityCfg.startingBudget;
  const rawStartingBudget = calculateStartingBudget(baseStartingBudget, brand.startingBudgetTier);
  const startingBudget = scenario
    ? Math.max(25000, Math.round((rawStartingBudget * scenario.budgetMult) / 1000) * 1000)
    : rawStartingBudget;
  const rawStartingFans = isTakeover ? eco.playerFans : qualityCfg.startingFans;
  const startingFans = scenario
    ? Math.max(4000, Math.round((rawStartingFans * scenario.fansMult) / 500) * 500)
    : rawStartingFans;
  const rawStartingPrestige = isTakeover ? eco.playerPrestige : qualityCfg.startingPrestige;
  const startingPrestige = scenario
    ? Math.max(15, Math.min(100, rawStartingPrestige + scenario.prestigeDelta))
    : rawStartingPrestige;

  // Closed canonical catalog guarantees unique IDs, names, portraits, and full-body renders by construction.

  const initialAnchor = eco.playerRoster[0];
  const initialRivA = initialAnchor?.id;
  const initialRivB =
    (initialAnchor &&
      (eco.playerRoster.find(
        (w) =>
          w.id !== initialRivA &&
          w.gender === initialAnchor.gender &&
          w.alignment !== initialAnchor.alignment
      )?.id ??
        eco.playerRoster.find(
          (w) => w.id !== initialRivA && w.gender === initialAnchor.gender
        )?.id)) ??
    eco.playerRoster[1]?.id;

  const seededLeagues = seedInitialRivalStories(eco.leagues, 1);
  const initialGm =
    brand.gm ??
    createPresetPlayerGm({
      nationality: brand.country,
      accentColor: brand.primaryColor,
    });
  const initialBrand: BrandConfig = {
    ...brand,
    gm: initialGm,
  };

  const hydratedInitialRoster = eco.playerRoster.map((w) =>
    ensureWrestlerCareerData(w, 'player', initialBrand.name, 1)
  );
  const seededPlayerFactions = seedInitialFactionsForPromotion(
    'player',
    initialBrand.name,
    hydratedInitialRoster,
    1,
    hydratedInitialRoster.length >= 20 ? 3 : 2
  );
  const hydratedSeededLeagues = seededLeagues.map((l) => {
    const lRoster = l.roster.map((w) => ensureWrestlerCareerData(w, l.id, l.name, 1));
    const seededLigFac = l.factions?.length
      ? { roster: lRoster, factions: l.factions }
      : seedInitialFactionsForPromotion(
          l.id,
          l.name,
          lRoster,
          1,
          lRoster.length >= 20 ? 3 : 2
        );
    return {
      ...l,
      roster: seededLigFac.roster,
      factions: seededLigFac.factions,
    };
  });

  const baseCareer: CareerState = {
    screen: 'PLAYING',
    brand: initialBrand,
    gm: initialGm,
    gmLeagueRelations: buildInitialGmLeagueRelations(initialGm, hydratedSeededLeagues, 1),
    gmWrestlerRelations: buildInitialGmWrestlerRelations(
      initialGm,
      seededPlayerFactions.roster,
      1
    ),
    gmCareerHistory: [
      {
        companyId: initialBrand.managedCompanyId ?? 'custom_player',
        companyName: initialBrand.name,
        shortCode: initialBrand.shortCode,
        country: initialBrand.country,
        startWeek: 1,
        showsBooked: 0,
        peakRating: 0,
      },
    ],
    gmContractWeeksRemaining: 48,
    gmJobOffers: [],
    gmJobApplications: {},
    activeScenario: scenario
      ? {
          id: scenario.id,
          title: scenario.title,
          tagline: scenario.tagline,
          difficultyLabel: scenario.difficultyLabel,
          objectives: [...scenario.objectives],
          winCondition: scenario.winCondition,
          failCondition: scenario.failCondition,
        }
      : null,
    week: 1,
    budget: startingBudget,
    fans: startingFans,
    prestige: startingPrestige,
    arenaTierIndex: Math.max(
      brand.startingInfraTier === 'teatro' || (!isTakeover && brand.rosterQuality === 'estelar')
        ? 1
        : 0,
      isTakeover && eco.playerPrestige >= 82 && eco.playerFans >= 135000
        ? 3
        : isTakeover && eco.playerPrestige >= 62 && eco.playerFans >= 70000
        ? 2
        : isTakeover && eco.playerPrestige >= 42 && eco.playerFans >= 40000
        ? 1
        : 0
    ),
    tvDealIndex: Math.max(
      brand.startingInfraTier === 'teatro' || (!isTakeover && brand.rosterQuality === 'estelar')
        ? 1
        : 0,
      isTakeover && eco.playerPrestige >= 82
        ? 3
        : isTakeover && eco.playerPrestige >= 64
        ? 2
        : isTakeover && eco.playerPrestige >= 44
        ? 1
        : 0
    ),
    trainingLevel: 1,
    facilities: { ...DEFAULT_FACILITIES },
    tvContractWeeksRemaining: scenario?.id === 'rescate_gigante' ? 16 : 24,
    tvContractBreachWarnings: scenario?.id === 'rescate_gigante' ? 1 : 0,
    bankLoanDebt: scenario?.debtAmount ?? 0,
    bankLoanWeeklyPayment: scenario?.debtAmount ? Math.round(scenario.debtAmount / 12) : 0,
    activeSponsorIds: (() => {
      const base =
        brand.startingSponsorId && SPONSOR_BRANDS.some((s) => s.id === brand.startingSponsorId)
          ? [brand.startingSponsorId]
          : [];
      if (scenario?.startingSponsorBonus) {
        const extra = SPONSOR_BRANDS.find((s) => !base.includes(s.id))?.id;
        if (extra) return [...base, extra];
      }
      return base;
    })(),
    championships: eco.playerChampionships,
    roster: seededPlayerFactions.roster.map((w, idx) => {
      if (!scenario) return w;
      const nextMorale = Math.max(25, Math.min(100, w.morale + scenario.moraleDelta));
      const pressureExpiryWeek =
        scenario.contractPressureWeeks && idx < 4
          ? Math.min(w.contract.expiryWeek, 1 + scenario.contractPressureWeeks + (idx % 3))
          : w.contract.expiryWeek;
      return {
        ...w,
        morale: nextMorale,
        psychology: {
          ...w.psychology,
          careerSatisfaction: Math.max(25, Math.min(100, w.psychology.careerSatisfaction + scenario.moraleDelta)),
        },
        contract: {
          ...w.contract,
          expiryWeek: pressureExpiryWeek,
        },
      };
    }),
    factions: seededPlayerFactions.factions,
    tagTeams: eco.playerTagTeams,
    freeAgents,
    retiredLegends,
    rivalries: (() => {
      const list =
        initialRivA && initialRivB
          ? [
              {
                id: 'riv_initial_1',
                wrestlerAId: initialRivA,
                wrestlerBId: initialRivB,
                heat: Math.min(95, 45 + (scenario?.rivalryHeatBoost ?? 0)),
                weeksActive: 1,
                resolved: false,
                titleInvolved: !brand.vacantTitlesStart,
                originNote:
                  scenario?.id === 'dinastia_turbulenta'
                    ? 'Guerra abierta en el vestidor por la supremacía'
                    : 'Disputa por la cima de la promoción',
              },
            ]
          : [];
      if (scenario?.seedExtraRivalry && seededPlayerFactions.roster.length >= 4) {
        const altA = seededPlayerFactions.roster.find((w) => w.id !== initialRivA && w.id !== initialRivB);
        const altB = seededPlayerFactions.roster.find(
          (w) => w.id !== initialRivA && w.id !== initialRivB && w.id !== altA?.id && w.gender === altA?.gender
        );
        if (altA && altB) {
          list.push({
            id: 'riv_scenario_2',
            wrestlerAId: altA.id,
            wrestlerBId: altB.id,
            heat: 62,
            weeksActive: 2,
            resolved: false,
            titleInvolved: false,
            originNote: 'Tensión acumulada de la era anterior',
          });
        }
      }
      return list;
    })(),
    pairEncounters: {},
    leagues: hydratedSeededLeagues,
    worldNews: seedInitialWorldNews(brand.country, hydratedSeededLeagues, freeAgents, 1),
    womensDivisionUnlocked: eco.womensDivisionUnlocked,
    activeLoans: [],
    preContracts: [],
    incomingOffers: [],
    scouts: [],
    activeScoutingMissions: [],
    scoutingReports: [],
    academyProspects: [],
    universeHistory: [],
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
    consecutiveFundraisingWeeks: 0,
    consecutiveDebtWeeks: 0,
    soundEnabled: true,
    scoutCooldown: 0,
    bestMatchEver: undefined,
  };

  return {
    ...baseCareer,
    academyProspects: seedInitialAcademyProspects(baseCareer),
  };
}

export function loadInitialSaveContext(): {
  slots: SaveSlotMeta[];
  activeSlotId: string | null;
  latestSnapshot: CareerState | null;
} {
  try {
    migrateLegacySaveIfNeeded();
    const slots = listSaveSlots();
    const latest = loadLatestSavedCareer();
    return {
      slots,
      activeSlotId: latest?.slotId ?? getActiveSaveSlotId() ?? slots[0]?.id ?? null,
      latestSnapshot: latest ? hydrateCareerState(latest.career) : null,
    };
  } catch {
    return { slots: [], activeSlotId: null, latestSnapshot: null };
  }
}

export function getAutostartCareer(latestSnapshot: CareerState | null): CareerState | null {
  if (
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1'
  ) {
    if (latestSnapshot && !latestSnapshot.gameOverReason) {
      return {
        ...latestSnapshot,
        screen: latestSnapshot.screen === 'TITLE_MENU' ? 'PLAYING' : latestSnapshot.screen,
      };
    }
    const starterCompany = INITIAL_LEAGUES[4] ?? INITIAL_LEAGUES[0];
    return createInitialCareer({
      name: starterCompany.name,
      shortCode: starterCompany.shortCode,
      country: starterCompany.country,
      city: starterCompany.city,
      focus: 'tecnica',
      primaryColor: starterCompany.accentColor,
      campaignLength: 0,
      rosterQuality: 'equilibrado',
      difficulty: 'normal',
      managedCompanyId: starterCompany.id,
      vacantTitlesStart: false,
    });
  }
  return null;
}

export function computeWorkspaceMetrics(career: CareerState) {
  const isPPV = career.week % 4 === 0;
  const domesticLeagues = career.leagues.filter((l) => l.country === career.brand.country);
  const estimatedCost = estimateBookingCost(career);
  const expectedRevenue = estimateExpectedRevenue(career);
  const projectedNet = expectedRevenue - estimatedCost;

  const bookedSegmentsCount = career.booking.filter((s) => {
    if (s.category === 'segmento') {
      return segmentNeedsTwoWrestlers(s.promoType)
        ? Boolean(s.wrestlerAId && s.wrestlerBId)
        : Boolean(s.wrestlerAId);
    }
    if (isTagMatchType(s.matchType) || isFourWayMatchType(s.matchType)) {
      return Boolean(s.wrestlerAId && s.wrestlerBId && s.wrestlerCId && s.wrestlerDId);
    }
    return (
      s.wrestlerAId &&
      s.wrestlerBId &&
      (!isTripleMatchType(s.matchType) || s.wrestlerCId)
    );
  }).length;

  const domesticSorted = [
    { id: 'player', fans: career.fans },
    ...domesticLeagues.map((r) => ({ id: r.id, fans: r.fans })),
  ].sort((a, b) => b.fans - a.fans);
  const domesticRank = domesticSorted.findIndex((b) => b.id === 'player') + 1;

  const avgRosterPower =
    career.roster.length > 0
      ? career.roster.reduce((s, w) => s + w.skill * 0.55 + w.popularity * 0.45, 0) /
        career.roster.length
      : 70;
  const playerPower = Math.round(avgRosterPower * 0.5 + career.prestige * 0.4 + 9);
  const globalSorted = [
    { id: 'player', score: playerPower * 0.6 + career.prestige * 0.4 },
    ...career.leagues.map((l) => ({
      id: l.id,
      score: l.powerRating * 0.6 + l.prestige * 0.4,
    })),
  ].sort((a, b) => b.score - a.score);
  const globalRank = globalSorted.findIndex((g) => g.id === 'player') + 1;

  const activeAlerts = (career.satisfactionAlerts ?? []).filter((a) => !a.resolved);
  const urgentAlertCount = activeAlerts.filter((a) => a.urgent).length;

  const mainTitle = career.championships[0];
  const mainChamp = mainTitle?.holderId
    ? career.roster.find((w) => w.id === mainTitle.holderId)
    : undefined;

  return {
    isPPV,
    domesticRank,
    globalRank,
    playerPower,
    estimatedCost,
    expectedRevenue,
    projectedNet,
    bookedSegmentsCount,
    urgentAlertCount,
    mainTitle,
    mainChamp,
  };
}
