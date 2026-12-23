import { COUNTRIES } from '../data/brands';
import { enforceUniqueAvatarsAndPhotos, pickCharacterGearColor } from '../data/avatars';
import { pickUniqueName } from '../data/ecosystemGenerator';
import {
  buildUniqueBiography,
  pickUniqueAlias,
  pickUniqueFinisher,
} from '../data/wrestlerIdentities';
import {
  calculateWrestlerOvr,
  clamp,
  createCompleteWrestler,
  engineRandom,
  hashNum,
  resolveBeltImageUrl,
} from '../data/wrestlerFactory';
import { getPortraitEntry, pickBestPortraitForWrestler } from '../data/portraits';
import {
  CareerState,
  Championship,
  CorporateHistoryEvent,
  CountryCode,
  Gender,
  PromotionPhilosophy,
  RivalPromotion,
  SubBrandRole,
  WorldNewsItem,
  Wrestler,
  WrestlingStyle,
} from '../types/game';
import { recordCompanyTransferStint } from './careerHistory';

export const MARKET_EVOLUTION_START_SEASON = 3;
export const MARKET_EVOLUTION_START_WEEK = 97; // Season 3, Week 1 (48 weeks/season)
export const MAX_ACTIVE_LEAGUES = 15;
export const MIN_ACTIVE_LEAGUES = 6;

const DEFAULT_OWNERS: string[] = [
  'Arturo Mendoza',
  'Kenjiro Sato',
  'Marcus Holloway',
  'Alistair Sterling',
  'Claire Tremblay',
  'Elena Salgado',
  'Haruto Fujimoto',
  'Victor Morales',
  'Graham Fletcher',
  'Natalie Brooks',
  'Rafael Ocampo',
  'Sébastien Laurent',
  'David Caldwell',
  'Diego Castellanos',
];

const NEW_PROMO_TEMPLATES: Record<
  CountryCode,
  Array<{ name: string; code: string; city: string; color: string; philosophy: PromotionPhilosophy }>
> = {
  MX: [
    { name: 'Lucha Vanguardia Azteca', code: 'LVA', city: 'Guadalajara', color: '#10B981', philosophy: 'Tradición y Máscaras' },
    { name: 'Nueva Arena Rebelde', code: 'NAR', city: 'Monterrey', color: '#F97316', philosophy: 'Cantera y Desarrollo' },
    { name: 'Circuito Coliseo Sur', code: 'CCS', city: 'Puebla', color: '#06B6D4', philosophy: 'Strong Style y Dojo' },
    { name: 'Imperio Independiente MX', code: 'IIM', city: 'Tijuana', color: '#EC4899', philosophy: 'Caos Hardcore' },
  ],
  JP: [
    { name: 'Neo Bushido Pro', code: 'NBP', city: 'Osaka', color: '#EF4444', philosophy: 'Strong Style y Dojo' },
    { name: 'Kyoto Spirit Wrestling', code: 'KSW', city: 'Kyoto', color: '#8B5CF6', philosophy: 'Cantera y Desarrollo' },
    { name: 'Kansai Rising Dojo', code: 'KRD', city: 'Kobe', color: '#14B8A6', philosophy: 'Strong Style y Dojo' },
    { name: 'Shin Tokyo Syndicate', code: 'STS', city: 'Yokohama', color: '#F59E0B', philosophy: 'Espectáculo y Ratings' },
  ],
  US: [
    { name: 'Heartland Wrestling Collective', code: 'HWC', city: 'St. Louis', color: '#3B82F6', philosophy: 'Cantera y Desarrollo' },
    { name: 'Frontier Combat League', code: 'FCL', city: 'Dallas', color: '#DC2626', philosophy: 'Caos Hardcore' },
    { name: 'Cascade Independent Pro', code: 'CIP', city: 'Seattle', color: '#0EA5E9', philosophy: 'Espectáculo y Ratings' },
    { name: 'Crown City Athletics', code: 'CCA', city: 'Atlanta', color: '#EAB308', philosophy: 'Cantera y Desarrollo' },
  ],
  UK: [
    { name: 'Albion Grappling Guild', code: 'AGG', city: 'Manchester', color: '#2563EB', philosophy: 'Strong Style y Dojo' },
    { name: 'Northern Foundry Wrestling', code: 'NFW', city: 'Leeds', color: '#D97706', philosophy: 'Caos Hardcore' },
    { name: 'Thames Independent Union', code: 'TIU', city: 'Bristol', color: '#059669', philosophy: 'Cantera y Desarrollo' },
    { name: 'Highland Catch Club', code: 'HCC', city: 'Glasgow', color: '#7C3AED', philosophy: 'Strong Style y Dojo' },
  ],
  CA: [
    { name: 'Great Lakes Pro Circuit', code: 'GLP', city: 'Toronto', color: '#DC2626', philosophy: 'Cantera y Desarrollo' },
    { name: 'Aurora Wrestling Federation', code: 'AWF', city: 'Calgary', color: '#0284C7', philosophy: 'Strong Style y Dojo' },
    { name: 'St. Lawrence Combat', code: 'SLC', city: 'Montreal', color: '#E11D48', philosophy: 'Tradición y Máscaras' },
    { name: 'Prairie Ring Collective', code: 'PRC', city: 'Vancouver', color: '#16A34A', philosophy: 'Espectáculo y Ratings' },
  ],
};

const SUB_BRAND_ROLES: SubBrandRole[] = ['regional', 'desarrollo', 'secundaria', 'especializada'];

function getSeasonFromWeek(week: number): number {
  return Math.floor((Math.max(1, week) - 1) / 48) + 1;
}

function getYearFromWeek(week: number): number {
  return 2025 + Math.floor((Math.max(1, week) - 1) / 48);
}

function pickOwnerName(seed: string): string {
  return DEFAULT_OWNERS[hashNum(`owner_${seed}`) % DEFAULT_OWNERS.length];
}

function sanitizeDepartedToFreeAgent(w: Wrestler): Wrestler {
  return {
    ...w,
    originLeagueId: undefined,
    originLeagueName: undefined,
    currentPromotionId: undefined,
    titleHeld: null,
    titlesHeld: [],
    tagTeamId: null,
    factionId: null,
    contractWeeks: Math.max(8, w.contractWeeks ?? 12),
    morale: clamp((w.morale ?? 68) - 6, 30, 95),
  };
}

function rebuildLeagueSummaries(league: RivalPromotion): RivalPromotion {
  const roster = league.roster ?? [];
  const weeklyPayroll = roster.reduce((s, w) => s + (w.salary ?? 0), 0);
  const topStars = [...roster].sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70)).slice(0, 5);
  const primaryBelt = league.championships?.[0];
  const champ = primaryBelt?.holderId
    ? roster.find((w) => w.id === primaryBelt.holderId)?.name ?? 'Vacante'
    : 'Vacante';
  const avgOvr =
    roster.length > 0 ? roster.reduce((s, w) => s + (w.ovr ?? 70), 0) / roster.length : 68;
  const powerRating = clamp(
    Math.round(avgOvr * 0.5 + (league.prestige ?? 50) * 0.4 + (league.weeklyRating ?? 3.0) * 3.2),
    42,
    98
  );
  return {
    ...league,
    weeklyPayroll,
    topStars,
    championName: champ,
    powerRating,
  };
}

function refreshGlobalRanks(leagues: RivalPromotion[]): RivalPromotion[] {
  const active = leagues.filter((l) => l.status !== 'cerrada' && l.status !== 'fusionada');
  const sorted = [...active].sort(
    (a, b) => b.powerRating * 0.6 + b.prestige * 0.4 - (a.powerRating * 0.6 + a.prestige * 0.4)
  );
  const rankMap = new Map<string, number>();
  sorted.forEach((l, i) => rankMap.set(l.id, i + 1));
  return leagues.map((l) => ({
    ...l,
    globalRank: rankMap.get(l.id) ?? l.globalRank ?? leagues.length,
  }));
}

/**
 * Estimates realistic acquisition valuation for any promotion based on financials,
 * fanbase, prestige, roster strength, infrastructure, and existing debt.
 */
export function computePromotionValuation(league: RivalPromotion): number {
  const roster = league.roster ?? [];
  const avgOvr =
    roster.length > 0 ? roster.reduce((s, w) => s + (w.ovr ?? 70), 0) / roster.length : 68;
  const fanValue = (league.fans ?? 10000) * 2.4;
  const prestigeValue = Math.pow(Math.max(20, league.prestige ?? 40), 1.45) * 420;
  const rosterValue = roster.length * 11000 + Math.max(0, avgOvr - 62) * 8500;
  const infraValue =
    ((league.academyLevel ?? 1) - 1) * 45000 +
    ((league.productionLevel ?? 1) - 1) * 55000;
  const revenueValue = Math.max(0, (league.weeklyRevenue ?? 50000) - (league.weeklyPayroll ?? 35000)) * 12;
  const cashComponent = Math.max(0, league.budget ?? 0) * 0.45;
  const debtPenalty = Math.max(0, league.debt ?? 0) * 0.85;
  const crisisDiscount = (league.crisisWeeks ?? 0) >= 6 ? 0.68 : (league.crisisWeeks ?? 0) >= 3 ? 0.84 : 1.0;

  const raw = (fanValue + prestigeValue + rosterValue + infraValue + revenueValue + cashComponent - debtPenalty) * crisisDiscount;
  return Math.max(120000, Math.round(raw / 5000) * 5000);
}

export function isEligibleForMarketEvolution(week: number, enabled = true): boolean {
  return enabled && week >= MARKET_EVOLUTION_START_WEEK;
}

function makeCorporateEvent(
  params: Omit<CorporateHistoryEvent, 'id' | 'season'>
): CorporateHistoryEvent {
  return {
    id: `corp_${params.kind}_${params.week}_${hashNum(params.actorLeagueIds.join('_') + params.headline) % 99999}`,
    season: getSeasonFromWeek(params.week),
    ...params,
  };
}

/**
 * Updates debt, valuation, and crisis counter for all active rival promotions.
 * Severely insolvent promotions may close organically (never below MIN_ACTIVE_LEAGUES).
 */
export function evaluateCorporateHealthAndCrises(
  leagues: RivalPromotion[],
  freeAgents: Wrestler[],
  week: number,
  rng: () => number
): {
  activeLeagues: RivalPromotion[];
  closedLeagues: RivalPromotion[];
  releasedFreeAgents: Wrestler[];
  events: CorporateHistoryEvent[];
  newsItems: WorldNewsItem[];
} {
  const activeLeagues: RivalPromotion[] = [];
  const closedLeagues: RivalPromotion[] = [];
  const releasedFreeAgents: Wrestler[] = [];
  const events: CorporateHistoryEvent[] = [];
  const newsItems: WorldNewsItem[] = [];

  let survivingCount = leagues.filter((l) => l.status !== 'cerrada' && l.status !== 'fusionada').length;

  for (const lig of leagues) {
    if (lig.status === 'cerrada' || lig.status === 'fusionada') {
      closedLeagues.push(lig);
      continue;
    }

    const netCashflow = (lig.weeklyRevenue ?? 0) - (lig.weeklyPayroll ?? 0);
    const prevDebt = lig.debt ?? 0;
    const isSubBrand = lig.status === 'submarca' && Boolean(lig.parentLeagueId);

    // Sub-brands get modest parent financial backing so they don't instantly collapse
    const debtDelta =
      netCashflow < -12000 && lig.budget < 220000
        ? Math.round(Math.abs(netCashflow) * (isSubBrand ? 0.35 : 0.75))
        : netCashflow > 10000 && prevDebt > 0
        ? -Math.round(netCashflow * 0.65)
        : 0;
    const nextDebt = clamp(prevDebt + debtDelta, 0, 2500000);
    const financialStrain =
      (lig.budget < 190000 && netCashflow < -8000) ||
      nextDebt > Math.max(220000, lig.budget * 1.45);
    const nextCrisisWeeks = financialStrain
      ? (lig.crisisWeeks ?? 0) + 1
      : Math.max(0, (lig.crisisWeeks ?? 0) - 1);

    const updatedLig: RivalPromotion = {
      ...lig,
      status: lig.status ?? 'activa',
      ownerName: lig.ownerName ?? pickOwnerName(lig.id),
      debt: nextDebt,
      crisisWeeks: nextCrisisWeeks,
    };
    updatedLig.valuation = computePromotionValuation(updatedLig);

    // Emit early warning once crisis reaches 6 weeks
    if (nextCrisisWeeks === 6 && !isSubBrand) {
      events.push(
        makeCorporateEvent({
          kind: 'crisis',
          week,
          headline: `Crisis corporativa en ${updatedLig.name} (${updatedLig.shortCode})`,
          detail: `Acumula deuda estimada de $${nextDebt.toLocaleString('es-ES')} y busca comprador o reestructuración urgente.`,
          actorLeagueIds: [updatedLig.id],
          actorNames: [updatedLig.name],
          economicImpact: `Valoración cae a $${updatedLig.valuation.toLocaleString('es-ES')}`,
        })
      );
      newsItems.push({
        id: `wn_corp_crisis_${updatedLig.id}_${week}`,
        week,
        leagueId: updatedLig.id,
        leagueName: updatedLig.name,
        country: updatedLig.country,
        scope: 'internacional',
        category: 'crisis',
        headline: `¡Alerta financiera! ${updatedLig.shortCode} entra en crisis corporativa y escucha ofertas`,
        detail: `Tras ${nextCrisisWeeks} semanas de estrés económico y $${nextDebt.toLocaleString('es-ES')} en deuda, su futuro en el mercado está en juego.`,
        virality: 79,
        viralTag: 'ÚLTIMA HORA',
        eventKind: 'crisis_financiera',
      });
    }

    // Closure threshold: prolonged severe insolvency post-Season 3
    const canClose =
      !updatedLig.isPlayerSubBrand &&
      !isSubBrand &&
      survivingCount > MIN_ACTIVE_LEAGUES &&
      week >= MARKET_EVOLUTION_START_WEEK &&
      nextCrisisWeeks >= 14 &&
      nextDebt >= 260000 &&
      rng() < 0.08;

    if (canClose) {
      survivingCount -= 1;
      const freed = (updatedLig.roster ?? []).map((w) =>
        recordCompanyTransferStint(sanitizeDepartedToFreeAgent(w), {
          week,
          newPromotionName: 'Agencia Libre',
          type: 'traspaso',
          exitReason: `Cierre definitivo de ${updatedLig.name}`,
        })
      );
      releasedFreeAgents.push(...freed);
      const closedRecord: RivalPromotion = {
        ...updatedLig,
        status: 'cerrada',
        defunctWeek: week,
        defunctReason: `Insolvencia prolongada (deuda $${nextDebt.toLocaleString('es-ES')})`,
        roster: [],
        topStars: [],
      };
      closedLeagues.push(closedRecord);
      events.push(
        makeCorporateEvent({
          kind: 'cierre',
          week,
          headline: `Cierre definitivo de ${updatedLig.name} (${updatedLig.shortCode})`,
          detail: `Tras ${nextCrisisWeeks} semanas en crisis y deuda de $${nextDebt.toLocaleString('es-ES')}, cierra sus puertas y libera ${freed.length} luchadores.`,
          actorLeagueIds: [updatedLig.id],
          actorNames: [updatedLig.name],
          transferredWrestlers: freed.length,
          economicImpact: `-$${nextDebt.toLocaleString('es-ES')} pasivo liquidado`,
        })
      );
      newsItems.push({
        id: `wn_corp_close_${updatedLig.id}_${week}`,
        week,
        leagueId: updatedLig.id,
        leagueName: updatedLig.name,
        country: updatedLig.country,
        scope: 'internacional',
        category: 'crisis',
        headline: `¡Terremoto histórico! ${updatedLig.name} cierra sus puertas`,
        detail: `${freed.length} talentos quedan libres en el mercado tras la quiebra de ${updatedLig.shortCode}.`,
        virality: 95,
        viralTag: 'BOMBAZO',
        eventKind: 'cierre',
      });
      continue;
    }

    activeLeagues.push(updatedLig);
  }

  return {
    activeLeagues,
    closedLeagues,
    releasedFreeAgents: [...freeAgents, ...releasedFreeAgents],
    events,
    newsItems,
  };
}

function buildCombinedMergerIdentity(
  a: RivalPromotion,
  b: RivalPromotion
): { name: string; shortCode: string } {
  const firstWord = a.name.split(/\s+/)[0] || a.shortCode;
  const secondWord = b.name.split(/\s+/)[0] || b.shortCode;
  const name =
    firstWord.toLowerCase() === secondWord.toLowerCase()
      ? `${firstWord} Global Federation`
      : `${firstWord}-${secondWord} Wrestling`;
  const shortCode = `${a.shortCode.slice(0, 2)}${b.shortCode.slice(0, 2)}`.toUpperCase();
  return { name, shortCode };
}

/**
 * Merges two active peer promotions into a single stronger entity with combined identity,
 * inherited titles, unified budget/debt, prestige, and historical lineage.
 */
export function executeMerger(
  a: RivalPromotion,
  b: RivalPromotion,
  week: number
): {
  merged: RivalPromotion;
  absorbedRecord: RivalPromotion;
  releasedExcess: Wrestler[];
  event: CorporateHistoryEvent;
  newsItem: WorldNewsItem;
} {
  const combinedId = buildCombinedMergerIdentity(a, b);
  const allCandidates = [...(a.roster ?? []), ...(b.roster ?? [])].sort(
    (x, y) => (y.ovr ?? 70) - (x.ovr ?? 70)
  );
  const maxRoster = 28;
  const kept = allCandidates.slice(0, maxRoster).map((w) =>
    recordCompanyTransferStint(
      {
        ...w,
        currentPromotionId: a.id,
        originLeagueId: a.id,
        originLeagueName: combinedId.name,
      },
      {
        week,
        newPromotionId: a.id,
        newPromotionName: combinedId.name,
        type: 'traspaso',
        exitReason: `Fusión corporativa entre ${a.shortCode} y ${b.shortCode}`,
      }
    )
  );
  const releasedExcess = allCandidates.slice(maxRoster).map((w) =>
    recordCompanyTransferStint(sanitizeDepartedToFreeAgent(w), {
      week,
      newPromotionName: 'Agencia Libre',
      type: 'traspaso',
      exitReason: `Recorte tras fusión ${a.shortCode}/${b.shortCode}`,
    })
  );

  const keptIds = new Set(kept.map((w) => w.id));
  const inheritedChamps = [
    ...(a.championships ?? []),
    ...(b.championships ?? []).slice(0, 1).map((c) => ({
      ...c,
      id: `${c.id}_mrg_${week}`,
      leagueId: a.id,
      holderId: c.holderId && keptIds.has(c.holderId) ? c.holderId : null,
    })),
  ].slice(0, 4);

  const mergedBase: RivalPromotion = {
    ...a,
    name: combinedId.name,
    shortCode: combinedId.shortCode,
    previousNames: Array.from(new Set([...(a.previousNames ?? []), a.name, b.name])).slice(0, 8),
    absorbedFromIds: Array.from(new Set([...(a.absorbedFromIds ?? []), b.id])),
    budget: clamp(Math.round((a.budget + b.budget) * 0.88), 220000, 3800000),
    debt: Math.round(((a.debt ?? 0) + (b.debt ?? 0)) * 0.72),
    crisisWeeks: 0,
    fans: Math.round(Math.max(a.fans, b.fans) + Math.min(a.fans, b.fans) * 0.58),
    prestige: clamp(Math.round(Math.max(a.prestige, b.prestige) + 5), 25, 97),
    weeklyRevenue: Math.round((a.weeklyRevenue + b.weeklyRevenue) * 0.72),
    roster: kept,
    championships: inheritedChamps,
    academyLevel: Math.max(a.academyLevel ?? 1, b.academyLevel ?? 1),
    productionLevel: Math.max(a.productionLevel ?? 1, b.productionLevel ?? 1),
    lore: `Resultado de la fusión histórica entre ${a.name} y ${b.name} en la Temporada ${getSeasonFromWeek(week)}.`,
    lastHeadline: `¡Fusión histórica! ${a.shortCode} y ${b.shortCode} se unen como ${combinedId.shortCode}.`,
    acquiredWeek: week,
    status: 'activa',
  };
  const merged = rebuildLeagueSummaries(mergedBase);
  merged.valuation = computePromotionValuation(merged);

  const absorbedRecord: RivalPromotion = {
    ...b,
    status: 'fusionada',
    defunctWeek: week,
    defunctReason: `Fusionada dentro de ${merged.name}`,
    roster: [],
    topStars: [],
  };

  const event = makeCorporateEvent({
    kind: 'fusion',
    week,
    headline: `¡Fusión histórica! ${a.name} y ${b.name} crean ${merged.name}`,
    detail: `Unifican plantillas (${kept.length} retenidos, ${releasedExcess.length} liberados), heredan ${inheritedChamps.length} títulos y consolidan ${merged.fans.toLocaleString('es-ES')} fans.`,
    actorLeagueIds: [a.id, b.id],
    actorNames: [a.name, b.name],
    resultLeagueId: merged.id,
    resultLeagueName: merged.name,
    transferredWrestlers: kept.length,
    inheritedTitles: inheritedChamps.length,
    economicImpact: `Valoración combinada $${merged.valuation.toLocaleString('es-ES')}`,
  });

  const newsItem: WorldNewsItem = {
    id: `wn_corp_merge_${a.id}_${b.id}_${week}`,
    week,
    leagueId: merged.id,
    leagueName: merged.name,
    country: merged.country,
    scope: 'internacional',
    category: 'historico',
    headline: `¡BOMBAZO! ${a.shortCode} y ${b.shortCode} se fusionan en ${merged.name} (${merged.shortCode})`,
    detail: `El mapa mundial del wrestling cambia para siempre con ${merged.fans.toLocaleString('es-ES')} fans y prestigio ${merged.prestige}/100.`,
    virality: 97,
    viralTag: 'BOMBAZO',
    eventKind: 'fusion',
  };

  return { merged, absorbedRecord, releasedExcess, event, newsItem };
}

/**
 * Executes an acquisition by a strong buyer promotion over a target (small OR large).
 * Can either absorb the target completely OR retain it as a strategic sub-brand.
 */
export function executeAcquisition(
  buyer: RivalPromotion,
  target: RivalPromotion,
  mode: 'absorber' | 'submarca',
  subBrandRole: SubBrandRole,
  week: number
): {
  updatedBuyer: RivalPromotion;
  updatedTarget: RivalPromotion; // either submarca or fusionada record
  releasedExcess: Wrestler[];
  pricePaid: number;
  event: CorporateHistoryEvent;
  newsItem: WorldNewsItem;
} {
  const valuation = target.valuation ?? computePromotionValuation(target);
  const pricePaid = Math.round((valuation * (mode === 'submarca' ? 0.85 : 1.0)) / 5000) * 5000;
  const cashUsed = Math.min(Math.max(0, buyer.budget - 160000), pricePaid);
  const debtFinanced = Math.max(0, pricePaid - cashUsed);

  if (mode === 'submarca') {
    const updatedBuyer: RivalPromotion = rebuildLeagueSummaries({
      ...buyer,
      budget: Math.max(150000, buyer.budget - cashUsed),
      debt: (buyer.debt ?? 0) + debtFinanced,
      prestige: clamp(buyer.prestige + 2, 15, 98),
      lastHeadline: `${buyer.shortCode} adquiere a ${target.shortCode} como submarca (${subBrandRole}).`,
    });
    updatedBuyer.valuation = computePromotionValuation(updatedBuyer);

    const updatedTarget: RivalPromotion = rebuildLeagueSummaries({
      ...target,
      status: 'submarca',
      parentLeagueId: buyer.id,
      subBrandRole,
      ownerName: buyer.ownerName ?? pickOwnerName(buyer.id),
      budget: Math.max(180000, target.budget + 65000),
      debt: Math.round((target.debt ?? 0) * 0.4),
      crisisWeeks: 0,
      acquiredWeek: week,
      lastHeadline: `Ahora opera como submarca ${subBrandRole} de ${buyer.name}.`,
    });
    updatedTarget.valuation = computePromotionValuation(updatedTarget);

    const event = makeCorporateEvent({
      kind: 'submarca',
      week,
      headline: `${buyer.name} convierte a ${target.name} en submarca (${subBrandRole})`,
      detail: `Adquisición por $${pricePaid.toLocaleString('es-ES')} (deuda asumida $${debtFinanced.toLocaleString('es-ES')}). Mantendrá su identidad compartiendo talento con ${buyer.shortCode}.`,
      actorLeagueIds: [buyer.id, target.id],
      actorNames: [buyer.name, target.name],
      resultLeagueId: target.id,
      resultLeagueName: target.name,
      pricePaid,
      economicImpact: `-$${cashUsed.toLocaleString('es-ES')} caja / +$${debtFinanced.toLocaleString('es-ES')} deuda`,
    });
    const newsItem: WorldNewsItem = {
      id: `wn_corp_sub_${buyer.id}_${target.id}_${week}`,
      week,
      leagueId: buyer.id,
      leagueName: buyer.name,
      country: target.country,
      scope: 'internacional',
      category: 'economia',
      headline: `¡Expansión corporativa! ${buyer.shortCode} adquiere ${target.shortCode} como división ${subBrandRole}`,
      detail: `Operación cerrada por $${pricePaid.toLocaleString('es-ES')}. ${target.name} conserva su marca y alimentará al elenco principal de ${buyer.shortCode}.`,
      virality: 88,
      viralTag: 'EXCLUSIVA',
      eventKind: 'submarca',
    };

    return { updatedBuyer, updatedTarget, releasedExcess: [], pricePaid, event, newsItem };
  }

  // Absorb mode
  const combinedRoster = [...(buyer.roster ?? [])];
  const incomingSorted = [...(target.roster ?? [])].sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70));
  const transferLimit = Math.max(0, 30 - combinedRoster.length);
  const transferred = incomingSorted.slice(0, transferLimit).map((w) =>
    recordCompanyTransferStint(
      {
        ...w,
        currentPromotionId: buyer.id,
        originLeagueId: buyer.id,
        originLeagueName: buyer.name,
      },
      {
        week,
        newPromotionId: buyer.id,
        newPromotionName: buyer.name,
        type: 'traspaso',
        exitReason: `Absorción de ${target.name} por ${buyer.name}`,
      }
    )
  );
  const releasedExcess = incomingSorted.slice(transferLimit).map((w) =>
    recordCompanyTransferStint(sanitizeDepartedToFreeAgent(w), {
      week,
      newPromotionName: 'Agencia Libre',
      type: 'traspaso',
      exitReason: `Excedente tras compra de ${target.name} por ${buyer.name}`,
    })
  );

  const mergedRoster = [...combinedRoster, ...transferred];
  const mergedIds = new Set(mergedRoster.map((w) => w.id));
  const legacyBelt = target.championships?.[0];
  const nextChamps = [...(buyer.championships ?? [])];
  if (legacyBelt && nextChamps.length < 4) {
    nextChamps.push({
      ...legacyBelt,
      id: `${legacyBelt.id}_acq_${week}`,
      leagueId: buyer.id,
      holderId: legacyBelt.holderId && mergedIds.has(legacyBelt.holderId) ? legacyBelt.holderId : null,
    });
  }

  const updatedBuyer = rebuildLeagueSummaries({
    ...buyer,
    budget: Math.max(140000, buyer.budget - cashUsed),
    debt: (buyer.debt ?? 0) + debtFinanced,
    fans: Math.round(buyer.fans + target.fans * 0.48),
    prestige: clamp(buyer.prestige + (target.prestige >= 70 ? 4 : 2), 15, 99),
    absorbedFromIds: Array.from(new Set([...(buyer.absorbedFromIds ?? []), target.id])),
    championships: nextChamps,
    roster: mergedRoster,
    lastHeadline: `¡${buyer.shortCode} absorbe históricamente a ${target.shortCode}!`,
  });
  updatedBuyer.valuation = computePromotionValuation(updatedBuyer);

  const updatedTarget: RivalPromotion = {
    ...target,
    status: 'fusionada',
    defunctWeek: week,
    defunctReason: `Adquirida y absorbida por ${buyer.name} ($${pricePaid.toLocaleString('es-ES')})`,
    roster: [],
    topStars: [],
  };

  const event = makeCorporateEvent({
    kind: 'adquisicion',
    week,
    headline: `${buyer.name} compra y absorbe a ${target.name}`,
    detail: `Adquisición por $${pricePaid.toLocaleString('es-ES')}. Absorbe ${transferred.length} estrellas y libera ${releasedExcess.length} agentes libres.`,
    actorLeagueIds: [buyer.id, target.id],
    actorNames: [buyer.name, target.name],
    resultLeagueId: buyer.id,
    resultLeagueName: buyer.name,
    pricePaid,
    transferredWrestlers: transferred.length,
    inheritedTitles: legacyBelt && nextChamps.length > (buyer.championships?.length ?? 0) ? 1 : 0,
    economicImpact: `-$${cashUsed.toLocaleString('es-ES')} caja / +$${debtFinanced.toLocaleString('es-ES')} deuda`,
  });
  const newsItem: WorldNewsItem = {
    id: `wn_corp_acq_${buyer.id}_${target.id}_${week}`,
    week,
    leagueId: buyer.id,
    leagueName: buyer.name,
    country: target.country,
    scope: 'internacional',
    category: 'economia',
    headline: `¡Adquisición multimillonaria! ${buyer.shortCode} compra y absorbe a ${target.name}`,
    detail: `Por $${pricePaid.toLocaleString('es-ES')}, ${buyer.shortCode} incorpora ${transferred.length} talentos y hereda su legado comercial.`,
    virality: target.prestige >= 70 ? 96 : 84,
    viralTag: 'BOMBAZO',
    eventKind: 'adquisicion',
  };

  return { updatedBuyer, updatedTarget, releasedExcess, pricePaid, event, newsItem };
}

/**
 * Spawns a realistically small independent promotion founded by a retired legend,
 * former owner, fired executive, active independent, or investor group.
 */
export function spawnNewPromotion(params: {
  leagues: RivalPromotion[];
  defunctLeagues: RivalPromotion[];
  freeAgents: Wrestler[];
  retiredLegends: Wrestler[];
  playerRoster: Wrestler[];
  week: number;
  countryOverride?: CountryCode;
  rng: () => number;
}): {
  newPromotion: RivalPromotion;
  remainingFreeAgents: Wrestler[];
  event: CorporateHistoryEvent;
  newsItem: WorldNewsItem;
} | null {
  const existingNames = new Set(
    [...params.leagues, ...params.defunctLeagues].map((l) => l.name.toLowerCase())
  );
  const countries: CountryCode[] = ['MX', 'JP', 'US', 'UK', 'CA'];
  const country = params.countryOverride ?? countries[Math.floor(params.rng() * countries.length) % countries.length];
  const pool = NEW_PROMO_TEMPLATES[country];
  const chosen = pool.find((t) => !existingNames.has(t.name.toLowerCase()));
  if (!chosen) return null;

  const id = `ind_${country.toLowerCase()}_${chosen.code.toLowerCase()}_${params.week}`;

  // Pick realistic founder origin
  const origins = ['ex_propietario', 'ejecutivo_despedido', 'leyenda_retirada', 'talento_independiente', 'inversores'] as const;
  const origin = origins[Math.floor(params.rng() * origins.length) % origins.length];
  const legendCandidate = params.retiredLegends[Math.floor(params.rng() * Math.max(1, params.retiredLegends.length))];
  const defunctCandidate = params.defunctLeagues[params.defunctLeagues.length - 1];

  let founderName = pickOwnerName(id);
  let founderOriginLabel = 'Grupo de inversores independientes';
  if (origin === 'leyenda_retirada' && legendCandidate) {
    founderName = legendCandidate.name;
    founderOriginLabel = `Leyenda retirada (${legendCandidate.name})`;
  } else if (origin === 'ex_propietario' && defunctCandidate) {
    founderName = defunctCandidate.ownerName ?? pickOwnerName(defunctCandidate.id);
    founderOriginLabel = `Ex propietario de ${defunctCandidate.shortCode}`;
  } else if (origin === 'ejecutivo_despedido') {
    founderOriginLabel = 'Ejecutivo saliente del circuito mayor';
  } else if (origin === 'talento_independiente') {
    founderOriginLabel = 'Colectivo de luchadores independientes';
  }

  // Recruit up to 6 free agents first, then fill with modest regional rookies to reach 10 wrestlers
  const remainingFA = [...params.freeAgents];
  const recruited: Wrestler[] = [];
  for (let i = remainingFA.length - 1; i >= 0 && recruited.length < 6; i--) {
    const fa = remainingFA[i];
    if ((fa.ovr ?? 70) <= 80 && (fa.nationality === country || params.rng() < 0.4)) {
      recruited.push(
        recordCompanyTransferStint(
          { ...fa, currentPromotionId: id, originLeagueId: id, originLeagueName: chosen.name },
          {
            week: params.week,
            newPromotionId: id,
            newPromotionName: chosen.name,
            type: 'traspaso',
            exitReason: `Fichaje fundacional de ${chosen.name}`,
          }
        )
      );
      remainingFA.splice(i, 1);
    }
  }

  const allExisting = [
    ...params.playerRoster,
    ...params.leagues.flatMap((l) => l.roster),
    ...remainingFA,
    ...params.retiredLegends,
    ...recruited,
  ];
  const usedNames = new Set(allExisting.map((w) => w.name.toLowerCase()));
  const usedAliases = new Set(allExisting.map((w) => w.alias.toLowerCase()));
  const usedFinishers = new Set(allExisting.map((w) => w.finisher.toLowerCase()));
  const usedBios = new Set(allExisting.map((w) => w.bio.toLowerCase()));
  const usedPortraits = new Set(allExisting.map((w) => w.portraitUrl).filter(Boolean));
  const styles: WrestlingStyle[] = ['Aéreo', 'Técnico', 'Powerhouse', 'Brawler', 'Showman'];

  while (recruited.length < 10) {
    const idx = recruited.length;
    const wid = `${id}_r_${idx}`;
    const gender: Gender = idx >= 8 ? 'F' : 'M';
    const style = styles[(idx + hashNum(id)) % styles.length];
    const age = 20 + (hashNum(`age_${wid}`) % 11);
    const portraitUrl = pickBestPortraitForWrestler(
      { id: wid, gender, style, nationality: country, age, avatar: { maskType: 'none' } },
      usedPortraits,
      undefined,
      { strictUnused: false, strictRegion: true }
    );
    const meta = portraitUrl ? getPortraitEntry(portraitUrl) : undefined;
    if (portraitUrl) usedPortraits.add(portraitUrl);
    const name = pickUniqueName(country, gender, wid, usedNames);
    usedNames.add(name.toLowerCase());
    const alias = pickUniqueAlias({ country, gender, style, seed: wid, usedAliases });
    const finisher = pickUniqueFinisher({ country, style, seed: wid, usedFinishers });
    const bio = buildUniqueBiography({
      id: wid,
      name,
      alias,
      gender,
      age,
      nationality: country,
      style,
      alignment: idx % 2 === 0 ? 'Face' : 'Heel',
      personality: 'Guerrero Estoico',
      finisher,
      promotionName: chosen.name,
      tier: idx < 2 ? 'Estelar' : 'Promesa',
      masked: Boolean(meta?.masked),
      usedBios,
    });
    const w = createCompleteWrestler({
      id: wid,
      name,
      alias,
      bio,
      age,
      gender,
      nationality: country,
      personality: 'Guerrero Estoico',
      style,
      alignment: idx % 2 === 0 ? 'Face' : 'Heel',
      tier: idx < 2 ? 'Media Cartelera' : 'Promesa',
      skill: 62 + (hashNum(`sk_${wid}`) % 11),
      mic: 58 + (hashNum(`mc_${wid}`) % 12),
      charisma: 60 + (hashNum(`ch_${wid}`) % 12),
      popularity: 36 + (hashNum(`pp_${wid}`) % 16),
      salary: 2100 + (hashNum(`sal_${wid}`) % 1100),
      finisher,
      portraitUrl: portraitUrl || '',
      accentColor: pickCharacterGearColor(wid),
      currentPromotionId: id,
      currentWeek: params.week,
    });
    w.originLeagueId = id;
    w.originLeagueName = chosen.name;
    recruited.push(w);
  }

  const maleRecruit = recruited.find((w) => w.gender === 'M') ?? null;
  const femaleRecruit = recruited.find((w) => w.gender === 'F') ?? null;
  const worldBeltDivision: Championship['division'] = maleRecruit
    ? 'Masculina'
    : femaleRecruit
    ? 'Femenina'
    : 'Abierto';
  const worldChamp = maleRecruit ?? femaleRecruit ?? recruited[0] ?? null;
  const eligibleContenders = recruited.filter(
    (w) =>
      w.id !== worldChamp?.id &&
      (worldBeltDivision === 'Abierto' ||
        (worldBeltDivision === 'Masculina' ? w.gender === 'M' : w.gender === 'F'))
  );
  const worldBelt: Championship = {
    id: `${id}_world`,
    leagueId: id,
    name: `Campeonato ${chosen.code}`,
    tier: 'principal',
    division: worldBeltDivision,
    prestige: 42,
    prestigeBonus: 0.25,
    creationCost: 15000,
    holderId: worldChamp?.id ?? null,
    holderPartnerId: null,
    wonWeek: params.week,
    lastDefendedWeek: params.week,
    defenses: 0,
    contenderIds: eligibleContenders.slice(0, 3).map((w) => w.id),
    history: worldChamp ? [`${worldChamp.name} (Sem. ${params.week})`] : [],
    reignHistory: worldChamp
      ? [{ championId: worldChamp.id, championName: worldChamp.name, wonWeek: params.week, defenses: 0 }]
      : [],
    stats: { totalReigns: worldChamp ? 1 : 0, longestReignWeeks: 1, bestDefenseRating: 0 },
    imageUrl: resolveBeltImageUrl({
      id: `${id}_world`,
      leagueId: id,
      name: `Campeonato ${chosen.code}`,
      division: worldBeltDivision,
      tier: 'principal',
    }),
  };

  const baseNew: RivalPromotion = {
    id,
    name: chosen.name,
    shortCode: chosen.code,
    country,
    city: chosen.city,
    foundedYear: getYearFromWeek(params.week),
    personality: 'Promoción independiente ambiciosa en expansión orgánica.',
    philosophy: chosen.philosophy,
    lore: `Fundada en ${getYearFromWeek(params.week)} por ${founderName} (${founderOriginLabel}) para ofrecer una nueva alternativa en ${COUNTRIES[country].name}.`,
    styleLabel: chosen.philosophy,
    accentColor: chosen.color,
    budget: Math.round((155000 + params.rng() * 110000) / 5000) * 5000,
    weeklyRevenue: Math.round(32000 + params.rng() * 14000),
    weeklyPayroll: 0,
    fans: Math.round(9000 + params.rng() * 11000),
    prestige: Math.round(30 + params.rng() * 13),
    weeklyRating: 2.7,
    championName: worldChamp?.name ?? 'Vacante',
    lastHeadline: `${chosen.name} anuncia su temporada inaugural en ${chosen.city}.`,
    powerRating: 58,
    globalRank: params.leagues.length + 1,
    roster: recruited,
    topStars: recruited.slice(0, 5),
    championships: [worldBelt],
    tagTeams: [],
    collabCooldown: 0,
    financialStrategy: 'equilibrio',
    academyLevel: 1,
    productionLevel: 1,
    status: 'activa',
    ownerName: founderName,
    foundedBy: founderOriginLabel,
    debt: 0,
    crisisWeeks: 0,
  };

  const newPromotion = rebuildLeagueSummaries(baseNew);
  newPromotion.valuation = computePromotionValuation(newPromotion);

  const event = makeCorporateEvent({
    kind: 'nueva_empresa',
    week: params.week,
    headline: `Nueva empresa fundada: ${newPromotion.name} (${newPromotion.shortCode})`,
    detail: `Nace en ${newPromotion.city}, ${COUNTRIES[country].name}, impulsada por ${founderOriginLabel}. Arranca con ${recruited.length} talentos y $${newPromotion.budget.toLocaleString('es-ES')}.`,
    actorLeagueIds: [newPromotion.id],
    actorNames: [newPromotion.name],
    resultLeagueId: newPromotion.id,
    resultLeagueName: newPromotion.name,
    founderName,
    founderOrigin: founderOriginLabel,
    transferredWrestlers: recruited.length,
    economicImpact: `Capital inicial $${newPromotion.budget.toLocaleString('es-ES')}`,
  });

  const newsItem: WorldNewsItem = {
    id: `wn_corp_new_${newPromotion.id}_${params.week}`,
    week: params.week,
    leagueId: newPromotion.id,
    leagueName: newPromotion.name,
    country,
    scope: 'internacional',
    category: 'economia',
    headline: `¡Nace una nueva promoción! ${founderName} inaugura ${newPromotion.name} (${newPromotion.shortCode})`,
    detail: `${founderOriginLabel} abre puertas en ${newPromotion.city} con un elenco modesto de ${recruited.length} luchadores y ambición de crecer.`,
    virality: 82,
    viralTag: 'EXCLUSIVA',
    eventKind: 'nueva_empresa',
  };

  return { newPromotion, remainingFreeAgents: remainingFA, event, newsItem };
}

/**
 * Developmental/regional sub-brands share talent upward with their parent promotion.
 */
export function processSubBrandPipeline(
  leagues: RivalPromotion[],
  playerRoster: Wrestler[],
  week: number,
  rng: () => number
): {
  leagues: RivalPromotion[];
  playerCallUps: Wrestler[];
  newsItems: WorldNewsItem[];
} {
  const updated = leagues.map((l) => ({ ...l, roster: [...(l.roster ?? [])] }));
  const playerCallUps: Wrestler[] = [];
  const newsItems: WorldNewsItem[] = [];

  if (week % 16 !== 0) {
    return { leagues: updated, playerCallUps, newsItems };
  }

  for (const sub of updated) {
    if (sub.status !== 'submarca' || !sub.parentLeagueId) continue;
    if (sub.subBrandRole !== 'desarrollo' && sub.subBrandRole !== 'regional') continue;
    if (sub.roster.length < 13) continue;
    if (rng() > 0.4) continue;

    const prospect = [...sub.roster]
      .filter((w) => w.age <= 26 && !(w.titlesHeld?.length || w.titleHeld))
      .sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70))[0];
    if (!prospect) continue;

    if (sub.parentLeagueId === 'player' || sub.isPlayerSubBrand) {
      if (playerRoster.length < 34) {
        sub.roster = sub.roster.filter((w) => w.id !== prospect.id);
        const promoted = recordCompanyTransferStint(
          { ...prospect, currentPromotionId: 'player', originLeagueId: 'player', originLeagueName: undefined },
          { week, newPromotionId: 'player', newPromotionName: 'Tu Promoción', type: 'traspaso', exitReason: `Ascenso desde submarca ${sub.shortCode}` }
        );
        playerCallUps.push(promoted);
        newsItems.push({
          id: `wn_callup_${sub.id}_${prospect.id}_${week}`,
          week,
          leagueId: sub.id,
          leagueName: sub.name,
          country: sub.country,
          scope: 'nacional',
          category: 'fichaje',
          headline: `Ascenso desde submarca ${sub.shortCode}: ${prospect.name} sube al elenco principal`,
          detail: `Tras destacar en tu división ${sub.subBrandRole}, ${prospect.name} (OVR ${prospect.ovr}) recibe el llamado.`,
        });
      }
      continue;
    }

    const parent = updated.find((l) => l.id === sub.parentLeagueId && l.status !== 'cerrada' && l.status !== 'fusionada');
    if (parent && parent.roster.length < 28) {
      sub.roster = sub.roster.filter((w) => w.id !== prospect.id);
      const promoted = recordCompanyTransferStint(
        { ...prospect, currentPromotionId: parent.id, originLeagueId: parent.id, originLeagueName: parent.name },
        { week, newPromotionId: parent.id, newPromotionName: parent.name, type: 'traspaso', exitReason: `Ascenso desde submarca ${sub.shortCode}` }
      );
      parent.roster.push(promoted);
      newsItems.push({
        id: `wn_rcallup_${sub.id}_${prospect.id}_${week}`,
        week,
        leagueId: parent.id,
        leagueName: parent.name,
        country: parent.country,
        scope: 'internacional',
        category: 'fichaje',
        headline: `${parent.shortCode} asciende a ${prospect.name} desde su filial ${sub.shortCode}`,
        detail: `El talento de ${prospect.age} años da el salto al roster estelar tras foguearse en la submarca ${sub.subBrandRole}.`,
      });
    }
  }

  return {
    leagues: updated.map((l) => rebuildLeagueSummaries(l)),
    playerCallUps,
    newsItems,
  };
}

/**
 * Main weekly End Game market transformation tick.
 * Eligible organically from Season 3 (week >= 97) with cooldowns and circumstance-based probabilities
 * so no two seeds/careers repeat the same corporate script.
 */
export function processMarketEvolutionWeek(
  state: CareerState,
  rng: () => number = engineRandom
): {
  leagues: RivalPromotion[];
  defunctLeagues: RivalPromotion[];
  freeAgents: Wrestler[];
  playerRosterAdditions: Wrestler[];
  corporateHistory: CorporateHistoryEvent[];
  worldNewsItems: WorldNewsItem[];
} {
  const existingHistory = state.corporateHistory ?? [];
  const existingDefunct = state.defunctLeagues ?? [];

  if (!isEligibleForMarketEvolution(state.week, state.marketEvolutionEnabled ?? true)) {
    return {
      leagues: state.leagues,
      defunctLeagues: existingDefunct,
      freeAgents: state.freeAgents,
      playerRosterAdditions: [],
      corporateHistory: existingHistory,
      worldNewsItems: [],
    };
  }

  // 1. Update corporate health, debt, crisis counters & potential closures
  const health = evaluateCorporateHealthAndCrises(
    state.leagues,
    state.freeAgents,
    state.week,
    rng
  );
  let activeLeagues = [...health.activeLeagues];
  let defunctLeagues = [...health.closedLeagues, ...existingDefunct];
  let freeAgents = [...health.releasedFreeAgents];
  const newEvents = [...health.events];
  const worldNewsItems = [...health.newsItems];

  // Cooldown: at most 1 major corporate deal/founding every ~10 weeks to keep realism
  const lastMajorEventWeek = existingHistory
    .filter((e) => e.kind !== 'crisis')
    .reduce((mx, e) => Math.max(mx, e.week), 0);
  const canTriggerMajorDeal = state.week - lastMajorEventWeek >= 10;

  if (canTriggerMajorDeal) {
    const roll = rng();
    const standalone = activeLeagues.filter((l) => l.status !== 'submarca' && !l.isPlayerSubBrand);
    const hasRecentClosure = health.events.some((e) => e.kind === 'cierre');

    // A. New Promotion Spinoff (higher chance after a closure or when market has room)
    if (
      activeLeagues.length < MAX_ACTIVE_LEAGUES &&
      (hasRecentClosure || (standalone.length <= 9 && roll < 0.085) || roll < 0.04)
    ) {
      const spawned = spawnNewPromotion({
        leagues: activeLeagues,
        defunctLeagues,
        freeAgents,
        retiredLegends: state.retiredLegends ?? [],
        playerRoster: state.roster,
        week: state.week,
        rng,
      });
      if (spawned) {
        activeLeagues.push(spawned.newPromotion);
        freeAgents = spawned.remainingFreeAgents;
        newEvents.push(spawned.event);
        worldNewsItems.push(spawned.newsItem);
      }
    }
    // B. Acquisition (small OR large!) — absorb OR convert to sub-brand
    else if (standalone.length > MIN_ACTIVE_LEAGUES && roll < 0.115) {
      const buyers = standalone
        .filter((l) => (l.budget ?? 0) >= 620000 && (l.crisisWeeks ?? 0) === 0)
        .sort((a, b) => (b.budget ?? 0) - (a.budget ?? 0));
      if (buyers.length > 0) {
        const buyer = buyers[Math.floor(rng() * Math.min(3, buyers.length))];
        const targets = standalone
          .filter((t) => {
            if (t.id === buyer.id) return false;
            const val = t.valuation ?? computePromotionValuation(t);
            const vulnerable = (t.crisisWeeks ?? 0) >= 2 || t.budget < 320000;
            const strategicLargeBuy = buyer.budget >= 1100000 && t.prestige >= 62 && val <= buyer.budget * 1.45;
            return vulnerable || (strategicLargeBuy && rng() < 0.45);
          })
          .sort((a, b) => (b.crisisWeeks ?? 0) - (a.crisisWeeks ?? 0));
        if (targets.length > 0) {
          const target = targets[Math.floor(rng() * Math.min(3, targets.length))];
          const mode: 'absorber' | 'submarca' =
            target.prestige >= 58 && rng() < 0.58 ? 'submarca' : rng() < 0.42 ? 'submarca' : 'absorber';
          const role = SUB_BRAND_ROLES[Math.floor(rng() * SUB_BRAND_ROLES.length) % SUB_BRAND_ROLES.length];
          const deal = executeAcquisition(buyer, target, mode, role, state.week);
          activeLeagues = activeLeagues.map((l) => {
            if (l.id === buyer.id) return deal.updatedBuyer;
            if (l.id === target.id && mode === 'submarca') return deal.updatedTarget;
            return l;
          });
          if (mode === 'absorber') {
            activeLeagues = activeLeagues.filter((l) => l.id !== target.id);
            defunctLeagues = [deal.updatedTarget, ...defunctLeagues];
          }
          freeAgents = [...freeAgents, ...deal.releasedExcess];
          newEvents.push(deal.event);
          worldNewsItems.push(deal.newsItem);
        }
      }
    }
    // C. Peer Merger (two mid-size or strained companies combine into a major force)
    else if (standalone.length > MIN_ACTIVE_LEAGUES + 1 && roll < 0.165) {
      const candidates = standalone.filter((l) => l.prestige <= 80 || (l.crisisWeeks ?? 0) >= 1);
      if (candidates.length >= 2) {
        const a = candidates[Math.floor(rng() * candidates.length)];
        const peers = candidates.filter(
          (b) => b.id !== a.id && (b.country === a.country || Math.abs(b.prestige - a.prestige) <= 18)
        );
        if (peers.length > 0) {
          const b = peers[Math.floor(rng() * peers.length)];
          const mergedRes = executeMerger(a, b, state.week);
          activeLeagues = activeLeagues
            .filter((l) => l.id !== b.id)
            .map((l) => (l.id === a.id ? mergedRes.merged : l));
          defunctLeagues = [mergedRes.absorbedRecord, ...defunctLeagues];
          freeAgents = [...freeAgents, ...mergedRes.releasedExcess];
          newEvents.push(mergedRes.event);
          worldNewsItems.push(mergedRes.newsItem);
        }
      }
    }
  }

  // 2. Sub-brand talent pipeline
  const pipeline = processSubBrandPipeline(activeLeagues, state.roster, state.week, rng);
  activeLeagues = refreshGlobalRanks(pipeline.leagues);
  worldNewsItems.push(...pipeline.newsItems);

  return {
    leagues: activeLeagues,
    defunctLeagues: defunctLeagues.slice(0, 30),
    freeAgents,
    playerRosterAdditions: pipeline.playerCallUps,
    corporateHistory: [...newEvents, ...existingHistory].slice(0, 100),
    worldNewsItems,
  };
}

// ============================================================================
// PLAYER-FACING ACQUISITION & SUB-BRAND MANAGEMENT ACTIONS
// ============================================================================

export function getAcquisitionOfferDetails(
  state: CareerState,
  leagueId: string
): { eligible: boolean; valuation: number; absorbCost: number; subBrandCost: number; reason?: string } {
  const target = state.leagues.find((l) => l.id === leagueId);
  if (!target) {
    return { eligible: false, valuation: 0, absorbCost: 0, subBrandCost: 0, reason: 'Promoción no encontrada.' };
  }
  if (target.isPlayerSubBrand || target.parentLeagueId === 'player') {
    return { eligible: false, valuation: 0, absorbCost: 0, subBrandCost: 0, reason: 'Ya es una submarca de tu empresa.' };
  }
  if (target.status === 'cerrada' || target.status === 'fusionada') {
    return { eligible: false, valuation: 0, absorbCost: 0, subBrandCost: 0, reason: 'Esta empresa ya no está activa.' };
  }
  const valuation = target.valuation ?? computePromotionValuation(target);
  const absorbCost = Math.round(valuation / 5000) * 5000;
  const subBrandCost = Math.round((valuation * 0.85) / 5000) * 5000;
  return { eligible: true, valuation, absorbCost, subBrandCost };
}

export function acquireRivalPromotion(
  state: CareerState,
  leagueId: string,
  mode: 'absorber' | 'submarca',
  subBrandRole: SubBrandRole = 'regional'
): { ok: boolean; message: string; nextState: CareerState } {
  const details = getAcquisitionOfferDetails(state, leagueId);
  if (!details.eligible) {
    return { ok: false, message: details.reason ?? 'No elegible para adquisición.', nextState: state };
  }
  const target = state.leagues.find((l) => l.id === leagueId)!;
  const price = mode === 'submarca' ? details.subBrandCost : details.absorbCost;
  if (state.budget < price) {
    return {
      ok: false,
      message: `Fondos insuficientes: necesitas $${price.toLocaleString('es-ES')} (tienes $${state.budget.toLocaleString('es-ES')}).`,
      nextState: state,
    };
  }

  if (mode === 'submarca') {
    const updatedTarget: RivalPromotion = rebuildLeagueSummaries({
      ...target,
      status: 'submarca',
      parentLeagueId: 'player',
      isPlayerSubBrand: true,
      subBrandRole,
      ownerName: state.gm?.name ?? state.brand.name,
      acquiredWeek: state.week,
      crisisWeeks: 0,
      debt: Math.round((target.debt ?? 0) * 0.4),
      lastHeadline: `Adquirida por ${state.brand.name} como submarca ${subBrandRole}.`,
    });
    const event = makeCorporateEvent({
      kind: 'submarca',
      week: state.week,
      headline: `${state.brand.name} adquiere ${target.name} como submarca (${subBrandRole})`,
      detail: `Operación cerrada por $${price.toLocaleString('es-ES')}. Conservará su identidad y compartirá talento con tu marca principal.`,
      actorLeagueIds: ['player', target.id],
      actorNames: [state.brand.name, target.name],
      resultLeagueId: target.id,
      resultLeagueName: target.name,
      pricePaid: price,
      economicImpact: `-$${price.toLocaleString('es-ES')} presupuesto`,
    });
    const newsItem: WorldNewsItem = {
      id: `wn_pacq_sub_${target.id}_${state.week}`,
      week: state.week,
      leagueId: target.id,
      leagueName: target.name,
      country: target.country,
      scope: 'internacional',
      category: 'economia',
      headline: `¡Golpe corporativo! ${state.brand.name} compra ${target.shortCode} como su división ${subBrandRole}`,
      detail: `Por $${price.toLocaleString('es-ES')}, ${target.name} pasa a formar parte del imperio de ${state.brand.shortCode}.`,
      virality: 93,
      viralTag: 'BOMBAZO',
      eventKind: 'submarca',
    };
    return {
      ok: true,
      message: `¡${target.name} adquirida como submarca (${subBrandRole}) por $${price.toLocaleString('es-ES')}!`,
      nextState: {
        ...state,
        budget: state.budget - price,
        prestige: clamp(state.prestige + 3, 10, 100),
        leagues: refreshGlobalRanks(
          state.leagues.map((l) => (l.id === target.id ? updatedTarget : l))
        ),
        corporateHistory: [event, ...(state.corporateHistory ?? [])].slice(0, 100),
        worldNews: [newsItem, ...(state.worldNews ?? [])].slice(0, 70),
      },
    };
  }

  // Absorb mode for player
  const incomingSorted = [...(target.roster ?? [])].sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70));
  const transferLimit = Math.max(0, 36 - state.roster.length);
  const transferred = incomingSorted.slice(0, transferLimit).map((w) =>
    recordCompanyTransferStint(
      { ...w, currentPromotionId: 'player', originLeagueId: undefined, originLeagueName: undefined },
      {
        week: state.week,
        newPromotionId: 'player',
        newPromotionName: state.brand.name,
        type: 'traspaso',
        exitReason: `Adquisición de ${target.name}`,
      }
    )
  );
  const releasedExcess = incomingSorted.slice(transferLimit).map((w) =>
    recordCompanyTransferStint(sanitizeDepartedToFreeAgent(w), {
      week: state.week,
      newPromotionName: 'Agencia Libre',
      type: 'traspaso',
      exitReason: `Excedente tras absorción de ${target.name} por ${state.brand.name}`,
    })
  );
  const nextRoster = [...state.roster, ...transferred];
  enforceUniqueAvatarsAndPhotos([
    nextRoster,
    ...state.leagues.filter((l) => l.id !== target.id).map((l) => l.roster),
    [...state.freeAgents, ...releasedExcess],
    state.retiredLegends,
  ]);
  const defunctRecord: RivalPromotion = {
    ...target,
    status: 'fusionada',
    defunctWeek: state.week,
    defunctReason: `Adquirida y absorbida por ${state.brand.name}`,
    roster: [],
    topStars: [],
  };
  const event = makeCorporateEvent({
    kind: 'adquisicion',
    week: state.week,
    headline: `${state.brand.name} compra y absorbe a ${target.name}`,
    detail: `Por $${price.toLocaleString('es-ES')}, incorpora ${transferred.length} talentos y suma fans del catálogo de ${target.shortCode}.`,
    actorLeagueIds: ['player', target.id],
    actorNames: [state.brand.name, target.name],
    resultLeagueId: 'player',
    resultLeagueName: state.brand.name,
    pricePaid: price,
    transferredWrestlers: transferred.length,
    economicImpact: `-$${price.toLocaleString('es-ES')} presupuesto`,
  });
  const newsItem: WorldNewsItem = {
    id: `wn_pacq_abs_${target.id}_${state.week}`,
    week: state.week,
    leagueId: 'player',
    leagueName: state.brand.name,
    country: target.country,
    scope: 'internacional',
    category: 'historico',
    headline: `¡Absorción histórica! ${state.brand.name} adquiere a ${target.name}`,
    detail: `Operación cerrada por $${price.toLocaleString('es-ES')}. ${transferred.length} luchadores se suman al roster principal.`,
    virality: 97,
    viralTag: 'BOMBAZO',
    eventKind: 'adquisicion',
  };

  return {
    ok: true,
    message: `¡${target.name} absorbida por $${price.toLocaleString('es-ES')}! +${transferred.length} luchadores y +${Math.round(target.fans * 0.45).toLocaleString('es-ES')} fans.`,
    nextState: {
      ...state,
      budget: state.budget - price,
      fans: state.fans + Math.round(target.fans * 0.45),
      prestige: clamp(state.prestige + (target.prestige >= 68 ? 5 : 3), 10, 100),
      roster: nextRoster,
      leagues: refreshGlobalRanks(state.leagues.filter((l) => l.id !== target.id)),
      defunctLeagues: [defunctRecord, ...(state.defunctLeagues ?? [])].slice(0, 30),
      freeAgents: [...state.freeAgents, ...releasedExcess],
      corporateHistory: [event, ...(state.corporateHistory ?? [])].slice(0, 100),
      worldNews: [newsItem, ...(state.worldNews ?? [])].slice(0, 70),
    },
  };
}

export function setSubBrandRole(
  state: CareerState,
  leagueId: string,
  role: SubBrandRole
): { ok: boolean; message: string; nextState: CareerState } {
  const target = state.leagues.find((l) => l.id === leagueId && l.isPlayerSubBrand);
  if (!target) {
    return { ok: false, message: 'No es una submarca propiedad de tu empresa.', nextState: state };
  }
  return {
    ok: true,
    message: `${target.name} configurada como división ${role}.`,
    nextState: {
      ...state,
      leagues: state.leagues.map((l) =>
        l.id === leagueId ? { ...l, subBrandRole: role } : l
      ),
    },
  };
}

export function transferWrestlerWithSubBrand(
  state: CareerState,
  leagueId: string,
  wrestlerId: string,
  direction: 'call_up' | 'send_down'
): { ok: boolean; message: string; nextState: CareerState } {
  const sub = state.leagues.find((l) => l.id === leagueId && l.isPlayerSubBrand);
  if (!sub) {
    return { ok: false, message: 'Submarca no encontrada.', nextState: state };
  }

  if (direction === 'call_up') {
    const w = sub.roster.find((x) => x.id === wrestlerId);
    if (!w) return { ok: false, message: 'Luchador no encontrado en la submarca.', nextState: state };
    const promoted = recordCompanyTransferStint(
      { ...w, currentPromotionId: 'player', originLeagueId: undefined, originLeagueName: undefined, titleHeld: null, titlesHeld: [] },
      { week: state.week, newPromotionId: 'player', newPromotionName: state.brand.name, type: 'traspaso', exitReason: `Ascenso desde ${sub.shortCode}` }
    );
    return {
      ok: true,
      message: `${w.name} ascendido desde ${sub.shortCode} al roster principal.`,
      nextState: {
        ...state,
        roster: [promoted, ...state.roster],
        leagues: state.leagues.map((l) =>
          l.id === sub.id ? rebuildLeagueSummaries({ ...l, roster: l.roster.filter((x) => x.id !== wrestlerId) }) : l
        ),
      },
    };
  }

  const w = state.roster.find((x) => x.id === wrestlerId);
  if (!w) return { ok: false, message: 'Luchador no encontrado en tu roster.', nextState: state };
  if (w.titlesHeld?.length || w.titleHeld) {
    return { ok: false, message: 'No puedes enviar a una submarca a un campeón vigente.', nextState: state };
  }
  const sent = recordCompanyTransferStint(
    { ...w, currentPromotionId: sub.id, originLeagueId: sub.id, originLeagueName: sub.name },
    { week: state.week, newPromotionId: sub.id, newPromotionName: sub.name, type: 'cesion', exitReason: `Enviado a submarca ${sub.shortCode}` }
  );
  return {
    ok: true,
    message: `${w.name} enviado a la submarca ${sub.shortCode}.`,
    nextState: {
      ...state,
      roster: state.roster.filter((x) => x.id !== wrestlerId),
      leagues: state.leagues.map((l) =>
        l.id === sub.id ? rebuildLeagueSummaries({ ...l, roster: [sent, ...l.roster] }) : l
      ),
    },
  };
}
