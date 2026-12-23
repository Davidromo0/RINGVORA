import {
  BrandFocus,
  CampaignLength,
  CareerState,
  DifficultyMode,
  RosterQualityStart,
  StartingBudgetTier,
  UniverseSeasonRecord,
  Wrestler,
} from '../types/game';
import {
  SEASON_LENGTH_WEEKS,
  buildSeasonEndSnapshot,
  calculateHallOfFameScore,
  getSeasonAndCalendar,
} from './careerHistory';

export type StartScenarioId =
  | 'rescate_gigante'
  | 'potencia_exigente'
  | 'dinastia_reconstruccion';

export interface StartScenarioEffects {
  budgetMult: number;
  prestigeDelta: number;
  fansMult: number;
  moraleDelta: number;
  initialRivalryHeat: number;
  urgentContractsCount: number;
  urgentContractWeeks: number;
  initialRelationDelta: number;
  objectiveSummary: string;
  failConditionSummary: string;
  winConditionSummary: string;
}

export interface StartScenarioPreset {
  id: StartScenarioId;
  title: string;
  tagline: string;
  difficultyLabel: string;
  description: string;
  /** Strictly takeover-only ('oficial'). Custom creation mode NEVER uses scenarios. */
  companyMode: 'oficial';
  difficulty: DifficultyMode;
  startingBudgetTier: StartingBudgetTier;
  rosterQuality: RosterQualityStart;
  campaignLength: CampaignLength;
  vacantTitlesStart: boolean;
  womensDivisionStart: 'auto' | 'abierta' | 'cerrada';
  startingInfraTier: 'local' | 'teatro';
  focus?: BrandFocus;
  highlights: string[];
  effects: StartScenarioEffects;
}

export const START_SCENARIOS: StartScenarioPreset[] = [
  {
    id: 'rescate_gigante',
    title: 'Rescate del Gigante',
    tagline: 'Detén la caída y recupera la corona',
    difficultyLabel: 'Difícil',
    description:
      'Asumes una promotora oficial golpeada por fuga de caja (-30%), caída de prestigio (-8), vestidor tenso (-14 moral) y 2 figuras por vencer contrato.',
    companyMode: 'oficial',
    difficulty: 'dificil',
    startingBudgetTier: 'ajustado',
    rosterQuality: 'equilibrado',
    campaignLength: 0,
    vacantTitlesStart: false,
    womensDivisionStart: 'auto',
    startingInfraTier: 'local',
    highlights: ['Caja -30%', 'Moral -14 · 2 urgentes', 'Objetivo: +10 prestigio'],
    effects: {
      budgetMult: 0.7,
      prestigeDelta: -8,
      fansMult: 0.85,
      moraleDelta: -14,
      initialRivalryHeat: 76,
      urgentContractsCount: 2,
      urgentContractWeeks: 6,
      initialRelationDelta: -12,
      objectiveSummary: 'Estabilizar caja positiva y recuperar +10 puntos de prestigio antes de semana 24.',
      failConditionSummary: 'Quiebra prolongada o caída por debajo de 20 puntos de prestigio.',
      winConditionSummary: 'Alcanzar prestigio inicial +10 y mantener caja sobre $250,000.',
    },
  },
  {
    id: 'potencia_exigente',
    title: 'Potencia Bajo Presión',
    tagline: 'Dominio comercial con exigencia máxima',
    difficultyLabel: 'Equilibrado',
    description:
      'La junta directiva inyecta capital (+15% caja, +10% fans, +4 prestigio) pero exige shows de élite constantes y un feudo estelar encendido.',
    companyMode: 'oficial',
    difficulty: 'normal',
    startingBudgetTier: 'medio',
    rosterQuality: 'equilibrado',
    campaignLength: 0,
    vacantTitlesStart: false,
    womensDivisionStart: 'abierta',
    startingInfraTier: 'teatro',
    highlights: ['Caja +15%', 'Fans +10% · Prestigio +4', 'Objetivo: #1 nacional'],
    effects: {
      budgetMult: 1.15,
      prestigeDelta: 4,
      fansMult: 1.1,
      moraleDelta: 6,
      initialRivalryHeat: 68,
      urgentContractsCount: 1,
      urgentContractWeeks: 10,
      initialRelationDelta: 6,
      objectiveSummary: 'Sostener shows >= 3.6★ y liderar el ranking nacional al cierre de la temporada.',
      failConditionSummary: 'Acumular mala racha de TV que desplome el prestigio y la audiencia.',
      winConditionSummary: 'Alcanzar el #1 nacional y cerrar la temporada con beneficio neto positivo.',
    },
  },
  {
    id: 'dinastia_reconstruccion',
    title: 'Reconstrucción de la Era',
    tagline: 'Cinturones vacantes y nuevo proyecto',
    difficultyLabel: 'Estratégico',
    description:
      'Una reestructuración total deja todos los títulos vacantes para que corones una nueva generación con vestidor motivado (+8 moral) y relaciones neutrales.',
    companyMode: 'oficial',
    difficulty: 'normal',
    startingBudgetTier: 'medio',
    rosterQuality: 'equilibrado',
    campaignLength: 48,
    vacantTitlesStart: true,
    womensDivisionStart: 'abierta',
    startingInfraTier: 'local',
    highlights: ['Títulos vacantes', 'Moral +8 · Renovación', 'Objetivo: 48 semanas'],
    effects: {
      budgetMult: 1.0,
      prestigeDelta: -2,
      fansMult: 0.95,
      moraleDelta: 8,
      initialRivalryHeat: 58,
      urgentContractsCount: 0,
      urgentContractWeeks: 0,
      initialRelationDelta: 0,
      objectiveSummary: 'Coronar a todos los nuevos campeones antes de la semana 8 y cerrar la temporada 1.',
      failConditionSummary: 'Dejar el campeonato principal vacante demasiado tiempo o caer en deuda.',
      winConditionSummary: 'Celebrar la Gala de Temporada con todos los cinturones defendidos y prestigio >= 60.',
    },
  },
];

export function getStartScenarioById(id?: StartScenarioId | null): StartScenarioPreset | null {
  if (!id) return null;
  return START_SCENARIOS.find((s) => s.id === id) ?? null;
}

export type AchievementCategory = 'shows' | 'titulos' | 'economia' | 'universo' | 'gestion';

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  points: number;
  check: (state: CareerState) => boolean;
}

export interface EvaluatedAchievement {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  points: number;
  unlocked: boolean;
}

export interface LegacyBreakdownItem {
  label: string;
  points: number;
  maxPoints: number;
}

export interface LegacyScoreReport {
  totalPoints: number;
  rankLabel: string;
  rankColor: 'slate' | 'sky' | 'emerald' | 'gold';
  nextRankPoints: number | null;
  breakdown: LegacyBreakdownItem[];
}

export interface HallOfFameEntry {
  wrestler: Wrestler;
  score: number;
  status: 'exaltado' | 'candidato';
  seasonLabel: string;
  promotionName: string;
}

export interface SeasonGalaReport {
  season: number;
  isComplete: boolean;
  seasonWeek: number;
  weeksRemaining: number;
  showsInSeason: number;
  avgRatingInSeason: number;
  bestRatingEver: number;
  netProfitInSeason: number;
  titleChangesCount: number;
  snapshot: UniverseSeasonRecord;
  legacy: LegacyScoreReport;
  achievementsUnlocked: number;
  achievementsTotal: number;
}

function getAllPlayerShowStats(state: CareerState) {
  const history = state.history ?? [];
  const showsCount = history.length;
  const bestRating = history.reduce((max, s) => Math.max(max, s.overallRating), 0);
  const titleChanges = history.reduce(
    (sum, s) => sum + s.segments.filter((seg) => Boolean(seg.titleChanged)).length,
    0
  );
  const classicMatches = history.reduce(
    (sum, s) => sum + s.segments.filter((seg) => seg.category === 'combate' && seg.starRating >= 4.25).length,
    0
  );
  const ppvShows = history.filter((s) => s.isPPV).length;
  const streak38 = (() => {
    let best = 0;
    let cur = 0;
    for (const s of [...history].sort((a, b) => a.week - b.week)) {
      if (s.overallRating >= 3.8) {
        cur += 1;
        best = Math.max(best, cur);
      } else {
        cur = 0;
      }
    }
    return best;
  })();
  const rank1Shows = history.filter((s) => s.weeklyRank === 1).length;
  return { showsCount, bestRating, titleChanges, classicMatches, ppvShows, streak38, rank1Shows };
}

function getGlobalRank(state: CareerState): number {
  const playerPower =
    state.prestige * 0.55 +
    (state.roster.reduce((sum, w) => sum + (w.ovr ?? 70), 0) / Math.max(1, state.roster.length)) * 0.45;
  let rank = 1;
  for (const lig of state.leagues ?? []) {
    const ligPower = lig.prestige * 0.55 + lig.powerRating * 0.45;
    if (ligPower > playerPower) rank += 1;
  }
  return rank;
}

export const ACHIEVEMENTS_CATALOG: AchievementDefinition[] = [
  { id: 'first_show', title: '¡Suena la Campana!', description: 'Emite tu primer show semanal.', category: 'shows', points: 15, check: (s) => getAllPlayerShowStats(s).showsCount >= 1 },
  { id: 'five_shows', title: 'Ritmo Televisivo', description: 'Completa 5 emisiones semanales.', category: 'shows', points: 25, check: (s) => getAllPlayerShowStats(s).showsCount >= 5 },
  { id: 'twelve_shows', title: 'Trimestre en Antena', description: 'Completa 12 shows emitidos.', category: 'shows', points: 35, check: (s) => getAllPlayerShowStats(s).showsCount >= 12 },
  { id: 'twentyfour_shows', title: 'Medio Año en la Cima', description: 'Completa 24 shows emitidos.', category: 'shows', points: 50, check: (s) => getAllPlayerShowStats(s).showsCount >= 24 },
  { id: 'first_ppv', title: 'Noche de Pago por Ver', description: 'Emite tu primer evento especial PPV.', category: 'shows', points: 25, check: (s) => getAllPlayerShowStats(s).ppvShows >= 1 },
  { id: 'four_star_show', title: 'Show de Culto', description: 'Logra un show de 4.00★ o más.', category: 'shows', points: 40, check: (s) => getAllPlayerShowStats(s).bestRating >= 4.0 },
  { id: 'four_three_show', title: 'Clásico Instantáneo', description: 'Logra un show de 4.30★ o más.', category: 'shows', points: 65, check: (s) => getAllPlayerShowStats(s).bestRating >= 4.3 },
  { id: 'hot_streak', title: 'Racha Dorada', description: 'Encadena 3 shows seguidos de 3.80★ o más.', category: 'shows', points: 45, check: (s) => getAllPlayerShowStats(s).streak38 >= 3 },
  { id: 'classic_match', title: 'Combate de Memoria', description: 'Produce una lucha de 4.25★ o superior.', category: 'shows', points: 35, check: (s) => getAllPlayerShowStats(s).classicMatches >= 1 },
  { id: 'first_title_change', title: 'Nuevo Reinado', description: 'Corona a un nuevo campeón en vivo.', category: 'titulos', points: 25, check: (s) => getAllPlayerShowStats(s).titleChanges >= 1 },
  { id: 'five_title_changes', title: 'Era de Cambios', description: 'Registra 5 cambios titulares en tu historia.', category: 'titulos', points: 40, check: (s) => getAllPlayerShowStats(s).titleChanges >= 5 },
  { id: 'multi_titles', title: 'Vitrinas Llenas', description: 'Mantén al menos 3 campeonatos activos.', category: 'titulos', points: 25, check: (s) => (s.championships ?? []).length >= 3 },
  { id: 'rank_one_week', title: 'Líder de Audiencia', description: 'Alcanza el #1 nacional en una semana.', category: 'universo', points: 30, check: (s) => getAllPlayerShowStats(s).rank1Shows >= 1 },
  { id: 'rank_one_global', title: 'Imperio Mundial', description: 'Alcanza el #1 del ranking global de ligas.', category: 'universo', points: 80, check: (s) => getGlobalRank(s) === 1 },
  { id: 'season_one_done', title: 'Temporada Histórica', description: 'Completa una temporada completa de 48 semanas.', category: 'universo', points: 75, check: (s) => (s.universeHistory ?? []).length >= 1 || s.week > SEASON_LENGTH_WEEKS },
  { id: 'two_seasons_done', title: 'Dinastía Consolidada', description: 'Completa 2 temporadas (96 semanas).', category: 'universo', points: 100, check: (s) => (s.universeHistory ?? []).length >= 2 || s.week > SEASON_LENGTH_WEEKS * 2 },
  { id: 'fans_150k', title: 'Arena Vibrante', description: 'Supera los 150.000 fans totales.', category: 'universo', points: 25, check: (s) => s.fans >= 150_000 },
  { id: 'fans_300k', title: 'Fenómeno de Masas', description: 'Supera los 300.000 fans totales.', category: 'universo', points: 45, check: (s) => s.fans >= 300_000 },
  { id: 'fans_750k', title: 'Marca Global', description: 'Supera los 750.000 fans totales.', category: 'universo', points: 75, check: (s) => s.fans >= 750_000 },
  { id: 'prestige_85', title: 'Prestigio Élite', description: 'Llega a 85 puntos de prestigio de marca.', category: 'universo', points: 45, check: (s) => s.prestige >= 85 },
  { id: 'prestige_95', title: 'Referente Absoluto', description: 'Llega a 95 puntos de prestigio de marca.', category: 'universo', points: 80, check: (s) => s.prestige >= 95 },
  { id: 'cash_1_5m', title: 'Tesorería Fuerte', description: 'Acumula $1.500.000 en caja.', category: 'economia', points: 30, check: (s) => s.budget >= 1_500_000 },
  { id: 'cash_3m', title: 'Potencia Financiera', description: 'Acumula $3.000.000 en caja.', category: 'economia', points: 55, check: (s) => s.budget >= 3_000_000 },
  { id: 'debt_free_week5', title: 'Cuentas Limpias', description: 'Llega a la semana 5 sin deuda bancaria.', category: 'economia', points: 20, check: (s) => s.week >= 5 && (s.bankLoanDebt ?? 0) === 0 && s.budget >= 0 },
  { id: 'roster_24', title: 'Plantel Profundo', description: 'Gestiona un roster de 24 o más luchadores.', category: 'gestion', points: 25, check: (s) => (s.roster ?? []).length >= 24 },
  { id: 'superstar_90', title: 'Icono Generacional', description: 'Cuenta con una estrella de OVR 90 o más.', category: 'gestion', points: 50, check: (s) => (s.roster ?? []).some((w) => (w.ovr ?? 0) >= 90) },
  { id: 'hot_feud', title: 'Rivalidad al Rojo Vivo', description: 'Mantén un feudo activo con calor 80% o más.', category: 'gestion', points: 35, check: (s) => (s.rivalries ?? []).some((r) => !r.resolved && r.heat >= 80) },
  { id: 'hof_legend', title: 'Salón Inmortal', description: 'Cuenta con una leyenda exaltada al Salón de la Fama.', category: 'universo', points: 60, check: (s) => (s.retiredLegends ?? []).some((l) => Boolean(l.hallOfFame)) },
];

export function evaluateAchievements(state: CareerState): EvaluatedAchievement[] {
  return ACHIEVEMENTS_CATALOG.map((def) => ({
    id: def.id,
    title: def.title,
    description: def.description,
    category: def.category,
    points: def.points,
    unlocked: def.check(state),
  }));
}

export function calculateLegacyScore(state: CareerState): LegacyScoreReport {
  const showStats = getAllPlayerShowStats(state);
  const achievements = evaluateAchievements(state);
  const achievementPoints = achievements
    .filter((a) => a.unlocked)
    .reduce((sum, a) => sum + a.points, 0);
  const maxAchievementPoints = achievements.reduce((sum, a) => sum + a.points, 0);

  const prestigePts = Math.min(200, Math.round(state.prestige * 2));
  const fansPts = Math.min(180, Math.round(Math.log10(Math.max(10, state.fans)) * 30));
  const showQualityPts = Math.min(180, Math.round(showStats.bestRating * 36));
  const titlesPts = Math.min(120, showStats.titleChanges * 12 + showStats.classicMatches * 8);
  const seasonsPts = Math.min(200, (state.universeHistory ?? []).length * 100 + Math.floor(Math.max(0, state.week - 1) / SEASON_LENGTH_WEEKS) * 25);
  const financialPts = Math.min(120, Math.max(0, Math.round(Math.max(0, state.budget) / 30_000)));
  const scaledAchievementPts = Math.min(250, Math.round((achievementPoints / Math.max(1, maxAchievementPoints)) * 250));

  const totalPoints =
    prestigePts +
    fansPts +
    showQualityPts +
    titlesPts +
    seasonsPts +
    financialPts +
    scaledAchievementPts;

  let rankLabel = 'Promotor Novato';
  let rankColor: LegacyScoreReport['rankColor'] = 'slate';
  let nextRankPoints: number | null = 350;
  if (totalPoints >= 950) {
    rankLabel = 'Inmortal del Ring';
    rankColor = 'gold';
    nextRankPoints = null;
  } else if (totalPoints >= 750) {
    rankLabel = 'Leyenda de la Lucha';
    rankColor = 'gold';
    nextRankPoints = 950;
  } else if (totalPoints >= 550) {
    rankLabel = 'Visionario';
    rankColor = 'emerald';
    nextRankPoints = 750;
  } else if (totalPoints >= 350) {
    rankLabel = 'Consolidado';
    rankColor = 'sky';
    nextRankPoints = 550;
  }

  return {
    totalPoints,
    rankLabel,
    rankColor,
    nextRankPoints,
    breakdown: [
      { label: 'Prestigio de marca', points: prestigePts, maxPoints: 200 },
      { label: 'Base de fans', points: fansPts, maxPoints: 180 },
      { label: 'Calidad máxima de show', points: showQualityPts, maxPoints: 180 },
      { label: 'Logros desbloqueados', points: scaledAchievementPts, maxPoints: 250 },
      { label: 'Títulos y clásicos', points: titlesPts, maxPoints: 120 },
      { label: 'Solidez económica', points: financialPts, maxPoints: 120 },
      { label: 'Temporadas cerradas', points: seasonsPts, maxPoints: 200 },
    ],
  };
}

export function getHallOfFameInductees(state: CareerState): HallOfFameEntry[] {
  const inducted: HallOfFameEntry[] = (state.retiredLegends ?? [])
    .filter((l) => Boolean(l.hallOfFame))
    .map((l) => ({
      wrestler: l,
      score: l.hallOfFame?.score ?? calculateHallOfFameScore(l),
      status: 'exaltado',
      seasonLabel: l.hallOfFame?.classLabel ?? 'Leyenda',
      promotionName: 'Salón de la Fama',
    }));

  const inductedIds = new Set(inducted.map((e) => e.wrestler.id));
  const candidates: HallOfFameEntry[] = [
    ...(state.roster ?? []).map((w) => ({ w, promotionName: state.brand.name })),
    ...(state.retiredLegends ?? [])
      .filter((l) => !inductedIds.has(l.id))
      .map((w) => ({ w, promotionName: 'Leyendas' })),
  ]
    .map(({ w, promotionName }) => ({
      wrestler: w,
      score: calculateHallOfFameScore(w),
      status: 'candidato' as const,
      seasonLabel: `Proyección`,
      promotionName,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  return [...inducted.sort((a, b) => b.score - a.score), ...candidates];
}

export function buildSeasonGalaReport(state: CareerState, targetSeason?: number): SeasonGalaReport {
  const cal = getSeasonAndCalendar(state.week);
  const completedSeasons = state.universeHistory ?? [];
  const chosenSeason = targetSeason ?? cal.season;
  const existing = completedSeasons.find((r) => r.season === chosenSeason);
  const snapshot = existing ?? buildSeasonEndSnapshot(state, chosenSeason, state.week);
  const startWeek = (chosenSeason - 1) * SEASON_LENGTH_WEEKS + 1;
  const endWeek = chosenSeason * SEASON_LENGTH_WEEKS;
  const showsInSeason = (state.history ?? []).filter(
    (s) => s.week >= startWeek && s.week <= endWeek
  );
  const avgRatingInSeason =
    showsInSeason.length > 0
      ? Number(
          (showsInSeason.reduce((sum, s) => sum + s.overallRating, 0) / showsInSeason.length).toFixed(2)
        )
      : state.lastShowOutcome?.overallRating ?? 0;
  const netProfitInSeason = showsInSeason.reduce((sum, s) => sum + s.financials.netProfit, 0);
  const titleChangesCount = showsInSeason.reduce(
    (sum, s) => sum + s.segments.filter((seg) => Boolean(seg.titleChanged)).length,
    0
  );
  const bestRatingEver = (state.history ?? []).reduce((m, s) => Math.max(m, s.overallRating), 0);
  const achievements = evaluateAchievements(state);

  return {
    season: chosenSeason,
    isComplete: Boolean(existing) || cal.season > chosenSeason,
    seasonWeek: cal.season === chosenSeason ? cal.seasonWeek : SEASON_LENGTH_WEEKS,
    weeksRemaining: cal.season === chosenSeason ? Math.max(0, SEASON_LENGTH_WEEKS - cal.seasonWeek) : 0,
    showsInSeason: showsInSeason.length,
    avgRatingInSeason,
    bestRatingEver,
    netProfitInSeason,
    titleChangesCount,
    snapshot,
    legacy: calculateLegacyScore(state),
    achievementsUnlocked: achievements.filter((a) => a.unlocked).length,
    achievementsTotal: achievements.length,
  };
}
