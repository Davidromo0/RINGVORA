import { COUNTRIES } from '../data/brands';
import { SEASON_LENGTH_WEEKS } from './careerHistory';
import type {
  BookingSlot,
  CareerState,
  CountryCode,
  InternationalTour,
  MagnoEventoPillar,
  MagnoEventoStreakRecord,
  ScheduledSpecialEvent,
  SegmentOutcome,
  ShowOutcomeSpecialMeta,
  SpecialEventRecord,
  SpecialEventVerdict,
  SpecialShowType,
  ThemedShowDefinition,
  ThemedShowId,
  TitleShotOpportunity,
  WorldNewsItem,
  Wrestler,
} from '../types/game';

export const MAGNO_EVENTO_NAME = 'Cumbre Eterna';

export const MAGNO_EVENTO_CONFIG = {
  productionCost: 48000,
  expectedMinRatingDelta: 0.42,
  crowdMult: 1.85,
  ticketMult: 1.65,
  merchMult: 1.7,
  staminaDrainMult: 1.25,
  injuryRiskMult: 1.22,
  prestigeReward: 6,
  fansReward: 7500,
  cashSuperado: 45000,
  cashCumplido: 20000,
  moraleSuperado: 12,
  moraleCumplido: 6,
  moraleDecepcion: -10,
  penaltyPrestige: 4,
  penaltyFans: 4000,
  streakBreakCashBonus: 15000,
  streakBreakMomentumBoost: 15,
  streakBreakMoraleHit: -10,
  roadWeeks: 4,
  redeemedShotCashBonus: 18000,
  grandStipulations: [
    '2 de 3 Caídas',
    'Mesas y Escaleras',
    'Jaula de Acero',
    'Iron Man (30 Min)',
    'Último Hombre en Pie',
    'Sin Descalificación',
  ] as const,
} as const;

export const SPECIAL_EVENT_CAPS = {
  maxScheduledEvents: 6,
  maxCompletedRecords: 30,
  maxPendingTitleShots: 8,
  titleShotExpiryWeeks: 16,
  maxWorldNews: 70,
  anniversaryMinWeeksAfterLast: 36,
  anniversaryScheduleMinWeek: 12,
} as const;

export const THEMED_SHOWS: ThemedShowDefinition[] = [
  {
    id: 'jaula_de_acero',
    name: 'Noche de Jaula de Acero',
    shortLabel: 'Jaula de Acero',
    description: 'Arena blindada para zanjar rivalidades. Combates en jaula y duelos de apuestas reciben fuerte bono, pero exigen más desgaste físico.',
    cost: 18000,
    expectedMinRatingDelta: 0.28,
    crowdMult: 1.24,
    ticketMult: 1.18,
    merchMult: 1.12,
    staminaDrainMult: 1.2,
    injuryRiskMult: 1.35,
    prestigeBonus: 2,
    fansBonus: 2200,
    preferredMatchTypes: [
      'Jaula de Acero',
      'Parejas en Jaula',
      'Triple Amenaza en Jaula',
      'Fatal 4-Way en Jaula',
      'Lucha de Apuestas',
    ],
    preferredStyles: ['Brawler', 'Powerhouse'],
    matchBonus: 0.35,
    mismatchPenalty: -0.22,
  },
  {
    id: 'choque_aereo',
    name: 'Choque Aéreo Internacional',
    shortLabel: 'Choque Aéreo',
    description: 'Escaparate de alta velocidad, vuelos y escaleras. Premia luchadores aéreos y estipulaciones ágiles con gran venta de mercancía.',
    cost: 14000,
    expectedMinRatingDelta: 0.2,
    crowdMult: 1.18,
    ticketMult: 1.1,
    merchMult: 1.22,
    staminaDrainMult: 1.12,
    injuryRiskMult: 1.2,
    prestigeBonus: 1,
    fansBonus: 1800,
    preferredMatchTypes: [
      'Mesas y Escaleras',
      'Parejas con Mesas y Escaleras',
      'Triple Amenaza con Escaleras',
      'Fatal 4-Way con Mesas y Escaleras',
      'Lucha Relámpago (10 Min)',
      'Tornado en Parejas',
    ],
    preferredStyles: ['Aéreo', 'Showman'],
    matchBonus: 0.3,
    mismatchPenalty: -0.18,
  },
  {
    id: 'noche_hardcore',
    name: 'Noche Extrema Sin Reglas',
    shortLabel: 'Extrema',
    description: 'Caos sin descalificación y castigo total. Sube el interés de la grada y la taquilla, pero eleva fuertemente el riesgo de lesión.',
    cost: 16500,
    expectedMinRatingDelta: 0.22,
    crowdMult: 1.22,
    ticketMult: 1.15,
    merchMult: 1.18,
    staminaDrainMult: 1.28,
    injuryRiskMult: 1.55,
    prestigeBonus: 2,
    fansBonus: 2000,
    preferredMatchTypes: [
      'Sin Descalificación',
      'Triple Amenaza sin Descalificación',
      'Fatal 4-Way sin Descalificación',
      'Último Hombre en Pie',
      'I Quit (Me Rindo)',
      'Lucha de Ambulancia',
      'Mesas y Escaleras',
    ],
    preferredStyles: ['Brawler', 'Powerhouse'],
    matchBonus: 0.34,
    mismatchPenalty: -0.24,
  },
  {
    id: 'noche_de_campeones',
    name: 'Gala de Campeones',
    shortLabel: 'Campeones',
    description: 'Todo oro debe defenderse. Cada combate titular en la cartelera dispara el prestigio y la asistencia; ignorar los títulos penaliza.',
    cost: 22000,
    expectedMinRatingDelta: 0.35,
    crowdMult: 1.32,
    ticketMult: 1.26,
    merchMult: 1.2,
    staminaDrainMult: 1.14,
    injuryRiskMult: 1.15,
    prestigeBonus: 3,
    fansBonus: 3000,
    preferredMatchTypes: [
      'Normal 1v1',
      'Combate en Parejas',
      '2 de 3 Caídas',
      'Iron Man (30 Min)',
    ],
    preferredStyles: ['Técnico', 'Powerhouse', 'Showman'],
    matchBonus: 0.38,
    mismatchPenalty: -0.28,
  },
  {
    id: 'clasico_tecnico',
    name: 'Clásico de Lucha Técnica',
    shortLabel: 'Clásico Técnico',
    description: 'Homenaje al llaveo, rendiciones y combates a 2 de 3 caídas. Atrae a la crítica especializada y reduce desgaste físico.',
    cost: 12000,
    expectedMinRatingDelta: 0.2,
    crowdMult: 1.12,
    ticketMult: 1.08,
    merchMult: 1.1,
    staminaDrainMult: 0.94,
    injuryRiskMult: 0.85,
    prestigeBonus: 2,
    fansBonus: 1400,
    preferredMatchTypes: [
      'Lucha de Rendición',
      '2 de 3 Caídas',
      'Iron Man (30 Min)',
      'Normal 1v1',
    ],
    preferredStyles: ['Técnico', 'Aéreo'],
    matchBonus: 0.32,
    mismatchPenalty: -0.18,
  },
  {
    id: 'retorno_de_leyendas',
    name: 'Noche de Leyendas e Íconos',
    shortLabel: 'Leyendas',
    description: 'Gala nostálgica con gran venta de mercancía y apoyo del público. Ideal para construir prestigio y levantar la moral del vestidor.',
    cost: 20000,
    expectedMinRatingDelta: 0.18,
    crowdMult: 1.28,
    ticketMult: 1.22,
    merchMult: 1.32,
    staminaDrainMult: 1.0,
    injuryRiskMult: 1.0,
    prestigeBonus: 2,
    fansBonus: 2600,
    preferredMatchTypes: ['Normal 1v1', 'Lucha de Apuestas', 'Lucha de Leñadores', 'Combate en Parejas'],
    preferredStyles: ['Showman', 'Powerhouse', 'Técnico'],
    matchBonus: 0.26,
    mismatchPenalty: -0.14,
  },
];

export interface TourDestinationConfig {
  country: CountryCode;
  name: string;
  defaultCity: string;
  baseTravelCostPerWeek: number;
  crowdMult: number;
  ticketMult: number;
  merchMult: number;
  staminaDrainMult: number;
  injuryRiskMult: number;
  fansPerStop: number;
  prestigeOnSuccess: number;
  diplomacyBoost: number;
  expectedMinRatingDelta: number;
  flavor: string;
}

export const TOUR_DESTINATIONS: TourDestinationConfig[] = [
  {
    country: 'JP',
    name: 'Gira Puroresu por Japón',
    defaultCity: 'Tokio',
    baseTravelCostPerWeek: 24000,
    crowdMult: 1.26,
    ticketMult: 1.2,
    merchMult: 1.34,
    staminaDrainMult: 1.24,
    injuryRiskMult: 1.25,
    fansPerStop: 2100,
    prestigeOnSuccess: 3,
    diplomacyBoost: 10,
    expectedMinRatingDelta: 0.28,
    flavor: 'Público exigente que premia la intensidad física y el respeto deportivo.',
  },
  {
    country: 'MX',
    name: 'Gira de la Lucha en México',
    defaultCity: 'Ciudad de México',
    baseTravelCostPerWeek: 16000,
    crowdMult: 1.28,
    ticketMult: 1.12,
    merchMult: 1.26,
    staminaDrainMult: 1.16,
    injuryRiskMult: 1.15,
    fansPerStop: 2200,
    prestigeOnSuccess: 2,
    diplomacyBoost: 10,
    expectedMinRatingDelta: 0.18,
    flavor: 'Arenas volcánicas, tradición enmascarada y enorme pasión popular.',
  },
  {
    country: 'UK',
    name: 'Gira Europea en Reino Unido',
    defaultCity: 'Londres',
    baseTravelCostPerWeek: 21000,
    crowdMult: 1.22,
    ticketMult: 1.24,
    merchMult: 1.22,
    staminaDrainMult: 1.2,
    injuryRiskMult: 1.18,
    fansPerStop: 1900,
    prestigeOnSuccess: 2,
    diplomacyBoost: 9,
    expectedMinRatingDelta: 0.22,
    flavor: 'Grada ruidosa con gran taquilla internacional y prensa crítica.',
  },
  {
    country: 'CA',
    name: 'Gira Técnica por Canadá',
    defaultCity: 'Toronto',
    baseTravelCostPerWeek: 17500,
    crowdMult: 1.18,
    ticketMult: 1.16,
    merchMult: 1.18,
    staminaDrainMult: 1.14,
    injuryRiskMult: 1.1,
    fansPerStop: 1700,
    prestigeOnSuccess: 2,
    diplomacyBoost: 9,
    expectedMinRatingDelta: 0.2,
    flavor: 'Audiencia conocedora que respeta las rivalidades clásicas y el llaveo.',
  },
  {
    country: 'US',
    name: 'Gira de Grandes Arenas en EE. UU.',
    defaultCity: 'Nueva York',
    baseTravelCostPerWeek: 23000,
    crowdMult: 1.32,
    ticketMult: 1.28,
    merchMult: 1.28,
    staminaDrainMult: 1.2,
    injuryRiskMult: 1.18,
    fansPerStop: 2500,
    prestigeOnSuccess: 3,
    diplomacyBoost: 10,
    expectedMinRatingDelta: 0.25,
    flavor: 'Máxima exposición televisiva y taquilla, con competencia feroz.',
  },
];

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function getThemedShowDef(id?: ThemedShowId): ThemedShowDefinition | undefined {
  if (!id) return undefined;
  return THEMED_SHOWS.find((t) => t.id === id);
}

export function getTourDestination(country: CountryCode): TourDestinationConfig {
  return TOUR_DESTINATIONS.find((d) => d.country === country) ?? TOUR_DESTINATIONS[0];
}

export function computeBaseExpectation(prestige: number, isMajor: boolean): number {
  const base = 2.55 + (prestige / 100) * 1.15;
  return Number(clamp(isMajor ? base + 0.25 : base, 2.2, 4.45).toFixed(2));
}

export function toRomanNumeral(num: number): string {
  const n = Math.max(1, Math.floor(num));
  const pairs: [number, string][] = [
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let rem = n;
  let out = '';
  for (const [val, sym] of pairs) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

export function isSeasonFinaleWeek(week: number): boolean {
  return week >= SEASON_LENGTH_WEEKS && week % SEASON_LENGTH_WEEKS === 0;
}

export function getMagnoEventoEdition(week: number): number {
  return Math.max(1, Math.ceil(Math.max(1, week) / SEASON_LENGTH_WEEKS));
}

export function getMagnoEventoTitle(edition: number, brandName?: string): string {
  const roman = toRomanNumeral(edition);
  return brandName ? `${MAGNO_EVENTO_NAME} ${roman}: ${brandName}` : `${MAGNO_EVENTO_NAME} ${roman}`;
}

export function isAnniversaryMilestoneWeek(_week: number): boolean {
  // Week 48 multiples are now reserved exclusively for Cumbre Eterna (magno_evento);
  // Gala de Aniversario is scheduled separately by the player.
  return false;
}

export interface MagnoEventoCardEvaluation {
  ratingDelta: number;
  extraBonusCash: number;
  pillars: MagnoEventoPillar[];
  titlesDefended: number;
  rivalriesResolved: number;
  hasLegendOrStarMainEvent: boolean;
  hasRedeemedTitleShot: boolean;
}

export function evaluateMagnoEventoCard(state: CareerState): MagnoEventoCardEvaluation {
  const fights = state.booking.filter(
    (s) => s.category === 'combate' && s.wrestlerAId && s.wrestlerBId
  );

  // Pillar 1: Defensas titulares ("Todo el Oro en Juego")
  const uniqueTitles = new Set(
    fights.map((s) => s.championshipId).filter((id): id is string => Boolean(id))
  );
  const titlesDefended = uniqueTitles.size;
  const titlesDelta =
    titlesDefended >= 3 ? 0.35 : titlesDefended === 2 ? 0.25 : titlesDefended === 1 ? 0 : -0.3;
  const titlesDetail =
    titlesDefended >= 3
      ? `${titlesDefended} campeonatos en juego (+0.35★)`
      : titlesDefended === 2
      ? '2 campeonatos defendidos (+0.25★)'
      : titlesDefended === 1
      ? 'Solo 1 título en juego (añade otro para bono)'
      : 'Ningún campeonato en juego (-0.30★)';

  // Pillar 2: Clímax de rivalidades ("Cierre de Feudos")
  const matchedRivalryIds = new Set<string>();
  for (const slot of fights) {
    const ids = new Set(
      [slot.wrestlerAId, slot.wrestlerBId, slot.wrestlerCId, slot.wrestlerDId].filter(
        (id): id is string => Boolean(id)
      )
    );
    for (const riv of state.rivalries) {
      if (riv.resolved || riv.heat < 50) continue;
      if (ids.has(riv.wrestlerAId) && ids.has(riv.wrestlerBId)) {
        matchedRivalryIds.add(riv.id);
      }
    }
  }
  const rivalriesResolved = matchedRivalryIds.size;
  const rivDelta = rivalriesResolved >= 2 ? 0.28 : rivalriesResolved === 1 ? 0.18 : 0;
  const rivDetail =
    rivalriesResolved >= 2
      ? `${rivalriesResolved} feudos ardientes culminan en el estadio (+0.28★)`
      : rivalriesResolved === 1
      ? '1 rivalidad intensa llega a su clímax (+0.18★)'
      : 'Sin feudos calientes (heat ≥50) en cartelera';

  // Pillar 3: Noche de Inmortales (leyenda/veterano o megaestrella en el estelar)
  const mainSlot = [...fights].sort((a, b) => b.slotIndex - a.slotIndex)[0];
  const mainParticipants = mainSlot
    ? [mainSlot.wrestlerAId, mainSlot.wrestlerBId, mainSlot.wrestlerCId, mainSlot.wrestlerDId]
        .filter((id): id is string => Boolean(id))
        .map((id) => state.roster.find((w) => w.id === id))
        .filter((w): w is Wrestler => Boolean(w))
    : [];
  const hasLegendOrStarMainEvent = mainParticipants.some(
    (w) =>
      w.age >= 35 ||
      Boolean(w.activeLegend) ||
      w.specialReturnWeeks !== undefined ||
      w.ovr >= 82 ||
      w.popularity >= 80
  );
  const starDelta = hasLegendOrStarMainEvent ? 0.15 : 0;
  const starDetail = hasLegendOrStarMainEvent
    ? `Estelar de talla mundial (${mainParticipants.map((w) => w.name).slice(0, 2).join(' vs ')}) (+0.15★)`
    : 'El estelar necesita una leyenda, veterano (35+) o megaestrella (OVR/Pop ≥80)';

  // Pillar 4: Camino Completado (oportunidad titular canjeada esta semana o Monarca del Ring en título)
  const redeemedThisWeek = (state.pendingTitleShots ?? []).some(
    (s) => s.status === 'usada' && s.usedWeek === state.week
  );
  const monarchInTitleMatch = fights.some((slot) => {
    if (!slot.championshipId) return false;
    const ids = [slot.wrestlerAId, slot.wrestlerBId, slot.wrestlerCId, slot.wrestlerDId].filter(
      (id): id is string => Boolean(id)
    );
    return ids.some((id) => state.roster.find((w) => w.id === id)?.scoutingTag === 'Monarca del Ring');
  });
  const hasRedeemedTitleShot = redeemedThisWeek || monarchInTitleMatch;
  const oppDelta = hasRedeemedTitleShot ? 0.15 : 0;
  const extraBonusCash = hasRedeemedTitleShot ? MAGNO_EVENTO_CONFIG.redeemedShotCashBonus : 0;
  const oppDetail = hasRedeemedTitleShot
    ? `Camino completado: canje titular o Monarca del Ring en el oro (+0.15★, +$${extraBonusCash.toLocaleString('es-ES')})`
    : 'Canjea una oportunidad titular de Batalla Suprema o Monarca del Ring';

  const pillars: MagnoEventoPillar[] = [
    {
      id: 'titulos',
      label: 'Todo el Oro en Juego',
      achieved: titlesDefended >= 2,
      detail: titlesDetail,
      ratingDelta: titlesDelta,
    },
    {
      id: 'rivalidades',
      label: 'Clímax de Rivalidades',
      achieved: rivalriesResolved >= 1,
      detail: rivDetail,
      ratingDelta: rivDelta,
    },
    {
      id: 'estrellas',
      label: 'Noche de Inmortales',
      achieved: hasLegendOrStarMainEvent,
      detail: starDetail,
      ratingDelta: starDelta,
    },
    {
      id: 'oportunidad',
      label: 'Camino Completado',
      achieved: hasRedeemedTitleShot,
      detail: oppDetail,
      ratingDelta: oppDelta,
    },
  ];

  const ratingDelta = Number((titlesDelta + rivDelta + starDelta + oppDelta).toFixed(2));
  return {
    ratingDelta,
    extraBonusCash,
    pillars,
    titlesDefended,
    rivalriesResolved,
    hasLegendOrStarMainEvent,
    hasRedeemedTitleShot,
  };
}

export interface RoadToMagnoEventoInfo {
  edition: number;
  editionLabel: string;
  finaleWeek: number;
  weeksRemaining: number;
  isThisWeek: boolean;
  isRoadActive: boolean;
  titleShotsCount: number;
  hotRivalriesCount: number;
  hypeScore: number;
  cardPreview: MagnoEventoCardEvaluation;
}

export function getRoadToMagnoEvento(state: CareerState): RoadToMagnoEventoInfo {
  const safeWeek = Math.max(1, Math.floor(state.week));
  const edition = getMagnoEventoEdition(safeWeek);
  const finaleWeek = edition * SEASON_LENGTH_WEEKS;
  const weeksRemaining = Math.max(0, finaleWeek - safeWeek);
  const isThisWeek = weeksRemaining === 0;
  const isRoadActive = isThisWeek || (weeksRemaining >= 1 && weeksRemaining <= MAGNO_EVENTO_CONFIG.roadWeeks);
  const titleShotsCount = (state.pendingTitleShots ?? []).filter(
    (s) => s.status === 'disponible'
  ).length;
  const hotRivalriesCount = state.rivalries.filter((r) => !r.resolved && r.heat >= 50).length;
  const recentAvg =
    state.history.length > 0
      ? state.history.slice(0, 4).reduce((s, h) => s + h.overallRating, 0) /
        Math.min(4, state.history.length)
      : 2.8;
  const hypeScore = clamp(
    Math.round(recentAvg * 14 + hotRivalriesCount * 10 + titleShotsCount * 12 + state.prestige * 0.25),
    15,
    100
  );

  return {
    edition,
    editionLabel: `${MAGNO_EVENTO_NAME} ${toRomanNumeral(edition)}`,
    finaleWeek,
    weeksRemaining,
    isThisWeek,
    isRoadActive,
    titleShotsCount,
    hotRivalriesCount,
    hypeScore,
    cardPreview: evaluateMagnoEventoCard(state),
  };
}

export function applyMagnoEventoStreaks(params: {
  existingStreaks: MagnoEventoStreakRecord[] | undefined;
  segments: SegmentOutcome[];
  roster: Wrestler[];
  edition: number;
  week: number;
  brandName: string;
  brandCountry: CountryCode;
}): {
  nextStreaks: MagnoEventoStreakRecord[];
  streakHighlights: string[];
  brokenStreaks: { wrestlerName: string; breakerName: string; prevStreak: number }[];
  momentumBoostIds: Map<string, number>;
  moraleHitIds: Map<string, number>;
  extraBonusCash: number;
  extraPrestige: number;
  newsItems: WorldNewsItem[];
} {
  const byId = new Map<string, MagnoEventoStreakRecord>();
  for (const rec of params.existingStreaks ?? []) {
    byId.set(rec.wrestlerId, { ...rec });
  }
  const streakHighlights: string[] = [];
  const brokenStreaks: { wrestlerName: string; breakerName: string; prevStreak: number }[] = [];
  const momentumBoostIds = new Map<string, number>();
  const moraleHitIds = new Map<string, number>();
  const newsItems: WorldNewsItem[] = [];
  let extraBonusCash = 0;
  let extraPrestige = 0;

  const rosterByName = new Map<string, Wrestler>();
  for (const w of params.roster) {
    rosterByName.set(w.name.toLowerCase(), w);
  }

  for (const seg of params.segments) {
    if (seg.category !== 'combate' || !seg.winnerName || seg.participants.length < 2) continue;

    // Resolve winners & losers by matching participant names (handles 1v1 and multi/tag)
    const winnerLowerSet = new Set(
      seg.winnerName
        .split('&')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    );
    const matchedParticipants = seg.participants
      .map((name) => rosterByName.get(name.trim().toLowerCase()))
      .filter((w): w is Wrestler => Boolean(w));

    const winners = matchedParticipants.filter((w) => winnerLowerSet.has(w.name.toLowerCase()));
    const losers = matchedParticipants.filter((w) => !winnerLowerSet.has(w.name.toLowerCase()));
    if (winners.length === 0 || losers.length === 0) continue;

    const breakerName = winners.map((w) => w.name).join(' & ');
    for (const w of winners) {
      const prev = byId.get(w.id) ?? {
        wrestlerId: w.id,
        wrestlerName: w.name,
        wins: 0,
        losses: 0,
        currentStreak: 0,
        bestStreak: 0,
        lastEdition: params.edition,
        lastWeek: params.week,
      };
      const nextStreak = prev.currentStreak + 1;
      const updated: MagnoEventoStreakRecord = {
        ...prev,
        wrestlerName: w.name,
        wins: prev.wins + 1,
        currentStreak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        lastEdition: params.edition,
        lastWeek: params.week,
      };
      byId.set(w.id, updated);

      if (nextStreak >= 3) {
        extraPrestige = Math.max(extraPrestige, 2);
        streakHighlights.push(`${w.name} alcanza racha invicta ${nextStreak}-0 en ${MAGNO_EVENTO_NAME}`);
        newsItems.push({
          id: `wn_magno_streak_${params.week}_${w.id}`,
          week: params.week,
          leagueId: 'player',
          leagueName: params.brandName,
          country: params.brandCountry,
          scope: 'internacional',
          category: 'historico',
          headline: `¡Leyenda inmortal! ${w.name} extiende su racha a ${nextStreak}-0 en ${MAGNO_EVENTO_NAME} ${toRomanNumeral(params.edition)}`,
          detail: `Una de las gestas más dominantes en la historia del evento anual (+2 prestigio global).`,
        });
      } else if (nextStreak === 2) {
        streakHighlights.push(`${w.name} se pone ${updated.wins}-${updated.losses} (racha de 2) en ${MAGNO_EVENTO_NAME}`);
      }
    }

    for (const l of losers) {
      const prev = byId.get(l.id) ?? {
        wrestlerId: l.id,
        wrestlerName: l.name,
        wins: 0,
        losses: 0,
        currentStreak: 0,
        bestStreak: 0,
        lastEdition: params.edition,
        lastWeek: params.week,
      };
      if (prev.currentStreak >= 2) {
        brokenStreaks.push({
          wrestlerName: l.name,
          breakerName,
          prevStreak: prev.currentStreak,
        });
        extraBonusCash += MAGNO_EVENTO_CONFIG.streakBreakCashBonus;
        for (const w of winners) {
          momentumBoostIds.set(w.id, (momentumBoostIds.get(w.id) ?? 0) + MAGNO_EVENTO_CONFIG.streakBreakMomentumBoost);
        }
        moraleHitIds.set(l.id, (moraleHitIds.get(l.id) ?? 0) + MAGNO_EVENTO_CONFIG.streakBreakMoraleHit);
        streakHighlights.push(
          `¡RACHA ROTA! ${breakerName} detiene la marca de ${prev.currentStreak} victorias de ${l.name}`
        );
        newsItems.push({
          id: `wn_magno_broken_${params.week}_${l.id}`,
          week: params.week,
          leagueId: 'player',
          leagueName: params.brandName,
          country: params.brandCountry,
          scope: 'internacional',
          category: 'historico',
          headline: `¡Conmoción mundial! ${breakerName} rompe la racha de ${prev.currentStreak} victorias de ${l.name} en ${MAGNO_EVENTO_NAME} ${toRomanNumeral(params.edition)}`,
          detail: `Momento histórico en el estadio: +$${MAGNO_EVENTO_CONFIG.streakBreakCashBonus.toLocaleString('es-ES')} impacto viral.`,
        });
      }
      byId.set(l.id, {
        ...prev,
        wrestlerName: l.name,
        losses: prev.losses + 1,
        currentStreak: 0,
        lastEdition: params.edition,
        lastWeek: params.week,
      });
    }
  }

  const nextStreaks = Array.from(byId.values())
    .sort((a, b) => b.currentStreak - a.currentStreak || b.bestStreak - a.bestStreak || b.wins - a.wins)
    .slice(0, 40);

  return {
    nextStreaks,
    streakHighlights,
    brokenStreaks,
    momentumBoostIds,
    moraleHitIds,
    extraBonusCash,
    extraPrestige,
    newsItems,
  };
}

export function canScheduleAnniversary(state: CareerState): { allowed: boolean; reason?: string } {
  if (state.week < SPECIAL_EVENT_CAPS.anniversaryScheduleMinWeek) {
    return {
      allowed: false,
      reason: `Disponible a partir de la Semana ${SPECIAL_EVENT_CAPS.anniversaryScheduleMinWeek}.`,
    };
  }
  const scheduled = (state.specialEventsCalendar ?? []).some(
    (e) => e.type === 'aniversario' && e.status === 'programado'
  );
  if (scheduled) {
    return { allowed: false, reason: 'Ya tienes un evento de aniversario programado.' };
  }
  const lastAnniv = (state.completedSpecialEvents ?? []).find((r) => r.type === 'aniversario');
  if (lastAnniv && state.week - lastAnniv.week < SPECIAL_EVENT_CAPS.anniversaryMinWeeksAfterLast) {
    const nextWeek = lastAnniv.week + SPECIAL_EVENT_CAPS.anniversaryMinWeeksAfterLast;
    return {
      allowed: false,
      reason: `Próximo aniversario disponible en la Semana ${nextWeek}.`,
    };
  }
  return { allowed: true };
}

export interface ActiveShowEventContext {
  showType: SpecialShowType;
  isPPV: boolean;
  isMajor: boolean;
  isAnniversary: boolean;
  isSeasonFinale?: boolean;
  magnoEdition?: number;
  eventTitle: string;
  shortTag: string;
  country: CountryCode;
  city: string;
  countryLabel: string;
  expectedMinRating: number;
  extraProductionCost: number;
  crowdMult: number;
  ticketMult: number;
  merchMult: number;
  staminaDrainMult: number;
  injuryRiskMult: number;
  prestigeReward: number;
  fansReward: number;
  penaltyPrestige: number;
  penaltyFans: number;
  scheduledEvent?: ScheduledSpecialEvent;
  theme?: ThemedShowDefinition;
  activeTour?: InternationalTour;
  tourStop?: number;
  tourTotalStops?: number;
  stakesSummary: string;
}

export function getActiveShowEventContext(state: CareerState): ActiveShowEventContext {
  const scheduled = (state.specialEventsCalendar ?? []).find(
    (e) => e.status === 'programado' && e.week === state.week
  );
  const activeTour = state.activeTour?.active ? state.activeTour : undefined;
  const calendarPPV = state.week % 4 === 0;
  const isFinale = isSeasonFinaleWeek(state.week);
  const milestoneAnniv = isAnniversaryMilestoneWeek(state.week);

  if (isFinale) {
    const edition = getMagnoEventoEdition(state.week);
    const roman = toRomanNumeral(edition);
    const title = getMagnoEventoTitle(edition, state.brand.name);
    const expected = computeBaseExpectation(state.prestige, true) + MAGNO_EVENTO_CONFIG.expectedMinRatingDelta;
    return {
      showType: 'magno_evento',
      isPPV: true,
      isMajor: true,
      isAnniversary: false,
      isSeasonFinale: true,
      magnoEdition: edition,
      eventTitle: title,
      shortTag: `${MAGNO_EVENTO_NAME} ${roman}`,
      country: activeTour?.country ?? state.brand.country,
      city: activeTour?.city ?? state.brand.city,
      countryLabel: COUNTRIES[activeTour?.country ?? state.brand.country].name,
      expectedMinRating: Number(clamp(expected, 2.8, 4.75).toFixed(2)),
      extraProductionCost: MAGNO_EVENTO_CONFIG.productionCost,
      crowdMult: MAGNO_EVENTO_CONFIG.crowdMult,
      ticketMult: MAGNO_EVENTO_CONFIG.ticketMult,
      merchMult: MAGNO_EVENTO_CONFIG.merchMult,
      staminaDrainMult: MAGNO_EVENTO_CONFIG.staminaDrainMult,
      injuryRiskMult: MAGNO_EVENTO_CONFIG.injuryRiskMult,
      prestigeReward: MAGNO_EVENTO_CONFIG.prestigeReward,
      fansReward: MAGNO_EVENTO_CONFIG.fansReward,
      penaltyPrestige: MAGNO_EVENTO_CONFIG.penaltyPrestige,
      penaltyFans: MAGNO_EVENTO_CONFIG.penaltyFans,
      activeTour,
      tourStop: activeTour?.currentStop,
      tourTotalStops: activeTour?.totalWeeks,
      stakesSummary:
        'El evento más grande del año: estadio lleno, 4 pilares de gloria, rachas invictas y premios anuales.',
    };
  }

  if (scheduled?.type === 'aniversario' || milestoneAnniv) {
    const yearNum = Math.max(1, Math.round(state.week / SEASON_LENGTH_WEEKS) || 1);
    const title = scheduled?.name ?? `Gala de Aniversario #${yearNum}: ${state.brand.name}`;
    const expected = scheduled?.expectedMinRating ?? computeBaseExpectation(state.prestige, true) + 0.3;
    return {
      showType: 'aniversario',
      isPPV: true,
      isMajor: true,
      isAnniversary: true,
      eventTitle: title,
      shortTag: `Aniversario #${yearNum}`,
      country: state.brand.country,
      city: state.brand.city,
      countryLabel: COUNTRIES[state.brand.country].name,
      expectedMinRating: Number(clamp(expected, 2.6, 4.65).toFixed(2)),
      extraProductionCost: scheduled?.productionCost ?? 28000,
      crowdMult: scheduled?.crowdMult ?? 1.42,
      ticketMult: scheduled?.ticketMult ?? 1.35,
      merchMult: scheduled?.merchMult ?? 1.38,
      staminaDrainMult: scheduled?.staminaDrainMult ?? 1.15,
      injuryRiskMult: scheduled?.injuryRiskMult ?? 1.15,
      prestigeReward: scheduled?.prestigeReward ?? 4,
      fansReward: scheduled?.fansReward ?? 4500,
      penaltyPrestige: scheduled?.penaltyPrestige ?? 3,
      penaltyFans: scheduled?.penaltyFans ?? 2600,
      scheduledEvent: scheduled,
      stakesSummary: 'Taquilla y prestigio históricos si cumples; dura caída de reputación si decepciona.',
    };
  }

  if (scheduled?.type === 'tematico') {
    const theme = getThemedShowDef(scheduled.themeId);
    return {
      showType: 'tematico',
      isPPV: true,
      isMajor: true,
      isAnniversary: false,
      eventTitle: scheduled.name,
      shortTag: theme?.shortLabel ?? 'Temático',
      country: activeTour?.country ?? state.brand.country,
      city: activeTour?.city ?? state.brand.city,
      countryLabel: COUNTRIES[activeTour?.country ?? state.brand.country].name,
      expectedMinRating: scheduled.expectedMinRating,
      extraProductionCost: scheduled.productionCost,
      crowdMult: scheduled.crowdMult * (activeTour ? 1.08 : 1),
      ticketMult: scheduled.ticketMult * (activeTour ? 1.06 : 1),
      merchMult: scheduled.merchMult * (activeTour ? 1.1 : 1),
      staminaDrainMult: Math.max(scheduled.staminaDrainMult, activeTour?.staminaDrainMult ?? 1),
      injuryRiskMult: Math.max(scheduled.injuryRiskMult, activeTour?.injuryRiskMult ?? 1),
      prestigeReward: scheduled.prestigeReward,
      fansReward: scheduled.fansReward,
      penaltyPrestige: scheduled.penaltyPrestige,
      penaltyFans: scheduled.penaltyFans,
      scheduledEvent: scheduled,
      theme,
      activeTour,
      tourStop: activeTour?.currentStop,
      tourTotalStops: activeTour?.totalWeeks,
      stakesSummary: theme
        ? `Premia luchas tipo ${theme.shortLabel}; el desajuste reduce la calificación.`
        : 'Evento temático con expectativas elevadas.',
    };
  }

  if (activeTour) {
    const stop = activeTour.currentStop;
    const isFinale = stop >= activeTour.totalWeeks;
    const countryName = COUNTRIES[activeTour.country].name;
    return {
      showType: 'gira_internacional',
      isPPV: calendarPPV || isFinale,
      isMajor: calendarPPV || isFinale,
      isAnniversary: false,
      eventTitle: isFinale
        ? `${activeTour.name}: Cierre en ${activeTour.city}`
        : `${activeTour.name} · Parada ${stop}/${activeTour.totalWeeks} (${activeTour.city})`,
      shortTag: `Gira ${COUNTRIES[activeTour.country].flagLabel} ${stop}/${activeTour.totalWeeks}`,
      country: activeTour.country,
      city: activeTour.city,
      countryLabel: countryName,
      expectedMinRating: Number(clamp(activeTour.expectedMinRating + (isFinale ? 0.12 : 0), 2.5, 4.55).toFixed(2)),
      extraProductionCost: isFinale ? 10000 : 4000,
      crowdMult: activeTour.crowdMult * (isFinale ? 1.12 : 1),
      ticketMult: activeTour.ticketMult * (isFinale ? 1.1 : 1),
      merchMult: activeTour.merchMult * (isFinale ? 1.12 : 1),
      staminaDrainMult: activeTour.staminaDrainMult,
      injuryRiskMult: activeTour.injuryRiskMult,
      prestigeReward: isFinale ? activeTour.prestigeOnSuccess : 1,
      fansReward: activeTour.fansPerStop + (isFinale ? 1500 : 0),
      penaltyPrestige: isFinale ? 2 : 1,
      penaltyFans: isFinale ? 1400 : 600,
      activeTour,
      tourStop: stop,
      tourTotalStops: activeTour.totalWeeks,
      stakesSummary: isFinale
        ? `Cierre de gira en ${countryName}: gran bono de prestigio y diplomacia internacional.`
        : `Parada en ${countryName}: más fans y merch, pero mayor desgaste por viaje.`,
    };
  }

  if (calendarPPV) {
    return {
      showType: 'ppv',
      isPPV: true,
      isMajor: true,
      isAnniversary: false,
      eventTitle: `${state.brand.name}: Gran Evento Semana ${state.week}`,
      shortTag: 'PPV',
      country: state.brand.country,
      city: state.brand.city,
      countryLabel: COUNTRIES[state.brand.country].name,
      expectedMinRating: computeBaseExpectation(state.prestige, true),
      extraProductionCost: 0,
      crowdMult: 1.0,
      ticketMult: 1.0,
      merchMult: 1.0,
      staminaDrainMult: 1.0,
      injuryRiskMult: 1.0,
      prestigeReward: 1,
      fansReward: 0,
      penaltyPrestige: 1,
      penaltyFans: 0,
      stakesSummary: 'Evento mensual PPV: mayor recaudación y expectativa de la audiencia.',
    };
  }

  return {
    showType: 'semanal',
    isPPV: false,
    isMajor: false,
    isAnniversary: false,
    eventTitle: `${state.brand.name} Live — Semana ${state.week}`,
    shortTag: 'Semanal',
    country: state.brand.country,
    city: state.brand.city,
    countryLabel: COUNTRIES[state.brand.country].name,
    expectedMinRating: computeBaseExpectation(state.prestige, false),
    extraProductionCost: 0,
    crowdMult: 1.0,
    ticketMult: 1.0,
    merchMult: 1.0,
    staminaDrainMult: 1.0,
    injuryRiskMult: 1.0,
    prestigeReward: 0,
    fansReward: 0,
    penaltyPrestige: 0,
    penaltyFans: 0,
    stakesSummary: 'Emisión semanal regular para construir rivalidades y preparar el próximo evento.',
  };
}

export function evaluateThemedCardMatch(
  themeId: ThemedShowId | undefined,
  booking: BookingSlot[],
  roster: Wrestler[]
): { delta: number; matchedCount: number; mismatchCount: number; note: string } {
  const theme = getThemedShowDef(themeId);
  if (!theme) return { delta: 0, matchedCount: 0, mismatchCount: 0, note: '' };

  const fights = booking.filter((s) => s.category === 'combate' && s.wrestlerAId && s.wrestlerBId);
  if (fights.length === 0) {
    return {
      delta: theme.mismatchPenalty,
      matchedCount: 0,
      mismatchCount: 1,
      note: `Cartelera sin combates acordes a ${theme.shortLabel}`,
    };
  }

  let matchedCount = 0;
  let mismatchCount = 0;
  for (const slot of fights) {
    const participants = [slot.wrestlerAId, slot.wrestlerBId, slot.wrestlerCId, slot.wrestlerDId]
      .filter((id): id is string => Boolean(id))
      .map((id) => roster.find((w) => w.id === id))
      .filter((w): w is Wrestler => Boolean(w));

    const matchOk =
      theme.id === 'noche_de_campeones'
        ? Boolean(slot.championshipId)
        : theme.id === 'retorno_de_leyendas'
        ? participants.some((p) => p.age >= 35 || p.specialReturnWeeks !== undefined || p.activeLegend) ||
          theme.preferredMatchTypes.includes(slot.matchType)
        : theme.preferredMatchTypes.includes(slot.matchType) ||
          participants.some((p) => theme.preferredStyles.includes(p.style));

    if (matchOk) matchedCount += 1;
    else mismatchCount += 1;
  }

  const ratio = matchedCount / fights.length;
  let delta = 0;
  let note = '';
  if (theme.id === 'noche_de_campeones') {
    if (matchedCount >= 2) {
      delta = theme.matchBonus;
      note = `${matchedCount} combates titulares cumplen la temática ${theme.shortLabel}`;
    } else if (matchedCount === 1) {
      delta = Number((theme.matchBonus * 0.45).toFixed(2));
      note = `Solo 1 defensa titular en ${theme.shortLabel}`;
    } else {
      delta = theme.mismatchPenalty;
      note = `Sin defensas titulares en ${theme.shortLabel} — el público se siente estafado`;
    }
  } else if (ratio >= 0.5) {
    delta = theme.matchBonus;
    note = `${matchedCount}/${fights.length} combates encajan con ${theme.shortLabel}`;
  } else if (matchedCount >= 1) {
    delta = Number((theme.matchBonus * 0.4).toFixed(2));
    note = `Ajuste parcial a ${theme.shortLabel} (${matchedCount}/${fights.length} combates)`;
  } else {
    delta = theme.mismatchPenalty;
    note = `La cartelera no cumplió la identidad de ${theme.shortLabel}`;
  }

  return { delta: Number(delta.toFixed(2)), matchedCount, mismatchCount, note };
}

export function scheduleSpecialEvent(
  state: CareerState,
  params: {
    type: Exclude<SpecialShowType, 'semanal' | 'ppv' | 'gira_internacional'>;
    week: number;
    themeId?: ThemedShowId;
    customName?: string;
  }
): { ok: boolean; nextState: CareerState; event?: ScheduledSpecialEvent; message: string } {
  const calendar = state.specialEventsCalendar ?? [];
  const activeScheduled = calendar.filter((e) => e.status === 'programado');
  if (activeScheduled.length >= SPECIAL_EVENT_CAPS.maxScheduledEvents) {
    return {
      ok: false,
      nextState: state,
      message: `Ya tienes ${SPECIAL_EVENT_CAPS.maxScheduledEvents} eventos especiales programados.`,
    };
  }
  const targetWeek = Math.floor(params.week);
  if (targetWeek < state.week) {
    return {
      ok: false,
      nextState: state,
      message: 'No puedes programar un evento en una semana pasada.',
    };
  }
  if (activeScheduled.some((e) => e.week === targetWeek)) {
    return {
      ok: false,
      nextState: state,
      message: `Ya existe un evento especial programado en la Semana ${targetWeek}.`,
    };
  }

  if (params.type === 'aniversario') {
    if (isSeasonFinaleWeek(targetWeek)) {
      return {
        ok: false,
        nextState: state,
        message: `La Semana ${targetWeek} está reservada para ${MAGNO_EVENTO_NAME} (cierre de temporada). Elige otra semana.`,
      };
    }
    const check = canScheduleAnniversary(state);
    if (!check.allowed) {
      return { ok: false, nextState: state, message: check.reason ?? 'Aniversario no disponible.' };
    }
    const cost = 28000;
    const yearNum = Math.max(1, Math.round(targetWeek / SEASON_LENGTH_WEEKS) || 1);
    const event: ScheduledSpecialEvent = {
      id: `evt_anniv_w${targetWeek}`,
      week: targetWeek,
      type: 'aniversario',
      name: params.customName?.trim() || `Gala de Aniversario #${yearNum}: ${state.brand.name}`,
      country: state.brand.country,
      city: state.brand.city,
      expectedMinRating: Number(clamp(computeBaseExpectation(state.prestige, true) + 0.3, 2.6, 4.65).toFixed(2)),
      productionCost: cost,
      crowdMult: 1.42,
      ticketMult: 1.35,
      merchMult: 1.38,
      staminaDrainMult: 1.15,
      injuryRiskMult: 1.15,
      prestigeReward: 4,
      fansReward: 4500,
      penaltyPrestige: 3,
      penaltyFans: 2600,
      notes: 'Evento insignia con enorme potencial de taquilla, fans y prestigio. Fallar pasa factura.',
      status: 'programado',
    };
    return {
      ok: true,
      nextState: {
        ...state,
        specialEventsCalendar: [...calendar, event].sort((a, b) => a.week - b.week),
      },
      event,
      message: `"${event.name}" programado para la Semana ${targetWeek}.`,
    };
  }

  const theme = getThemedShowDef(params.themeId);
  if (!theme) {
    return { ok: false, nextState: state, message: 'Selecciona una temática válida.' };
  }
  const event: ScheduledSpecialEvent = {
    id: `evt_theme_${theme.id}_w${targetWeek}`,
    week: targetWeek,
    type: 'tematico',
    themeId: theme.id,
    name: params.customName?.trim() || theme.name,
    country: state.brand.country,
    city: state.brand.city,
    expectedMinRating: Number(
      clamp(computeBaseExpectation(state.prestige, true) + theme.expectedMinRatingDelta, 2.4, 4.6).toFixed(2)
    ),
    productionCost: theme.cost,
    crowdMult: theme.crowdMult,
    ticketMult: theme.ticketMult,
    merchMult: theme.merchMult,
    staminaDrainMult: theme.staminaDrainMult,
    injuryRiskMult: theme.injuryRiskMult,
    prestigeReward: theme.prestigeBonus,
    fansReward: theme.fansBonus,
    penaltyPrestige: 2,
    penaltyFans: 1200,
    notes: theme.description,
    status: 'programado',
  };

  return {
    ok: true,
    nextState: {
      ...state,
      specialEventsCalendar: [...calendar, event].sort((a, b) => a.week - b.week),
    },
    event,
    message: `Show temático "${event.name}" programado para la Semana ${targetWeek}.`,
  };
}

export function cancelSpecialEvent(
  state: CareerState,
  eventId: string
): { ok: boolean; nextState: CareerState; message: string } {
  const calendar = state.specialEventsCalendar ?? [];
  const target = calendar.find((e) => e.id === eventId && e.status === 'programado');
  if (!target) {
    return { ok: false, nextState: state, message: 'Evento no encontrado o ya completado.' };
  }
  return {
    ok: true,
    nextState: {
      ...state,
      specialEventsCalendar: calendar.filter((e) => e.id !== eventId),
    },
    message: `Se canceló "${target.name}" (Semana ${target.week}).`,
  };
}

export function startInternationalTour(
  state: CareerState,
  params: {
    country: CountryCode;
    city?: string;
    totalWeeks: 2 | 3 | 4;
    customName?: string;
  }
): { ok: boolean; nextState: CareerState; tour?: InternationalTour; message: string } {
  if (state.activeTour?.active) {
    return {
      ok: false,
      nextState: state,
      message: `Ya estás en medio de "${state.activeTour.name}". Termínala o cancélala antes de abrir otra.`,
    };
  }
  if (params.country === state.brand.country) {
    return {
      ok: false,
      nextState: state,
      message: 'Una gira internacional debe realizarse en un país distinto al de tu sede.',
    };
  }
  const dest = getTourDestination(params.country);
  const travelCost = dest.baseTravelCostPerWeek * params.totalWeeks;
  if (state.budget < travelCost) {
    return {
      ok: false,
      nextState: state,
      message: `Necesitas $${travelCost.toLocaleString('es-ES')} para financiar vuelos, arena y logística de la gira.`,
    };
  }
  const countryInfo = COUNTRIES[params.country];
  const city = params.city && countryInfo.cities.includes(params.city) ? params.city : dest.defaultCity;
  const tour: InternationalTour = {
    id: `tour_${params.country}_w${state.week}`,
    name: params.customName?.trim() || `${dest.name} S${state.week}`,
    country: params.country,
    city,
    startWeek: state.week,
    totalWeeks: params.totalWeeks,
    currentStop: 1,
    travelCostPaid: travelCost,
    crowdMult: dest.crowdMult,
    ticketMult: dest.ticketMult,
    merchMult: dest.merchMult,
    staminaDrainMult: dest.staminaDrainMult,
    injuryRiskMult: dest.injuryRiskMult,
    expectedMinRating: Number(
      clamp(computeBaseExpectation(state.prestige, false) + dest.expectedMinRatingDelta, 2.5, 4.5).toFixed(2)
    ),
    diplomacyBoost: dest.diplomacyBoost,
    fansPerStop: dest.fansPerStop,
    prestigeOnSuccess: dest.prestigeOnSuccess,
    stopRatings: [],
    active: true,
  };
  const newsItem: WorldNewsItem = {
    id: `wn_tour_start_${tour.id}`,
    week: state.week,
    leagueId: 'player',
    leagueName: state.brand.name,
    country: params.country,
    scope: 'internacional',
    category: 'historico',
    headline: `${state.brand.name} anuncia "${tour.name}" (${params.totalWeeks} semanas en ${city})`,
    detail: `Inversión logística de $${travelCost.toLocaleString('es-ES')} para expandir la marca en ${countryInfo.name}.`,
  };
  return {
    ok: true,
    nextState: {
      ...state,
      budget: state.budget - travelCost,
      activeTour: tour,
      worldNews: [newsItem, ...(state.worldNews ?? [])].slice(0, SPECIAL_EVENT_CAPS.maxWorldNews),
    },
    tour,
    message: `¡Inicia "${tour.name}"! Inversión: -$${travelCost.toLocaleString('es-ES')}.`,
  };
}

export function cancelInternationalTour(
  state: CareerState
): { ok: boolean; nextState: CareerState; message: string } {
  const tour = state.activeTour;
  if (!tour?.active) {
    return { ok: false, nextState: state, message: 'No hay una gira internacional activa.' };
  }
  const refund = Math.round(
    (tour.travelCostPaid * Math.max(0, tour.totalWeeks - (tour.currentStop - 1))) /
      (tour.totalWeeks * 2)
  );
  return {
    ok: true,
    nextState: {
      ...state,
      budget: state.budget + refund,
      prestige: clamp(state.prestige - 1, 10, 100),
      activeTour: null,
    },
    message: `Gira "${tour.name}" cancelada (-1 Prestigio, reembolso parcial +$${refund.toLocaleString('es-ES')}).`,
  };
}

export function evaluateSpecialEventOutcome(params: {
  ctx: ActiveShowEventContext;
  week: number;
  brandName: string;
  brandCountry: CountryCode;
  overallRating: number;
  netProfit: number;
  themeMatchCount?: number;
  themeMismatchCount?: number;
  themeRatingDelta?: number;
  magnoPillars?: MagnoEventoPillar[];
  magnoExtraCash?: number;
  magnoExtraPrestige?: number;
  magnoStreakHighlights?: string[];
  magnoBrokenStreaks?: { wrestlerName: string; breakerName: string; prevStreak: number }[];
}): {
  meta: ShowOutcomeSpecialMeta;
  bonusFans: number;
  bonusPrestige: number;
  bonusMorale: number;
  bonusCash: number;
  tourDiplomaticDelta: number;
  nextActiveTour: InternationalTour | null | undefined;
  record: SpecialEventRecord | null;
  newsItem: WorldNewsItem | null;
  consumeScheduledEventId?: string;
} {
  const { ctx, week, brandName, brandCountry, overallRating, netProfit } = params;
  const diff = overallRating - ctx.expectedMinRating;
  const verdict: SpecialEventVerdict =
    diff >= 0.45 ? 'superado' : diff >= -0.05 ? 'cumplido' : 'decepcion';

  let bonusFans = 0;
  let bonusPrestige = 0;
  let bonusMorale = 0;
  let bonusCash = 0;
  let tourDiplomaticDelta = 0;
  const consequences: string[] = [];

  if (ctx.showType === 'magno_evento') {
    const extraCash = params.magnoExtraCash ?? 0;
    const extraPrestige = params.magnoExtraPrestige ?? 0;
    const editionLabel = `${MAGNO_EVENTO_NAME} ${toRomanNumeral(ctx.magnoEdition ?? getMagnoEventoEdition(week))}`;
    if (verdict === 'superado') {
      bonusFans = ctx.fansReward;
      bonusPrestige = ctx.prestigeReward + extraPrestige;
      bonusMorale = MAGNO_EVENTO_CONFIG.moraleSuperado;
      bonusCash = MAGNO_EVENTO_CONFIG.cashSuperado + extraCash;
      consequences.push(
        `${editionLabel} legendario: +${bonusFans.toLocaleString('es-ES')} fans`,
        `+${bonusPrestige} prestigio`,
        `+${bonusMorale} moral vestidor`,
        `+$${bonusCash.toLocaleString('es-ES')} bono global`
      );
    } else if (verdict === 'cumplido') {
      bonusFans = Math.round(ctx.fansReward * 0.6);
      bonusPrestige = Math.max(2, ctx.prestigeReward - 2) + extraPrestige;
      bonusMorale = MAGNO_EVENTO_CONFIG.moraleCumplido;
      bonusCash = MAGNO_EVENTO_CONFIG.cashCumplido + extraCash;
      consequences.push(
        `${editionLabel} a la altura: +${bonusFans.toLocaleString('es-ES')} fans`,
        `+${bonusPrestige} prestigio`,
        `+${bonusMorale} moral vestidor`,
        `+$${bonusCash.toLocaleString('es-ES')} bono estadio`
      );
    } else {
      bonusFans = -ctx.penaltyFans;
      bonusPrestige = -ctx.penaltyPrestige + extraPrestige;
      bonusMorale = MAGNO_EVENTO_CONFIG.moraleDecepcion;
      bonusCash = extraCash;
      consequences.push(
        `${editionLabel} decepcionó al mundo: ${bonusFans.toLocaleString('es-ES')} fans`,
        `${bonusPrestige} prestigio`,
        `${bonusMorale} moral vestidor`
      );
    }
    if (params.magnoStreakHighlights && params.magnoStreakHighlights.length > 0) {
      consequences.push(...params.magnoStreakHighlights.slice(0, 2));
    }
  } else if (ctx.showType === 'aniversario') {
    if (verdict === 'superado') {
      bonusFans = ctx.fansReward;
      bonusPrestige = ctx.prestigeReward;
      bonusMorale = 8;
      bonusCash = 24000;
      consequences.push(`Aniversario histórico: +${bonusFans.toLocaleString('es-ES')} fans`, `+${bonusPrestige} prestigio`, `+8 moral vestidor`, `+$${bonusCash.toLocaleString('es-ES')} bono patrocinio`);
    } else if (verdict === 'cumplido') {
      bonusFans = Math.round(ctx.fansReward * 0.65);
      bonusPrestige = Math.max(1, ctx.prestigeReward - 1);
      bonusMorale = 4;
      bonusCash = 10000;
      consequences.push(`Aniversario sólido: +${bonusFans.toLocaleString('es-ES')} fans`, `+${bonusPrestige} prestigio`, `+4 moral vestidor`);
    } else {
      bonusFans = -ctx.penaltyFans;
      bonusPrestige = -ctx.penaltyPrestige;
      bonusMorale = -7;
      consequences.push(`Decepción en aniversario: ${bonusFans.toLocaleString('es-ES')} fans`, `${bonusPrestige} prestigio`, `-7 moral vestidor`);
    }
  } else if (ctx.showType === 'tematico') {
    if (params.themeRatingDelta && params.themeRatingDelta > 0) {
      consequences.push(`Identidad temática lograda (+${params.themeRatingDelta.toFixed(2)}★)`);
    } else if (params.themeRatingDelta && params.themeRatingDelta < 0) {
      consequences.push(`Desajuste temático (${params.themeRatingDelta.toFixed(2)}★)`);
    }
    if (verdict === 'superado') {
      bonusFans = ctx.fansReward;
      bonusPrestige = ctx.prestigeReward;
      bonusMorale = 5;
      bonusCash = 12000;
      consequences.push(`+${bonusFans.toLocaleString('es-ES')} fans extra`, `+${bonusPrestige} prestigio`, `+$${bonusCash.toLocaleString('es-ES')} bono merch`);
    } else if (verdict === 'cumplido') {
      bonusFans = Math.round(ctx.fansReward * 0.55);
      bonusPrestige = Math.max(1, ctx.prestigeReward - 1);
      bonusMorale = 2;
      consequences.push(`+${bonusFans.toLocaleString('es-ES')} fans`, `+${bonusPrestige} prestigio`);
    } else {
      bonusFans = -ctx.penaltyFans;
      bonusPrestige = -ctx.penaltyPrestige;
      bonusMorale = -4;
      consequences.push(`El show temático no convenció: ${bonusFans.toLocaleString('es-ES')} fans`, `${bonusPrestige} prestigio`, `-4 moral`);
    }
  } else if (ctx.showType === 'gira_internacional' && ctx.activeTour) {
    const isFinale = (ctx.tourStop ?? 1) >= (ctx.tourTotalStops ?? 1);
    const dest = getTourDestination(ctx.activeTour.country);
    if (verdict === 'superado') {
      bonusFans = ctx.fansReward;
      bonusPrestige = isFinale ? ctx.prestigeReward : 1;
      bonusMorale = 4;
      tourDiplomaticDelta = dest.diplomacyBoost;
      consequences.push(`Éxito en ${ctx.countryLabel}: +${bonusFans.toLocaleString('es-ES')} fans globales`, `+${bonusPrestige} prestigio`, `+${tourDiplomaticDelta} diplomacia local`);
    } else if (verdict === 'cumplido') {
      bonusFans = Math.round(ctx.fansReward * 0.65);
      bonusPrestige = isFinale ? Math.max(1, ctx.prestigeReward - 1) : 0;
      tourDiplomaticDelta = Math.round(dest.diplomacyBoost * 0.6);
      consequences.push(`Parada cumplida en ${ctx.city}: +${bonusFans.toLocaleString('es-ES')} fans`, `+${tourDiplomaticDelta} diplomacia local`);
    } else {
      bonusFans = -ctx.penaltyFans;
      bonusPrestige = -ctx.penaltyPrestige;
      bonusMorale = -3;
      tourDiplomaticDelta = -5;
      consequences.push(`Baja recepción en ${ctx.city}: ${bonusFans.toLocaleString('es-ES')} fans`, `${bonusPrestige} prestigio`, `-5 diplomacia local`);
    }
  } else if (ctx.showType === 'ppv') {
    if (verdict === 'superado') {
      bonusFans = 1000;
      bonusPrestige = 1;
      bonusMorale = 3;
      consequences.push('PPV sobresaliente: +1.000 fans extra', '+1 prestigio', '+3 moral');
    } else if (verdict === 'decepcion') {
      bonusFans = -800;
      bonusPrestige = -1;
      bonusMorale = -3;
      consequences.push('PPV por debajo de lo esperado: -800 fans', '-1 prestigio', '-3 moral');
    } else {
      consequences.push('PPV cumplió las expectativas del público.');
    }
  }

  let nextActiveTour: InternationalTour | null | undefined = undefined;
  if (ctx.activeTour) {
    const updatedRatings = [...ctx.activeTour.stopRatings, overallRating];
    if (ctx.activeTour.currentStop >= ctx.activeTour.totalWeeks) {
      nextActiveTour = null;
      const avg = updatedRatings.reduce((s, r) => s + r, 0) / updatedRatings.length;
      consequences.push(`Gira concluida (promedio ${avg.toFixed(2)}★ en ${updatedRatings.length} paradas).`);
    } else {
      nextActiveTour = {
        ...ctx.activeTour,
        currentStop: ctx.activeTour.currentStop + 1,
        stopRatings: updatedRatings,
      };
    }
  }

  const meta: ShowOutcomeSpecialMeta = {
    showType: ctx.showType,
    eventTitle: ctx.eventTitle,
    themeId: ctx.theme?.id,
    themeMatchCount: params.themeMatchCount,
    themeMismatchCount: params.themeMismatchCount,
    themeRatingDelta: params.themeRatingDelta,
    tourCountry: ctx.activeTour?.country,
    tourCity: ctx.activeTour?.city,
    tourStop: ctx.tourStop,
    tourTotalStops: ctx.tourTotalStops,
    tourDiplomaticDelta: tourDiplomaticDelta !== 0 ? tourDiplomaticDelta : undefined,
    isAnniversary: ctx.isAnniversary || undefined,
    isSeasonFinale: ctx.isSeasonFinale || undefined,
    magnoEdition: ctx.magnoEdition,
    magnoPillars: params.magnoPillars,
    magnoStreakHighlights: params.magnoStreakHighlights,
    magnoBrokenStreaks: params.magnoBrokenStreaks,
    expectedMinRating: ctx.expectedMinRating,
    verdict,
    bonusFans,
    bonusPrestige,
    bonusMorale,
    bonusCash,
    consequences,
  };

  const shouldRecord = ctx.showType !== 'semanal';
  const record: SpecialEventRecord | null = shouldRecord
    ? {
        id: `rec_${ctx.showType}_w${week}`,
        week,
        type: ctx.showType,
        name: ctx.eventTitle,
        themeId: ctx.theme?.id,
        country: ctx.activeTour?.country ?? brandCountry,
        rating: overallRating,
        expectedMinRating: ctx.expectedMinRating,
        verdict,
        fansDelta: bonusFans,
        prestigeDelta: bonusPrestige,
        netProfit,
        consequences,
      }
    : null;

  let newsItem: WorldNewsItem | null = null;
  if (
    ctx.showType === 'magno_evento' ||
    ctx.showType === 'aniversario' ||
    ctx.showType === 'tematico' ||
    ctx.showType === 'gira_internacional'
  ) {
    const verdictLabel =
      verdict === 'superado'
        ? 'arrasa'
        : verdict === 'cumplido'
        ? 'cumple'
        : 'decepciona';
    newsItem = {
      id: `wn_spevt_${week}_${ctx.showType}`,
      week,
      leagueId: 'player',
      leagueName: brandName,
      country: ctx.activeTour?.country ?? brandCountry,
      scope:
        ctx.showType === 'magno_evento' || ctx.showType === 'gira_internacional'
          ? 'internacional'
          : 'nacional',
      category:
        ctx.showType === 'magno_evento' || ctx.showType === 'aniversario'
          ? 'historico'
          : 'oportunidad',
      headline: `${brandName} ${verdictLabel} en "${ctx.eventTitle}" (${overallRating.toFixed(2)}★)`,
      detail: consequences.slice(0, 3).join(' · ') || `Meta esperada: ${ctx.expectedMinRating.toFixed(2)}★.`,
    };
  }

  return {
    meta,
    bonusFans,
    bonusPrestige,
    bonusMorale,
    bonusCash,
    tourDiplomaticDelta,
    nextActiveTour,
    record,
    newsItem,
    consumeScheduledEventId: ctx.scheduledEvent?.id,
  };
}

export function applyTitleShotToBooking(
  state: CareerState,
  shotId: string
): { ok: boolean; nextState: CareerState; message: string } {
  const shots = state.pendingTitleShots ?? [];
  const shot = shots.find((s) => s.id === shotId && s.status === 'disponible');
  if (!shot) {
    return { ok: false, nextState: state, message: 'Oportunidad titular no encontrada o ya usada.' };
  }

  const belt =
    (shot.targetChampionshipId
      ? state.championships.find((c) => c.id === shot.targetChampionshipId)
      : undefined) ??
    state.championships.find((c) =>
      shot.division === 'Parejas' ? c.division === 'Parejas' : c.division !== 'Parejas'
    ) ??
    state.championships[0];

  if (!belt) {
    return { ok: false, nextState: state, message: 'No hay un campeonato activo disponible para canjear esta oportunidad.' };
  }

  if (state.booking.length === 0) {
    return { ok: false, nextState: state, message: 'La cartelera no tiene espacios disponibles.' };
  }

  const targetSlotIdx = state.booking.length - 1;
  const champId = belt.holderId && belt.holderId !== shot.wrestlerId ? belt.holderId : null;
  const champPartnerId =
    shot.division === 'Parejas' && belt.holderPartnerId && belt.holderPartnerId !== shot.partnerId
      ? belt.holderPartnerId
      : null;

  const fallbackOpponent =
    !champId
      ? state.roster.find(
          (w) =>
            w.id !== shot.wrestlerId &&
            w.id !== shot.partnerId &&
            w.injuredWeeks === 0 &&
            !w.retired
        )?.id ?? null
      : null;

  const updatedBooking = state.booking.map((slot, idx) => {
    if (idx !== targetSlotIdx) return slot;
    if (shot.division === 'Parejas') {
      return {
        ...slot,
        category: 'combate' as const,
        matchType: 'Combate en Parejas' as const,
        wrestlerAId: shot.wrestlerId,
        wrestlerCId: shot.partnerId ?? null,
        wrestlerBId: champId ?? fallbackOpponent,
        wrestlerDId: champPartnerId,
        championshipId: belt.id,
        storyline: 'oro' as const,
        saved: false,
      };
    }
    return {
      ...slot,
      category: 'combate' as const,
      matchType: 'Normal 1v1' as const,
      wrestlerAId: shot.wrestlerId,
      wrestlerBId: champId ?? fallbackOpponent,
      wrestlerCId: null,
      wrestlerDId: null,
      championshipId: belt.id,
      storyline: 'oro' as const,
      saved: false,
    };
  });

  return {
    ok: true,
    nextState: {
      ...state,
      booking: updatedBooking,
      pendingTitleShots: shots.map((s) =>
        s.id === shotId ? { ...s, status: 'usada', usedWeek: state.week } : s
      ),
    },
    message: `Oportunidad titular de ${shot.wrestlerName}${shot.partnerName ? ` & ${shot.partnerName}` : ''} programada en el evento estelar por el ${belt.name}.`,
  };
}

export function dismissTitleShot(
  state: CareerState,
  shotId: string
): { ok: boolean; nextState: CareerState; message: string } {
  const shots = state.pendingTitleShots ?? [];
  if (!shots.some((s) => s.id === shotId)) {
    return { ok: false, nextState: state, message: 'Oportunidad no encontrada.' };
  }
  return {
    ok: true,
    nextState: {
      ...state,
      pendingTitleShots: shots.filter((s) => s.id !== shotId),
    },
    message: 'Oportunidad titular archivada.',
  };
}

export interface CalendarWeekPreview {
  week: number;
  type: SpecialShowType;
  label: string;
  detail: string;
  isCurrent: boolean;
  scheduledEventId?: string;
  themeId?: ThemedShowId;
  country?: CountryCode;
}

export function buildSpecialEventsCalendarPreview(
  state: CareerState,
  weeksAhead = 8
): CalendarWeekPreview[] {
  const rows: CalendarWeekPreview[] = [];
  for (let offset = 0; offset < weeksAhead; offset++) {
    const wk = state.week + offset;
    const scheduled = (state.specialEventsCalendar ?? []).find(
      (e) => e.status === 'programado' && e.week === wk
    );
    const tourStopOffset =
      state.activeTour?.active && offset < state.activeTour.totalWeeks - (state.activeTour.currentStop - 1)
        ? state.activeTour.currentStop + offset
        : null;
    const isFinale = isSeasonFinaleWeek(wk);
    const isAnniv = !isFinale && (isAnniversaryMilestoneWeek(wk) || scheduled?.type === 'aniversario');
    const isPPV = wk % 4 === 0;

    if (isFinale) {
      const edition = getMagnoEventoEdition(wk);
      rows.push({
        week: wk,
        type: 'magno_evento',
        label: `${MAGNO_EVENTO_NAME} ${toRomanNumeral(edition)}`,
        detail: 'Evento del año · Estadio ×1.85 · 4 pilares y rachas históricas',
        isCurrent: offset === 0,
      });
    } else if (isAnniv) {
      rows.push({
        week: wk,
        type: 'aniversario',
        label: scheduled?.name ?? `Aniversario #${Math.max(1, Math.round(wk / SEASON_LENGTH_WEEKS))}`,
        detail: 'Gala máxima · +taquilla, +prestigio y alta exigencia',
        isCurrent: offset === 0,
        scheduledEventId: scheduled?.id,
      });
    } else if (scheduled?.type === 'tematico') {
      const theme = getThemedShowDef(scheduled.themeId);
      rows.push({
        week: wk,
        type: 'tematico',
        label: scheduled.name,
        detail: `${theme?.shortLabel ?? 'Temático'} · Meta ${scheduled.expectedMinRating.toFixed(2)}★`,
        isCurrent: offset === 0,
        scheduledEventId: scheduled.id,
        themeId: scheduled.themeId,
      });
    } else if (tourStopOffset && state.activeTour) {
      rows.push({
        week: wk,
        type: 'gira_internacional',
        label: `${state.activeTour.name} (${tourStopOffset}/${state.activeTour.totalWeeks})`,
        detail: `${state.activeTour.city} · ${COUNTRIES[state.activeTour.country].name}`,
        isCurrent: offset === 0,
        country: state.activeTour.country,
      });
    } else if (isPPV) {
      rows.push({
        week: wk,
        type: 'ppv',
        label: `Gran Evento PPV`,
        detail: 'Show mensual de pago por evento',
        isCurrent: offset === 0,
      });
    } else {
      rows.push({
        week: wk,
        type: 'semanal',
        label: `Show Semanal`,
        detail: 'Disponible para evento temático o gira',
        isCurrent: offset === 0,
      });
    }
  }
  return rows;
}
