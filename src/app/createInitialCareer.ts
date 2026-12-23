import { INITIAL_LEAGUES, ROSTER_QUALITY_MODES, SPONSOR_BRANDS, calculateStartingBudget } from '../data/brands';
import { enforceUniqueAvatarsAndPhotos } from '../data/avatars';
import { extractPlayerCompanyAndRivals, seedInitialWorldNews } from '../data/ecosystemGenerator';
import { createPresetPlayerGm } from '../data/gms';
import { FREE_AGENT_POOL, INITIAL_RETIRED_LEGENDS, buildStarterRosterForConfig } from '../data/wrestlers';
import { ensureWrestlerCareerData } from '../engine/careerHistory';
import { seedInitialFactionsForPromotion } from '../engine/factionsSystem';
import { buildInitialGmLeagueRelations, buildInitialGmWrestlerRelations } from '../engine/gmSystem';
import { getStartScenarioById } from '../engine/metaGame';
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
  // Strictly isolate takeover scenarios: custom creation mode NEVER applies any scenario effects.
  const activeScenario = isTakeover ? getStartScenarioById(brand.startScenarioId) : null;
  const fx = activeScenario?.effects;

  const baseStartingBudget = isTakeover ? eco.playerBudget : qualityCfg.startingBudget;
  const startingBudget = Math.max(
    45000,
    Math.round(
      calculateStartingBudget(baseStartingBudget, brand.startingBudgetTier) *
        (fx?.budgetMult ?? 1)
    )
  );
  const startingFans = Math.max(
    8000,
    Math.round((isTakeover ? eco.playerFans : qualityCfg.startingFans) * (fx?.fansMult ?? 1))
  );
  const startingPrestige = Math.max(
    18,
    Math.min(100, (isTakeover ? eco.playerPrestige : qualityCfg.startingPrestige) + (fx?.prestigeDelta ?? 0))
  );

  enforceUniqueAvatarsAndPhotos([
    eco.playerRoster,
    ...eco.leagues.map((l) => l.roster),
    freeAgents,
    retiredLegends,
  ]);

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

  const hydratedInitialRoster = eco.playerRoster.map((w) => {
    const base = ensureWrestlerCareerData(w, 'player', initialBrand.name, 1);
    if (!fx) return base;
    return {
      ...base,
      morale: Math.max(25, Math.min(100, base.morale + fx.moraleDelta)),
    };
  });
  // Apply urgent contract expirations on top stars for takeover scenarios (e.g. Rescate del Gigante)
  if (fx && fx.urgentContractsCount > 0) {
    const topIds = [...hydratedInitialRoster]
      .sort((a, b) => b.ovr - a.ovr)
      .slice(0, fx.urgentContractsCount)
      .map((w) => w.id);
    for (let i = 0; i < hydratedInitialRoster.length; i++) {
      if (topIds.includes(hydratedInitialRoster[i].id)) {
        const w = hydratedInitialRoster[i];
        hydratedInitialRoster[i] = {
          ...w,
          contractWeeks: Math.min(w.contractWeeks, fx.urgentContractWeeks),
          contract: {
            ...w.contract,
            expiryWeek: Math.min(w.contract.expiryWeek, 1 + fx.urgentContractWeeks),
          },
        };
      }
    }
  }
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
    gmLeagueRelations: (() => {
      const base = buildInitialGmLeagueRelations(initialGm, hydratedSeededLeagues, 1);
      if (!fx || fx.initialRelationDelta === 0) return base;
      const adjusted = { ...base };
      for (const k of Object.keys(adjusted)) {
        const nextScore = Math.max(-90, Math.min(90, adjusted[k].score + fx.initialRelationDelta));
        adjusted[k] = { ...adjusted[k], score: nextScore };
      }
      return adjusted;
    })(),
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
    tvContractWeeksRemaining: 24,
    tvContractBreachWarnings: 0,
    bankLoanDebt: 0,
    bankLoanWeeklyPayment: 0,
    activeSponsorIds:
      brand.startingSponsorId && SPONSOR_BRANDS.some((s) => s.id === brand.startingSponsorId)
        ? [brand.startingSponsorId]
        : [],
    championships: eco.playerChampionships,
    roster: seededPlayerFactions.roster,
    factions: seededPlayerFactions.factions,
    tagTeams: eco.playerTagTeams,
    freeAgents,
    retiredLegends,
    rivalries:
      initialRivA && initialRivB
        ? [
            {
              id: 'riv_initial_1',
              wrestlerAId: initialRivA,
              wrestlerBId: initialRivB,
              heat: fx?.initialRivalryHeat ?? 45,
              weeksActive: 1,
              resolved: false,
              titleInvolved: !brand.vacantTitlesStart,
              originNote: activeScenario
                ? `${activeScenario.title}: disputa inicial clave para el futuro de la empresa.`
                : 'Disputa por la cima de la promoción',
            },
          ]
        : [],
    pairEncounters: {},
    leagues: hydratedSeededLeagues,
    worldNews: activeScenario
      ? [
          {
            id: `wn_scenario_${activeScenario.id}_1`,
            week: 1,
            leagueId: 'player',
            leagueName: initialBrand.name,
            country: initialBrand.country,
            scope: 'internacional',
            category: 'oportunidad',
            headline: `${activeScenario.title}: ${initialGm.name} asume el mando de ${initialBrand.shortCode}`,
            detail: `${activeScenario.description} Objetivo: ${activeScenario.effects.objectiveSummary}`,
          },
          ...seedInitialWorldNews(brand.country, hydratedSeededLeagues, freeAgents, 1),
        ]
      : seedInitialWorldNews(brand.country, hydratedSeededLeagues, freeAgents, 1),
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
