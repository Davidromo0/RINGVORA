import {
  buildShowRatingBreakdown,
  extractSegmentRatingBreakdown,
} from './ratingBreakdown';
import {
  QUALITY_BALANCE_CAPS,
  calculateCappedSegmentRivalryBoost,
  classifyShowQualityTier,
  computeBalancedOverallRating,
  evaluateRematchPenalty,
  evaluateShowCraftBonuses,
} from './showQualityBalance';
import {
  applyDeepWeeklyRecovery,
  applyMatchLocalizedFatigue,
  applyWeeklyLocalizedRecovery,
  computeDeepMatchFatigueImpact,
  createDefaultStaffRoster,
  evaluateLockerRoom,
  evaluateManagementDepthShowModifier,
  getDeepFatiguePenalty,
  getStaffWeeklyPayroll,
  rollLocalizedInjuryDetail,
} from './managementDepth';
import { processMarketEvolutionWeek } from './marketEvolution';
import {
  evaluateSponsorActivationBooking,
  evaluateSponsorObjectivesAfterShow,
  getTvTermsModifiers,
  syncSponsorObjectives,
} from './economyDepth';
import { findMainEventIndex } from './showPresentation';
import {
  computeDevelopmentMultiplier,
  getAnnualGrowthDelta,
  getBalancedStatTrainingStep,
  getPostMatchGrowthChance,
} from './progressionBalance';
import { curateViralNewsFeed } from './viralNews';
import { LIVING_UNIVERSE_CAPS, rollEmergentStoryEvent } from './livingUniverse';
import { tickCareerEventsWeekly } from './careerEvents';
import {
  MAGNO_EVENTO_CONFIG,
  applyMagnoEventoStreaks,
  evaluateMagnoEventoCard,
  evaluateSpecialEventOutcome,
  evaluateThemedCardMatch,
  getActiveShowEventContext,
  getMagnoEventoEdition,
} from './specialEvents';
import {
  ARENA_TIERS,
  CITY_PROFILES,
  COUNTRIES,
  INITIAL_CHAMPIONSHIPS,
  INITIAL_LEAGUES,
  SPONSOR_BRANDS,
  TV_DEALS,
  WOMENS_DIVISION_MIN_PRESTIGE,
  WOMENS_DIVISION_UNLOCK_COST,
  getDifficultyEconomyProfile,
} from '../data/brands';
import {
  avatarSignature,
  buildUniqueAvatar,
  enforceUniqueAvatarsAndPhotos,
  pickCharacterGearColor,
} from '../data/avatars';
import {
  buildOfficialCompaniesEcosystem,
  buildTagTeamsForRoster,
  pickTagTeamName,
  pickUniqueName,
  rankContendersForDivision,
  sanitizeTagTeamName,
  seedInitialWorldNews,
} from '../data/ecosystemGenerator';
import {
  getPortraitEntry,
  pickBestPortraitForWrestler,
} from '../data/portraits';
import {
  WEEKS_PER_MONTH,
  calculateOvrThresholdProgress,
  calculateWrestlerOvr,
  calculateWrestlerPotential,
  clamp,
  cleanupPromotionAfterDepartures,
  createChampionshipRecord,
  createCompleteWrestler,
  deriveSubSystemSeed,
  engineRandom,
  hashStringToSeed,
  hydrateWrestler as hydrateEcosystemWrestler,
  isValidBeltImageUrl,
  resolveBeltImageUrl,
  sanitizeDepartingWrestler,
  syncWrestlerTitles,
  withSeededEngineRandom,
} from '../data/wrestlerFactory';
import {
  buildUniqueBiography,
  pickUniqueAlias,
  pickUniqueFinisher,
} from '../data/wrestlerIdentities';
import {
  FREE_AGENT_POOL,
  INITIAL_RETIRED_LEGENDS,
  STARTER_ROSTER,
} from '../data/wrestlers';
import { syncBioCurrentAge } from '../utils/ageConsistency';
import { createPresetPlayerGm, resolveGmPortraitUrl, resolveRivalGm } from '../data/gms';
import {
  calculateMarketValue,
  calculateVisaCost,
  createDefaultMarketMemory,
  processWeeklyContractsAndSatisfaction,
  pruneMarketMemory,
} from './negotiations';
import {
  resolvePromotionBusinessPersonality,
  seedInitialRivalStories,
  simulateRivalEcosystemWeek,
} from './rivalAI';
import { generateWeeklyIncomingOffers } from './incomingOffers';
import { applyTagMatchProgression } from './tagTeamSystem';
import {
  SEASON_LENGTH_WEEKS,
  appendCareerMilestone,
  buildSeasonEndSnapshot,
  ensureWrestlerCareerData,
  inductToHallOfFameIfEligible,
  recordCompanyTransferStint,
  recordWrestlerMatchCareer,
  updateUniverseRecords,
} from './careerHistory';
import {
  evaluateFactionMatchImpact,
  processFactionsWeeklyEvolution,
  seedInitialFactionsForPromotion,
  syncRosterFactions,
} from './factionsSystem';
import {
  applyOrganicDramaEventChoice,
  buildOrganicDramaEventTemplates,
  processOrganicRosterDramaWeekly,
} from './organicDrama';
import {
  DEFAULT_FACILITIES,
  getFacilitiesWeeklyUpkeep,
  progressAcademyWeek,
  progressScoutingMissionsWeek,
  seedInitialAcademyProspects,
} from './scoutingSystem';
import {
  adjustGmLeagueRelation,
  adjustGmWrestlerRelation,
  buildInitialGmLeagueRelations,
  buildInitialGmWrestlerRelations,
  evaluateCompanySwitchEligibility,
  generateWeeklyGmJobOffers,
  getGmGameplayBonuses,
  switchPlayerCompany,
} from './gmSystem';
import {
  BookingSlot,
  CareerState,
  Championship,
  CountryCode,
  CriticReview,
  DynamicEvent,
  Faction,
  Gender,
  MatchHistoryEntry,
  MatchType,
  MatchWrestlerProgress,
  PreContractAgreement,
  PreMatchPreview,
  PromotionFacilities,
  PromoType,
  Rivalry,
  RivalryCategory,
  RivalryStage,
  SegmentOutcome,
  ShowOutcome,
  StorylineType,
  TagTeam,
  UniverseRecords,
  WorldNewsItem,
  Wrestler,
  WrestlerPersonality,
  WrestlingStyle,
} from '../types/game';

export function collectAllWrestlers(state: CareerState): Wrestler[] {
  return [
    ...state.roster,
    ...state.freeAgents,
    ...state.retiredLegends,
    ...state.leagues.flatMap((l) => (l.roster?.length ? l.roster : l.topStars)),
  ];
}

export function getPhotoUsageMap(
  state: CareerState,
  excludeWrestlerId?: string
): Record<string, { id: string; name: string }> {
  const map: Record<string, { id: string; name: string }> = {};
  for (const w of collectAllWrestlers(state)) {
    if (w.portraitUrl && w.id !== excludeWrestlerId && !map[w.portraitUrl]) {
      map[w.portraitUrl] = { id: w.id, name: w.name };
    }
  }
  return map;
}

export function getUsedAvatarSignatures(state: CareerState): Set<string> {
  const sigs = new Set<string>();
  for (const w of collectAllWrestlers(state)) {
    if (w.avatar) sigs.add(avatarSignature(w.avatar));
  }
  return sigs;
}

export type MatchModeGroup = '1v1' | '2v2' | '3way' | '4way';

export function isTagMatchType(mt: MatchType): boolean {
  return (
    mt === 'Combate en Parejas' ||
    mt === 'Tornado en Parejas' ||
    mt === 'Parejas con Mesas y Escaleras' ||
    mt === 'Parejas en Jaula'
  );
}

export function isTripleMatchType(mt: MatchType): boolean {
  return (
    mt === 'Triple Amenaza' ||
    mt === 'Triple Amenaza sin Descalificación' ||
    mt === 'Triple Amenaza con Escaleras' ||
    mt === 'Triple Amenaza de Eliminación' ||
    mt === 'Triple Amenaza en Jaula'
  );
}

export function isFourWayMatchType(mt: MatchType): boolean {
  return (
    mt === 'Fatal 4-Way' ||
    mt === 'Fatal 4-Way sin Descalificación' ||
    mt === 'Fatal 4-Way de Eliminación' ||
    mt === 'Fatal 4-Way con Mesas y Escaleras' ||
    mt === 'Fatal 4-Way en Jaula'
  );
}

export function getMatchModeGroup(mt: MatchType): MatchModeGroup {
  if (isTagMatchType(mt)) return '2v2';
  if (isTripleMatchType(mt)) return '3way';
  if (isFourWayMatchType(mt)) return '4way';
  return '1v1';
}

export function shiftWrestlerMorale(
  w: Wrestler,
  delta: number,
  minVal = 8,
  maxVal = 100
): Wrestler {
  const baseMorale = w.morale ?? w.psychology?.careerSatisfaction ?? 75;
  const nextMorale = clamp(Math.round(baseMorale + delta), minVal, maxVal);
  return {
    ...w,
    morale: nextMorale,
    psychology: {
      ...w.psychology,
      careerSatisfaction: nextMorale,
    },
  };
}

export const MAX_TRAININGS_PER_WRESTLER_PER_WEEK = 1;
export const MAX_RECOVERIES_PER_WRESTLER_PER_WEEK = 1;

export function getWrestlerTrainingCost(w: Wrestler): number {
  const prior = w.careerTrainings ?? 0;
  const peakStat = Math.max(w.skill, w.mic, w.charisma);
  const statTierCost =
    peakStat >= 95
      ? 7000
      : peakStat >= 90
      ? 4500
      : peakStat >= 84
      ? 2500
      : peakStat >= 78
      ? 1000
      : 0;
  const tierExtra = w.tier === 'Estelar' ? 2000 : w.tier === 'Media Cartelera' ? 500 : 0;
  return Math.min(
    52000,
    Math.round((8000 + prior * 2000 + statTierCost + tierExtra) / 500) * 500
  );
}

export interface TrainingEnvironmentContext {
  prestige: number;
  trainingLevel?: number;
  academyLevel?: number;
}

export function getTrainingStatGains(
  w: Wrestler,
  env?: TrainingEnvironmentContext
): {
  skillGain: number;
  micGain: number;
  charismaGain: number;
  momentumGain: number;
  devMultiplier: number;
  nextProgress: { skill: number; mic: number; charisma: number };
} {
  const prevProg = w.trainingProgress ?? { skill: 0, mic: 0, charisma: 0 };
  const devCtx = env
    ? {
        prestige: env.prestige,
        trainingLevel: env.trainingLevel ?? 1,
        academyLevel: env.academyLevel ?? 1,
        age: w.age,
        currentOvr: w.ovr ?? calculateWrestlerOvr(w),
        potential: w.potential ?? 86,
      }
    : undefined;
  const devMultiplier = devCtx ? computeDevelopmentMultiplier(devCtx).multiplier : 1.0;

  const resolveStat = (current: number, prevFrac: number, step: number) => {
    if (current >= 99 || step <= 0) return { gain: 0, nextFrac: 0 };
    const total = prevFrac + step;
    const rawGain = Math.floor(total + 1e-6);
    const nextVal = Math.min(99, current + rawGain);
    const gain = nextVal - current;
    const nextFrac = nextVal >= 99 ? 0 : Number((total - rawGain).toFixed(2));
    return { gain, nextFrac };
  };

  const s = resolveStat(w.skill, prevProg.skill, getBalancedStatTrainingStep(w.skill, 'primary', devCtx));
  const m = resolveStat(w.mic, prevProg.mic, getBalancedStatTrainingStep(w.mic, 'mic', devCtx));
  const c = resolveStat(w.charisma, prevProg.charisma, getBalancedStatTrainingStep(w.charisma, 'primary', devCtx));
  const momentumGain = w.momentum >= 100 ? 0 : w.skill >= 92 || w.momentum >= 88 ? 1 : 2;

  return {
    skillGain: s.gain,
    micGain: m.gain,
    charismaGain: c.gain,
    momentumGain,
    devMultiplier,
    nextProgress: {
      skill: s.nextFrac,
      mic: m.nextFrac,
      charisma: c.nextFrac,
    },
  };
}

export function canTrainWrestlerThisWeek(w: Wrestler, week: number): boolean {
  return (
    w.lastTrainedWeek !== week &&
    w.injuredWeeks === 0 &&
    w.stamina >= 25 &&
    (w.skill < 99 || w.mic < 99 || w.charisma < 99)
  );
}

export function getWrestlerRecoveryCost(w: Wrestler): number {
  const prior = w.careerRecoveries ?? 0;
  return Math.min(
    34000,
    Math.round(
      (6000 +
        prior * 1500 +
        (w.injuredWeeks > 0 ? w.injuredWeeks * 2000 : 0) +
        (w.tier === 'Estelar' ? 1500 : 0)) /
        500
    ) * 500
  );
}

export function canRecoverWrestlerThisWeek(w: Wrestler, week: number): boolean {
  return w.lastRecoveredWeek !== week && (w.stamina < 98 || w.injuredWeeks > 0);
}

export function applyWrestlerTraining(
  state: CareerState,
  wrestlerId: string
): { ok: boolean; nextState: CareerState; cost: number; ovrGain: number; message: string } {
  const target = state.roster.find((w) => w.id === wrestlerId);
  if (!target) {
    return { ok: false, nextState: state, cost: 0, ovrGain: 0, message: 'Luchador no encontrado.' };
  }
  if (target.lastTrainedWeek === state.week) {
    return {
      ok: false,
      nextState: state,
      cost: 0,
      ovrGain: 0,
      message: `${target.name} alcanzó el tope semanal de entrenamiento (${MAX_TRAININGS_PER_WRESTLER_PER_WEEK}/sem.).`,
    };
  }
  if (target.injuredWeeks > 0) {
    return {
      ok: false,
      nextState: state,
      cost: 0,
      ovrGain: 0,
      message: `${target.name} está lesionado y no puede entrenar esta semana.`,
    };
  }
  if (target.stamina < 25) {
    return {
      ok: false,
      nextState: state,
      cost: 0,
      ovrGain: 0,
      message: `${target.name} está demasiado fatigado (${target.stamina}% energía) para entrenar esta semana.`,
    };
  }
  if (target.skill >= 99 && target.mic >= 99 && target.charisma >= 99) {
    return {
      ok: false,
      nextState: state,
      cost: 0,
      ovrGain: 0,
      message: `${target.name} ya alcanzó el tope máximo (99) en Lucha, Mic y Carisma.`,
    };
  }
  const cost = getWrestlerTrainingCost(target);
  if (state.budget < cost) {
    return {
      ok: false,
      nextState: state,
      cost,
      ovrGain: 0,
      message: `Fondos insuficientes ($${cost.toLocaleString('es-ES')} requeridos).`,
    };
  }
  const gains = getTrainingStatGains(target, {
    prestige: state.prestige,
    trainingLevel: state.trainingLevel,
    academyLevel: state.facilities?.academyLevel ?? 1,
  });
  const nextSkill = Math.min(99, target.skill + gains.skillGain);
  const nextMic = Math.min(99, target.mic + gains.micGain);
  const nextCharisma = Math.min(99, target.charisma + gains.charismaGain);
  const nextMomentum = Math.min(100, target.momentum + gains.momentumGain);
  const nextOvr = calculateWrestlerOvr({
    skill: nextSkill,
    mic: nextMic,
    popularity: target.popularity,
    momentum: nextMomentum,
  });
  const ovrGain = nextOvr - target.ovr;

  const nextState: CareerState = {
    ...state,
    budget: state.budget - cost,
    roster: state.roster.map((w) =>
      w.id === wrestlerId
        ? {
            ...w,
            initialOvr: w.initialOvr ?? w.ovr,
            prevOvr: w.ovr,
            initialMomentum: w.initialMomentum ?? w.momentum,
            prevMomentum: w.momentum,
            skill: nextSkill,
            mic: nextMic,
            charisma: nextCharisma,
            momentum: nextMomentum,
            ovr: nextOvr,
            stamina: Math.max(15, w.stamina - 6),
            lastTrainedWeek: state.week,
            careerTrainings: (w.careerTrainings ?? 0) + 1,
            trainingProgress: gains.nextProgress,
          }
        : w
    ),
  };

  const statSumGain = gains.skillGain + gains.micGain + gains.charismaGain;
  const paceNote = `ritmo ×${gains.devMultiplier.toFixed(2)}`;
  const gainDetail =
    statSumGain > 0
      ? `+${gains.skillGain} Lucha, +${gains.micGain} Mic, +${gains.charismaGain} Carisma, +${gains.momentumGain} Momentum${ovrGain > 0 ? `, +${ovrGain} Global OVR` : ''} (${paceNote})`
      : `Progreso acumulado hacia +1 (+${gains.momentumGain} Momentum · ${paceNote})`;

  return {
    ok: true,
    nextState,
    cost,
    ovrGain,
    message: `Entrenamiento completado (-$${cost.toLocaleString('es-ES')}): ${gainDetail}.`,
  };
}

export function applyWrestlerRecovery(
  state: CareerState,
  wrestlerId: string
): { ok: boolean; nextState: CareerState; cost: number; message: string } {
  const target = state.roster.find((w) => w.id === wrestlerId);
  if (!target) {
    return { ok: false, nextState: state, cost: 0, message: 'Luchador no encontrado.' };
  }
  if (target.lastRecoveredWeek === state.week) {
    return {
      ok: false,
      nextState: state,
      cost: 0,
      message: `${target.name} alcanzó el tope semanal de terapia (${MAX_RECOVERIES_PER_WRESTLER_PER_WEEK}/sem.).`,
    };
  }
  if (target.stamina >= 98 && target.injuredWeeks === 0) {
    return {
      ok: false,
      nextState: state,
      cost: 0,
      message: `${target.name} ya está al máximo de energía y sin lesiones.`,
    };
  }
  const cost = getWrestlerRecoveryCost(target);
  if (state.budget < cost) {
    return {
      ok: false,
      nextState: state,
      cost,
      message: `Fondos insuficientes ($${cost.toLocaleString('es-ES')} requeridos).`,
    };
  }

  const medLevel = state.facilities?.medicalLevel ?? 1;
  // Diminishing returns as stamina/morale approach 99-100
  const baseCapGain =
    target.stamina >= 92
      ? Math.max(2, Math.round((100 - target.stamina) * 0.5))
      : target.stamina >= 78
      ? 16
      : 28;
  const staminaCapGain = baseCapGain + (medLevel - 1) * 5;
  const nextStamina = Math.min(100, target.stamina + staminaCapGain);
  const actualStaminaGain = nextStamina - target.stamina;
  const moraleGain = target.morale >= 92 ? 1 : target.morale >= 82 ? 3 : 5;
  const injuryHealSteps = medLevel >= 3 ? 2 : 1;

  const nextState: CareerState = {
    ...state,
    budget: state.budget - cost,
    roster: state.roster.map((w) => {
      if (w.id !== wrestlerId) return w;
      const rested = shiftWrestlerMorale(
        {
          ...w,
          stamina: nextStamina,
          injuredWeeks: Math.max(0, w.injuredWeeks - injuryHealSteps),
          lastRecoveredWeek: state.week,
          careerRecoveries: (w.careerRecoveries ?? 0) + 1,
        },
        moraleGain
      );
      return rested;
    }),
  };

  return {
    ok: true,
    nextState,
    cost,
    message: `Terapia física aplicada a ${target.name} (-$${cost.toLocaleString('es-ES')}, +${actualStaminaGain}% Energía, +${moraleGain} Moral).`,
  };
}

export function syncRosterTagTeams(
  roster: Wrestler[],
  tagTeams: TagTeam[],
  promotionId = 'player'
): { roster: Wrestler[]; tagTeams: TagTeam[] } {
  const rosterById = new Map(roster.map((w) => [w.id, w]));
  const claimedWrestlers = new Set<string>();
  const keptTeamsReversed: TagTeam[] = [];

  for (let i = tagTeams.length - 1; i >= 0; i--) {
    const t = tagTeams[i];
    if (t.active === false) continue;
    const mA = rosterById.get(t.memberIds[0]);
    const mB = rosterById.get(t.memberIds[1]);
    if (!mA || !mB || mA.id === mB.id || mA.gender !== mB.gender) continue;
    if (claimedWrestlers.has(mA.id) || claimedWrestlers.has(mB.id)) continue;
    claimedWrestlers.add(mA.id);
    claimedWrestlers.add(mB.id);
    keptTeamsReversed.push({
      ...t,
      promotionId: t.promotionId ?? promotionId,
      active: true,
    });
  }

  const validTeams = keptTeamsReversed.reverse();
  const memberToTeamId = new Map<string, string>();
  for (const t of validTeams) {
    memberToTeamId.set(t.memberIds[0], t.id);
    memberToTeamId.set(t.memberIds[1], t.id);
  }

  const syncedRoster = roster.map((w) => {
    const expectedTeamId = memberToTeamId.get(w.id) ?? null;
    return w.tagTeamId === expectedTeamId ? w : { ...w, tagTeamId: expectedTeamId };
  });

  return { roster: syncedRoster, tagTeams: validTeams };
}

const STIPULATION_COSTS: Record<MatchType, number> = {
  'Normal 1v1': 0,
  'Combate en Parejas': 3200,
  'Tornado en Parejas': 5200,
  'Parejas con Mesas y Escaleras': 16500,
  'Parejas en Jaula': 13500,
  'Triple Amenaza': 4500,
  'Triple Amenaza sin Descalificación': 6800,
  'Triple Amenaza con Escaleras': 14500,
  'Triple Amenaza de Eliminación': 6200,
  'Triple Amenaza en Jaula': 13200,
  'Fatal 4-Way': 6500,
  'Fatal 4-Way sin Descalificación': 8800,
  'Fatal 4-Way de Eliminación': 8200,
  'Fatal 4-Way con Mesas y Escaleras': 18500,
  'Fatal 4-Way en Jaula': 15800,
  'Sin Descalificación': 5500,
  'Lucha de Rendición': 3800,
  'Lucha Relámpago (10 Min)': 2800,
  'Iron Man (30 Min)': 8500,
  'Último Hombre en Pie': 9500,
  'Jaula de Acero': 12500,
  'Mesas y Escaleras': 16000,
  'Lucha de Apuestas': 10500,
  'I Quit (Me Rindo)': 7800,
  '2 de 3 Caídas': 4200,
  'Lucha de Leñadores': 6200,
  'Lucha de Ambulancia': 11500,
};

const STIPULATION_BONUS: Record<MatchType, number> = {
  'Normal 1v1': 0,
  'Combate en Parejas': 0.2,
  'Tornado en Parejas': 0.34,
  'Parejas con Mesas y Escaleras': 0.52,
  'Parejas en Jaula': 0.45,
  'Triple Amenaza': 0.24,
  'Triple Amenaza sin Descalificación': 0.34,
  'Triple Amenaza con Escaleras': 0.52,
  'Triple Amenaza de Eliminación': 0.32,
  'Triple Amenaza en Jaula': 0.44,
  'Fatal 4-Way': 0.32,
  'Fatal 4-Way sin Descalificación': 0.4,
  'Fatal 4-Way de Eliminación': 0.38,
  'Fatal 4-Way con Mesas y Escaleras': 0.56,
  'Fatal 4-Way en Jaula': 0.48,
  'Sin Descalificación': 0.26,
  'Lucha de Rendición': 0.25,
  'Lucha Relámpago (10 Min)': 0.22,
  'Iron Man (30 Min)': 0.44,
  'Último Hombre en Pie': 0.4,
  'Jaula de Acero': 0.42,
  'Mesas y Escaleras': 0.5,
  'Lucha de Apuestas': 0.48,
  'I Quit (Me Rindo)': 0.38,
  '2 de 3 Caídas': 0.28,
  'Lucha de Leñadores': 0.25,
  'Lucha de Ambulancia': 0.42,
};

const STIPULATION_STAMINA_DRAIN: Record<MatchType, number> = {
  'Normal 1v1': 16,
  'Combate en Parejas': 15,
  'Tornado en Parejas': 21,
  'Parejas con Mesas y Escaleras': 30,
  'Parejas en Jaula': 26,
  'Triple Amenaza': 20,
  'Triple Amenaza sin Descalificación': 25,
  'Triple Amenaza con Escaleras': 31,
  'Triple Amenaza de Eliminación': 24,
  'Triple Amenaza en Jaula': 28,
  'Fatal 4-Way': 23,
  'Fatal 4-Way sin Descalificación': 27,
  'Fatal 4-Way de Eliminación': 26,
  'Fatal 4-Way con Mesas y Escaleras': 33,
  'Fatal 4-Way en Jaula': 30,
  'Sin Descalificación': 24,
  'Lucha de Rendición': 19,
  'Lucha Relámpago (10 Min)': 11,
  'Iron Man (30 Min)': 30,
  'Último Hombre en Pie': 29,
  'Jaula de Acero': 28,
  'Mesas y Escaleras': 32,
  'Lucha de Apuestas': 22,
  'I Quit (Me Rindo)': 27,
  '2 de 3 Caídas': 24,
  'Lucha de Leñadores': 20,
  'Lucha de Ambulancia': 30,
};

export const STORYLINE_LABELS: Record<StorylineType, string> = {
  auto: 'Automática (Según contexto)',
  respeto: 'Respeto entre Guerreros',
  venganza: 'Venganza Personal',
  oro: 'Cacería por el Oro',
  choque: 'Choque de Estilos Opuestos',
  apuesta: 'Orgullo y Máscara en Juego',
};

export const SEGMENT_TYPES: {
  type: PromoType;
  needsTwo: boolean;
  hint: string;
}[] = [
  {
    type: 'Cara a Cara (Rivalidad)',
    needsTwo: true,
    hint: 'Enciende o sube el calor (+20%) de una rivalidad en el micrófono.',
  },
  {
    type: 'Ataque Sorpresa (Rivalidad)',
    needsTwo: true,
    hint: 'Impacto dramático (+28% calor de rivalidad), desgasta un poco al rival.',
  },
  {
    type: 'Promocionar Luchador',
    needsTwo: false,
    hint: 'Video y entrevista estelar: +4 Popularidad, +10 Momentum y +5 Moral.',
  },
  {
    type: 'Segmento Cómico',
    needsTwo: false,
    hint: 'Divierte a la arena y eleva +4 la Moral de todo tu vestidor.',
  },
  {
    type: 'Cambio de Rol (Turn)',
    needsTwo: false,
    hint: 'Giro sorpresa en vivo: cambia Face/Heel sin costo y gana +6 Momentum.',
  },
  {
    type: 'Recaudar Fondos / Firmas VIP',
    needsTwo: false,
    hint: 'Ingreso moderado (+$6,000 a +$11,000). Abusar (>1/show o semanas seguidas) fatiga al público.',
  },
  {
    type: 'Activación de Marca',
    needsTwo: false,
    hint: 'Segmento patrocinado en ringside (+$9,500 a +$32,000 según marca y carisma).',
  },
];

export function segmentNeedsTwoWrestlers(promoType: PromoType): boolean {
  return SEGMENT_TYPES.find((s) => s.type === promoType)?.needsTwo ?? false;
}

export function getStipulationCost(matchType: MatchType): number {
  return STIPULATION_COSTS[matchType] ?? 0;
}

export function getPairKey(idA: string, idB: string): string {
  return idA < idB ? `${idA}|${idB}` : `${idB}|${idA}`;
}

export function createExtraBookingSlot(
  slotIndex: number,
  category: 'combate' | 'segmento' = 'segmento'
): BookingSlot {
  return {
    slotIndex,
    slotLabel: category === 'combate' ? `Combate Extra ${slotIndex + 1}` : `Segmento Extra`,
    category,
    matchType: 'Normal 1v1',
    promoType: 'Promocionar Luchador',
    sponsorId: SPONSOR_BRANDS[0].id,
    storyline: 'auto',
    wrestlerAId: null,
    wrestlerBId: null,
    wrestlerCId: null,
    wrestlerDId: null,
    championshipId: null,
    isContenderMatch: false,
    contenderTitleId: null,
    finishPreference: 'auto',
  };
}

export function createEmptyBookingSlots(isPPV: boolean): BookingSlot[] {
  const layout: { label: string; category: 'combate' | 'segmento'; promoType?: PromoType }[] = isPPV
    ? [
        { label: 'Combate Inaugural (PPV)', category: 'combate' },
        { label: 'Segmento de Apertura', category: 'segmento', promoType: 'Promocionar Luchador' },
        { label: 'Duelo Especial', category: 'combate' },
        { label: 'Activación / Segmento VIP', category: 'segmento', promoType: 'Activación de Marca' },
        { label: 'Combate Co-Estelar', category: 'combate' },
        { label: 'Semifinal Titular', category: 'combate' },
        { label: 'Cara a Cara Pre-Estelar', category: 'segmento', promoType: 'Cara a Cara (Rivalidad)' },
        { label: 'Evento Estelar del PPV', category: 'combate' },
      ]
    : [
        { label: 'Combate Inicial', category: 'combate' },
        { label: 'Segmento Especial', category: 'segmento', promoType: 'Promocionar Luchador' },
        { label: 'Segundo Combate', category: 'combate' },
        { label: 'Segmento de Vestidores', category: 'segmento', promoType: 'Segmento Cómico' },
        { label: 'Combate Co-Estelar', category: 'combate' },
        { label: 'Evento Estelar', category: 'combate' },
      ];

  return layout.map((item, idx) => ({
    slotIndex: idx,
    slotLabel: item.label,
    category: item.category,
    matchType: 'Normal 1v1',
    promoType: item.promoType ?? 'Cara a Cara (Rivalidad)',
    sponsorId: SPONSOR_BRANDS[0].id,
    storyline: 'auto',
    wrestlerAId: null,
    wrestlerBId: null,
    wrestlerCId: null,
    wrestlerDId: null,
    championshipId: null,
    isContenderMatch: false,
    contenderTitleId: null,
    finishPreference: 'auto',
  }));
}

export function deriveRivalryStage(r: Rivalry): RivalryStage {
  if (r.isHistoric || r.stage === 'historica') return 'historica';
  if (r.heat >= 85 && r.weeksActive >= 4) return 'climax';
  if (r.heat >= 65) return 'critica';
  if (r.heat >= 40) return 'escalada';
  return 'chispa';
}

export function isWrestlerEligibleForChampionship(
  w: Wrestler,
  champ: Championship
): boolean {
  if (champ.division === 'Femenina') return w.gender === 'F';
  if (champ.division === 'Masculina' || champ.division === 'Crucero') return w.gender === 'M';
  return true;
}

export function isChampionshipBookableForParticipants(
  champ: Championship,
  participants: Wrestler[],
  isTagMatch: boolean,
  rosterLookup?: Wrestler[]
): { valid: boolean; reason?: string } {
  if (champ.division === 'Parejas' && !isTagMatch) {
    return { valid: false, reason: 'Requiere Combate en Parejas' };
  }

  for (const p of participants) {
    if (!isWrestlerEligibleForChampionship(p, champ)) {
      if (champ.division === 'Masculina' || champ.division === 'Crucero') {
        return { valid: false, reason: `Solo luchadores de la división masculina (${p.name} no es elegible)` };
      }
      if (champ.division === 'Femenina') {
        return { valid: false, reason: `Solo luchadoras de la división femenina (${p.name} no es elegible)` };
      }
      return { valid: false, reason: `${p.name} no es elegible para ${champ.name}` };
    }
  }

  if (champ.holderId) {
    const holderPresent = participants.some((p) => p.id === champ.holderId);
    if (!holderPresent) {
      const holderName =
        rosterLookup?.find((w) => w.id === champ.holderId)?.name ?? 'el campeón actual';
      return {
        valid: false,
        reason: `Requiere a ${holderName} en la lucha`,
      };
    }
    if (champ.division === 'Parejas' && champ.holderPartnerId) {
      const partnerPresent = participants.some((p) => p.id === champ.holderPartnerId);
      if (!partnerPresent) {
        const partnerName =
          rosterLookup?.find((w) => w.id === champ.holderPartnerId)?.name ?? 'su compañero campeón';
        return {
          valid: false,
          reason: `Requiere a ambos campeones en pareja (${partnerName} ausente)`,
        };
      }
      if (participants.length === 4) {
        const [pA, pB, pC, pD] = participants;
        const side1HasBoth =
          (pA.id === champ.holderId && pC.id === champ.holderPartnerId) ||
          (pC.id === champ.holderId && pA.id === champ.holderPartnerId);
        const side2HasBoth =
          (pB.id === champ.holderId && pD.id === champ.holderPartnerId) ||
          (pD.id === champ.holderId && pB.id === champ.holderPartnerId);
        if (!side1HasBoth && !side2HasBoth) {
          return {
            valid: false,
            reason: 'Los campeones de parejas deben hacer equipo en el mismo bando',
          };
        }
      }
    }
  }

  return { valid: true };
}

export function buildPreMatchPreview(input: {
  state: CareerState;
  slot: BookingSlot;
  participants: Wrestler[];
  isMainEvent: boolean;
}): PreMatchPreview {
  const { state, slot, participants, isMainEvent } = input;
  const isPPV = getActiveShowEventContext(state).isPPV;
  const wA = participants[0];
  const wB = participants[1];

  if (!wA) {
    return {
      crowdInterest: 30,
      interestLabel: 'Pendiente de Definir',
      storytellingComment: 'Asigna participantes para calcular el atractivo narrativo y la respuesta esperada de la arena.',
      estimatedStars: 2.0,
    };
  }

  if (slot.category === 'segmento') {
    const avgMic = participants.reduce((s, p) => s + p.mic, 0) / participants.length;
    const avgPop = participants.reduce((s, p) => s + p.popularity, 0) / participants.length;
    const avgChar = participants.reduce((s, p) => s + p.charisma, 0) / participants.length;
    const rivalry = wA && wB ? findRivalryBetween(state.rivalries, wA.id, wB.id) : undefined;
    const diffAlign = wA && wB && wA.alignment !== wB.alignment;

    let interest = 36 + avgPop * 0.34 + avgMic * 0.2 + avgChar * 0.14;
    if (diffAlign) interest += 9;
    if (rivalry) interest += Math.min(18, Math.round(rivalry.heat * 0.2));
    if (isPPV) interest += 5;
    if (slot.promoType === 'Recaudar Fondos / Firmas VIP') interest -= 12;
    if (slot.promoType === 'Cambio de Rol (Turn)') interest += 8;

    const crowdInterest = clamp(Math.round(interest), 25, 98);
    const interestLabel =
      crowdInterest >= 84
        ? 'Arena en Ebullición'
        : crowdInterest >= 70
        ? 'Alto Interés'
        : crowdInterest >= 55
        ? 'Expectación Sólida'
        : crowdInterest >= 42
        ? 'Interés Moderado'
        : 'Segmento Frío';

    const estimatedStars = Number(
      clamp(1.6 + (avgMic / 100) * 1.3 + (avgChar / 100) * 0.8 + (diffAlign ? 0.35 : 0), 1.5, 4.7).toFixed(1)
    );

    let storytellingComment = `${wA.name} toma el micrófono para construir impulso semanal ante la afición.`;
    if (wB && (slot.promoType === 'Cara a Cara (Rivalidad)' || slot.promoType === 'Ataque Sorpresa (Rivalidad)')) {
      storytellingComment = rivalry
        ? `Con ${rivalry.heat}% de calor acumulado, este segmento entre ${wA.name} y ${wB.name} promete encender aún más el feudo rumbo al evento estelar.`
        : `${wA.name} y ${wB.name} miden carácter frente a frente; la tensión verbal puede detonar una nueva rivalidad.`;
    } else if (slot.promoType === 'Cambio de Rol (Turn)') {
      storytellingComment = `Giro dramático en vivo: ${wA.name} apunta a sacudir el vestidor cambiando su postura ante la audiencia.`;
    } else if (slot.promoType === 'Activación de Marca') {
      storytellingComment = `Segmento comercial patrocinado con ${wA.name} para inyectar ingresos frescos sin desgaste físico.`;
    }

    return {
      crowdInterest,
      interestLabel,
      storytellingComment,
      estimatedStars,
    };
  }

  const avgSkill = participants.reduce((s, p) => s + p.skill, 0) / participants.length;
  const avgPop = participants.reduce((s, p) => s + p.popularity, 0) / participants.length;
  const avgMom = participants.reduce((s, p) => s + p.momentum, 0) / participants.length;
  const alignments = new Set(participants.map((p) => p.alignment));
  const rivalry = wA && wB ? findRivalryBetween(state.rivalries, wA.id, wB.id) : undefined;
  const compat = wA && wB ? areWrestlersCompatible(wA, wB) : null;
  const encounters = wA && wB ? state.pairEncounters[getPairKey(wA.id, wB.id)] ?? 0 : 0;
  const belt = slot.championshipId
    ? state.championships.find((c) => c.id === slot.championshipId)
    : undefined;
  const contenderBelt =
    !belt && slot.isContenderMatch && slot.contenderTitleId
      ? state.championships.find((c) => c.id === slot.contenderTitleId)
      : undefined;

  let interest = avgPop * 0.42 + avgSkill * 0.24 + avgMom * 0.16;
  if (alignments.size > 1) interest += 8;
  else interest -= 4;
  if (compat?.compatible) interest += 6;
  if (rivalry) interest += Math.round(rivalry.heat * 0.22) + (rivalry.weeksActive >= 4 ? 4 : 0);
  if (belt) interest += Math.round(10 + (belt.prestige ?? 65) * 0.08);
  else if (contenderBelt) interest += 7;
  if (isMainEvent) interest += 6;
  if (isPPV) interest += 6;
  if (
    slot.matchType === 'Jaula de Acero' ||
    slot.matchType === 'Mesas y Escaleras' ||
    slot.matchType === 'Lucha de Apuestas' ||
    slot.matchType === 'Lucha de Ambulancia'
  ) {
    interest += 8;
  } else if (
    slot.matchType === 'Iron Man (30 Min)' ||
    slot.matchType === 'Último Hombre en Pie' ||
    slot.matchType === 'I Quit (Me Rindo)'
  ) {
    interest += 7;
  } else if (
    isFourWayMatchType(slot.matchType) ||
    isTripleMatchType(slot.matchType) ||
    slot.matchType === 'Sin Descalificación' ||
    slot.matchType === 'Tornado en Parejas' ||
    slot.matchType === 'Parejas con Mesas y Escaleras' ||
    slot.matchType === 'Parejas en Jaula' ||
    slot.matchType === 'Lucha de Rendición' ||
    slot.matchType === 'Lucha Relámpago (10 Min)' ||
    slot.matchType === '2 de 3 Caídas' ||
    slot.matchType === 'Lucha de Leñadores'
  ) {
    interest += 5;
  }
  if (participants.some((p) => p.stamina < 45)) {
    interest -= 9;
  }

  const factionImpact = evaluateFactionMatchImpact(participants, state.factions ?? [], slot);
  if (factionImpact.starMod > 0) interest += Math.round(factionImpact.starMod * 18);
  else if (factionImpact.starMod < 0) interest -= 4;

  const crowdInterest = clamp(Math.round(interest), 28, 99);
  const interestLabel =
    crowdInterest >= 85
      ? 'Arena en Ebullición'
      : crowdInterest >= 72
      ? 'Alto Interés'
      : crowdInterest >= 58
      ? 'Expectación Sólida'
      : crowdInterest >= 44
      ? 'Interés Moderado'
      : 'Público Frío';

  let est = 0.88 + (avgSkill / 100) * 1.66 + (avgPop / 100) * 0.84;
  if (alignments.size > 1) est += 0.3;
  if (compat?.compatible) est += compat.bonus * 0.7;
  if (rivalry) est += (rivalry.heat / 100) * 0.55;
  if (belt) est += belt.prestigeBonus * (isPPV ? 1 : 0.7);
  if (contenderBelt) est += 0.18;
  est += STIPULATION_BONUS[slot.matchType] ?? 0;
  est += factionImpact.starMod;
  if (isMainEvent) est += 0.15;
  const estimatedStars = Number(clamp(est, 1.4, 5.0).toFixed(1));

  // Build rich storytelling comment
  const parts: string[] = [];
  if (belt) {
    parts.push(
      belt.holderId
        ? `${belt.name} en juego con el campeón defendiendo su reinado (${belt.defenses} def.).`
        : `${belt.name} vacante en disputa para coronar a un nuevo monarca.`
    );
  } else if (contenderBelt) {
    parts.push(`El ganador asegurará oportunidad oficial como Retador #1 al ${contenderBelt.name}.`);
  }

  if (factionImpact.factionNote) {
    parts.push(factionImpact.factionNote + '.');
  }

  if (rivalry && wB) {
    parts.push(
      rivalry.heat >= 75
        ? `Rivalidad al rojo vivo (${rivalry.heat}% calor, ${rivalry.weeksActive} sem.): la grada exige ajuste de cuentas definitivo entre ${wA.name} y ${wB.name}.`
        : `Feudo en crecimiento (${rivalry.heat}% calor): cada intercambio eleva la tensión narrativa.`
    );
  } else if (wB && slot.storyline !== 'auto') {
    if (slot.storyline === 'venganza') {
      parts.push(`Tras cuentas pendientes previas, ${wA.name} y ${wB.name} buscan revancha directa.`);
    } else if (slot.storyline === 'respeto') {
      parts.push(`Duelo de honor y respeto deportivo donde ambos buscarán demostrar supremacía limpia.`);
    } else if (slot.storyline === 'apuesta') {
      parts.push(`Orgullo y prestigio sobre la lona en un choque de alto riesgo dramático.`);
    } else if (slot.storyline === 'choque') {
      parts.push(`Contraste marcado de estilos (${wA.style} vs. ${wB.style}) con gran atractivo táctico.`);
    } else if (slot.storyline === 'oro' && !belt) {
      parts.push(`Duelo clave para escalar posiciones en el ranking titular de la división.`);
    }
  } else if (wB) {
    if (compat?.reason) {
      parts.push(`${compat.reason} (${wA.style} frente a ${wB.style}).`);
    } else if (encounters === 1 && compat?.compatible) {
      parts.push(`Segundo choque entre ambos: si cumplen en el ring puede encenderse una rivalidad oficial.`);
    } else if (alignments.size > 1) {
      parts.push(`Clásica dinámica técnico contra rudo que facilita la conexión con la arena.`);
    } else {
      parts.push(`Choque competitivo entre dos talentos del mismo bando buscando destacar en la cartelera.`);
    }
  }

  if (participants.some((p) => p.stamina < 45)) {
    parts.push('Advertencia: hay desgaste físico previo en al menos un participante.');
  }

  return {
    crowdInterest,
    interestLabel,
    storytellingComment: parts.join(' '),
    estimatedStars,
  };
}

export function retireVacantChampionship(
  state: CareerState,
  championshipId: string
): { ok: boolean; nextState: CareerState; refund: number; message: string } {
  if (state.championships.length <= 1) {
    return {
      ok: false,
      nextState: state,
      refund: 0,
      message: 'Tu empresa necesita conservar al menos un campeonato activo.',
    };
  }
  const target = state.championships.find((c) => c.id === championshipId);
  if (!target) {
    return { ok: false, nextState: state, refund: 0, message: 'Campeonato no encontrado.' };
  }
  if (target.holderId) {
    return {
      ok: false,
      nextState: state,
      refund: 0,
      message: `Debes dejar vacante el ${target.name} antes de retirarlo oficialmente.`,
    };
  }
  const baseCost = target.creationCost ?? (target.tier === 'principal' ? 85000 : 55000);
  const refund = Math.round((baseCost * 0.45) / 500) * 500;
  return {
    ok: true,
    refund,
    message: `${target.name} fue retirado del linaje oficial. Recuperaste $${refund.toLocaleString('es-ES')} de inversión.`,
    nextState: {
      ...state,
      budget: state.budget + refund,
      championships: state.championships.filter((c) => c.id !== championshipId),
      booking: state.booking.map((slot) => ({
        ...slot,
        championshipId: slot.championshipId === championshipId ? null : slot.championshipId,
        contenderTitleId: slot.contenderTitleId === championshipId ? null : slot.contenderTitleId,
      })),
    },
  };
}

export function unlockWomensDivision(
  state: CareerState
): { ok: boolean; nextState: CareerState; message: string } {
  if (state.womensDivisionUnlocked !== false) {
    return { ok: false, nextState: state, message: 'La división femenil ya está activa.' };
  }
  if (state.prestige < WOMENS_DIVISION_MIN_PRESTIGE) {
    return {
      ok: false,
      nextState: state,
      message: `Requiere al menos ${WOMENS_DIVISION_MIN_PRESTIGE} de prestigio para inaugurar la división femenil (actual: ${state.prestige}).`,
    };
  }
  if (state.budget < WOMENS_DIVISION_UNLOCK_COST) {
    return {
      ok: false,
      nextState: state,
      message: `Fondos insuficientes: necesitas $${WOMENS_DIVISION_UNLOCK_COST.toLocaleString('es-ES')} para activar la división femenil.`,
    };
  }

  const hasWomenBelt = state.championships.some((c) => c.division === 'Femenina');
  const inauguralBelt = !hasWomenBelt
    ? createChampionshipRecord({
        id: `champ_women_${state.week}`,
        leagueId: 'player',
        name: `Campeonato Femenil ${state.brand.shortCode}`,
        tier: 'principal',
        division: 'Femenina',
        prestige: Math.max(55, state.prestige + 10),
        prestigeBonus: 0.45,
        creationCost: WOMENS_DIVISION_UNLOCK_COST,
        holderId: null,
        wonWeek: state.week,
        defenses: 0,
      })
    : null;

  return {
    ok: true,
    message: `¡División Femenil inaugurada! Ya puedes contratar luchadoras y disputar el ${inauguralBelt?.name ?? 'oro femenil'}.`,
    nextState: {
      ...state,
      budget: state.budget - WOMENS_DIVISION_UNLOCK_COST,
      prestige: Math.min(100, state.prestige + 4),
      womensDivisionUnlocked: true,
      championships: inauguralBelt ? [...state.championships, inauguralBelt] : state.championships,
    },
  };
}

export function buildAutoBookedSlots(state: CareerState): BookingSlot[] {
  const eventCtx = getActiveShowEventContext(state);
  const healthy = [...state.roster]
    .filter((w) => w.injuredWeeks === 0)
    .sort(
      (a, b) =>
        b.stamina * 0.4 + b.popularity * 0.6 - (a.stamina * 0.4 + a.popularity * 0.6)
    );

  const slots = createEmptyBookingSlots(eventCtx.isPPV);
  if (healthy.length < 2) return slots;

  const usedInMatch = new Set<string>();
  const usedInPromo = new Set<string>();
  const topChampionship =
    state.championships.find((c) => c.tier === 'principal' && c.division === 'Masculina') ??
    state.championships[0];
  const womenChampionship = state.championships.find((c) => c.division === 'Femenina');
  const secondaryChampionship = state.championships.find(
    (c) =>
      c.id !== topChampionship?.id &&
      c.id !== womenChampionship?.id &&
      (c.division === 'Masculina' || c.division === 'Crucero')
  );

  const worldChamp = topChampionship?.holderId
    ? healthy.find((w) => w.id === topChampionship.holderId)
    : undefined;
  const womenChamp = womenChampionship?.holderId
    ? healthy.find((w) => w.id === womenChampionship.holderId)
    : undefined;
  const midChamp = secondaryChampionship?.holderId
    ? healthy.find((w) => w.id === secondaryChampionship.holderId)
    : undefined;

  const pickCompatibleOpponent = (
    anchor: Wrestler,
    pool: Wrestler[],
    champ?: Championship
  ): Wrestler | undefined => {
    const sameGenderPool = pool.filter(
      (w) =>
        w.id !== anchor.id &&
        w.gender === anchor.gender &&
        (!champ || isWrestlerEligibleForChampionship(w, champ))
    );
    if (sameGenderPool.length === 0) return undefined;
    const isRecentRematch = (opp: Wrestler) => {
      const weeks = state.recentPairWeeks?.[getPairKey(anchor.id, opp.id)] ?? [];
      return weeks.some((wk) => state.week - wk <= 2);
    };
    const freshOpp =
      sameGenderPool.find((w) => w.alignment !== anchor.alignment && !isRecentRematch(w)) ??
      sameGenderPool.find((w) => !isRecentRematch(w));
    return (
      freshOpp ??
      sameGenderPool.find((w) => w.alignment !== anchor.alignment) ??
      sameGenderPool[0]
    );
  };

  // Book Main Event first
  const mainSlot = slots[slots.length - 1];
  const activeRiv = state.rivalries.find((r) => {
    if (r.resolved) return false;
    const rA = healthy.find((w) => w.id === r.wrestlerAId);
    const rB = healthy.find((w) => w.id === r.wrestlerBId);
    return Boolean(rA && rB && rA.gender === rB.gender);
  });

  if (activeRiv) {
    const rA = healthy.find((w) => w.id === activeRiv.wrestlerAId)!;
    const rB = healthy.find((w) => w.id === activeRiv.wrestlerBId)!;
    mainSlot.category = 'combate';
    mainSlot.wrestlerAId = rA.id;
    mainSlot.wrestlerBId = rB.id;
    mainSlot.storyline = 'venganza';
    usedInMatch.add(rA.id);
    usedInMatch.add(rB.id);
    if (
      topChampionship &&
      worldChamp &&
      (worldChamp.id === rA.id || worldChamp.id === rB.id) &&
      isWrestlerEligibleForChampionship(rA, topChampionship) &&
      isWrestlerEligibleForChampionship(rB, topChampionship)
    ) {
      mainSlot.championshipId = topChampionship.id;
    }
    if (state.week % 4 === 0 && activeRiv.heat >= 60) {
      mainSlot.matchType =
        state.brand.focus === 'caos' ? 'Jaula de Acero' : 'Mesas y Escaleras';
    }
  } else if (worldChamp && topChampionship && isWrestlerEligibleForChampionship(worldChamp, topChampionship)) {
    const challenger = pickCompatibleOpponent(worldChamp, healthy, topChampionship);
    if (challenger) {
      mainSlot.category = 'combate';
      mainSlot.wrestlerAId = worldChamp.id;
      mainSlot.wrestlerBId = challenger.id;
      mainSlot.championshipId = topChampionship.id;
      mainSlot.storyline = 'oro';
      usedInMatch.add(worldChamp.id);
      usedInMatch.add(challenger.id);
    }
  }

  // Book a Women's showcase bout on Co-Main or Undercard if Women's roster has >= 2 healthy wrestlers
  const coMainIdx = Math.max(0, slots.length - 2);
  let womenBooked = false;

  // Fill remaining slots (combates and extra segmentos)
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    if (slot.wrestlerAId) continue;

    if (slot.category === 'combate') {
      const pool = healthy.filter((w) => !usedInMatch.has(w.id));
      const womenPool = pool.filter((w) => w.gender === 'F');

      // Prioritize booking a Women's division match (ideally for Women's Championship) in Co-Main or second match
      if (!womenBooked && womenPool.length >= 2 && (i === coMainIdx || i >= 2)) {
        const wAnchor =
          womenChamp && !usedInMatch.has(womenChamp.id)
            ? womenChamp
            : womenPool[0];
        const wOpponent = pickCompatibleOpponent(
          wAnchor,
          womenPool,
          womenChampionship && wAnchor.id === womenChamp?.id ? womenChampionship : undefined
        );
        if (wOpponent) {
          slot.wrestlerAId = wAnchor.id;
          slot.wrestlerBId = wOpponent.id;
          usedInMatch.add(wAnchor.id);
          usedInMatch.add(wOpponent.id);
          if (
            womenChampionship &&
            (wAnchor.id === womenChamp?.id || !womenChampionship.holderId)
          ) {
            slot.championshipId = womenChampionship.id;
            slot.storyline = 'oro';
          }
          womenBooked = true;
          continue;
        }
      }

      // Otherwise find a same-gender pair (prefer secondary title holder if unused)
      let pA: Wrestler | undefined;
      let pB: Wrestler | undefined;
      if (
        secondaryChampionship &&
        !usedInMatch.has(midChamp?.id ?? '__none__') &&
        !slots.some((s) => s.championshipId === secondaryChampionship.id)
      ) {
        if (midChamp) {
          const opp = pickCompatibleOpponent(midChamp, pool, secondaryChampionship);
          if (opp) {
            pA = midChamp;
            pB = opp;
            slot.championshipId = secondaryChampionship.id;
            slot.storyline = 'oro';
          }
        } else if (!secondaryChampionship.holderId) {
          const eligiblePool = pool.filter((w) =>
            isWrestlerEligibleForChampionship(w, secondaryChampionship)
          );
          if (eligiblePool.length >= 2) {
            const first = eligiblePool[0];
            const opp = pickCompatibleOpponent(first, eligiblePool, secondaryChampionship);
            if (opp) {
              pA = first;
              pB = opp;
              slot.championshipId = secondaryChampionship.id;
              slot.storyline = 'oro';
            }
          }
        }
      }

      if (!pA || !pB) {
        for (const candidate of pool) {
          const opp = pickCompatibleOpponent(candidate, pool);
          if (opp) {
            pA = candidate;
            pB = opp;
            break;
          }
        }
      }

      if (pA && pB) {
        slot.wrestlerAId = pA.id;
        slot.wrestlerBId = pB.id;
        usedInMatch.add(pA.id);
        usedInMatch.add(pB.id);
      } else {
        const micSorted = [...healthy].sort((a, b) => b.mic - a.mic);
        const promoStar = micSorted.find((w) => !usedInPromo.has(w.id)) ?? micSorted[0];
        slot.category = 'segmento';
        slot.promoType = 'Promocionar Luchador';
        slot.wrestlerAId = promoStar.id;
        slot.wrestlerBId = null;
        usedInPromo.add(promoStar.id);
      }
    } else {
      // Segmento Extra
      if (segmentNeedsTwoWrestlers(slot.promoType)) {
        if (activeRiv) {
          slot.wrestlerAId = activeRiv.wrestlerAId;
          slot.wrestlerBId = activeRiv.wrestlerBId;
          usedInPromo.add(activeRiv.wrestlerAId);
          usedInPromo.add(activeRiv.wrestlerBId);
        } else {
          const micSorted = [...healthy].sort((a, b) => b.mic - a.mic);
          const pA = micSorted.find((w) => !usedInPromo.has(w.id)) ?? micSorted[0];
          const pB = micSorted.find((w) => w.id !== pA.id && w.gender === pA.gender) ?? micSorted[1];
          slot.wrestlerAId = pA.id;
          slot.wrestlerBId = pB?.id ?? null;
          usedInPromo.add(pA.id);
          if (pB) usedInPromo.add(pB.id);
        }
      } else {
        const candidates =
          slot.promoType === 'Recaudar Fondos / Firmas VIP' ||
          slot.promoType === 'Activación de Marca'
            ? [...healthy].sort((a, b) => b.popularity - a.popularity)
            : [...healthy].sort((a, b) => a.momentum - b.momentum);
        const starPick = candidates.find((w) => !usedInPromo.has(w.id)) ?? candidates[0];
        slot.wrestlerAId = starPick.id;
        usedInPromo.add(starPick.id);
      }
    }
  }

  // Adapt match stipulations to active themed show or season finale so Auto-Book honors event identity
  if (eventCtx.theme) {
    const theme = eventCtx.theme;
    const singlesStips = theme.preferredMatchTypes.filter(
      (mt) => !isTagMatchType(mt) && !isTripleMatchType(mt) && !isFourWayMatchType(mt)
    );
    let themedCombatIdx = 0;
    for (const slot of slots) {
      if (slot.category !== 'combate' || !slot.wrestlerAId || !slot.wrestlerBId) continue;
      if (
        isTagMatchType(slot.matchType) ||
        isTripleMatchType(slot.matchType) ||
        isFourWayMatchType(slot.matchType)
      ) {
        continue;
      }
      if (theme.id === 'noche_de_campeones') {
        if (!slot.championshipId && singlesStips.length > 0) {
          slot.matchType = singlesStips[themedCombatIdx % singlesStips.length];
        }
      } else if (singlesStips.length > 0) {
        // Apply signature stipulations to main card / majority of matches (>= 60%)
        if (slot.slotIndex === mainSlot.slotIndex || themedCombatIdx % 2 === 0 || themedCombatIdx < 3) {
          slot.matchType = singlesStips[themedCombatIdx % singlesStips.length];
        }
      }
      themedCombatIdx += 1;
    }
  } else if (eventCtx.showType === 'magno_evento') {
    const grandStips = MAGNO_EVENTO_CONFIG.grandStipulations;
    const combats = slots.filter((s) => s.category === 'combate' && s.wrestlerAId && s.wrestlerBId);
    combats.forEach((slot, idx) => {
      if (
        isTagMatchType(slot.matchType) ||
        isTripleMatchType(slot.matchType) ||
        isFourWayMatchType(slot.matchType)
      ) {
        return;
      }
      if (slot.slotIndex === mainSlot.slotIndex) {
        slot.matchType = state.brand.focus === 'caos' ? 'Jaula de Acero' : '2 de 3 Caídas';
      } else if (idx >= Math.max(0, combats.length - 3)) {
        slot.matchType = grandStips[idx % grandStips.length];
      }
    });
  }

  return slots.map((slot) => {
    const complete =
      slot.category === 'segmento'
        ? segmentNeedsTwoWrestlers(slot.promoType)
          ? Boolean(slot.wrestlerAId && slot.wrestlerBId)
          : Boolean(slot.wrestlerAId)
        : isTagMatchType(slot.matchType) || isFourWayMatchType(slot.matchType)
        ? Boolean(slot.wrestlerAId && slot.wrestlerBId && slot.wrestlerCId && slot.wrestlerDId)
        : isTripleMatchType(slot.matchType)
        ? Boolean(slot.wrestlerAId && slot.wrestlerBId && slot.wrestlerCId)
        : Boolean(slot.wrestlerAId && slot.wrestlerBId);
    return {
      ...slot,
      saved: complete,
    };
  });
}

export function getStyleSynergyBonus(
  a: WrestlingStyle,
  b: WrestlingStyle
): { bonus: number; note?: string } {
  if ((a === 'Técnico' && b === 'Aéreo') || (a === 'Aéreo' && b === 'Técnico')) {
    return { bonus: 0.35, note: 'Química perfecta: Clásico técnico y aéreo' };
  }
  if ((a === 'Powerhouse' && b === 'Brawler') || (a === 'Brawler' && b === 'Powerhouse')) {
    return { bonus: 0.3, note: 'Choque brutal de fuerza y resistencia' };
  }
  if ((a === 'Showman' && b === 'Técnico') || (a === 'Técnico' && b === 'Showman')) {
    return { bonus: 0.24, note: 'Gran contraste narrativo sobre el ring' };
  }
  if ((a === 'Powerhouse' && b === 'Aéreo') || (a === 'Aéreo' && b === 'Powerhouse')) {
    return { bonus: 0.28, note: 'Dinámica David contra Goliat' };
  }
  if (a === b && (a === 'Técnico' || a === 'Aéreo')) {
    return { bonus: 0.22, note: 'Ritmo espejo de alta precisión' };
  }
  return { bonus: 0.05 };
}

export function areWrestlersCompatible(
  a: Wrestler,
  b: Wrestler
): { compatible: boolean; reason: string; bonus: number } {
  const syn = getStyleSynergyBonus(a.style, b.style);
  const diffAlign = a.alignment !== b.alignment;
  const highCharisma = (a.charisma + b.charisma) / 2 >= 80;

  if (diffAlign && syn.bonus >= 0.2) {
    return {
      compatible: true,
      reason: `${syn.note ?? 'Estilos complementarios'} + Contraste Face/Heel`,
      bonus: syn.bonus + 0.45,
    };
  }
  if (diffAlign) {
    return {
      compatible: true,
      reason: 'Contraste natural Face vs. Heel',
      bonus: 0.45,
    };
  }
  if (syn.bonus >= 0.22 || highCharisma) {
    return {
      compatible: true,
      reason: syn.note ?? 'Alta química estelar en el cuadrilátero',
      bonus: syn.bonus,
    };
  }
  return {
    compatible: false,
    reason: 'Mismo bando sin sinergia especial',
    bonus: 0,
  };
}

export function findRivalryBetween(
  rivalries: Rivalry[],
  idA: string,
  idB: string
): Rivalry | undefined {
  return rivalries.find(
    (r) =>
      !r.resolved &&
      ((r.wrestlerAId === idA && r.wrestlerBId === idB) ||
        (r.wrestlerAId === idB && r.wrestlerBId === idA))
  );
}

export function estimateBookingCost(state: CareerState): number {
  const eco = getDifficultyEconomyProfile(state.brand.difficulty);
  const arena = ARENA_TIERS[state.arenaTierIndex];
  const eventCtx = getActiveShowEventContext(state);
  const isPPV = eventCtx.isPPV;
  const productionBase = Math.round(
    ((isPPV ? 26000 : 8200) + state.arenaTierIndex * 9200) * eco.expenseMult
  );
  const prestigeOverhead = Math.round(
    state.prestige * (state.arenaTierIndex === 0 ? 55 : 132) * (1 + state.arenaTierIndex * 0.36) * eco.expenseMult
  );
  const cashManagementDrag =
    state.budget > 2550000 ? Math.round((state.budget - 2550000) * 0.075) : 0;
  const medicalAndCrew = Math.round(
    (arena.capacity * 0.82 +
      state.roster.length * (state.arenaTierIndex === 0 ? 280 : 520) +
      (isPPV ? 13000 : state.arenaTierIndex === 0 ? 2400 : 5000) +
      state.trainingLevel * 1600) *
      eco.expenseMult +
      prestigeOverhead +
      cashManagementDrag
  );
  const debtInterest =
    state.budget < 0 ? Math.round(Math.abs(state.budget) * eco.debtInterestRate) : 0;
  const stipCost = state.booking.reduce((acc, slot) => {
    if (slot.category === 'combate' && slot.wrestlerAId && slot.wrestlerBId) {
      return acc + getStipulationCost(slot.matchType);
    }
    return acc;
  }, 0);

  const loans = state.activeLoans ?? [];
  const payroll = state.roster.reduce((sum, w) => {
    const loan = loans.find((l) => l.wrestlerId === w.id);
    return sum + (loan ? Math.round(w.salary * (loan.salarySharePct / 100)) : w.salary);
  }, 0);

  const estWinBonuses = state.booking.reduce((sum, slot) => {
    if (slot.category !== 'combate' || !slot.wrestlerAId || !slot.wrestlerBId) return sum;
    const wA = state.roster.find((w) => w.id === slot.wrestlerAId);
    const wB = state.roster.find((w) => w.id === slot.wrestlerBId);
    const wC = slot.wrestlerCId ? state.roster.find((w) => w.id === slot.wrestlerCId) : undefined;
    const wD = slot.wrestlerDId ? state.roster.find((w) => w.id === slot.wrestlerDId) : undefined;
    if (slot.finishPreference === 'wrestlerA' && wA) return sum + (wA.contract?.winBonus ?? 0);
    if (slot.finishPreference === 'wrestlerB' && wB) return sum + (wB.contract?.winBonus ?? 0);
    if (slot.finishPreference === 'wrestlerC' && wC) return sum + (wC.contract?.winBonus ?? 0);
    if (slot.finishPreference === 'wrestlerD' && wD) return sum + (wD.contract?.winBonus ?? 0);
    const parts = [wA, wB, wC, wD].filter((x): x is Wrestler => Boolean(x));
    const avgBonus =
      parts.length > 0
        ? Math.round(parts.reduce((s, p) => s + (p.contract?.winBonus ?? 0), 0) / parts.length)
        : 0;
    return sum + avgBonus;
  }, 0);

  const facilityUpkeep = getFacilitiesWeeklyUpkeep(state.facilities);
  const scoutWeeklyPayroll = (state.scouts ?? []).reduce((sum, sc) => sum + sc.weeklyCost, 0);
  const bankLoanPayment = Math.min(state.bankLoanDebt ?? 0, state.bankLoanWeeklyPayment ?? 0);

  return (
    arena.weeklyRent +
    productionBase +
    medicalAndCrew +
    debtInterest +
    stipCost +
    payroll +
    estWinBonuses +
    facilityUpkeep +
    scoutWeeklyPayroll +
    bankLoanPayment +
    eventCtx.extraProductionCost
  );
}

export function estimateExpectedRevenue(state: CareerState): number {
  const eco = getDifficultyEconomyProfile(state.brand.difficulty);
  const eventCtx = getActiveShowEventContext(state);
  const isPPV = eventCtx.isPPV;
  const arena = ARENA_TIERS[state.arenaTierIndex];
  const tvDeal = TV_DEALS[state.tvDealIndex];
  const cityMult = CITY_PROFILES[state.brand.city]?.marketMult ?? 1.0;
  const collabMult = state.activeCollabLeagueId ? 1.2 : 1.0;
  const marketingMult = state.marketingBoostWeeks > 0 ? 1.15 : 1.0;
  const showFocusCrowd = state.brand.focus === 'espectaculo' ? 1.06 : 1.0;

  const estAttendance = Math.min(
    arena.capacity,
    Math.round(
      state.fans *
        0.125 *
        (0.56 + 3.1 / 4.4) *
        (isPPV ? 1.22 : 1) *
        cityMult *
        collabMult *
        marketingMult *
        showFocusCrowd *
        eventCtx.crowdMult
    )
  );
  const rawTicket = Math.round(
    estAttendance *
      (isPPV ? 34 : state.arenaTierIndex === 0 ? 30 : state.arenaTierIndex === 1 ? 24 : state.arenaTierIndex === 2 ? 22 : 21) *
      (state.brand.focus === 'espectaculo' ? 1.08 : 1.0) *
      eventCtx.ticketMult *
      eco.revenueMult
  );
  const estTicket =
    rawTicket > 95000
      ? 95000 +
        Math.round(Math.min(125000, rawTicket - 95000) * 0.56) +
        Math.round(Math.max(0, rawTicket - 220000) * 0.3)
      : rawTicket;
  const estTv = Math.min(
    210000,
    Math.round(tvDeal.weeklyPayout * (isPPV ? 1.18 : 1.0) * eco.revenueMult)
  );
  const effectiveMerchFans = Math.sqrt(Math.max(1000, state.fans)) * 58;
  const merchFacilityMult = 1 + ((state.facilities?.merchLevel ?? 1) - 1) * 0.1;
  const rawMerch = Math.round(
    (effectiveMerchFans * 0.72 + estAttendance * 2.0) * 1.02 * eco.merchMult * merchFacilityMult * eventCtx.merchMult
  );
  const estMerch = rawMerch > 24000 ? 24000 + Math.round((rawMerch - 24000) * 0.36) : rawMerch;
  const estSponsorContracts = state.activeSponsorIds.reduce((sum, spId) => {
    const sp = SPONSOR_BRANDS.find((s) => s.id === spId);
    return sum + (sp ? sp.weeklyContractBonus : 0);
  }, 0);
  let fundCount = 0;
  let sponsorActivationCount = 0;
  const estSegmentCash = state.booking.reduce((sum, slot) => {
    if (slot.category === 'segmento' && slot.wrestlerAId) {
      if (slot.promoType === 'Activación de Marca') {
        sponsorActivationCount += 1;
        const sp = SPONSOR_BRANDS.find((s) => s.id === slot.sponsorId) ?? SPONSOR_BRANDS[0];
        const wA = state.roster.find((w) => w.id === slot.wrestlerAId);
        const starFactor = wA ? (wA.charisma * 0.55 + wA.popularity * 0.45) / 100 : 0.5;
        const evalResult = evaluateSponsorActivationBooking({
          activationPayout: sp.activationPayout,
          isActiveSponsor: state.activeSponsorIds.includes(sp.id),
          activationIndexInShow: sponsorActivationCount,
          starFactor,
        });
        return sum + evalResult.earned;
      }
      if (slot.promoType === 'Recaudar Fondos / Firmas VIP') {
        fundCount += 1;
        return sum + (fundCount === 1 ? 8500 : 4200);
      }
    }
    return sum;
  }, 0);
  return estTicket + estTv + estMerch + estSponsorContracts + estSegmentCash;
}

function buildStoryNarrative(params: {
  storyline: StorylineType;
  wA: Wrestler;
  wB: Wrestler;
  winner: Wrestler;
  matchType: MatchType;
  encounters: number;
  rivalry?: Rivalry;
  titleChanged?: string;
}): string {
  const { storyline, wA, wB, winner, matchType, encounters, rivalry, titleChanged } = params;
  const loser = winner.id === wA.id ? wB : wA;

  if (titleChanged) {
    return `Tras una batalla intensa en ${matchType}, ${winner.name} aplicó su ${winner.finisher} sobre ${loser.name} para cambiar la historia del campeonato y alzar el cinturón ante la ovación de la arena.`;
  }

  const effectiveStory: StorylineType =
    storyline !== 'auto'
      ? storyline
      : rivalry && rivalry.heat >= 65
      ? 'venganza'
      : encounters >= 2
      ? 'choque'
      : wA.alignment === wB.alignment
      ? 'respeto'
      : 'venganza';

  switch (effectiveStory) {
    case 'respeto':
      return `${wA.name} y ${wB.name} estrecharon manos antes de medir fuerzas en ${matchType}. Tras un intercambio técnico limpio, ${winner.name} selló la victoria con ${winner.finisher} ganando el respeto mutuo del vestidor.`;
    case 'venganza':
      return `La tensión acumulada estalló desde el primer segundo: ${loser.name} buscó castigar sin piedad, pero ${winner.name} resistió el asedio y conectó ${winner.finisher} para cobrar cuentas pendientes.`;
    case 'oro':
      return `Con la mirada puesta en la cima titular, ${winner.name} superó a ${loser.name} en un duelo estratégico que lo posiciona como contendiente inevitable al campeonato.`;
    case 'apuesta':
      return `El honor y la reputación estaban sobre la lona. ${winner.name} sobrevivió a los mejores ataques de ${loser.name} y defendió su legado con un ${winner.finisher} definitivo.`;
    case 'choque':
    default:
      return `En su encuentro #${encounters}, el contraste entre ${wA.style} y ${wB.style} regaló falsos finales dramáticos hasta que ${winner.name} sorprendió con ${winner.finisher}.`;
  }
}

export function evaluateTradeOffer(params: {
  offeredWrestlers: Wrestler[];
  requestedWrestler: Wrestler;
  cashOffer: number;
  playerPrestige: number;
}): { accepted: boolean; scoreDiff: number; message: string } {
  const { offeredWrestlers, requestedWrestler, cashOffer, playerPrestige } = params;
  const valueOf = (w: Wrestler) =>
    w.skill * 1.15 + w.popularity * 1.1 + w.charisma * 0.8 + (w.tier === 'Estelar' ? 26 : 10);

  const targetValue = valueOf(requestedWrestler) * 1.06;
  const offerValue =
    offeredWrestlers.reduce((s, w) => s + valueOf(w), 0) + cashOffer / 2800 + playerPrestige * 0.12;

  const diff = Math.round(offerValue - targetValue);
  if (offeredWrestlers.length === 0 && cashOffer < requestedWrestler.signingBonus * 1.35) {
    return {
      accepted: false,
      scoreDiff: diff,
      message: 'La liga rival exige al menos un luchador en el intercambio o una compensación mayor.',
    };
  }
  if (diff >= 0) {
    return {
      accepted: true,
      scoreDiff: diff,
      message: 'Oferta atractiva: la gerencia rival está lista para firmar el intercambio.',
    };
  }
  if (diff >= -15) {
    return {
      accepted: false,
      scoreDiff: diff,
      message: `Cerca de cerrar trato: añade aprox. $${Math.abs(diff * 2800).toLocaleString('es-ES')} o mejora el talento ofrecido.`,
    };
  }
  return {
    accepted: false,
    scoreDiff: diff,
    message: 'Oferta insuficiente para desprenderse de esta estrella.',
  };
}

export function rollDynamicEvent(state: CareerState): DynamicEvent | null {
  if (state.week <= 1) return null;

  const healthy = state.roster.filter(
    (w) => w.injuredWeeks === 0 && !w.originLeagueName && w.specialReturnWeeks === undefined
  );
  if (healthy.length < 2) return null;

  const cooldowns = state.eventCooldowns ?? {};
  const isCooldownReady = (category: string, minGapWeeks: number) => {
    const lastWeek = cooldowns[category];
    return lastWeek === undefined || state.week - lastWeek >= minGapWeeks;
  };

  // Check for natural USA Major League Transfer Offer (cooldown 10w, low frequency)
  const hotUsaCandidates = healthy.filter(
    (w) => w.popularity >= 80 && w.momentum >= 76
  );
  const usaLeagues = state.leagues.filter((l) => l.country === 'US');
  if (
    state.week >= 4 &&
    isCooldownReady('usa_offer', 10) &&
    hotUsaCandidates.length > 0 &&
    usaLeagues.length > 0 &&
    state.brand.country !== 'US' &&
    engineRandom() < 0.12
  ) {
    const targetStar =
      hotUsaCandidates[Math.floor(engineRandom() * hotUsaCandidates.length)];
    const usaLeague = usaLeagues[Math.floor(engineRandom() * usaLeagues.length)];
    const baseMarketVal = calculateMarketValue(targetStar, state.prestige, state.week);
    const transferFee = Math.round(
      Math.max(
        (targetStar.popularity * 1200 + targetStar.skill * 700) * (1 + targetStar.momentum / 220),
        baseMarketVal * 1.15
      ) / 1000
    ) * 1000;
    const retentionCost = Math.round((transferFee * 0.3) / 1000) * 1000;

    return {
      id: `evt_usa_${state.week}_${targetStar.id}`,
      title: `Oferta desde EE.UU.: ${usaLeague.name} quiere a ${targetStar.name}`,
      description: `Tras su gran momento (Popularidad ${targetStar.popularity} · Momentum ${targetStar.momentum}%), ${usaLeague.name} presentó una oferta formal para llevarse a ${targetStar.name} a las grandes ligas estadounidenses.`,
      category: 'usa_offer',
      imageUrl: targetStar.portraitUrl,
      involvedWrestlerId: targetStar.id,
      targetLeagueId: usaLeague.id,
      transferFee,
      retentionCost,
      options: [
        {
          id: 'usa_accept',
          label: `Aceptar venta (+$${transferFee.toLocaleString('es-ES')})`,
          effectHint: `${targetStar.name} parte a ${usaLeague.name}; recibes gran indemnización y +2 Prestigio`,
        },
        {
          id: 'usa_retain',
          label: `Igualar oferta y retenerlo (-$${retentionCost.toLocaleString('es-ES')})`,
          effectHint: 'Se queda como emblema de tu liga (+12 Moral, +4 Popularidad)',
        },
        {
          id: 'usa_block',
          label: 'Rechazar traspaso sin bono ($0)',
          effectHint: 'Lo retienes por contrato, pero su Moral cae -14 puntos',
        },
      ],
    };
  }

  // Occasional Special Retired Legend Comeback Offer (cooldown 10w, sporadic)
  if (
    state.week >= 4 &&
    isCooldownReady('leyenda', 10) &&
    state.retiredLegends.length > 0 &&
    engineRandom() < 0.1
  ) {
    const legend =
      state.retiredLegends[Math.floor(engineRandom() * state.retiredLegends.length)];
    const appearanceFee = Math.round(legend.signingBonus * 0.65);
    return {
      id: `evt_legend_${state.week}_${legend.id}`,
      title: `Regreso Especial: ${legend.name} ofrece volver`,
      description: `La leyenda retirada ${legend.name} (${legend.age} años) está dispuesta a regresar de su retiro para una aparición especial de 2 semanas en tu cartelera.`,
      category: 'leyenda',
      imageUrl: legend.portraitUrl,
      involvedWrestlerId: legend.id,
      retentionCost: appearanceFee,
      options: [
        {
          id: 'legend_accept',
          label: `Firmar regreso por 2 semanas (-$${appearanceFee.toLocaleString('es-ES')})`,
          effectHint: `${legend.name} se une 2 semanas con +0.35★ en combates, +2,200 fans y +2 Prestigio`,
        },
        {
          id: 'legend_decline',
          label: 'Grabar homenaje gratuito en video ($0)',
          effectHint: '+1 Prestigio de marca y +3 Moral del vestidor',
        },
      ],
    };
  }

  // Occasional Unsolicited Executive Job Offer from another Promotion (cooldown 12w)
  const hasBackstageWalkoutPressure = healthy.some(
    (w) => w.satisfactionLog.wantsToLeave || w.psychology.careerSatisfaction < 50
  );
  if (
    state.week >= 8 &&
    isCooldownReady('gm_offer', 12) &&
    Boolean(state.gm) &&
    !hasBackstageWalkoutPressure &&
    engineRandom() < 0.09
  ) {
    const interestedLeagues = state.leagues.filter(
      (l) => evaluateCompanySwitchEligibility(state, l).allowed
    );
    if (interestedLeagues.length > 0) {
      const bidder =
        interestedLeagues[Math.floor(engineRandom() * interestedLeagues.length)];
      const rivalGm = resolveRivalGm(bidder);
      return {
        id: `evt_gm_offer_${state.week}_${bidder.id}`,
        title: `Oferta Directiva: ${bidder.name} quiere ficharte como GM`,
        description: `Tras tu reputación (${state.gm?.reputation ?? 52}/100) en ${state.brand.shortCode}, la junta de ${bidder.name} (${bidder.city}) te ofrece reemplazar a ${rivalGm.name} y asumir el control total de su vestidor.`,
        category: 'gm_offer',
        imageUrl: '/src/assets/images/arena_hero_banner_1797350210202.webp',
        targetLeagueId: bidder.id,
        options: [
          {
            id: 'gm_offer_accept',
            label: `Aceptar cargo en ${bidder.shortCode} (Cambiar de Empresa)`,
            effectHint: `Asumes el mando de ${bidder.name} con su roster, títulos y $${bidder.budget.toLocaleString('es-ES')}`,
          },
          {
            id: 'gm_offer_reject',
            label: `Rechazar y reafirmar compromiso con ${state.brand.shortCode}`,
            effectHint: '+5 Moral en tu vestidor y +2 Reputación de lealtad',
          },
        ],
      };
    }
  }

  // Allow ~32% calm weeks with no popup event so locker-room drama feels alive and varied
  if (engineRandom() > 0.68) return null;

  const starA = healthy[Math.floor(engineRandom() * healthy.length)];
  const sameGenderOthers = healthy.filter((w) => w.id !== starA.id && w.gender === starA.gender);
  const others =
    sameGenderOthers.length > 0
      ? sameGenderOthers
      : healthy.filter((w) => w.id !== starA.id);
  const starB = others[Math.floor(engineRandom() * others.length)];
  const youngProspect =
    healthy.find((w) => w.age <= 25 && w.id !== starA.id) ?? starB;
  const randomRivalLeague =
    state.leagues[Math.floor(engineRandom() * Math.max(1, state.leagues.length))];

  // Cross-league state-driven dynamic events grounded in rival leagues' live stories & finances
  const tenseRival = state.leagues.find(
    (l) =>
      l.roster.some((w) => !w.retired && !(w.titlesHeld?.length ?? 0) && !w.titleHeld && (w.ovr ?? 70) >= 73 && w.psychology.careerSatisfaction < 62) ||
      l.lockerRoomMood === 'tenso'
  );
  const unhappyRivalStar = tenseRival
    ? tenseRival.roster.find((w) => !w.retired && !(w.titlesHeld?.length ?? 0) && !w.titleHeld && (w.ovr ?? 70) >= 73) ??
      tenseRival.roster[0]
    : undefined;
  const austereRival = state.leagues.find(
    (l) => (l.budget < 245000 || l.lockerRoomMood === 'austero') && l.roster.length > 13
  );
  const austereProspect = austereRival
    ? austereRival.roster.find((w) => !w.retired && !(w.titlesHeld?.length ?? 0) && !w.titleHeld && w.age <= 27) ??
      austereRival.roster.find((w) => !w.retired && !(w.titlesHeld?.length ?? 0) && !w.titleHeld)
    : undefined;
  const eliteRival =
    [...state.leagues]
      .filter((l) => l.prestige >= 62 && l.roster.length > 0)
      .sort((a, b) => b.prestige - a.prestige)[0] ?? randomRivalLeague;
  const rivalChamp =
    eliteRival?.championships[0]?.holderId
      ? eliteRival.roster.find((w) => w.id === eliteRival.championships[0].holderId)
      : eliteRival?.topStars[0];
  const wealthyRival = state.leagues.find((l) => l.budget >= 360000);

  // Find organic Tag Team alliance & Rivalry opportunities across the whole healthy roster
  const usedTeamNames = new Set((state.tagTeams ?? []).map((t) => t.name.toLowerCase()));
  const unteamedPairs: [Wrestler, Wrestler][] = [];
  const flexibleTeamPairs: [Wrestler, Wrestler][] = [];
  for (let i = 0; i < healthy.length; i++) {
    for (let j = i + 1; j < healthy.length; j++) {
      const a = healthy[i];
      const b = healthy[j];
      if (a.gender !== b.gender) continue;
      if (findRivalryBetween(state.rivalries, a.id, b.id)) continue;
      if (!a.tagTeamId && !b.tagTeamId) {
        unteamedPairs.push([a, b]);
      } else if (!a.tagTeamId || !b.tagTeamId || a.tagTeamId !== b.tagTeamId) {
        flexibleTeamPairs.push([a, b]);
      }
    }
  }
  const chosenTeamPair =
    unteamedPairs.length > 0
      ? unteamedPairs[Math.floor(engineRandom() * unteamedPairs.length)]
      : (state.tagTeams ?? []).length < 5 && flexibleTeamPairs.length > 0
      ? flexibleTeamPairs[Math.floor(engineRandom() * flexibleTeamPairs.length)]
      : undefined;
  const unTeamedA = chosenTeamPair?.[0];
  const unTeamedB = chosenTeamPair?.[1];
  const suggestedTeamName =
    unTeamedA && unTeamedB
      ? pickTagTeamName(
          unTeamedA.gender,
          unTeamedB.gender,
          `evt_team_${state.week}_${unTeamedA.id}_${unTeamedB.id}`,
          usedTeamNames
        )
      : '';

  const rivalryPairs: [Wrestler, Wrestler][] = [];
  for (let i = 0; i < healthy.length; i++) {
    for (let j = i + 1; j < healthy.length; j++) {
      const a = healthy[i];
      const b = healthy[j];
      if (a.gender !== b.gender) continue;
      if (a.tagTeamId && a.tagTeamId === b.tagTeamId) continue;
      if (!findRivalryBetween(state.rivalries, a.id, b.id)) {
        rivalryPairs.push([a, b]);
      }
    }
  }
  const chosenRivPair =
    rivalryPairs.length > 0
      ? rivalryPairs[Math.floor(engineRandom() * rivalryPairs.length)]
      : undefined;
  const rivCandA = chosenRivPair?.[0] ?? starA;
  const rivCandB = chosenRivPair?.[1];

  const veteranLeader =
    healthy.find((w) => w.age >= 32 && w.id !== youngProspect.id) ?? starA;

  const teamOfferEvent: DynamicEvent | null =
    unTeamedA && unTeamedB
      ? {
          id: `evt_team_offer_${state.week}`,
          title: `Propuesta de Alianza: ${unTeamedA.name} & ${unTeamedB.name}`,
          description: `Tras entrenar juntos esta semana, ${unTeamedA.name} y ${unTeamedB.name} proponen formar una dupla oficial bajo el nombre "${suggestedTeamName}".`,
          category: 'alianza_equipo',
          imageUrl: unTeamedA.portraitUrl,
          involvedWrestlerId: unTeamedA.id,
          secondaryWrestlerId: unTeamedB.id,
          suggestedTeamName,
          suggestedTeamFinisher: 'Impacto Conjunto Estelar',
          options: [
            {
              id: 'ateam_form',
              label: `Oficializar pareja "${suggestedTeamName}"`,
              effectHint: 'Crea el equipo oficial (+8 Moral, +1,500 Fans y química inicial 78%)',
            },
            {
              id: 'ateam_solo',
              label: 'Mantener carreras individuales',
              effectHint: '+6 Momentum a ambos y +$5,000 en enfoque promocional individual',
            },
          ],
        }
      : null;

  const rivalryOfferEvent: DynamicEvent | null = rivCandB
    ? {
        id: `evt_rivalry_spark_${state.week}`,
        title: `Chispa de Rivalidad: ${rivCandA.name} vs. ${rivCandB.name}`,
        description: `Un intercambio de declaraciones en prensa encendió los ánimos entre ${rivCandA.name} y ${rivCandB.name}. ¿Conviertes este cruce en feudo oficial?`,
        category: 'rivalidad',
        imageUrl: rivCandB.portraitUrl,
        involvedWrestlerId: rivCandA.id,
        secondaryWrestlerId: rivCandB.id,
        options: [
          {
            id: 'eriv_ignite',
            label: 'Encender rivalidad oficial en TV',
            effectHint: 'Crea feudo con 48% de calor y +0.15★ de expectación en el próximo show',
          },
          {
            id: 'eriv_cool',
            label: 'Calmar aguas tras bastidores',
            effectHint: '+6 Moral en el vestidor y profesionalismo intacto',
          },
        ],
      }
    : null;

  // Very sporadic Contract Walkout / Breach Crisis (cooldown 5w, ~4%–8% weekly when friction exists)
  const lastPlayerWalkoutWeek = (state.worldNews ?? [])
    .filter(
      (n) =>
        n.leagueId === 'player' &&
        (n.id.startsWith('wn_cwalk_') || n.id.startsWith('wn_pwalk_') || n.id.startsWith('wn_crel_'))
    )
    .reduce((maxW, n) => Math.max(maxW, n.week), -99);
  const walkoutCooldownReady = state.week - lastPlayerWalkoutWeek >= 5;

  const walkoutCandidates = healthy.filter(
    (w) =>
      w.psychology.careerSatisfaction < 60 ||
      w.morale < 60 ||
      w.satisfactionLog.wantsToLeave ||
      w.satisfactionLog.consecutiveLosses >= 3 ||
      w.satisfactionLog.weeksWithoutBooking >= 2 ||
      w.psychology.ego >= 74 ||
      w.personality === 'Rebelde Imparable'
  );
  walkoutCandidates.sort(
    (a, b) =>
      (a.psychology.careerSatisfaction ?? a.morale) -
      (b.psychology.careerSatisfaction ?? b.morale)
  );
  const walkoutTarget = walkoutCandidates[0];
  const walkoutChance =
    walkoutTarget &&
    (walkoutTarget.psychology.careerSatisfaction < 50 || walkoutTarget.satisfactionLog.wantsToLeave)
      ? 0.08
      : 0.04;
  if (
    walkoutCooldownReady &&
    walkoutTarget &&
    state.roster.length >= 10 &&
    state.week >= 3 &&
    engineRandom() < walkoutChance
  ) {
    const peaceBonus = Math.max(6000, Math.round(walkoutTarget.salary * 1.9));
    return {
      id: `evt_contract_walkout_${state.week}_${walkoutTarget.id}`,
      title: `¡Crisis Contractual!: ${walkoutTarget.name} amenaza con romper su contrato`,
      description: `${walkoutTarget.name} (${walkoutTarget.motivation}) irrumpió en tu oficina inconforme con su rumbo actual (Moral ${walkoutTarget.morale}%). Quiere hablar cara a cara o romperá su contrato para irse como agente libre.`,
      category: 'contrato',
      imageUrl: walkoutTarget.portraitUrl,
      involvedWrestlerId: walkoutTarget.id,
      retentionCost: peaceBonus,
      options: [
        {
          id: 'cw_talk',
          label: 'Hablar con el luchador: prometer empuje y protagonismo ($0)',
          effectHint: `Ideal si valora ${walkoutTarget.motivation === 'Ambición' || walkoutTarget.motivation === 'Competitividad' ? 'su ambición titular' : 'un plan estelar'}: +15 Moral y meta titular en 10 sem. si acepta`,
        },
        {
          id: 'cw_talk_respect',
          label: 'Hablar con el luchador: escucha activa y libertad creativa ($0)',
          effectHint: `Apela al respeto mutuo y su rol en el vestidor (Lealtad ${walkoutTarget.psychology.loyalty}/100): +12 Moral y +6 Momentum si se convence`,
        },
        {
          id: 'cw_bonus',
          label: `Acordar bono de paz y mejora salarial (-$${peaceBonus.toLocaleString('es-ES')})`,
          effectHint: `+15% sueldo, +12 sem. contrato y +18 Moral: retención garantizada`,
        },
        {
          id: 'cw_release',
          label: 'Aceptar rescisión y dejarlo ir como Agente Libre',
          effectHint: `${walkoutTarget.name} rompe su contrato y pasa a Agentes Libres (+4 Moral vestidor)`,
        },
      ],
    };
  }

  // Periodic weighted highlight: ~18% team offer, ~18% rivalry spark when candidates exist
  const rollMod = engineRandom();
  if (teamOfferEvent && rollMod < 0.18) {
    return teamOfferEvent;
  }
  if (rivalryOfferEvent && rollMod >= 0.18 && rollMod < 0.36) {
    return rivalryOfferEvent;
  }

  const activeFactions = (state.factions ?? []).filter((f) => f.active && f.memberIds.length >= 2);
  const leadFaction = activeFactions[0];
  const factionMembers = leadFaction
    ? healthy.filter((w) => leadFaction.memberIds.includes(w.id))
    : [];
  const factionDeputy = factionMembers.find((w) => w.id !== leadFaction?.leaderId) ?? factionMembers[0];
  const nonFactionStar = leadFaction
    ? healthy.find((w) => !w.factionId && w.gender === (factionMembers[0]?.gender ?? 'M')) ??
      healthy.find((w) => !w.factionId)
    : undefined;
  const activeProspect = (state.academyProspects ?? []).find((p) => !p.loanedToLeagueId);

  const templates: DynamicEvent[] = [
    ...(teamOfferEvent ? [{ ...teamOfferEvent, templateId: 'team_offer' }] : []),
    ...(rivalryOfferEvent ? [{ ...rivalryOfferEvent, templateId: 'rivalry_spark' }] : []),
    ...(leadFaction && factionDeputy
      ? [
          {
            id: `evt_faction_power_${state.week}`,
            templateId: 'faccion_liderazgo',
            title: `Pulso Interno en ${leadFaction.name}`,
            description: `Dentro de la facción ${leadFaction.name} (Cohesión ${leadFaction.cohesion}% · Tensión ${leadFaction.tension}%), ${factionDeputy.name} reclama mayor voz frente al liderazgo de ${factionMembers.find((m) => m.id === leadFaction.leaderId)?.name ?? 'su líder'}.`,
            category: 'faccion' as const,
            imageUrl: factionDeputy.portraitUrl,
            involvedWrestlerId: factionDeputy.id,
            targetFactionId: leadFaction.id,
            options: [
              {
                id: 'fc_unite',
                label: 'Cumbre de unidad del grupo (-$5,000)',
                effectHint: '+12 Cohesión, -12 Tensión y +5 Moral para sus miembros',
              },
              {
                id: 'fc_split_tease',
                label: 'Alimentar tensión en televisión ($0)',
                effectHint: '+14 Tensión de facción y +0.18★ dramáticas en el show',
              },
            ],
          },
        ]
      : []),
    ...(leadFaction && nonFactionStar
      ? [
          {
            id: `evt_faction_recruit_${state.week}`,
            templateId: 'faccion_reclutamiento',
            title: `${leadFaction.name} busca reclutar a ${nonFactionStar.name}`,
            description: `La agrupación ${leadFaction.name} quiere sumar a ${nonFactionStar.name} a sus filas para ampliar su dominio en la cartelera.`,
            category: 'faccion' as const,
            imageUrl: nonFactionStar.portraitUrl,
            involvedWrestlerId: nonFactionStar.id,
            targetFactionId: leadFaction.id,
            options: [
              {
                id: 'fc_recruit',
                label: `Incorporar a ${nonFactionStar.name} a ${leadFaction.name}`,
                effectHint: '+1 miembro en la facción, +2,000 Fans y +6 Momentum',
              },
              {
                id: 'fc_exclusive',
                label: 'Mantener núcleo cerrado y lanzar línea exclusiva',
                effectHint: '+8 Dominio de facción y +$5,500 de mercancía oficial',
              },
            ],
          },
        ]
      : []),
    ...(activeProspect
      ? [
          {
            id: `evt_acad_prodigy_${state.week}`,
            templateId: 'academia_prodigio',
            title: `Despegue en Cantera: ${activeProspect.name}`,
            description: `Los entrenadores reportan un salto notable de ${activeProspect.name} (${activeProspect.age} años · OVR ${activeProspect.currentOvr}) durante los combates de exhibición.`,
            category: 'academia' as const,
            imageUrl: activeProspect.portraitUrl,
            involvedWrestlerId: activeProspect.id,
            options: [
              {
                id: 'ac_spotlight',
                label: 'Sesión intensiva en el Dojo (-$4,500)',
                effectHint: `+22% progreso de graduación y +2 Lucha para ${activeProspect.name}`,
              },
              {
                id: 'ac_showcase',
                label: 'Exhibirlo en segmento dark-match previo ($0)',
                effectHint: '+1,400 Fans y +10% progreso de cantera',
              },
            ],
          },
        ]
      : []),
    {
      id: `evt_acad_exchange_${state.week}`,
      templateId: 'academia_intercambio',
      title: 'Intercambio de Dojo Internacional',
      description: `Una escuela técnica extranjera propone enviar instructores invitados para evaluar a tu cantera y talento joven esta semana.`,
      category: 'academia',
      imageUrl: '/src/assets/images/arena_hero_banner_1797350210202.webp',
      options: [
        {
          id: 'ac_excursion',
          label: 'Financiar intercambio técnico (-$5,000)',
          effectHint: '+15% progreso en toda la Academia y +2 Lucha al talento sub-25',
        },
        {
          id: 'ac_host',
          label: 'Cobrar derechos de seminario abierto',
          effectHint: '+$6,500 ingresos y +6% Energía para el elenco',
        },
      ],
    },
    {
      id: `evt_eco_stream_${state.week}`,
      templateId: 'economia_streaming',
      title: 'Oferta de Sindicación Digital Internacional',
      description: `Una plataforma internacional quiere emitir resúmenes de ${state.brand.name} y tus mejores combates históricos en el extranjero.`,
      category: 'economia',
      imageUrl: '/src/assets/images/arena_hero_banner_1797350210202.webp',
      options: [
        {
          id: 'eco_stream_deal',
          label: 'Firmar licencia de archivo digital',
          effectHint: '+$16,500 en tesorería y +2,400 Fans globales',
        },
        {
          id: 'eco_exclusive_brand',
          label: 'Conservar exclusividad de marca en TV',
          effectHint: '+2 Prestigio y +0.15★ de valor de transmisión en el show',
        },
      ],
    },
    {
      id: `evt_eco_merch_${state.week}`,
      templateId: 'economia_licencia',
      title: `Licencia de Coleccionables: ${starA.name}`,
      description: `Una firma de figuras y coleccionables negocia lanzar una edición numerada inspirada en ${starA.name}.`,
      category: 'economia',
      imageUrl: starA.portraitUrl,
      involvedWrestlerId: starA.id,
      options: [
        {
          id: 'eco_merch_license',
          label: 'Autorizar línea coleccionable',
          effectHint: `+$14,000 de regalías y +3 Popularidad para ${starA.name}`,
        },
        {
          id: 'eco_quality_control',
          label: 'Exigir edición artesanal exclusiva ($0)',
          effectHint: '+2 Prestigio de marca y +6 Moral para el campeón/figura',
        },
      ],
    },
    ...(state.week >= 12
      ? [
          {
            id: `evt_hist_tribute_${state.week}`,
            templateId: 'historico_aniversario',
            title: `Noche de Legado e Historia en ${state.brand.shortCode}`,
            description: `La prensa especializada destaca la trayectoria acumulada de ${state.brand.name} tras ${state.week} semanas de historia continua.`,
            category: 'historico' as const,
            imageUrl: veteranLeader.portraitUrl,
            involvedWrestlerId: veteranLeader.id,
            options: [
              {
                id: 'hist_tribute',
                label: 'Producir gala conmemorativa (-$6,000)',
                effectHint: '+3 Prestigio, +3,000 Fans y +10 Momentum para tus referentes',
              },
              {
                id: 'hist_video',
                label: 'Emitir cápsula histórica documental ($0)',
                effectHint: '+1 Prestigio y +5 Moral a todo el vestidor',
              },
            ],
          },
        ]
      : []),
    {
      id: `evt_training_scare_${state.week}`,
      templateId: 'training_scare',
      title: `Susto en el Dojo: ${starB.name}`,
      description: `Durante los ensayos previos al show, ${starB.name} sufrió una torcedura de tobillo al aterrizar un lance. El equipo médico pide tu autorización.`,
      category: 'salud',
      imageUrl: starB.portraitUrl,
      involvedWrestlerId: starB.id,
      options: [
        {
          id: 'scare_rest',
          label: 'Dar 1 semana de baja preventiva ($0)',
          effectHint: `${starB.name} descansa 1 sem. (reportado en Noticias) y gana +8 Confianza`,
        },
        {
          id: 'scare_therapy',
          label: 'Terapia intensiva y vendaje (-$6,500)',
          effectHint: 'Evita la baja médica (+5 Momentum, -8% Energía)',
        },
      ],
    },
    {
      id: `evt_betrayal_pitch_${state.week}`,
      templateId: 'betrayal_pitch',
      title: `Propuesta Creativa: Giro de ${starB.name}`,
      description: `${starB.name} se acercó a la mesa de guionistas para proponer una traición impactante contra ${starA.name} esta semana y renovar su personaje.`,
      category: 'vestidores',
      imageUrl: starB.portraitUrl,
      involvedWrestlerId: starB.id,
      secondaryWrestlerId: starA.id,
      options: [
        {
          id: 'betray_greenlight',
          label: `Aprobar giro a ${starB.alignment === 'Face' ? 'Heel' : 'Face'} y choque`,
          effectHint: `${starB.name} cambia de bando, enciende rivalidad con ${starA.name} (+0.20★)`,
        },
        {
          id: 'betray_loyalty',
          label: 'Mantener alineación actual',
          effectHint: '+6 Moral al elenco y +5 Lealtad para ambos',
        },
      ],
    },
    {
      id: `evt_contender_dispute_${state.week}`,
      templateId: 'contender_dispute',
      title: `Disputa por Oportunidad Titular`,
      description: `${starA.name} y ${starB.name} exigen frente a cámaras el siguiente boleto como Retador #1 tras sus últimas actuaciones.`,
      category: 'vestidores',
      imageUrl: starA.portraitUrl,
      involvedWrestlerId: starA.id,
      secondaryWrestlerId: starB.id,
      options: [
        {
          id: 'cdisp_clash',
          label: 'Encararlos en prensa y subir la apuesta',
          effectHint: '+10 Momentum a ambos, +0.20★ de ambiente y eco en Noticias',
        },
        {
          id: 'cdisp_open',
          label: 'Anunciar torneo clasificatorio abierto',
          effectHint: '+1,800 Fans y +2 Prestigio de competencia',
        },
      ],
    },
    {
      id: `evt_charity_gala_${state.week}`,
      templateId: 'charity_gala',
      title: `Gala Benéfica en ${state.brand.city}`,
      description: `El ayuntamiento invita a ${state.brand.name} y a ${starA.name} a encabezar un evento comunitario previo a la función semanal.`,
      category: 'patrocinio',
      imageUrl: '/src/assets/images/arena_hero_banner_1797350210202.webp',
      involvedWrestlerId: starA.id,
      options: [
        {
          id: 'gala_attend',
          label: 'Asistir con comitiva oficial (-$4,500)',
          effectHint: '+2 Prestigio, +2,200 Fans y +5 Moral en el vestidor',
        },
        {
          id: 'gala_clip',
          label: 'Enviar mensaje grabado y subasta digital',
          effectHint: '+$4,000 netos y +1 Prestigio',
        },
      ],
    },
    {
      id: `evt_fan_meetup_${state.week}`,
      templateId: 'fan_meetup',
      title: `Convivencia Masiva con ${starA.name}`,
      description: `Cientos de seguidores hacen fila frente a la arena para pedir fotos y autógrafos de ${starA.name}.`,
      category: 'viral',
      imageUrl: starA.portraitUrl,
      involvedWrestlerId: starA.id,
      options: [
        {
          id: 'fan_qa',
          label: 'Organizar Q&A abierto en vivo',
          effectHint: '+2,000 Fans, +3 Popularidad y +$7,000 (-8% Energía por la agenda)',
        },
        {
          id: 'fan_prep',
          label: 'Priorizar preparación en camerino ($0)',
          effectHint: `+12% Energía, +4 Moral y +4 Confianza para ${starA.name}`,
        },
      ],
    },
    {
      id: `evt_dojo_tryout_${state.week}`,
      templateId: 'dojo_tryout',
      title: `Pruebas Abiertas en ${state.brand.city}`,
      description: `Más de 40 prospectos regionales compiten por demostrar su talento frente a tus entrenadores y ${youngProspect.name}.`,
      category: 'salud',
      imageUrl: youngProspect.portraitUrl,
      involvedWrestlerId: youngProspect.id,
      options: [
        {
          id: 'try_fund',
          label: 'Financiar sesión especial de sparring (-$6,000)',
          effectHint: `+2 Lucha para ${youngProspect.name} y +2 Prestigio de cantera`,
        },
        {
          id: 'try_stream',
          label: 'Emitir resumen en canal digital',
          effectHint: '+$7,500 de patrocinio digital y +1,000 Fans',
        },
      ],
    },
    ...(tenseRival && unhappyRivalStar
      ? [
          {
            id: `evt_rival_exodus_${state.week}`,
            templateId: 'rival_exodus',
            title: `Fuga Inminente en ${tenseRival.name}`,
            description: `Fuentes en ${tenseRival.city} confirman que ${unhappyRivalStar.name} (OVR ${unhappyRivalStar.ovr ?? 74}) atraviesa roces en el vestidor de ${tenseRival.name} y su agente sondea salida inmediata.`,
            category: 'interempresa' as const,
            imageUrl: unhappyRivalStar.portraitUrl,
            involvedWrestlerId: unhappyRivalStar.id,
            targetLeagueId: tenseRival.id,
            retentionCost: Math.round(unhappyRivalStar.salary * 8),
            options: [
              {
                id: 're_buyout',
                label: `Pagar rescisión exprés (-$${Math.round(unhappyRivalStar.salary * 8).toLocaleString('es-ES')})`,
                effectHint: `${unhappyRivalStar.name} se incorpora 12 meses a tu roster`,
              },
              {
                id: 're_leak',
                label: 'Filtrar la crisis a la prensa del circuito',
                effectHint: '+2 Prestigio y desestabiliza la moral de ' + tenseRival.shortCode,
              },
            ],
          },
        ]
      : []),
    ...(austereRival && austereProspect
      ? [
          {
            id: `evt_rival_fire_sale_${state.week}`,
            templateId: 'rival_fire_sale',
            title: `Ajuste Financiero en ${austereRival.name}`,
            description: `${austereRival.name} necesita liquidez urgente y abrió la puerta para negociar derechos de gira o liberar a ${austereProspect.name} (${austereProspect.age} años).`,
            category: 'interempresa' as const,
            imageUrl: austereProspect.portraitUrl,
            involvedWrestlerId: austereProspect.id,
            targetLeagueId: austereRival.id,
            retentionCost: Math.max(22000, Math.round(austereProspect.salary * 6.5)),
            options: [
              {
                id: 'rfs_acquire',
                label: `Comprar ficha (-$${Math.max(22000, Math.round(austereProspect.salary * 6.5)).toLocaleString('es-ES')})`,
                effectHint: `Fichas a ${austereProspect.name} (OVR ${austereProspect.ovr ?? 72}) y alivias su caja`,
              },
              {
                id: 'rfs_undercut',
                label: 'Captar sus patrocinios regionales',
                effectHint: '+$15,000 inmediatos y +2 Prestigio para tu marca',
              },
            ],
          },
        ]
      : []),
    ...(eliteRival && rivalChamp
      ? [
          {
            id: `evt_forbidden_door_champ_${state.week}`,
            templateId: 'forbidden_door_champ',
            title: `Desafío de Campeones: ${eliteRival.name}`,
            description: `${rivalChamp.name}, campeón insignia de ${eliteRival.name} (${COUNTRIES[eliteRival.country].name}), declaró en televisión que nadie en ${state.brand.name} iguala su nivel.`,
            category: 'interempresa' as const,
            imageUrl: rivalChamp.portraitUrl,
            involvedWrestlerId: starA.id,
            targetLeagueId: eliteRival.id,
            options: [
              {
                id: 'fdc_showcase',
                label: 'Montar especial cruzado de prensa (-$12,000)',
                effectHint: '+4 Prestigio, +3,800 Fans y +0.28★ en el próximo show',
              },
              {
                id: 'fdc_defend_brand',
                label: `Respaldar a ${starA.name} como estandarte ($0)`,
                effectHint: '+8 Moral vestidor y +8 Momentum para ' + starA.name,
              },
            ],
          },
        ]
      : []),
    ...(wealthyRival
      ? [
          {
            id: `evt_rival_poach_war_${state.week}`,
            templateId: 'rival_poach_war',
            title: `Ofensiva de ${wealthyRival.name} por ${starA.name}`,
            description: `${wealthyRival.name} presume liquidez tras su último gran evento y prepara una oferta agresiva para tentar a ${starA.name}.`,
            category: 'interempresa' as const,
            imageUrl: starA.portraitUrl,
            involvedWrestlerId: starA.id,
            targetLeagueId: wealthyRival.id,
            retentionCost: Math.round(starA.salary * 2.5),
            options: [
              {
                id: 'rpw_counter',
                label: `Blindaje inmediato (-$${Math.round(starA.salary * 2.5).toLocaleString('es-ES')})`,
                effectHint: '+12 Moral, +10 Confianza y +10 semanas de contrato',
              },
              {
                id: 'rpw_fee',
                label: 'Exigir compensación por sondeo indebido',
                effectHint: '+$18,000 de multa interligas y +3 Prestigio',
              },
            ],
          },
        ]
      : []),
    {
      id: `evt_viral_${state.week}`,
      templateId: 'viral_clip',
      title: `Clip Viral de ${starA.name}`,
      description: `Una secuencia espectacular de ${starA.name} superó 2 millones de reproducciones anoche. ¿Cómo capitalizas el momento?`,
      category: 'viral',
      imageUrl: starA.portraitUrl,
      involvedWrestlerId: starA.id,
      options: [
        {
          id: 'viral_push',
          label: 'Lanzar mercancía exprés',
          effectHint: '+$20,000 inmediatos y +5 Popularidad / +8 Momentum',
        },
        {
          id: 'viral_hype',
          label: 'Promocionar el próximo show',
          effectHint: '+3,200 Fans y +0.25★ de impulso en el próximo show',
        },
      ],
    },
    {
      id: `evt_backstage_${state.week}`,
      templateId: 'backstage_tension',
      title: `Tensión en Vestidores: ${starA.name} y ${starB.name}`,
      description: `Ambos luchadores tuvieron un cruce intenso tras bastidores por el protagonismo en la cartelera.`,
      category: 'vestidores',
      imageUrl: starB.portraitUrl,
      involvedWrestlerId: starA.id,
      secondaryWrestlerId: starB.id,
      options: [
        {
          id: 'bs_rivalry',
          label: 'Convertirlo en rivalidad en TV',
          effectHint: 'Crea/eleva rivalidad (+40% calor) entre ambos luchadores',
        },
        {
          id: 'bs_mediate',
          label: 'Reunión privada y bono de vestidor (-$6,000)',
          effectHint: '+10 Moral a todo el roster y calma la tensión',
        },
      ],
    },
    {
      id: `evt_sponsor_${state.week}`,
      templateId: 'sponsor_lightning',
      title: 'Propuesta Relámpago de Patrocinador',
      description: `Una marca deportiva quiere colocar su logotipo en la lona y grabar una cápsula con ${starA.name} esta semana.`,
      category: 'patrocinio',
      imageUrl: '/src/assets/images/arena_hero_banner_1797350210202.webp',
      involvedWrestlerId: starA.id,
      options: [
        {
          id: 'sp_accept',
          label: 'Aceptar activación comercial',
          effectHint: '+$24,000 de ingreso inmediato, -0.08★ de ambiente puro',
        },
        {
          id: 'sp_decline',
          label: 'Mantener la arena limpia',
          effectHint: '+3 Prestigio de Marca y +5 Moral del roster',
        },
      ],
    },
    {
      id: `evt_intl_${state.week}`,
      templateId: 'intl_tourney',
      title: 'Invitación a Torneo Internacional',
      description: `Promotores extranjeros invitan a ${starA.name} a un combate especial de exhibición entre giras.`,
      category: 'internacional',
      imageUrl: starA.portraitUrl,
      involvedWrestlerId: starA.id,
      options: [
        {
          id: 'intl_send',
          label: 'Autorizar viaje internacional',
          effectHint: '+3 Lucha, +4 Popularidad y +10 Momentum (-16% Energía)',
        },
        {
          id: 'intl_keep',
          label: 'Priorizar descanso médico local',
          effectHint: '+12% Energía y +$6,000 de bono televisivo local',
        },
      ],
    },
    {
      id: `evt_training_${state.week}`,
      templateId: 'legend_seminar',
      title: 'Seminario con Leyenda del Ring',
      description: `Un veterano legendario está de visita en la ciudad y ofrece entrenar a tus talentos jóvenes antes del show.`,
      category: 'salud',
      imageUrl: '/src/assets/images/arena_hero_banner_1797350210202.webp',
      options: [
        {
          id: 'tr_invest',
          label: 'Financiar clínica completa (-$12,000)',
          effectHint: '+2 Lucha y +2 Micrófono a tus jóvenes',
        },
        {
          id: 'tr_charla',
          label: 'Solo charla motivacional gratuita',
          effectHint: '+6 Moral a todo el roster',
        },
      ],
    },
    {
      id: `evt_contract_dispute_${state.week}`,
      templateId: 'contract_dispute',
      title: `Pulso Contractual de ${starA.name}`,
      description: `El representante de ${starA.name} exige revisar condiciones tras recibir sondeos de ligas extranjeras y amenaza con frenar su rendimiento.`,
      category: 'contrato',
      imageUrl: starA.portraitUrl,
      involvedWrestlerId: starA.id,
      retentionCost: Math.round(starA.salary * 2),
      options: [
        {
          id: 'cd_bonus',
          label: `Otorgar prima de lealtad (-$${Math.round(starA.salary * 2).toLocaleString('es-ES')})`,
          effectHint: '+12 Moral, +10 Confianza y +8 semanas de contrato',
        },
        {
          id: 'cd_firm',
          label: 'Mantener contrato vigente sin ceder ($0)',
          effectHint: '-10 Moral del luchador y posible deseo de traspaso',
        },
      ],
    },
    {
      id: `evt_transfer_req_${state.week}`,
      templateId: 'transfer_req',
      title: `Solicitud de Traspaso: ${starB.name}`,
      description: `${starB.name} ha pedido una reunión privada para explorar una salida o cesión si no recibe mayor protagonismo estelar.`,
      category: 'vestidores',
      imageUrl: starB.portraitUrl,
      involvedWrestlerId: starB.id,
      options: [
        {
          id: 'trq_promise',
          label: 'Prometer oportunidad titular y rol co-estelar',
          effectHint: '+10 Moral y compromiso titular en 12 semanas',
        },
        {
          id: 'trq_market',
          label: 'Abrir puerta a oferta en el Mercado ($0)',
          effectHint: '+2 Prestigio de vestidor, aunque baja -6 su Lealtad',
        },
      ],
    },
    ...(randomRivalLeague
      ? [
          {
            id: `evt_forbidden_door_${state.week}`,
            templateId: 'forbidden_door',
            title: `Desafío Puerta Prohibida: ${randomRivalLeague.name}`,
            description: `${randomRivalLeague.name} lanzó un reto mediático abierto mencionando a ${starA.name} para medir el nivel de tu compañía frente a su elenco.`,
            category: 'interempresa' as const,
            imageUrl: starA.portraitUrl,
            involvedWrestlerId: starA.id,
            targetLeagueId: randomRivalLeague.id,
            options: [
              {
                id: 'fd_accept',
                label: 'Responder reto en transmisión (-$10,000 promo)',
                effectHint: '+4 Prestigio, +3,200 Fans y +0.25★ en el show',
              },
              {
                id: 'fd_focus',
                label: 'Enfocarse en el talento propio ($0)',
                effectHint: '+6 Moral al roster y +6 Momentum para ' + starA.name,
              },
            ],
          },
          {
            id: `evt_tampering_${state.week}`,
            templateId: 'tampering',
            title: `Sondeo Encubierto de ${randomRivalLeague.name}`,
            description: `Directivos de ${randomRivalLeague.name} intentaron tentar en privado a ${starA.name} para su próxima gira. El vestidor espera tu respuesta.`,
            category: 'interempresa' as const,
            imageUrl: starA.portraitUrl,
            involvedWrestlerId: starA.id,
            targetLeagueId: randomRivalLeague.id,
            options: [
              {
                id: 'tmp_bonus',
                label: 'Blindar con bono de confianza (-$8,000)',
                effectHint: '+10 Moral, +4 Popularidad y +10 Confianza en ' + starA.name,
              },
              {
                id: 'tmp_expose',
                label: 'Denunciar ante la prensa del circuito',
                effectHint: '+$14,000 en compensación y +3 Prestigio (-8 Moral al involucrado)',
              },
            ],
          },
          {
            id: `evt_sponsor_war_${state.week}`,
            templateId: 'sponsor_war',
            title: `Puja Comercial contra ${randomRivalLeague.name}`,
            description: `${randomRivalLeague.name} intenta arrebatar tu franja publicitaria regional. Puedes contraatacar con producción propia o reasignar patrocinio.`,
            category: 'interempresa' as const,
            imageUrl: '/src/assets/images/arena_hero_banner_1797350210202.webp',
            targetLeagueId: randomRivalLeague.id,
            options: [
              {
                id: 'sw_counter',
                label: 'Campaña de choque (-$11,000)',
                effectHint: '+2,800 Fans, +2 Prestigio y +0.15★ de ambiente',
              },
              {
                id: 'sw_pivot',
                label: 'Cerrar patrocinador alternativo local',
                effectHint: '+$16,000 inmediatos para tu presupuesto',
              },
            ],
          },
        ]
      : []),
    {
      id: `evt_mentor_${state.week}`,
      templateId: 'mentor_dojo',
      title: `Mentoría en el Dojo: ${starA.name} & ${youngProspect.name}`,
      description: `${starA.name} propone sesiones extras de psicología en el ring para pulir a ${youngProspect.name} antes de la función.`,
      category: 'salud',
      imageUrl: youngProspect.portraitUrl,
      involvedWrestlerId: youngProspect.id,
      secondaryWrestlerId: starA.id,
      options: [
        {
          id: 'mnt_fund',
          label: 'Financiar campamento privado (-$5,000)',
          effectHint: `+2 Lucha y +2 Mic a ${youngProspect.name} · +6 Moral a ${starA.name}`,
        },
        {
          id: 'mnt_rest',
          label: 'Mantener rutina estándar ($0)',
          effectHint: '+6% Energía a ambos participantes',
        },
      ],
    },
    {
      id: `evt_merch_boom_${state.week}`,
      templateId: 'merch_boom',
      title: `Fiebre de Mercancía: ${starA.name}`,
      description: `La nueva máscara y camiseta edición especial de ${starA.name} se agotaron en preventa. Decide el tamaño de la tirada.`,
      category: 'patrocinio',
      imageUrl: starA.portraitUrl,
      involvedWrestlerId: starA.id,
      options: [
        {
          id: 'mr_mass',
          label: 'Producción masiva (-$10,000 inversión)',
          effectHint: '+$22,000 ingresos (+$12k neto), +4 Popularidad (-5 Moral/fatiga comercial)',
        },
        {
          id: 'mr_limited',
          label: 'Tirada limitada exclusiva ($0)',
          effectHint: '+$7,500 directos, +2 Popularidad y +1 Prestigio de marca',
        },
      ],
    },
    {
      id: `evt_medical_call_${state.week}`,
      templateId: 'medical_call',
      title: `Decisión Médica Pre-Show: ${starB.name}`,
      description: `El equipo médico reporta una sobrecarga muscular en ${starB.name}. Puede luchar vendado o tomar reposo preventivo.`,
      category: 'salud',
      imageUrl: starB.portraitUrl,
      involvedWrestlerId: starB.id,
      options: [
        {
          id: 'med_rest',
          label: 'Descanso preventivo obligatorio',
          effectHint: '+20% Energía y +6 Confianza para ' + starB.name,
        },
        {
          id: 'med_clear',
          label: 'Alta competitiva con vendaje especial',
          effectHint: '+8 Momentum y +0.12★ show (-10% Energía de ' + starB.name + ')',
        },
      ],
    },
    {
      id: `evt_vet_council_${state.week}`,
      templateId: 'vet_council',
      title: `Consejo de Vestidores: Voz de ${veteranLeader.name}`,
      description: `${veteranLeader.name} sugiere organizar una sesión de disciplina y psicología de lucha con las figuras emergentes tras los últimos combates.`,
      category: 'vestidores',
      imageUrl: veteranLeader.portraitUrl,
      involvedWrestlerId: veteranLeader.id,
      secondaryWrestlerId: youngProspect.id,
      options: [
        {
          id: 'vet_lead',
          label: 'Respaldar liderazgo veterano (-$4,000 cena de equipo)',
          effectHint: '+8 Moral a todo el vestidor y +2 Confianza en la directiva',
        },
        {
          id: 'vet_rookie',
          label: `Dar más foco creativo a ${youngProspect.name}`,
          effectHint: `+10 Momentum y +3 Popularidad para ${youngProspect.name}`,
        },
      ],
    },
    {
      id: `evt_doc_crew_${state.week}`,
      templateId: 'doc_crew',
      title: 'Documental Tras Bambalinas (Streaming)',
      description: `Una productora independiente ofrece grabar un especial detrás de cámaras previo a tu próxima función con ${starA.name}.`,
      category: 'patrocinio',
      imageUrl: '/src/assets/images/arena_hero_banner_1797350210202.webp',
      involvedWrestlerId: starA.id,
      options: [
        {
          id: 'doc_open',
          label: 'Abrir puertas del backstage',
          effectHint: '+$9,500 derechos, +2,000 Fans (+1 Prestigio, -5 Moral por cámaras)',
        },
        {
          id: 'doc_focus',
          label: 'Proteger privacidad del vestidor ($0)',
          effectHint: '+8 Moral al elenco y +8% Energía por concentración',
        },
      ],
    },
    {
      id: `evt_physio_lab_${state.week}`,
      templateId: 'physio_lab',
      title: 'Terapia de Recuperación y Crioterapia',
      description: `Un centro deportivo local ofrece una jornada intensiva de fisioterapia y descarga muscular para tu roster antes del show.`,
      category: 'salud',
      imageUrl: '/src/assets/images/arena_hero_banner_1797350210202.webp',
      options: [
        {
          id: 'phy_invest',
          label: 'Contratar sesión grupal (-$7,500)',
          effectHint: '+14% Energía a todo el elenco y reduce lesiones activas',
        },
        {
          id: 'phy_save',
          label: 'Seguir protocolo habitual ($0)',
          effectHint: '+4 Moral en el vestidor sin gasto adicional',
        },
      ],
    },
    ...(randomRivalLeague
      ? [
          {
            id: `evt_gm_diplomacy_${state.week}_${randomRivalLeague.id}`,
            templateId: 'gm_diplomacy',
            title: `Llamada de ${resolveRivalGm(randomRivalLeague).name} (${randomRivalLeague.shortCode})`,
            description: `El General Manager de ${randomRivalLeague.name}, ${resolveRivalGm(randomRivalLeague).name}, propone una reunión diplomática antes del próximo show para definir posturas de cooperación o competencia.`,
            category: 'gm_diplomacy' as const,
            imageUrl: '/src/assets/images/arena_hero_banner_1797350210202.webp',
            targetLeagueId: randomRivalLeague.id,
            options: [
              {
                id: 'gm_dip_ally',
                label: 'Aceptar cumbre cordial (-$3,500)',
                effectHint: `+15 Relación con ${resolveRivalGm(randomRivalLeague).name} y +1 Reputación`,
              },
              {
                id: 'gm_dip_spar',
                label: 'Desafiar públicamente su gestión ($0)',
                effectHint: '-12 Relación GM, pero +0.14★ en próximo show y +1,400 Fans',
              },
            ],
          },
        ]
      : []),
  ];

  const filteredTemplates = templates.filter(
    (t) =>
      isCooldownReady(t.category, 3) &&
      (!t.templateId || isCooldownReady(`tpl_${t.templateId}`, 7))
  );
  const pool =
    filteredTemplates.length > 0
      ? filteredTemplates
      : templates.filter((t) => !t.templateId || isCooldownReady(`tpl_${t.templateId}`, 4));
  const finalPool = pool.length > 0 ? pool : templates;
  return finalPool[Math.floor(engineRandom() * finalPool.length)];
}

export function applyDynamicEventChoice(
  state: CareerState,
  optionId: string
): { nextState: CareerState; feedback: string } {
  const evt = state.pendingEvent;
  if (!evt) return { nextState: state, feedback: '' };

  let budget = state.budget;
  let fans = state.fans;
  let prestige = state.prestige;
  let nextShowRatingMod = state.nextShowRatingMod;
  let nextShowCrowdMod = state.nextShowCrowdMod;
  let roster: Wrestler[] = state.roster.map((w) => ({
    ...w,
    initialOvr: w.initialOvr ?? w.ovr,
    prevOvr: w.ovr,
    initialMomentum: w.initialMomentum ?? w.momentum,
    prevMomentum: w.momentum,
  }));
  let tagTeams: TagTeam[] = (state.tagTeams ?? []).map((t) => ({ ...t }));
  let freeAgents: Wrestler[] = state.freeAgents.map((w) => ({ ...w }));
  let retiredLegends = state.retiredLegends.map((w) => ({ ...w }));
  let leagues = state.leagues.map((l) => ({
    ...l,
    roster: [...l.roster],
    championships: l.championships.map((c) => ({ ...c })),
    topStars: [...l.topStars],
    internalStories: [...(l.internalStories ?? [])],
  }));
  let championships = state.championships.map((c) => ({ ...c }));
  let booking = state.booking.map((b) => ({ ...b }));
  let rivalries = state.rivalries.map((r) => ({ ...r }));
  let worldNews: WorldNewsItem[] = [...(state.worldNews ?? [])];
  let factions = (state.factions ?? []).map((f) => ({ ...f, memberIds: [...f.memberIds] }));
  let academyProspects = (state.academyProspects ?? []).map((p) => ({ ...p }));
  let gm = state.gm ? { ...state.gm } : undefined;
  let gmLeagueRelations = state.gmLeagueRelations ? { ...state.gmLeagueRelations } : undefined;
  let feedback = 'Decisión aplicada.';

  switch (optionId) {
    case 'fc_unite': {
      budget -= 5000;
      const targetFaction = factions.find((f) => f.id === evt.targetFactionId);
      if (targetFaction) {
        targetFaction.cohesion = clamp(targetFaction.cohesion + 12, 0, 100);
        targetFaction.tension = clamp(targetFaction.tension - 12, 0, 100);
        roster = roster.map((w) =>
          targetFaction.memberIds.includes(w.id) ? shiftWrestlerMorale(w, 5) : w
        );
        feedback = `Cumbre de ${targetFaction.name} (-$5,000): +12 Cohesión, -12 Tensión y +5 Moral a sus miembros.`;
      }
      break;
    }
    case 'fc_split_tease': {
      const targetFaction = factions.find((f) => f.id === evt.targetFactionId);
      if (targetFaction) {
        targetFaction.tension = clamp(targetFaction.tension + 14, 0, 100);
        targetFaction.cohesion = clamp(targetFaction.cohesion - 6, 0, 100);
        nextShowRatingMod += 0.18;
        feedback = `Tensión televisada en ${targetFaction.name}: +14 Tensión y +0.18★ en la próxima cartelera.`;
      }
      break;
    }
    case 'fc_recruit': {
      const targetFaction = factions.find((f) => f.id === evt.targetFactionId);
      const recruit = roster.find((w) => w.id === evt.involvedWrestlerId);
      if (targetFaction && recruit) {
        if (!targetFaction.memberIds.includes(recruit.id)) {
          targetFaction.memberIds.push(recruit.id);
        }
        targetFaction.dominance = clamp(targetFaction.dominance + 6, 0, 100);
        fans += 2000;
        roster = roster.map((w) =>
          w.id === recruit.id
            ? { ...shiftWrestlerMorale(w, 6), factionId: targetFaction.id, momentum: Math.min(100, w.momentum + 6) }
            : w
        );
        worldNews.unshift({
          id: `wn_fcrec_${state.week}_${recruit.id}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'faccion',
          wrestlerId: recruit.id,
          wrestlerName: recruit.name,
          headline: `${recruit.name} se une oficialmente a ${targetFaction.name}`,
          detail: `La agrupación fortalece su estructura en ${state.brand.name} ante el aplauso de la grada.`,
        });
        feedback = `${recruit.name} ingresó a ${targetFaction.name} (+2,000 Fans y +6 Momentum).`;
      }
      break;
    }
    case 'fc_exclusive': {
      const targetFaction = factions.find((f) => f.id === evt.targetFactionId);
      if (targetFaction) {
        targetFaction.dominance = clamp(targetFaction.dominance + 8, 0, 100);
        budget += 5500;
        feedback = `Línea exclusiva de ${targetFaction.name} lanzada (+$5,500 y +8 Dominio).`;
      }
      break;
    }
    case 'ac_spotlight': {
      budget -= 4500;
      academyProspects = academyProspects.map((p) => {
        if (p.id !== evt.involvedWrestlerId) return p;
        const nextProg = Math.min(100, p.progressPct + 22);
        const nextSkill = Math.min(90, p.skill + 2);
        const nextOvr = calculateWrestlerOvr({
          skill: nextSkill,
          mic: p.mic,
          popularity: 45 + Math.floor(nextProg / 10),
          momentum: 58,
        });
        return {
          ...p,
          skill: nextSkill,
          currentOvr: nextOvr,
          progressPct: nextProg,
          readyForPromotion: nextProg >= 75 || nextOvr >= 70 || p.readyForPromotion,
        };
      });
      feedback = 'Campamento en el Dojo completado (-$4,500): +22% progreso y +2 Lucha al prospecto.';
      break;
    }
    case 'ac_showcase': {
      fans += 1400;
      academyProspects = academyProspects.map((p) => {
        if (p.id !== evt.involvedWrestlerId) return p;
        const nextProg = Math.min(100, p.progressPct + 10);
        return { ...p, progressPct: nextProg, readyForPromotion: nextProg >= 75 || p.readyForPromotion };
      });
      feedback = 'Exhibición previa exitosa (+1,400 Fans y +10% progreso de cantera).';
      break;
    }
    case 'ac_excursion': {
      budget -= 5000;
      academyProspects = academyProspects.map((p) => {
        const nextProg = Math.min(100, p.progressPct + 15);
        return { ...p, progressPct: nextProg, readyForPromotion: nextProg >= 75 || p.readyForPromotion };
      });
      roster = roster.map((w) =>
        w.age <= 25
          ? { ...w, skill: Math.min(96, w.skill + 2), ovr: calculateWrestlerOvr({ ...w, skill: Math.min(96, w.skill + 2) }) }
          : w
      );
      feedback = 'Intercambio de Dojo financiado (-$5,000): +15% a toda la academia y +2 Lucha sub-25.';
      break;
    }
    case 'ac_host':
      budget += 6500;
      roster = roster.map((w) => ({ ...w, stamina: Math.min(100, w.stamina + 6) }));
      feedback = 'Seminario abierto celebrado (+$6,500 ingresos y +6% Energía).';
      break;
    case 'eco_stream_deal':
      budget += 16500;
      fans += 2400;
      feedback = 'Licencia de archivo digital firmada (+$16,500 y +2,400 Fans globales).';
      break;
    case 'eco_exclusive_brand':
      prestige = clamp(prestige + 2, 10, 100);
      nextShowRatingMod += 0.15;
      feedback = 'Exclusividad televisiva protegida (+2 Prestigio y +0.15★ en el próximo show).';
      break;
    case 'eco_merch_license':
      budget += 14000;
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId ? { ...w, popularity: Math.min(99, w.popularity + 3) } : w
      );
      feedback = 'Línea coleccionable lanzada (+$14,000 regalías y +3 Popularidad).';
      break;
    case 'eco_quality_control':
      prestige = clamp(prestige + 2, 10, 100);
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId ? shiftWrestlerMorale(w, 6) : w
      );
      feedback = 'Edición artesanal exclusiva aprobada (+2 Prestigio y +6 Moral).';
      break;
    case 'hist_tribute':
      budget -= 6000;
      prestige = clamp(prestige + 3, 10, 100);
      fans += 3000;
      roster = roster.map((w) => ({ ...w, momentum: Math.min(100, w.momentum + 6) }));
      worldNews.unshift({
        id: `wn_hist_gala_${state.week}`,
        week: state.week,
        leagueId: 'player',
        leagueName: state.brand.name,
        country: state.brand.country,
        scope: 'nacional',
        category: 'historico',
        headline: `Gala de Legado: ${state.brand.name} celebra ${state.week} semanas de historia`,
        detail: `Homenaje en vivo con la afición volcada (+3 Prestigio, +3,000 Fans).`,
      });
      feedback = 'Gala histórica celebrada (-$6,000): +3 Prestigio, +3,000 Fans y +6 Momentum.';
      break;
    case 'hist_video':
      prestige = clamp(prestige + 1, 10, 100);
      roster = roster.map((w) => shiftWrestlerMorale(w, 5));
      feedback = 'Documental de legado emitido (+1 Prestigio y +5 Moral al vestidor).';
      break;
    case 'gm_offer_accept': {
      if (evt.targetLeagueId) {
        const sw = switchPlayerCompany(state, evt.targetLeagueId);
        if (sw.ok) {
          return { nextState: sw.nextState, feedback: sw.message };
        }
        feedback = sw.message;
      }
      break;
    }
    case 'gm_offer_reject': {
      roster = roster.map((w) => {
        const shifted = shiftWrestlerMorale(w, 5);
        return {
          ...shifted,
          psychology: {
            ...shifted.psychology,
            boardTrust: Math.min(100, shifted.psychology.boardTrust + 4),
          },
        };
      });
      if (gm) {
        gm = { ...gm, reputation: clamp(gm.reputation + 2, 1, 100) };
      }
      feedback = `Rechazaste la oferta externa para seguir al frente de ${state.brand.shortCode} (+5 Moral, +2 Reputación).`;
      break;
    }
    case 'gm_dip_ally': {
      const targetLig = leagues.find((l) => l.id === evt.targetLeagueId);
      if (targetLig) {
        budget -= 3500;
        gmLeagueRelations = adjustGmLeagueRelation(
          gmLeagueRelations,
          targetLig,
          15,
          state.week,
          `Acercamiento cordial aceptado con ${resolveRivalGm(targetLig).name}.`
        );
        if (gm) {
          gm = { ...gm, reputation: clamp(gm.reputation + 1, 1, 100) };
        }
        feedback = `Cumbre cordial completada con ${resolveRivalGm(targetLig).name} (+15 Relación GM, +1 Reputación).`;
      }
      break;
    }
    case 'gm_dip_spar': {
      const targetLig = leagues.find((l) => l.id === evt.targetLeagueId);
      if (targetLig) {
        gmLeagueRelations = adjustGmLeagueRelation(
          gmLeagueRelations,
          targetLig,
          -12,
          state.week,
          `Cruce público de declaraciones contra ${resolveRivalGm(targetLig).name}.`
        );
        nextShowRatingMod += 0.14;
        fans += 1400;
        feedback = `Encendiste la guerra mediática con ${targetLig.shortCode} (+0.14★ próximo show, +1,400 Fans).`;
      }
      break;
    }
    case 'legend_accept': {
      const legend = retiredLegends.find((l) => l.id === evt.involvedWrestlerId);
      const fee = evt.retentionCost ?? 22000;
      if (legend) {
        budget -= fee;
        fans += 2200;
        prestige = Math.min(100, prestige + 2);
        retiredLegends = retiredLegends.filter((l) => l.id !== legend.id);
        roster = [
          {
            ...legend,
            initialOvr: legend.initialOvr ?? legend.ovr,
            prevOvr: legend.ovr,
            initialMomentum: legend.initialMomentum ?? legend.momentum,
            prevMomentum: legend.momentum,
            retired: false,
            activeLegend: true,
            specialReturnWeeks: 2,
            contractWeeks: 2,
            stamina: 95,
            titleHeld: null,
            titlesHeld: [],
            tagTeamId: null,
            currentPromotionId: 'player',
          },
          ...roster,
        ];
        feedback = `¡${legend.name} vuelve del retiro por 2 semanas (-$${fee.toLocaleString('es-ES')}, +2,200 Fans)!`;
      }
      break;
    }
    case 'legend_decline': {
      prestige = Math.min(100, prestige + 1);
      roster = roster.map((w) => shiftWrestlerMorale(w, 3));
      feedback = 'Homenaje televisivo emitido: +1 Prestigio y +3 Moral del roster.';
      break;
    }
    case 'usa_accept': {
      const star = roster.find((w) => w.id === evt.involvedWrestlerId);
      const fee = evt.transferFee ?? 80000;
      if (star) {
        budget += fee;
        prestige = Math.min(100, prestige + 2);
        const cleaned = cleanupPromotionAfterDepartures({
          roster,
          tagTeams,
          championships,
          rivalries,
          booking,
          departingWrestlerIds: [star.id],
          week: state.week,
          reasonLabel: 'traspaso a EE.UU.',
        });
        roster = cleaned.roster;
        tagTeams = cleaned.tagTeams;
        championships = cleaned.championships;
        rivalries = cleaned.rivalries;
        booking = cleaned.booking;

        const targetLeague = leagues.find((l) => l.id === evt.targetLeagueId);
        const cleanTransferred = recordCompanyTransferStint(
          sanitizeDepartingWrestler(star, evt.targetLeagueId),
          {
            week: state.week,
            newPromotionId: evt.targetLeagueId,
            newPromotionName: targetLeague?.name ?? 'EE.UU.',
            type: 'traspaso',
            exitReason: `Traspaso internacional desde ${state.brand.name}`,
          }
        );
        leagues = leagues.map((l) =>
          l.id === evt.targetLeagueId
            ? {
                ...l,
                powerRating: Math.min(95, l.powerRating + 3),
                roster: [cleanTransferred, ...l.roster],
                topStars: [cleanTransferred, ...l.topStars].slice(0, 5),
                lastHeadline: `${l.name} fichó a ${star.name} procedente de ${state.brand.name}.`,
              }
            : l
        );
        worldNews.unshift({
          id: `wn_usa_${state.week}_${star.id}`,
          week: state.week,
          leagueId: evt.targetLeagueId ?? 'player',
          leagueName: targetLeague?.name ?? state.brand.name,
          country: targetLeague?.country ?? 'US',
          scope: 'internacional',
          category: 'fichaje',
          wrestlerId: star.id,
          wrestlerName: star.name,
          headline: `¡Traspaso a EE.UU.! ${star.name} deja ${state.brand.name} por ${targetLeague?.name ?? 'EE.UU.'}`,
          detail: `Operación cerrada por $${fee.toLocaleString('es-ES')} de compensación.`,
        });
        feedback = `${star.name} firmó con EE.UU. Recibiste +$${fee.toLocaleString('es-ES')} y +2 Prestigio.`;
      }
      break;
    }
    case 'usa_retain': {
      const cost = evt.retentionCost ?? 25000;
      budget -= cost;
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId
          ? {
              ...shiftWrestlerMorale(w, 12),
              popularity: Math.min(99, w.popularity + 4),
              salary: Math.round(w.salary * 1.12),
              contractWeeks: w.contractWeeks + 8,
            }
          : w
      );
      feedback = `Retuviste a tu estrella con renovación (-$${cost.toLocaleString('es-ES')}).`;
      break;
    }
    case 'usa_block': {
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId ? shiftWrestlerMorale(w, -14, 20) : w
      );
      feedback = 'Rechazaste la oferta estadounidense. Su moral bajó (-14).';
      break;
    }
    case 'viral_push':
      budget += 12000;
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId
          ? {
              ...w,
              popularity: Math.min(99, w.popularity + 4),
              momentum: Math.min(100, w.momentum + 6),
            }
          : w
      );
      feedback = '¡Campaña viral monetizada! +$12,000, +4 Popularidad y +6 Momentum.';
      break;
    case 'viral_hype':
      fans += 2400;
      nextShowRatingMod += 0.22;
      feedback = '+2,400 Fans nuevos y +0.22★ de impulso para este show.';
      break;
    case 'bs_rivalry': {
      if (evt.involvedWrestlerId && evt.secondaryWrestlerId) {
        const existing = findRivalryBetween(
          rivalries,
          evt.involvedWrestlerId,
          evt.secondaryWrestlerId
        );
        if (existing) {
          existing.heat = Math.min(100, existing.heat + 35);
        } else {
          rivalries.push({
            id: `riv_evt_${Date.now()}`,
            wrestlerAId: evt.involvedWrestlerId,
            wrestlerBId: evt.secondaryWrestlerId,
            heat: 45,
            weeksActive: 1,
            resolved: false,
            titleInvolved: false,
            originNote: 'Incidente explosivo en vestidores',
          });
        }
      }
      feedback = '¡Choque de vestidores convertido en rivalidad televisiva!';
      break;
    }
    case 'bs_mediate':
      budget -= 6000;
      roster = roster.map((w) => shiftWrestlerMorale(w, 8));
      feedback = 'Vestidor unido tras la mediación (-$6,000, +8 Moral general).';
      break;
    case 'sp_accept':
      budget += 14000;
      nextShowRatingMod -= 0.1;
      feedback = 'Activación comercial cerrada: +$14,000 en caja (-0.10★ ambiente).';
      break;
    case 'sp_decline':
      prestige = Math.min(100, prestige + 1);
      roster = roster.map((w) => shiftWrestlerMorale(w, 4));
      feedback = 'El público respeta la autenticidad: +1 Prestigio y +4 Moral.';
      break;
    case 'intl_send':
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId
          ? {
              ...w,
              skill: Math.min(99, w.skill + 3),
              popularity: Math.min(99, w.popularity + 4),
              momentum: Math.min(100, w.momentum + 10),
              stamina: Math.max(20, w.stamina - 16),
            }
          : w
      );
      feedback = 'Gira internacional exitosa: +3 Lucha, +4 Popularidad y +10 Momentum.';
      break;
    case 'intl_keep':
      budget += 6000;
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId
          ? { ...w, stamina: Math.min(100, w.stamina + 12) }
          : w
      );
      feedback = 'Luchador descansado (+12% Energía) y +$6,000 extra.';
      break;
    case 'tr_invest':
      budget -= 12000;
      roster = roster.map((w) => {
        const nextSkill = w.age <= 27 ? Math.min(96, w.skill + 2) : Math.min(96, w.skill + 1);
        const nextMic = Math.min(96, w.mic + 2);
        return {
          ...w,
          skill: nextSkill,
          mic: nextMic,
          stamina: Math.max(20, w.stamina - 4),
          ovr: calculateWrestlerOvr({ ...w, skill: nextSkill, mic: nextMic }),
        };
      });
      feedback = 'Clínica completada: jóvenes (+2 Lucha, +2 Mic) y veteranos (+1 Lucha, +2 Mic).';
      break;
    case 'tr_charla':
      roster = roster.map((w) => shiftWrestlerMorale(w, 6));
      nextShowCrowdMod += 0.08;
      feedback = 'Moral elevada (+6) para todo el elenco.';
      break;
    case 'cd_bonus': {
      const cost = evt.retentionCost ?? 9000;
      budget -= cost;
      roster = roster.map((w) => {
        if (w.id !== evt.involvedWrestlerId) return w;
        const shifted = shiftWrestlerMorale(w, 12);
        return {
          ...shifted,
          contractWeeks: shifted.contractWeeks + 8,
          contract: { ...shifted.contract, expiryWeek: shifted.contract.expiryWeek + 8 },
          psychology: {
            ...shifted.psychology,
            boardTrust: Math.min(100, shifted.psychology.boardTrust + 10),
          },
        };
      });
      feedback = `Prima de lealtad pagada (-$${cost.toLocaleString('es-ES')}): +8 sem. de contrato y vestidor tranquilo.`;
      break;
    }
    case 'cd_firm':
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId
          ? {
              ...shiftWrestlerMorale(w, -10, 15),
              satisfactionLog: { ...w.satisfactionLog, wantsToLeave: true },
            }
          : w
      );
      feedback = 'Postura firme mantenida: el talento evalúa opciones fuera si no mejora su situación.';
      break;
    case 'trq_promise':
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId
          ? {
              ...shiftWrestlerMorale(w, 10),
              cardPosition: w.cardPosition === 'Desarrollo' ? 'Media Cartelera' : 'Co-Estelar',
              contract: {
                ...w.contract,
                promisedTitleShot: true,
                promiseDeadlineWeek: state.week + 12,
              },
              satisfactionLog: { ...w.satisfactionLog, wantsToLeave: false },
            }
          : w
      );
      feedback = 'Promesa titular sellada: debes concederle lucha por el oro en las próximas 12 semanas.';
      break;
    case 'trq_market':
      prestige = Math.min(100, prestige + 1);
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId
          ? {
              ...w,
              satisfactionLog: { ...w.satisfactionLog, wantsToLeave: true },
              psychology: { ...w.psychology, loyalty: Math.max(15, w.psychology.loyalty - 6) },
            }
          : w
      );
      feedback = 'Puerta abierta en el Mercado: escucha traspasos antes de que venza su vínculo.';
      break;
    case 'fd_accept':
      budget -= 10000;
      prestige = Math.min(100, prestige + 3);
      fans += 3200;
      nextShowRatingMod += 0.25;
      feedback = 'Reto inter-empresa respondido en TV (-$10,000): +3 Prestigio, +3,200 Fans y +0.25★ para este show.';
      break;
    case 'fd_focus':
      roster = roster.map((w) => ({
        ...shiftWrestlerMorale(w, 6),
        momentum: w.id === evt.involvedWrestlerId ? Math.min(100, w.momentum + 6) : w.momentum,
      }));
      feedback = 'Foco interno mantenido: +6 Moral al vestidor y +6 Momentum a tu figura.';
      break;
    case 'tmp_bonus':
      budget -= 8000;
      roster = roster.map((w) => {
        if (w.id !== evt.involvedWrestlerId) return w;
        const shifted = shiftWrestlerMorale(w, 10);
        return {
          ...shifted,
          popularity: Math.min(99, shifted.popularity + 4),
          psychology: {
            ...shifted.psychology,
            boardTrust: Math.min(100, shifted.psychology.boardTrust + 10),
          },
        };
      });
      feedback = 'Bono de confianza aplicado (-$8,000): talento blindado ante sondeos rivales.';
      break;
    case 'tmp_expose':
      budget += 14000;
      prestige = Math.min(100, prestige + 3);
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId ? shiftWrestlerMorale(w, -8) : w
      );
      feedback = 'Queja formal ganada en el circuito: +$14,000 en compensación y +3 Prestigio (-8 Moral al implicado).';
      break;
    case 'sw_counter':
      budget -= 11000;
      fans += 2400;
      prestige = Math.min(100, prestige + 2);
      nextShowRatingMod += 0.15;
      feedback = 'Campaña comercial exitosa (-$11,000): +2,400 Fans y +2 Prestigio.';
      break;
    case 'sw_pivot':
      budget += 11000;
      feedback = 'Patrocinio local alternativo asegurado: +$11,000 inmediatos.';
      break;
    case 'mnt_fund':
      budget -= 5000;
      roster = roster.map((w) => {
        if (w.id === evt.involvedWrestlerId) {
          const sk = Math.min(97, w.skill + 2);
          const mc = Math.min(97, w.mic + 2);
          return { ...w, skill: sk, mic: mc, ovr: calculateWrestlerOvr({ ...w, skill: sk, mic: mc }) };
        }
        if (w.id === evt.secondaryWrestlerId) {
          return shiftWrestlerMorale(w, 6);
        }
        return w;
      });
      feedback = 'Campamento completado (-$5,000): +2 Lucha y +2 Mic para la promesa.';
      break;
    case 'mnt_rest':
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId || w.id === evt.secondaryWrestlerId
          ? { ...w, stamina: Math.min(100, w.stamina + 6) }
          : w
      );
      feedback = 'Rutina ligera mantenida (+6% Energía para ambos).';
      break;
    case 'mr_mass':
      budget += 12000;
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId
          ? {
              ...shiftWrestlerMorale(w, -5),
              popularity: Math.min(99, w.popularity + 4),
              momentum: Math.min(100, w.momentum + 4),
            }
          : w
      );
      feedback = 'Tirada masiva agotada: +$12,000 netos y +4 Popularidad (-5 Moral por fatiga promocional).';
      break;
    case 'mr_limited':
      budget += 7500;
      prestige = Math.min(100, prestige + 1);
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId
          ? { ...w, popularity: Math.min(99, w.popularity + 2) }
          : w
      );
      feedback = 'Edición limitada vendida: +$7,500, +2 Popularidad y +1 Prestigio.';
      break;
    case 'med_rest':
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId
          ? {
              ...w,
              stamina: Math.min(100, w.stamina + 20),
              psychology: {
                ...w.psychology,
                boardTrust: Math.min(100, w.psychology.boardTrust + 6),
              },
            }
          : w
      );
      feedback = 'Descanso preventivo aplicado: +20% Energía y +6 Confianza.';
      break;
    case 'med_clear':
      nextShowRatingMod += 0.12;
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId
          ? {
              ...w,
              momentum: Math.min(100, w.momentum + 8),
              stamina: Math.max(15, w.stamina - 10),
            }
          : w
      );
      feedback = 'Alta médica con vendaje: +8 Momentum y +0.12★ de entrega en el ring.';
      break;
    case 're_buyout': {
      const seller = leagues.find((l) => l.id === evt.targetLeagueId);
      const target = seller?.roster.find((w) => w.id === evt.involvedWrestlerId);
      const fee = evt.retentionCost ?? 45000;
      if (seller && target) {
        const visa = calculateVisaCost(target, state.brand.country);
        budget -= fee + visa;
        seller.budget += fee;
        const cleanedSeller = cleanupPromotionAfterDepartures({
          roster: seller.roster,
          tagTeams: seller.tagTeams ?? [],
          championships: seller.championships,
          departingWrestlerIds: [target.id],
          week: state.week,
          reasonLabel: 'venta de contrato',
        });
        seller.roster = cleanedSeller.roster;
        seller.tagTeams = cleanedSeller.tagTeams;
        seller.championships = cleanedSeller.championships;
        const mainSellerHolder = seller.championships[0]?.holderId
          ? seller.roster.find((w) => w.id === seller.championships[0].holderId)?.name
          : undefined;
        seller.championName = mainSellerHolder ?? 'Vacante';
        seller.topStars = [...seller.roster]
          .sort((a, b) => b.skill + b.popularity - (a.skill + a.popularity))
          .slice(0, 5);
        seller.lastHeadline = `${target.name} rescindió su vínculo con ${seller.name} rumbo a ${state.brand.name}.`;
        roster.unshift(
          recordCompanyTransferStint(
            {
              ...sanitizeDepartingWrestler(target, 'player'),
              originLeagueId: undefined,
              originLeagueName: undefined,
              contractWeeks: 48,
              morale: 86,
              psychology: { ...target.psychology, careerSatisfaction: 86 },
              contract: {
                ...target.contract,
                signedWeek: state.week,
                durationMonths: 12,
                expiryWeek: state.week + 48,
                renewalStatus: 'aceptada',
              },
            },
            {
              week: state.week,
              newPromotionId: 'player',
              newPromotionName: state.brand.name,
              type: 'traspaso',
              exitReason: `Rescisión desde ${seller.name}`,
            }
          )
        );
        worldNews.unshift({
          id: `wn_rebuy_${state.week}_${target.id}`,
          week: state.week,
          leagueId: seller.id,
          leagueName: seller.name,
          country: seller.country,
          scope: seller.country === state.brand.country ? 'nacional' : 'internacional',
          category: 'fichaje',
          wrestlerId: target.id,
          wrestlerName: target.name,
          headline: `¡Golpe en el mercado! ${target.name} deja ${seller.name} por ${state.brand.name}`,
          detail: `Operación cerrada en $${fee.toLocaleString('es-ES')}${visa > 0 ? ` (+$${visa.toLocaleString('es-ES')} visado)` : ''}.`,
        });
        feedback = `Rescisión cerrada (-$${(fee + visa).toLocaleString('es-ES')}): ${target.name} se une 12 meses.`;
      }
      break;
    }
    case 're_leak': {
      prestige = Math.min(100, prestige + 2);
      const seller = leagues.find((l) => l.id === evt.targetLeagueId);
      if (seller) {
        seller.lockerRoomMood = 'tenso';
        seller.roster = seller.roster.map((w) => shiftWrestlerMorale(w, -6, 30));
        worldNews.unshift({
          id: `wn_releak_${state.week}_${seller.id}`,
          week: state.week,
          leagueId: seller.id,
          leagueName: seller.name,
          country: seller.country,
          scope: seller.country === state.brand.country ? 'nacional' : 'internacional',
          category: 'crisis',
          headline: `Filtran malestar interno en el vestidor de ${seller.name}`,
          detail: `La prensa reporta descontento en ${seller.city}; varias figuras escuchan propuestas externas.`,
        });
      }
      feedback = 'Crisis filtrada al circuito: +2 Prestigio y vestidor rival más tenso.';
      break;
    }
    case 'rfs_acquire': {
      const seller = leagues.find((l) => l.id === evt.targetLeagueId);
      const target = seller?.roster.find((w) => w.id === evt.involvedWrestlerId);
      const fee = evt.retentionCost ?? 28000;
      if (seller && target) {
        const visa = calculateVisaCost(target, state.brand.country);
        budget -= fee + visa;
        seller.budget += fee;
        const cleanedSeller = cleanupPromotionAfterDepartures({
          roster: seller.roster,
          tagTeams: seller.tagTeams ?? [],
          championships: seller.championships,
          departingWrestlerIds: [target.id],
          week: state.week,
          reasonLabel: 'venta financiera',
        });
        seller.roster = cleanedSeller.roster;
        seller.tagTeams = cleanedSeller.tagTeams;
        seller.championships = cleanedSeller.championships;
        const mainSellerHolder = seller.championships[0]?.holderId
          ? seller.roster.find((w) => w.id === seller.championships[0].holderId)?.name
          : undefined;
        seller.championName = mainSellerHolder ?? 'Vacante';
        seller.topStars = [...seller.roster]
          .sort((a, b) => b.skill + b.popularity - (a.skill + a.popularity))
          .slice(0, 5);
        roster.unshift(
          recordCompanyTransferStint(
            {
              ...sanitizeDepartingWrestler(target, 'player'),
              originLeagueId: undefined,
              originLeagueName: undefined,
              contractWeeks: 48,
              contract: {
                ...target.contract,
                signedWeek: state.week,
                durationMonths: 12,
                expiryWeek: state.week + 48,
                renewalStatus: 'aceptada',
              },
            },
            {
              week: state.week,
              newPromotionId: 'player',
              newPromotionName: state.brand.name,
              type: 'traspaso',
              exitReason: `Compra de ficha desde ${seller.name}`,
            }
          )
        );
        worldNews.unshift({
          id: `wn_rfs_${state.week}_${target.id}`,
          week: state.week,
          leagueId: seller.id,
          leagueName: seller.name,
          country: seller.country,
          scope: seller.country === state.brand.country ? 'nacional' : 'internacional',
          category: 'fichaje',
          wrestlerId: target.id,
          wrestlerName: target.name,
          headline: `${seller.name} vende la ficha de ${target.name} a ${state.brand.name}`,
          detail: `La operación de $${fee.toLocaleString('es-ES')} inyecta aire financiero a ${seller.shortCode}.`,
        });
        feedback = `Fichaje oportunista completado (-$${(fee + visa).toLocaleString('es-ES')}): ${target.name} llega al elenco.`;
      }
      break;
    }
    case 'rfs_undercut':
      budget += 15000;
      prestige = Math.min(100, prestige + 2);
      feedback = 'Patrocinadores regionales captados: +$15,000 y +2 Prestigio.';
      break;
    case 'fdc_showcase': {
      budget -= 12000;
      prestige = Math.min(100, prestige + 4);
      fans += 3800;
      nextShowRatingMod += 0.28;
      const rival = leagues.find((l) => l.id === evt.targetLeagueId);
      if (rival) {
        worldNews.unshift({
          id: `wn_fdc_${state.week}_${rival.id}`,
          week: state.week,
          leagueId: rival.id,
          leagueName: rival.name,
          country: rival.country,
          scope: rival.country === state.brand.country ? 'nacional' : 'internacional',
          category: 'alianza',
          headline: `Cruce mediático entre ${state.brand.name} y ${rival.name}`,
          detail: `Ambos campeones encendieron las redes previas al show semanal.`,
        });
      }
      feedback = 'Especial de prensa lanzado (-$12,000): +4 Prestigio, +3,800 Fans y +0.28★.';
      break;
    }
    case 'fdc_defend_brand':
      roster = roster.map((w) => ({
        ...shiftWrestlerMorale(w, 8),
        momentum: w.id === evt.involvedWrestlerId ? Math.min(100, w.momentum + 8) : w.momentum,
      }));
      feedback = 'Orgullo interno reforzado: +8 Moral al vestidor y +8 Momentum a tu referente.';
      break;
    case 'rpw_counter': {
      const cost = evt.retentionCost ?? 14000;
      budget -= cost;
      roster = roster.map((w) => {
        if (w.id !== evt.involvedWrestlerId) return w;
        const shifted = shiftWrestlerMorale(w, 12);
        return {
          ...shifted,
          contractWeeks: shifted.contractWeeks + 10,
          contract: { ...shifted.contract, expiryWeek: shifted.contract.expiryWeek + 10 },
          psychology: {
            ...shifted.psychology,
            boardTrust: Math.min(100, shifted.psychology.boardTrust + 10),
          },
        };
      });
      feedback = `Blindaje aplicado (-$${cost.toLocaleString('es-ES')}): +10 semanas y +12 Moral.`;
      break;
    }
    case 'rpw_fee':
      budget += 10000;
      prestige = Math.min(100, prestige + 1);
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId ? shiftWrestlerMorale(w, -6) : w
      );
      feedback = 'Compensación interligas cobrada: +$10,000 y +1 Prestigio (-6 Moral al bloqueado).';
      break;
    case 'ateam_form': {
      const mA = roster.find((w) => w.id === evt.involvedWrestlerId);
      const mB = roster.find((w) => w.id === evt.secondaryWrestlerId);
      if (mA && mB && mA.id !== mB.id && mA.gender === mB.gender) {
        const usedNames = new Set(tagTeams.map((t) => t.name.toLowerCase()));
        const cleanName = sanitizeTagTeamName(
          evt.suggestedTeamName || 'Fuerza Conjunta',
          mA,
          mB,
          `tt_evt_${state.week}`,
          usedNames
        );
        const newTeamId = `tt_evt_${state.week}_${mA.id}_${mB.id}`;
        tagTeams.push({
          id: newTeamId,
          promotionId: 'player',
          name: cleanName,
          memberIds: [mA.id, mB.id],
          chemistry: 78,
          wins: 0,
          losses: 0,
          finisher: evt.suggestedTeamFinisher || 'Impacto Conjunto Estelar',
          active: true,
        });
        roster = roster.map((w) =>
          w.id === mA.id || w.id === mB.id
            ? {
                ...shiftWrestlerMorale(w, 8),
                tagTeamId: newTeamId,
                momentum: Math.min(100, w.momentum + 5),
              }
            : w
        );
        const synced = syncRosterTagTeams(roster, tagTeams, 'player');
        roster = synced.roster;
        tagTeams = synced.tagTeams;
        fans += 1500;
        worldNews.unshift({
          id: `wn_ateam_${state.week}_${newTeamId}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'alianza',
          wrestlerId: mA.id,
          wrestlerName: cleanName,
          headline: `Nueva dupla oficial en ${state.brand.name}: "${cleanName}"`,
          detail: `${mA.name} y ${mB.name} unen fuerzas en la división de parejas ante la afición.`,
        });
        feedback = `Pareja oficial "${cleanName}" creada (+8 Moral, +1,500 Fans).`;
      }
      break;
    }
    case 'ateam_solo':
      budget += 5000;
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId || w.id === evt.secondaryWrestlerId
          ? { ...w, momentum: Math.min(100, w.momentum + 6) }
          : w
      );
      feedback = 'Enfoque individual mantenido (+6 Momentum a ambos y +$5,000 promocionales).';
      break;
    case 'eriv_ignite': {
      if (evt.involvedWrestlerId && evt.secondaryWrestlerId) {
        const wA = roster.find((w) => w.id === evt.involvedWrestlerId);
        const wB = roster.find((w) => w.id === evt.secondaryWrestlerId);
        const existing = findRivalryBetween(rivalries, evt.involvedWrestlerId, evt.secondaryWrestlerId);
        if (existing) {
          existing.heat = Math.min(100, existing.heat + 28);
        } else {
          rivalries.push({
            id: `riv_evt_${state.week}_${evt.involvedWrestlerId}`,
            wrestlerAId: evt.involvedWrestlerId,
            wrestlerBId: evt.secondaryWrestlerId,
            heat: 48,
            weeksActive: 1,
            resolved: false,
            titleInvolved: false,
            category: 'personal',
            stage: 'escalada',
            originNote: 'Cruce mediático en prensa',
          });
        }
        nextShowRatingMod += 0.15;
        if (wA && wB) {
          worldNews.unshift({
            id: `wn_eriv_${state.week}_${wA.id}`,
            week: state.week,
            leagueId: 'player',
            leagueName: state.brand.name,
            country: state.brand.country,
            scope: 'nacional',
            category: 'historia_interna',
            wrestlerId: wA.id,
            wrestlerName: `${wA.name} vs ${wB.name}`,
            headline: `¡Guerra abierta en ${state.brand.name}! ${wA.name} vs. ${wB.name}`,
            detail: `La dirección aprobó convertir sus roces mediáticos en una rivalidad estelar en pantalla.`,
          });
        }
      }
      feedback = '¡Rivalidad oficial activada (48% calor) con +0.15★ de expectación!';
      break;
    }
    case 'eriv_cool':
      roster = roster.map((w) => shiftWrestlerMorale(w, 6));
      feedback = 'Tensión calmada tras bastidores: +6 Moral general.';
      break;
    case 'vet_lead':
      budget -= 4000;
      roster = roster.map((w) => {
        const shifted = shiftWrestlerMorale(w, 8);
        return {
          ...shifted,
          psychology: {
            ...shifted.psychology,
            boardTrust: Math.min(100, shifted.psychology.boardTrust + 2),
          },
        };
      });
      feedback = 'Liderazgo veterano respaldado (-$4,000): +8 Moral a todo el elenco.';
      break;
    case 'vet_rookie':
      roster = roster.map((w) =>
        w.id === evt.secondaryWrestlerId
          ? {
              ...w,
              momentum: Math.min(100, w.momentum + 10),
              popularity: Math.min(99, w.popularity + 3),
            }
          : w
      );
      feedback = 'Impulso creativo otorgado al talento joven (+10 Momentum y +3 Popularidad).';
      break;
    case 'doc_open':
      budget += 9500;
      fans += 2000;
      prestige = Math.min(100, prestige + 1);
      roster = roster.map((w) => shiftWrestlerMorale(w, -5));
      feedback = 'Documental emitido: +$9,500, +2,000 Fans y +1 Prestigio (-5 Moral por cámaras).';
      break;
    case 'doc_focus':
      roster = roster.map((w) => ({
        ...shiftWrestlerMorale(w, 8),
        stamina: Math.min(100, w.stamina + 8),
      }));
      feedback = 'Privacidad protegida: +8 Moral y +8% Energía al vestidor.';
      break;
    case 'phy_invest':
      budget -= 7500;
      roster = roster.map((w) => ({
        ...w,
        stamina: Math.min(100, w.stamina + 14),
        injuredWeeks: w.injuredWeeks > 0 ? Math.max(0, w.injuredWeeks - 1) : 0,
      }));
      feedback = 'Fisioterapia aplicada (-$7,500): +14% Energía y recuperación acelerada.';
      break;
    case 'phy_save':
      roster = roster.map((w) => shiftWrestlerMorale(w, 4));
      feedback = 'Protocolo estándar mantenido (+4 Moral en el vestidor).';
      break;
    case 'scare_rest': {
      const target = roster.find((w) => w.id === evt.involvedWrestlerId);
      if (target) {
        roster = roster.map((w) =>
          w.id === target.id
            ? {
                ...w,
                injuredWeeks: Math.max(1, w.injuredWeeks),
                psychology: {
                  ...w.psychology,
                  boardTrust: Math.min(100, w.psychology.boardTrust + 8),
                },
              }
            : w
        );
        worldNews.unshift({
          id: `wn_scare_${state.week}_${target.id}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'lesion',
          wrestlerId: target.id,
          wrestlerName: target.name,
          headline: `Baja preventiva en ${state.brand.name}: ${target.name} (1 sem.)`,
          detail: `Tras una torcedura en los entrenamientos semanales, la directiva priorizó su recuperación.`,
        });
        feedback = `${target.name} toma 1 semana de reposo médico (+8 Confianza).`;
      }
      break;
    }
    case 'scare_therapy':
      budget -= 6500;
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId
          ? {
              ...w,
              momentum: Math.min(100, w.momentum + 5),
              stamina: Math.max(20, w.stamina - 8),
            }
          : w
      );
      feedback = 'Terapia intensiva aplicada (-$6,500): disponible para la cartelera (-8% Energía).';
      break;
    case 'betray_greenlight': {
      const turner = roster.find((w) => w.id === evt.involvedWrestlerId);
      const victim = roster.find((w) => w.id === evt.secondaryWrestlerId);
      if (turner) {
        const nextAlign = turner.alignment === 'Face' ? 'Heel' : 'Face';
        roster = roster.map((w) =>
          w.id === turner.id
            ? {
                ...w,
                alignment: nextAlign,
                momentum: Math.min(100, w.momentum + 8),
                popularity: Math.min(99, w.popularity + 2),
              }
            : w
        );
        if (victim && !findRivalryBetween(rivalries, turner.id, victim.id)) {
          rivalries.push({
            id: `riv_betray_${state.week}_${turner.id}`,
            wrestlerAId: turner.id,
            wrestlerBId: victim.id,
            heat: 52,
            weeksActive: 1,
            resolved: false,
            titleInvolved: false,
            category: 'personal',
            stage: 'escalada',
            originNote: `Traición creativa hacia ${victim.name}`,
          });
        }
        nextShowRatingMod += 0.2;
        worldNews.unshift({
          id: `wn_betray_${state.week}_${turner.id}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'historia_interna',
          wrestlerId: turner.id,
          wrestlerName: turner.name,
          headline: `¡Giro impactante en ${state.brand.name}! ${turner.name} cambia a ${nextAlign}`,
          detail: victim
            ? `Traicionó a ${victim.name} en plena planificación y desata nueva rivalidad estelar.`
            : `Estrena faceta ${nextAlign} en busca de la cima.`,
        });
        feedback = `Giro a ${nextAlign} aprobado para ${turner.name} (+0.20★ en el próximo show).`;
      }
      break;
    }
    case 'betray_loyalty':
      roster = roster.map((w) => {
        const shifted = shiftWrestlerMorale(w, 6);
        return w.id === evt.involvedWrestlerId || w.id === evt.secondaryWrestlerId
          ? {
              ...shifted,
              psychology: {
                ...shifted.psychology,
                loyalty: Math.min(100, shifted.psychology.loyalty + 5),
              },
            }
          : shifted;
      });
      feedback = 'Cohesión mantenida (+6 Moral al elenco y +5 Lealtad).';
      break;
    case 'cdisp_clash': {
      const wA = roster.find((w) => w.id === evt.involvedWrestlerId);
      const wB = roster.find((w) => w.id === evt.secondaryWrestlerId);
      nextShowRatingMod += 0.2;
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId || w.id === evt.secondaryWrestlerId
          ? { ...w, momentum: Math.min(100, w.momentum + 10) }
          : w
      );
      if (wA && wB) {
        worldNews.unshift({
          id: `wn_cdisp_${state.week}_${wA.id}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'oportunidad',
          wrestlerId: wA.id,
          wrestlerName: `${wA.name} vs ${wB.name}`,
          headline: `Carrera al Retador #1 en ${state.brand.name}: ${wA.name} y ${wB.name} chocan en prensa`,
          detail: `Ambos reclaman la oportunidad estelar y llegan encendidos al show (+10 Momentum).`,
        });
      }
      feedback = 'Cruce promocional explosivo (+10 Momentum a ambos y +0.20★ show).';
      break;
    }
    case 'cdisp_open':
      fans += 1600;
      prestige = Math.min(100, prestige + 1);
      feedback = 'Clasificatorio abierto anunciado (+1,600 Fans y +1 Prestigio).';
      break;
    case 'gala_attend': {
      const wA = roster.find((w) => w.id === evt.involvedWrestlerId);
      budget -= 4500;
      prestige = Math.min(100, prestige + 2);
      fans += 2200;
      roster = roster.map((w) => shiftWrestlerMorale(w, 5));
      worldNews.unshift({
        id: `wn_gala_${state.week}`,
        week: state.week,
        leagueId: 'player',
        leagueName: state.brand.name,
        country: state.brand.country,
        scope: 'nacional',
        category: 'alianza',
        wrestlerId: wA?.id,
        wrestlerName: wA?.name,
        headline: `${state.brand.name} brilla en gala comunitaria en ${state.brand.city}`,
        detail: `La iniciativa encabezada por ${wA?.name ?? 'el elenco'} reforzó la imagen de la compañía.`,
      });
      feedback = 'Gala benéfica exitosa (-$4,500): +2 Prestigio, +2,200 Fans y +5 Moral.';
      break;
    }
    case 'gala_clip':
      budget += 4000;
      prestige = Math.min(100, prestige + 1);
      feedback = 'Subasta digital solidaria cerrada (+$4,000 y +1 Prestigio).';
      break;
    case 'fan_qa':
      fans += 2000;
      budget += 7000;
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId
          ? {
              ...w,
              popularity: Math.min(99, w.popularity + 3),
              momentum: Math.min(100, w.momentum + 4),
              stamina: Math.max(20, w.stamina - 8),
            }
          : w
      );
      feedback = 'Q&A multitudinario (+2,000 Fans, +$7,000, +3 Popularidad, -8% Energía).';
      break;
    case 'fan_prep':
      roster = roster.map((w) => {
        if (w.id !== evt.involvedWrestlerId) return w;
        const shifted = shiftWrestlerMorale(w, 4);
        return {
          ...shifted,
          stamina: Math.min(100, shifted.stamina + 12),
          psychology: {
            ...shifted.psychology,
            boardTrust: Math.min(100, shifted.psychology.boardTrust + 4),
          },
        };
      });
      feedback = 'Concentración en camerino (+12% Energía, +4 Moral y +4 Confianza).';
      break;
    case 'try_fund':
      budget -= 6000;
      prestige = Math.min(100, prestige + 1);
      roster = roster.map((w) => {
        if (w.id === evt.involvedWrestlerId) {
          const sk = Math.min(96, w.skill + 2);
          return { ...w, skill: sk, ovr: calculateWrestlerOvr({ ...w, skill: sk }) };
        }
        return w;
      });
      feedback = 'Sparring financiado (-$6,000): +2 Lucha a la promesa y +1 Prestigio.';
      break;
    case 'try_stream':
      budget += 6500;
      fans += 1000;
      feedback = 'Resumen de pruebas emitido (+$6,500 y +1,000 Fans).';
      break;
    case 'cw_talk':
    case 'cw_talk_respect': {
      const target = roster.find((w) => w.id === evt.involvedWrestlerId);
      if (target) {
        const isRespectTalk = optionId === 'cw_talk_respect';
        const motivationBonus = isRespectTalk
          ? target.motivation === 'Lealtad' ||
            target.motivation === 'Liderazgo' ||
            target.personality === 'Líder Noble' ||
            target.personality === 'Veterano Estratega' ||
            target.personality === 'Temerario Carismático'
            ? 14
            : target.motivation === 'Dinero'
            ? -8
            : 4
          : target.motivation === 'Ambición' ||
            target.motivation === 'Popularidad' ||
            target.motivation === 'Competitividad' ||
            target.motivation === 'Legado'
          ? 14
          : 4;
        const targetMorale = target.morale ?? target.psychology.careerSatisfaction;
        const persuasionScore =
          targetMorale * 0.45 +
          target.psychology.loyalty * 0.3 +
          target.psychology.boardTrust * 0.3 +
          motivationBonus;
        const trustsProject =
          persuasionScore >= 46 ||
          targetMorale >= 40 ||
          target.psychology.loyalty >= 55;
        if (trustsProject) {
          const moraleBoost = isRespectTalk ? 12 : 15;
          roster = roster.map((w) => {
            if (w.id !== target.id) return w;
            const shifted = shiftWrestlerMorale(w, moraleBoost);
            return {
              ...shifted,
              momentum: Math.min(100, shifted.momentum + 6),
              satisfactionLog: {
                ...shifted.satisfactionLog,
                wantsToLeave: false,
                refusesRenewal: false,
              },
              contract: isRespectTalk
                ? shifted.contract
                : {
                    ...shifted.contract,
                    promisedTitleShot: true,
                    promiseDeadlineWeek: state.week + 10,
                  },
              psychology: {
                ...shifted.psychology,
                loyalty: Math.min(100, shifted.psychology.loyalty + (isRespectTalk ? 8 : 6)),
                boardTrust: Math.min(100, shifted.psychology.boardTrust + 10),
              },
            };
          });
          feedback = isRespectTalk
            ? `¡Charla franca exitosa! ${target.name} valoró tu respeto y decide quedarse (+12 Moral, +8 Lealtad y +6 Momentum).`
            : `¡Charla exitosa! Convenciste a ${target.name} de quedarse (+15 Moral, +10 Confianza y meta titular en 10 sem.).`;
        } else {
          const cleaned = cleanupPromotionAfterDepartures({
            roster,
            tagTeams,
            championships,
            rivalries,
            booking,
            departingWrestlerIds: [target.id],
            week: state.week,
            reasonLabel: 'ruptura contractual',
          });
          roster = cleaned.roster;
          tagTeams = cleaned.tagTeams;
          championships = cleaned.championships;
          rivalries = cleaned.rivalries;
          booking = cleaned.booking;

          freeAgents.unshift({
            ...sanitizeDepartingWrestler(target, undefined),
            originLeagueId: undefined,
            originLeagueName: undefined,
            morale: 64,
            psychology: { ...target.psychology, careerSatisfaction: 64, boardTrust: 62 },
          });
          worldNews.unshift({
            id: `wn_cwalk_${state.week}_${target.id}`,
            week: state.week,
            leagueId: 'player',
            leagueName: state.brand.name,
            country: state.brand.country,
            scope: 'nacional',
            category: 'crisis',
            wrestlerId: target.id,
            wrestlerName: target.name,
            headline: `¡Ruptura en ${state.brand.name}! ${target.name} rescinde y queda libre`,
            detail: `Pese a la reunión privada con la gerencia, ${target.name} rompió su contrato y entra al mercado de agentes libres.`,
          });
          feedback = `${target.name} rechazó la tregua tras la charla, rompió su contrato y pasó a Agentes Libres.`;
        }
      }
      break;
    }
    case 'cw_bonus': {
      const target = roster.find((w) => w.id === evt.involvedWrestlerId);
      const cost = evt.retentionCost ?? 8000;
      if (target) {
        budget -= cost;
        const newSalary = Math.min(250000, Math.round((target.salary * 1.15) / 100) * 100);
        roster = roster.map((w) => {
          if (w.id !== target.id) return w;
          const shifted = shiftWrestlerMorale(w, 18);
          return {
            ...shifted,
            salary: newSalary,
            contractWeeks: shifted.contractWeeks + 12,
            satisfactionLog: {
              ...shifted.satisfactionLog,
              wantsToLeave: false,
              refusesRenewal: false,
            },
            contract: {
              ...shifted.contract,
              salary: newSalary,
              expiryWeek: shifted.contract.expiryWeek + 12,
              renewalStatus: 'aceptada',
            },
            psychology: {
              ...shifted.psychology,
              boardTrust: Math.min(100, shifted.psychology.boardTrust + 12),
            },
          };
        });
        feedback = `Acuerdo de paz firmado con ${target.name} (-$${cost.toLocaleString('es-ES')}): +15% salario, +12 sem. y +18 Moral.`;
      }
      break;
    }
    case 'cw_release': {
      const target = roster.find((w) => w.id === evt.involvedWrestlerId);
      if (target) {
        const cleaned = cleanupPromotionAfterDepartures({
          roster,
          tagTeams,
          championships,
          rivalries,
          booking,
          departingWrestlerIds: [target.id],
          week: state.week,
          reasonLabel: 'rescisión',
        });
        roster = cleaned.roster.map((w) => shiftWrestlerMorale(w, 4));
        tagTeams = cleaned.tagTeams;
        championships = cleaned.championships;
        rivalries = cleaned.rivalries;
        booking = cleaned.booking;

        freeAgents.unshift({
          ...sanitizeDepartingWrestler(target, undefined),
          originLeagueId: undefined,
          originLeagueName: undefined,
          morale: 72,
          psychology: { ...target.psychology, careerSatisfaction: 72, boardTrust: 70 },
        });
        worldNews.unshift({
          id: `wn_crel_${state.week}_${target.id}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'crisis',
          wrestlerId: target.id,
          wrestlerName: target.name,
          headline: `${target.name} rescinde su vínculo con ${state.brand.name}`,
          detail: `Ambas partes acordaron liberar el contrato; ${target.name} ya escucha ofertas en la agencia libre.`,
        });
        feedback = `${target.name} quedó en libertad hacia Agentes Libres (+4 Moral vestidor).`;
      }
      break;
    }
    default: {
      const orgRes = applyOrganicDramaEventChoice(optionId, evt, {
        state,
        roster,
        tagTeams,
        factions,
        rivalries,
      });
      if (orgRes.handled) {
        budget += orgRes.budgetDelta;
        fans += orgRes.fansDelta;
        prestige = Math.max(0, Math.min(100, prestige + orgRes.prestigeDelta));
        nextShowRatingMod += orgRes.nextShowRatingModDelta;
        roster = orgRes.roster;
        tagTeams = orgRes.tagTeams;
        factions = orgRes.factions;
        rivalries = orgRes.rivalries;
        if (orgRes.newsItems.length > 0) {
          worldNews.unshift(...orgRes.newsItems);
        }
        feedback = orgRes.feedback;
      }
      break;
    }
  }

  const synced = syncRosterTagTeams(roster, tagTeams, 'player');
  const syncedFactionsRes = syncRosterFactions(synced.roster, factions, 'player');
  roster = syncWrestlerTitles(
    syncedFactionsRes.roster.map((w) => ({
      ...w,
      ovr: calculateWrestlerOvr(w),
      initialOvr: w.initialOvr ?? w.ovr,
      initialMomentum: w.initialMomentum ?? w.momentum,
    })),
    championships
  );
  tagTeams = synced.tagTeams;
  factions = syncedFactionsRes.factions;

  const nextEventCooldowns = {
    ...(state.eventCooldowns ?? {}),
    [evt.category]: state.week,
    ...(evt.templateId ? { [`tpl_${evt.templateId}`]: state.week } : {}),
  };

  return {
    nextState: {
      ...state,
      budget,
      fans,
      prestige,
      roster,
      tagTeams,
      factions,
      academyProspects,
      freeAgents,
      retiredLegends,
      leagues,
      championships,
      booking,
      rivalries,
      gm,
      gmLeagueRelations,
      worldNews: worldNews.slice(0, 50),
      nextShowRatingMod,
      nextShowCrowdMod,
      eventCooldowns: nextEventCooldowns,
      pendingEvent: null,
    },
    feedback,
  };
}

export function simulateWeekShow(state: CareerState): {
  nextState: CareerState;
  outcome: ShowOutcome;
} {
  const persistentSeed =
    typeof state.campaignSeed === 'number' && Number.isFinite(state.campaignSeed) && state.campaignSeed > 0
      ? state.campaignSeed >>> 0
      : hashStringToSeed(`${state.brand.managedCompanyId ?? state.brand.shortCode}:${state.brand.name}`);
  const showSeed = deriveSubSystemSeed(persistentSeed, state.week, 'show');
  return withSeededEngineRandom(
    showSeed,
    () => simulateWeekShowInner({ ...state, campaignSeed: persistentSeed }),
    { preserveInjected: true }
  );
}

function simulateWeekShowInner(state: CareerState): {
  nextState: CareerState;
  outcome: ShowOutcome;
} {
  const eventCtx = getActiveShowEventContext(state);
  const isPPV = eventCtx.isPPV;
  const useDepth = state.managementDepthEnabled === true;
  const useEconomyDepth = state.economyDepthEnabled === true;
  const useLivingUniverse = state.livingUniverseEnabled === true;
  const useCareerEvents = state.careerEventsEnabled === true;
  const tvTermsProfile = getTvTermsModifiers(state.tvContractTerms, useEconomyDepth);
  const arena = ARENA_TIERS[state.arenaTierIndex];
  const tvDeal = TV_DEALS[state.tvDealIndex];
  const gmBonuses = getGmGameplayBonuses(state.gm);
  const collabLeague = state.activeCollabLeagueId
    ? state.leagues.find((l) => l.id === state.activeCollabLeagueId)
    : undefined;

  const showTitle = collabLeague
    ? `${state.brand.name} × ${collabLeague.name}: Evento Global`
    : eventCtx.showType !== 'semanal'
    ? eventCtx.eventTitle
    : isPPV
    ? `${state.brand.name}: Gran Evento Semana ${state.week}`
    : `${state.brand.name} Live — Semana ${state.week}`;

  let roster: Wrestler[] = state.roster.map((w) => ({
    ...w,
    initialOvr: w.initialOvr ?? w.ovr,
    prevOvr: w.ovr,
    initialMomentum: w.initialMomentum ?? w.momentum,
    prevMomentum: w.momentum,
    psychology: { ...w.psychology },
    contract: { ...w.contract, clauses: [...w.contract.clauses] },
    satisfactionLog: { ...w.satisfactionLog },
    aspirations: (w.aspirations ?? []).map((a) => ({ ...a })),
    recentMatches: (w.recentMatches ?? []).map((m) => ({ ...m })),
    careerStats: w.careerStats ? { ...w.careerStats } : undefined,
    careerMilestones: w.careerMilestones ? [...w.careerMilestones] : undefined,
    companyStints: w.companyStints ? w.companyStints.map((st) => ({ ...st })) : undefined,
  }));
  let tagTeams = (state.tagTeams ?? []).map((t) => ({ ...t }));
  let championships = state.championships.map((c) => ({
    ...c,
    history: [...c.history],
    reignHistory: [...(c.reignHistory ?? [])],
    contenderIds: [...(c.contenderIds ?? [])],
    stats: { ...(c.stats ?? { totalReigns: 0, longestReignWeeks: 0, bestDefenseRating: 0 }) },
  }));
  let rivalries: Rivalry[] = state.rivalries.map((r) => ({ ...r }));
  const pairEncounters: Record<string, number> = { ...state.pairEncounters };
  const recentPairWeeks: Record<string, number[]> = { ...(state.recentPairWeeks ?? {}) };
  const bookedThisShowCounts = new Map<string, number>();
  const activeFactionIdsThisWeek = new Set<string>();
  const findW = (id: string | null | undefined) => roster.find((w) => w.id === id) ?? null;

  const segments: SegmentOutcome[] = [];
  const playerNewsItems: WorldNewsItem[] = [];
  let stipulationExpenses = 0;
  let winBonusExpense = 0;
  let segmentCashTotal = 0;
  let fundraisingThisShow = 0;
  let sponsorActivationsThisShow = 0;
  let hotPotatoIncidents = 0;
  let historicRivalryBonus = false;
  let ppvRivalryPayoff = false;
  let maxActiveRivalryHeat = 0;
  let repeatedMatchCount = 0;
  let hasDoubleDuty = false;
  let contenderMatchCount = 0;

  // Segment diversity & repetition tracking
  const usedSignatures = new Set<string>();
  let duplicateSegmentCount = 0;
  for (const s of state.booking) {
    if (s.category === 'combate' && s.wrestlerAId && s.wrestlerBId) {
      const sig = `M:${s.matchType}`;
      if (usedSignatures.has(sig)) duplicateSegmentCount += 1;
      usedSignatures.add(sig);
    } else if (s.category === 'segmento' && s.wrestlerAId) {
      const sig = `P:${s.promoType}`;
      if (usedSignatures.has(sig)) duplicateSegmentCount += 1;
      usedSignatures.add(sig);
    }
  }
  const mainEventBookingIdx = findMainEventIndex(state.booking);

  for (const slot of state.booking) {
    const wA = findW(slot.wrestlerAId);
    const wB = findW(slot.wrestlerBId);

    if (slot.category === 'segmento') {
      if (!wA) continue;
      const needsTwo = segmentNeedsTwoWrestlers(slot.promoType);
      if (needsTwo && !wB) continue;

      if (slot.promoType === 'Activación de Marca') {
        sponsorActivationsThisShow += 1;
        const sponsor =
          SPONSOR_BRANDS.find((sp) => sp.id === slot.sponsorId) ?? SPONSOR_BRANDS[0];
        const starFactor = (wA.charisma * 0.55 + wA.popularity * 0.45) / 100;
        const evalResult = evaluateSponsorActivationBooking({
          activationPayout: sponsor.activationPayout,
          isActiveSponsor: state.activeSponsorIds.includes(sponsor.id),
          activationIndexInShow: sponsorActivationsThisShow,
          starFactor,
        });
        const earned = evalResult.earned;
        segmentCashTotal += earned;
        if (evalResult.popDelta !== 0) {
          wA.popularity = Math.min(99, Math.max(10, wA.popularity + evalResult.popDelta));
        }
        if (evalResult.momentumDelta !== 0) {
          wA.momentum = Math.min(100, Math.max(10, wA.momentum + evalResult.momentumDelta));
        }
        if (evalResult.moraleDelta !== 0) {
          Object.assign(wA, shiftWrestlerMorale(wA, evalResult.moraleDelta, 15));
        }
        wA.lastBookedWeek = state.week;

        const baseRating = 1.9 + (wA.charisma / 100) * 1.25 + (wA.mic / 100) * 0.75 + evalResult.ratingDelta;
        const rating = Number(
          Math.max(1.1, Math.min(4.2, baseRating)).toFixed(2)
        );
        const highlights: string[] = evalResult.isAbused
          ? [evalResult.note, `${wA.name} (${evalResult.moraleDelta} Moral)`]
          : [
              `+$${earned.toLocaleString('es-ES')} recaudados`,
              evalResult.isActiveSponsor
                ? `${wA.name} (+${evalResult.momentumDelta} Momentum, +${evalResult.popDelta} Pop)`
                : `Patrocinador invitado (tope semanal)`,
            ];
        segments.push({
          slotIndex: slot.slotIndex,
          slotLabel: slot.slotLabel,
          category: 'segmento',
          matchOrPromoName: `Activación ${sponsor.name} con ${wA.name}`,
          participants: [wA.name],
          starRating: rating,
          crowdReaction: evalResult.isAbused
            ? `El público abuchea la saturación comercial de ${sponsor.name}.`
            : evalResult.isActiveSponsor
            ? `Segmento comercial de ${sponsor.name} bien recibido por los fans.`
            : `Mención invitada de ${sponsor.name}: interés moderado del público.`,
          storyNarrative: evalResult.isAbused
            ? `La directiva intentó exprimir una activación adicional con ${sponsor.name} y ${wA.name}; el público respondió con abucheos y el ingreso fue $0.`
            : `${wA.name} encabezó la activación en vivo de ${sponsor.name}, generando $${earned.toLocaleString('es-ES')} directos para las arcas de la liga${evalResult.isActiveSponsor ? '' : ' (tarifa de invitado)'}.`,
          highlights,
          rivalryHeatDelta: 0,
          activationRevenue: earned,
        });
        continue;
      }

      if (slot.promoType === 'Recaudar Fondos / Firmas VIP') {
        fundraisingThisShow += 1;
        const streakWeeks = state.consecutiveFundraisingWeeks ?? 0;
        const isAbused = fundraisingThisShow > 1 || streakWeeks >= 2;
        const baseEarned = 5200 + wA.popularity * 55 + wA.charisma * 25;
        const earned = Math.round(isAbused ? baseEarned * 0.52 : baseEarned);
        segmentCashTotal += earned;
        if (!isAbused) {
          wA.popularity = Math.min(99, wA.popularity + 1);
          Object.assign(wA, shiftWrestlerMorale(wA, 2));
        } else {
          Object.assign(wA, shiftWrestlerMorale(wA, -3, 15));
        }
        wA.lastBookedWeek = state.week;
        const rating = Number(
          Math.max(
            1.4,
            Math.min(3.9, (isAbused ? 1.45 : 2.0) + (wA.charisma / 100) * 1.2)
          ).toFixed(2)
        );
        segments.push({
          slotIndex: slot.slotIndex,
          slotLabel: slot.slotLabel,
          category: 'segmento',
          matchOrPromoName: `Firmas VIP y Recaudación: ${wA.name}`,
          participants: [wA.name],
          starRating: rating,
          crowdReaction: isAbused
            ? 'Abucheos leves: el público percibe exceso de segmentos comerciales.'
            : 'Los aficionados pasaron por la zona VIP por fotos y mercancía.',
          storyNarrative: isAbused
            ? `El abuso de firmas VIP restó ritmo televisivo al show (-48% de retorno y fatiga de grada), aportando solo +$${earned.toLocaleString('es-ES')}.`
            : `${wA.name} convivió con los seguidores y firmó mercancía limitada, sumando +$${earned.toLocaleString('es-ES')} para el presupuesto semanal.`,
          highlights: isAbused
            ? [`+$${earned.toLocaleString('es-ES')} (rendimiento reducido)`, 'Penalización por abuso VIP']
            : [`+$${earned.toLocaleString('es-ES')} recaudados`, '+1 Popularidad'],
          rivalryHeatDelta: 0,
          activationRevenue: earned,
        });
        continue;
      }

      if (slot.promoType === 'Promocionar Luchador') {
        wA.popularity = Math.min(99, wA.popularity + 3);
        wA.momentum = Math.min(100, wA.momentum + 9);
        Object.assign(wA, shiftWrestlerMorale(wA, 5));
        wA.lastBookedWeek = state.week;
        const rating = Number(
          Math.max(2.1, Math.min(4.45, 2.0 + (wA.mic / 100) * 1.15 + (wA.charisma / 100) * 0.95)).toFixed(2)
        );
        segments.push({
          slotIndex: slot.slotIndex,
          slotLabel: slot.slotLabel,
          category: 'segmento',
          matchOrPromoName: `Entrevista y Promoción: ${wA.name}`,
          participants: [wA.name],
          starRating: rating,
          crowdReaction: 'El público conectó con la historia personal del luchador.',
          storyNarrative: `Un emotivo video biográfico y entrevista en el centro del ring presentaron la trayectoria de ${wA.name}, impulsando su popularidad (+3) y Momentum (+9).`,
          highlights: [`${wA.name}: +3 Popularidad, +9 Momentum, +5 Moral`],
          rivalryHeatDelta: 0,
        });
        continue;
      }

      if (slot.promoType === 'Segmento Cómico') {
        roster = roster.map((w) => shiftWrestlerMorale(w, 4));
        const targetA = roster.find((w) => w.id === wA.id)!;
        targetA.charisma = Math.min(99, targetA.charisma + 1);
        targetA.popularity = Math.min(99, targetA.popularity + 2);
        targetA.lastBookedWeek = state.week;
        const rating = Number(
          Math.max(2.0, Math.min(4.35, 1.95 + (targetA.charisma / 100) * 1.5 + (targetA.mic / 100) * 0.65)).toFixed(2)
        );
        segments.push({
          slotIndex: slot.slotIndex,
          slotLabel: slot.slotLabel,
          category: 'segmento',
          matchOrPromoName: `Segmento Cómico en Vestidores: ${targetA.name}`,
          participants: [targetA.name],
          starRating: rating,
          crowdReaction: 'Risas y gran ambiente en toda la arena.',
          storyNarrative: `${targetA.name} protagonizó una hilarante escena tras bastidores que relajó la tensión del vestidor (+4 Moral a todo el roster) y encantó al público.`,
          highlights: ['+4 Moral a todo el roster', `${targetA.name}: +2 Popularidad`],
          rivalryHeatDelta: 0,
        });
        continue;
      }

      if (slot.promoType === 'Cambio de Rol (Turn)') {
        const nextAlign = wA.alignment === 'Face' ? 'Heel' : 'Face';
        wA.alignment = nextAlign;
        wA.momentum = Math.min(100, wA.momentum + 8);
        wA.popularity = Math.min(99, wA.popularity + 2);
        wA.lastBookedWeek = state.week;
        const rating = Number(
          Math.max(2.4, Math.min(4.55, 2.35 + (wA.mic / 100) * 1.05 + (wA.charisma / 100) * 0.95)).toFixed(2)
        );
        segments.push({
          slotIndex: slot.slotIndex,
          slotLabel: slot.slotLabel,
          category: 'segmento',
          matchOrPromoName: `Giro Sorpresa (Cambio a ${nextAlign}): ${wA.name}`,
          participants: [wA.name],
          starRating: rating,
          crowdReaction: '¡La arena quedó en shock absoluto ante el cambio de bando!',
          storyNarrative: `Nadie lo vio venir: ${wA.name} dejó boquiabiertos a los presentes adoptando su nueva postura ${nextAlign} y redefiniendo el rumbo del vestidor.`,
          highlights: [`${wA.name} ahora es ${nextAlign}`, '+8 Momentum, +2 Popularidad'],
          rivalryHeatDelta: 0,
        });
        continue;
      }

      // Two-person Rivalry Promo (Cara a Cara or Ataque Sorpresa)
      if (!wB) continue;
      const isAttack = slot.promoType === 'Ataque Sorpresa (Rivalidad)';
      const avgMic = (wA.mic + wB.mic) / 2;
      const avgChar = (wA.charisma + wB.charisma) / 2;
      const avgPop = (wA.popularity + wB.popularity) / 2;
      let rating = 1.6 + (avgMic / 100) * 1.45 + (avgChar / 100) * 0.85 + (avgPop / 100) * 0.55;
      const highlights: string[] = [];

      if (wA.alignment !== wB.alignment) {
        rating += 0.42;
        highlights.push(`Tensión eléctrica entre ${wA.name} y ${wB.name}`);
      }
      if (state.brand.focus === 'espectaculo') {
        rating += 0.35;
        highlights.push('Bono de marca: Producción de promos');
      }

      const pk = getPairKey(wA.id, wB.id);
      pairEncounters[pk] = (pairEncounters[pk] ?? 0) + 1;
      const encCount = pairEncounters[pk];
      const compat = areWrestlersCompatible(wA, wB);

      let rivalry = findRivalryBetween(rivalries, wA.id, wB.id);
      const heatDelta = isAttack ? 24 : 18;
      if (!rivalry && (isAttack || (compat.compatible && encCount >= 2))) {
        const category: RivalryCategory = wA.style !== wB.style ? 'estilo' : 'personal';
        const initialHeat = Math.min(100, 30 + heatDelta);
        rivalry = {
          id: `riv_${Date.now()}_${slot.slotIndex}`,
          wrestlerAId: wA.id,
          wrestlerBId: wB.id,
          heat: initialHeat,
          weeksActive: 1,
          resolved: false,
          titleInvolved: false,
          category,
          stage: deriveRivalryStage({
            id: '',
            wrestlerAId: wA.id,
            wrestlerBId: wB.id,
            heat: initialHeat,
            weeksActive: 1,
            resolved: false,
            titleInvolved: false,
          }),
          originNote: compat.reason,
        };
        rivalries.push(rivalry);
        highlights.push(`¡Nueva rivalidad encendida entre ${wA.name} y ${wB.name}!`);
      } else if (rivalry) {
        rivalry.heat = Math.min(100, rivalry.heat + heatDelta);
        rivalry.stage = deriveRivalryStage(rivalry);
        highlights.push(`Rivalidad (${rivalry.stage}) sube a ${rivalry.heat}% de calor`);
      }

      if (isAttack) {
        rating += 0.25;
        wB.stamina = Math.max(20, wB.stamina - 8);
      }

      wA.popularity = Math.min(99, wA.popularity + 2);
      wB.popularity = Math.min(99, wB.popularity + 1);
      wA.momentum = Math.min(100, wA.momentum + 5);
      wA.lastBookedWeek = state.week;
      wB.lastBookedWeek = state.week;

      const clampedRating = Number(
        Math.max(1.2, Math.min(4.85, rating + gmBonuses.promoRatingBonus)).toFixed(2)
      );
      const storyNarrative = isAttack
        ? `¡Traición en vivo! ${wA.name} emboscó por la espalda a ${wB.name}, dejando una advertencia brutal ante toda la audiencia.`
        : `${wA.name} y ${wB.name} intercambiaron palabras cargadas de historia en el centro del ring, calentando su inevitable choque.`;

      segments.push({
        slotIndex: slot.slotIndex,
        slotLabel: slot.slotLabel,
        category: 'segmento',
        matchOrPromoName: `${slot.promoType}: ${wA.name} y ${wB.name}`,
        participants: [wA.name, wB.name],
        starRating: clampedRating,
        crowdReaction:
          clampedRating >= 3.9
            ? 'El público coreó cada palabra de pie'
            : 'Reacción intensa y cánticos divididos',
        storyNarrative,
        highlights,
        rivalryHeatDelta: heatDelta,
      });
      continue;
    }

    // COMBAT EVALUATION
    if (!wA || !wB) continue;
    const isTagMatch = isTagMatchType(slot.matchType);
    const isFatal4Way = isFourWayMatchType(slot.matchType);
    const wC =
      isTripleMatchType(slot.matchType) || isTagMatch || isFatal4Way
        ? findW(slot.wrestlerCId)
        : null;
    const wD = isTagMatch || isFatal4Way ? findW(slot.wrestlerDId) : null;
    const participants = [wA, wB, ...(wC ? [wC] : []), ...(wD ? [wD] : [])];
    stipulationExpenses += getStipulationCost(slot.matchType);

    const avgSkill = participants.reduce((s, p) => s + p.skill, 0) / participants.length;
    const avgPop = participants.reduce((s, p) => s + p.popularity, 0) / participants.length;
    const avgChar = participants.reduce((s, p) => s + p.charisma, 0) / participants.length;
    const minStamina = Math.min(...participants.map((p) => p.stamina));

    let rating =
      0.78 + (avgSkill / 100) * 1.66 + (avgPop / 100) * 0.84 + (avgChar / 100) * 0.34;
    const highlights: string[] = [];

    const alignments = new Set(participants.map((p) => p.alignment));
    if (alignments.size > 1) {
      rating += 0.32;
      highlights.push('Dinámica clásica Face vs. Heel');
    } else {
      rating -= 0.24;
    }

    const syn = getStyleSynergyBonus(wA.style, wB.style);
    rating += syn.bonus * 0.7;
    if (syn.note) highlights.push(syn.note);

    if (
      state.brand.focus === 'tecnica' &&
      participants.some((p) => p.style === 'Técnico' || p.style === 'Aéreo')
    ) {
      rating += 0.22;
      highlights.push('Bono de marca: Estilo técnico/aéreo');
    }
    if (
      state.brand.focus === 'caos' &&
      (slot.matchType === 'Jaula de Acero' ||
        slot.matchType === 'Mesas y Escaleras' ||
        slot.matchType === 'Sin Descalificación' ||
        slot.matchType === 'Último Hombre en Pie' ||
        slot.matchType === 'Tornado en Parejas' ||
        slot.matchType === 'Parejas con Mesas y Escaleras' ||
        slot.matchType === 'Parejas en Jaula' ||
        slot.matchType === 'Triple Amenaza sin Descalificación' ||
        slot.matchType === 'Triple Amenaza con Escaleras' ||
        slot.matchType === 'Triple Amenaza en Jaula' ||
        slot.matchType === 'Fatal 4-Way sin Descalificación' ||
        slot.matchType === 'Fatal 4-Way con Mesas y Escaleras' ||
        slot.matchType === 'Fatal 4-Way en Jaula' ||
        slot.matchType === 'I Quit (Me Rindo)' ||
        slot.matchType === 'Lucha de Ambulancia')
    ) {
      rating += 0.32;
      highlights.push('Bono de marca: Estipulación extrema');
    }

    if (participants.some((p) => Boolean(p.originLeagueName))) {
      rating += 0.22;
      highlights.push('Atracción internacional (+0.22★)');
    }

    if (participants.some((p) => p.specialReturnWeeks !== undefined)) {
      rating += 0.35;
      highlights.push('Regreso Especial de Leyenda (+0.35★)');
    }

    if (isTagMatch) {
      const teamA = wC
        ? tagTeams.find(
            (t) =>
              t.active &&
              ((t.memberIds[0] === wA.id && t.memberIds[1] === wC.id) ||
                (t.memberIds[1] === wA.id && t.memberIds[0] === wC.id))
          )
        : undefined;
      const teamB = wD
        ? tagTeams.find(
            (t) =>
              t.active &&
              ((t.memberIds[0] === wB.id && t.memberIds[1] === wD.id) ||
                (t.memberIds[1] === wB.id && t.memberIds[0] === wD.id))
          )
        : undefined;
      if (teamA || teamB) {
        const chemBonus = Number(
          (((teamA?.chemistry ?? 65) + (teamB?.chemistry ?? 65)) / 440).toFixed(2)
        );
        rating += chemBonus;
        highlights.push(`Química de parejas oficiales (+${chemBonus.toFixed(2)}★)`);
      }
    }

    const facilities = state.facilities ?? DEFAULT_FACILITIES;
    const factionImpact = evaluateFactionMatchImpact(participants, state.factions ?? [], slot);
    for (const fId of factionImpact.factionIdsInvolved) activeFactionIdsThisWeek.add(fId);
    if (factionImpact.starMod !== 0) {
      rating += factionImpact.starMod;
      if (factionImpact.factionNote) highlights.push(factionImpact.factionNote);
    }

    if (facilities.productionLevel > 1) {
      const prodBonus = Number(((facilities.productionLevel - 1) * 0.05).toFixed(2));
      rating += prodBonus;
      highlights.push(`Producción TV Nv.${facilities.productionLevel} (+${prodBonus.toFixed(2)}★)`);
    }

    rating += STIPULATION_BONUS[slot.matchType] ?? 0;

    if (
      slot.matchType === 'Lucha de Rendición' &&
      participants.some((p) => p.style === 'Técnico')
    ) {
      rating += 0.18;
      highlights.push('Llaveo clínico de rendición (+0.18★)');
    } else if (slot.matchType === 'Iron Man (30 Min)' && avgSkill >= 80) {
      rating += 0.2;
      highlights.push('Resistencia de élite en 30 minutos (+0.20★)');
    } else if (
      slot.matchType === 'Lucha Relámpago (10 Min)' &&
      participants.some((p) => p.style === 'Aéreo')
    ) {
      rating += 0.16;
      highlights.push('Ritmo frenético al límite del reloj (+0.16★)');
    } else if (
      slot.matchType === 'Último Hombre en Pie' &&
      participants.some((p) => p.style === 'Brawler' || p.style === 'Powerhouse')
    ) {
      rating += 0.18;
      highlights.push('Castigo brutal sin tregua (+0.18★)');
    } else if (
      slot.matchType === 'I Quit (Me Rindo)' &&
      participants.some((p) => p.style === 'Brawler' || p.style === 'Técnico')
    ) {
      rating += 0.2;
      highlights.push('Duelo psicológico extremo "I Quit" (+0.20★)');
    } else if (
      slot.matchType === '2 de 3 Caídas' &&
      avgSkill >= 76
    ) {
      rating += 0.2;
      highlights.push('Clásico a 2 de 3 Caídas de alto nivel (+0.20★)');
    } else if (
      slot.matchType === 'Lucha de Leñadores' &&
      alignments.size > 1
    ) {
      rating += 0.16;
      highlights.push('Ringside rodeado de leñadores en tensión (+0.16★)');
    } else if (
      slot.matchType === 'Lucha de Ambulancia' &&
      participants.some((p) => p.style === 'Powerhouse' || p.style === 'Brawler')
    ) {
      rating += 0.22;
      highlights.push('Impacto brutal camino a la ambulancia (+0.22★)');
    }

    // Encounter tracking & Progressive Auto-Rivalry ignition
    const pk = getPairKey(wA.id, wB.id);
    pairEncounters[pk] = (pairEncounters[pk] ?? 0) + 1;
    const encountersCount = pairEncounters[pk];
    const compat = areWrestlersCompatible(wA, wB);

    let rivalry = findRivalryBetween(rivalries, wA.id, wB.id);
    let heatDelta = 0;

    if (rivalry) {
      const stage = deriveRivalryStage(rivalry);
      const heatBoost = calculateCappedSegmentRivalryBoost(rivalry.heat, stage);
      rating += heatBoost;
      maxActiveRivalryHeat = Math.max(maxActiveRivalryHeat, rivalry.heat);
      heatDelta = 15;
      rivalry.heat = Math.min(100, rivalry.heat + heatDelta);
      rivalry.stage = deriveRivalryStage(rivalry);
      if (slot.championshipId) rivalry.titleInvolved = true;
      highlights.push(`Rivalidad (${rivalry.stage}) (+${heatBoost.toFixed(2)}★)`);

      if (
        isPPV &&
        rivalry.heat >= 75 &&
        (slot.matchType === 'Jaula de Acero' ||
          slot.matchType === 'Mesas y Escaleras' ||
          slot.matchType === 'Lucha de Apuestas' ||
          slot.slotIndex === state.booking.length - 1)
      ) {
        const isHistoricBlowoff =
          rivalry.heat >= 90 &&
          rivalry.weeksActive >= 6 &&
          (slot.slotIndex === state.booking.length - 1 ||
            slot.matchType === 'Jaula de Acero' ||
            slot.matchType === 'Lucha de Apuestas');
        if (isHistoricBlowoff) {
          rating += QUALITY_BALANCE_CAPS.segmentHistoricBlowoffBonus;
          rivalry.isHistoric = true;
          rivalry.stage = 'historica';
          rivalry.payoffBonusAwarded = true;
          historicRivalryBonus = true;
          ppvRivalryPayoff = true;
          highlights.push(
            `¡RIVALIDAD HISTÓRICA CULMINADA (+${QUALITY_BALANCE_CAPS.segmentHistoricBlowoffBonus.toFixed(2)}★, +Prestigio y Taquilla)!`
          );
        } else {
          rating += QUALITY_BALANCE_CAPS.segmentRegularBlowoffBonus;
          ppvRivalryPayoff = true;
          highlights.push('¡Gran cierre de rivalidad en el PPV!');
        }
        rivalry.resolved = true;
      }
    } else if (compat.compatible && wA.gender === wB.gender && encountersCount >= 2) {
      heatDelta = 34;
      rivalry = {
        id: `riv_auto_${Date.now()}_${slot.slotIndex}`,
        wrestlerAId: wA.id,
        wrestlerBId: wB.id,
        heat: 36,
        weeksActive: 1,
        resolved: false,
        titleInvolved: Boolean(slot.championshipId),
        category: slot.championshipId ? 'titular' : 'estilo',
        stage: 'chispa',
        originNote: `Compatibilidad (${compat.reason}) tras ${encountersCount} combates`,
      };
      rivalries.push(rivalry);
      highlights.push(
        `¡Rivalidad iniciada! Tras ${encountersCount} duelos compatibles, ${wA.name} y ${wB.name} arrancan feudo.`
      );
    } else if (slot.championshipId) {
      heatDelta = 20;
      rivalry = {
        id: `riv_${Date.now()}_${slot.slotIndex}`,
        wrestlerAId: wA.id,
        wrestlerBId: wB.id,
        heat: 25,
        weeksActive: 1,
        resolved: false,
        titleInvolved: true,
        category: 'titular',
        stage: 'chispa',
      };
      rivalries.push(rivalry);
    }

    // Strict Championship Division + Holder Validation + Prestige Stakes
    const rawBelt = slot.championshipId
      ? championships.find((c) => c.id === slot.championshipId)
      : undefined;
    const beltValidation = rawBelt
      ? isChampionshipBookableForParticipants(rawBelt, participants, isTagMatch, roster)
      : { valid: false };
    const belt = rawBelt && beltValidation.valid ? rawBelt : undefined;

    if (rawBelt && !beltValidation.valid) {
      highlights.push(
        `El ${rawBelt.name} no pudo disputarse (${beltValidation.reason ?? 'regla titular'}).`
      );
    }

    if (belt) {
      const prestigeFactor = 0.75 + ((belt.prestige ?? 65) / 100) * 0.45;
      const appliedBeltBonus = (isPPV ? belt.prestigeBonus : belt.prestigeBonus * 0.7) * prestigeFactor;
      rating += appliedBeltBonus;
      highlights.push(`${belt.name} en juego (+${appliedBeltBonus.toFixed(2)}★)`);
      const beltWeeksStagnant =
        belt.holderId && state.week - (belt.lastDefendedWeek ?? belt.wonWeek ?? state.week) >= 12;
      if (beltWeeksStagnant && !isPPV) {
        rating -= 0.14;
        highlights.push('Título enfriado tras larga inactividad (-0.14★)');
      }
    } else {
      const hasStagnantBeltParticipant = participants.some((p) =>
        championships.some(
          (c) =>
            (c.holderId === p.id || c.holderPartnerId === p.id) &&
            state.week - (c.lastDefendedWeek ?? c.wonWeek ?? state.week) >= 10
        )
      );
      if (hasStagnantBeltParticipant) {
        rating -= 0.18;
        highlights.push('Desgaste por campeonato estancado sin defensas recientes (-0.18★)');
      }
    }

    // Narrative-aware rematch evaluation: rivalries, title matches, story arcs, and new stipulations
    // soften or remove repetition penalties instead of unfairly punishing feud development.
    const recentWeeksForPair = (recentPairWeeks[pk] ?? []).filter(
      (wk) => state.week - wk <= 3 && wk <= state.week
    );
    const hasActiveStoryArcForPair = (state.storyArcs ?? []).some(
      (arc) =>
        arc.status === 'activa' &&
        participants.some((p) => p.id === arc.wrestlerAId) &&
        participants.some((p) => p.id === arc.wrestlerBId)
    );
    const lastPairMatchType = (() => {
      for (let hi = state.history.length - 1; hi >= Math.max(0, state.history.length - 4); hi--) {
        const prevShow = state.history[hi];
        const prevSeg = prevShow.segments.find(
          (seg) =>
            seg.category === 'combate' &&
            participants.every((p) => seg.participants.includes(p.name))
        );
        if (prevSeg?.matchOrPromoName) {
          return prevSeg.matchOrPromoName.split(':')[0]?.trim() || undefined;
        }
      }
      return undefined;
    })();
    const changedStipulation = Boolean(
      lastPairMatchType ? lastPairMatchType !== slot.matchType : slot.matchType !== 'Normal 1v1'
    );
    const rematchEval = evaluateRematchPenalty({
      recentMatchesInWindow: recentWeeksForPair.length,
      hasActiveRivalry: Boolean(rivalry && !rivalry.resolved),
      rivalryHeat: rivalry?.heat ?? 0,
      isPPV,
      isTitleMatch: Boolean(belt),
      isMainEvent: slot.slotIndex === state.booking.length - 1,
      changedStipulation,
      hasStoryArc: hasActiveStoryArcForPair,
    });
    if (rematchEval.ratingDelta !== 0) {
      rating += rematchEval.ratingDelta;
      if (rematchEval.countsAsExcessive) {
        repeatedMatchCount += 1;
      }
      if (rematchEval.highlight) {
        highlights.push(rematchEval.highlight);
      }
    }
    recentPairWeeks[pk] = [...recentWeeksForPair, state.week].slice(-4);

    // Double-duty overuse & low-stamina fatigue penalties
    const doubleDuty = participants.some((p) => (bookedThisShowCounts.get(p.id) ?? 0) >= 1);
    if (doubleDuty) {
      rating -= 0.35;
      hasDoubleDuty = true;
      highlights.push('Sobreexposición: doble participación en la misma noche (-0.35★)');
    }
    for (const p of participants) {
      bookedThisShowCounts.set(p.id, (bookedThisShowCounts.get(p.id) ?? 0) + 1);
    }

    // Contender Match (#1 Contender Stakes)
    const contenderBelt =
      !belt && slot.isContenderMatch && slot.contenderTitleId
        ? championships.find((c) => c.id === slot.contenderTitleId)
        : undefined;
    const contenderEligible = contenderBelt
      ? contenderBelt.division === 'Parejas'
        ? isTagMatch
        : participants.every((p) => isWrestlerEligibleForChampionship(p, contenderBelt))
      : false;

    if (contenderBelt && contenderEligible) {
      contenderMatchCount += 1;
      rating += 0.18;
      highlights.push(`Lucha de Aspirante #1 por el ${contenderBelt.name} (+0.18★)`);
    }

    if (minStamina < 55) {
      const penalty = Number((((55 - minStamina) / 55) * 1.15).toFixed(2));
      rating -= penalty;
      highlights.push(`Fatiga visible sobre la lona (-${penalty.toFixed(2)}★)`);
    }
    const worstDeepFatiguePenalty = Math.max(
      0,
      ...participants.map((p) => getDeepFatiguePenalty(p).ratingPenalty)
    );
    if (worstDeepFatiguePenalty >= 0.08) {
      const deepPen = Number(Math.min(0.45, worstDeepFatiguePenalty).toFixed(2));
      rating -= deepPen;
      highlights.push(`Desgaste acumulado / gira (-${deepPen.toFixed(2)}★)`);
    }

    let winner: Wrestler;
    if (slot.finishPreference === 'wrestlerA') {
      winner = wA;
    } else if (slot.finishPreference === 'wrestlerB') {
      winner = wB;
    } else if (slot.finishPreference === 'wrestlerC' && wC) {
      winner = wC;
    } else if (slot.finishPreference === 'wrestlerD' && wD) {
      winner = wD;
    } else {
      const scores = participants.map(
        (p) => p.skill * 0.45 + p.popularity * 0.4 + p.stamina * 0.15 + engineRandom() * 18
      );
      winner = participants[scores.indexOf(Math.max(...scores))];
    }

    let titleChanged: string | undefined;
    let contenderCrowned: string | undefined;
    const winningIds = new Set<string>(
      isTagMatch
        ? winner.id === wA.id || (wC && winner.id === wC.id)
          ? [wA.id, ...(wC ? [wC.id] : [])]
          : [wB.id, ...(wD ? [wD.id] : [])]
        : [winner.id]
    );

    if (isTagMatch && wC && wD) {
      const teamAWon = winner.id === wA.id || winner.id === wC.id;
      const tagOutcome = applyTagMatchProgression({
        tagTeams,
        sides: [
          { members: [wA, wC], won: teamAWon },
          { members: [wB, wD], won: !teamAWon },
        ],
        rating,
        week: state.week,
        titleWonName: titleChanged,
        promotionId: 'player',
      });
      tagTeams = tagOutcome.tagTeams;
      if (tagOutcome.createdTeam) {
        const [m0, m1] = tagOutcome.createdTeam.memberIds;
        for (const rW of roster) {
          if (rW.id === m0 || rW.id === m1) {
            rW.tagTeamId = tagOutcome.createdTeam.id;
          }
        }
      }
      if (tagOutcome.newsItems.length > 0) {
        playerNewsItems.push(...tagOutcome.newsItems);
      }
    }

    const participantBeforeMap = new Map(
      participants.map((p) => [
        p.id,
        {
          skill: p.skill,
          mic: p.mic,
          popularity: p.popularity,
          momentum: p.momentum,
          ovr: calculateWrestlerOvr(p),
        },
      ])
    );

    for (const p of participants) {
      const baseDrain = STIPULATION_STAMINA_DRAIN[slot.matchType] ?? 16;
      const isExtremeMatch =
        slot.matchType === 'Jaula de Acero' ||
        slot.matchType === 'Mesas y Escaleras' ||
        slot.matchType === 'Parejas con Mesas y Escaleras' ||
        slot.matchType === 'Parejas en Jaula' ||
        slot.matchType === 'Triple Amenaza con Escaleras' ||
        slot.matchType === 'Triple Amenaza en Jaula' ||
        slot.matchType === 'Fatal 4-Way con Mesas y Escaleras' ||
        slot.matchType === 'Fatal 4-Way en Jaula' ||
        slot.matchType === 'Último Hombre en Pie' ||
        slot.matchType === 'Iron Man (30 Min)' ||
        slot.matchType === 'Tornado en Parejas' ||
        slot.matchType === 'I Quit (Me Rindo)' ||
        slot.matchType === 'Lucha de Ambulancia';
      const personalityBase = p.personality === 'Guerrero Estoico' ? Math.max(8, baseDrain - 4) : baseDrain;
      const impact = computeDeepMatchFatigueImpact(p, {
        baseStaminaDrain: personalityBase,
        isExtreme: isExtremeMatch,
        onTour: Boolean(eventCtx.activeTour),
        eventStaminaMult: eventCtx.staminaDrainMult,
        directive: useDepth ? state.creativeDirective : undefined,
        staffRoster: useDepth ? state.staffRoster : undefined,
      });
      p.stamina = Math.max(10, p.stamina - impact.staminaDrain);
      p.accumulatedFatigue = clamp((p.accumulatedFatigue ?? 0) + impact.accumulatedFatigueDelta, 0, 100);
      p.travelFatigue = clamp((p.travelFatigue ?? 0) + impact.travelFatigueDelta, 0, 100);
      p.conditioning = clamp((p.conditioning ?? 78) + impact.conditioningDelta, 35, 100);
      p.consecutiveBookedWeeks = impact.nextConsecutiveWeeks;
      p.lastBookedWeek = state.week;
      if (useDepth) {
        const worn = applyMatchLocalizedFatigue(
          p,
          slot.matchType,
          state.creativeDirective,
          state.staffRoster
        );
        p.localizedFatigue = worn.localizedFatigue;
      }

      if (winningIds.has(p.id)) {
        winBonusExpense += p.contract?.winBonus ?? 0;
        p.wins += 1;
        p.satisfactionLog.consecutiveLosses = 0;
        p.popularity = Math.min(99, p.popularity + (rating >= 3.8 ? 3 : 2));
        p.momentum = Math.min(100, p.momentum + (rating >= 4.0 ? 10 : 6));
        p.morale = Math.min(100, p.morale + 5);
        p.psychology.careerSatisfaction = p.morale;
        // Youth growth from competitive victory — scaled by company prestige, facilities & headroom
        const winGrowthChance = getPostMatchGrowthChance({
          prestige: state.prestige,
          trainingLevel: state.trainingLevel,
          academyLevel: state.facilities?.academyLevel ?? 1,
          age: p.age,
          currentOvr: p.ovr ?? 70,
          potential: p.potential ?? 86,
          starRating: rating,
          isWinner: true,
        });
        if (winGrowthChance > 0 && engineRandom() < winGrowthChance) {
          p.skill = Math.min(96, p.skill + 1);
        }
        p.ovr = calculateWrestlerOvr(p);
      } else {
        p.losses += 1;
        const streak = (p.satisfactionLog.consecutiveLosses ?? 0) + 1;
        p.satisfactionLog.consecutiveLosses = streak;

        const isBadMatch = rating < 2.65;
        const isSlumpBadStreak = streak >= 3 && rating < 2.85;
        const isGoodMatch = rating >= 3.35;
        const isGreatMatch = rating >= 3.7;
        const isClassicMatch = rating >= 4.05;

        let popDelta = 0;
        let momDelta = 0;
        let moraleDelta = -1;

        if (isClassicMatch) {
          // Clásico (>= 4.05★): perder un combate memorable sube Popularidad, Momentum y puede subir Lucha
          popDelta = p.popularity >= 90 ? 2 : 3;
          momDelta = streak >= 4 ? 0 : 3;
          moraleDelta = 0;
          const classicChance = getPostMatchGrowthChance({
            prestige: state.prestige,
            trainingLevel: state.trainingLevel,
            academyLevel: state.facilities?.academyLevel ?? 1,
            age: p.age,
            currentOvr: p.ovr ?? 70,
            potential: p.potential ?? 92,
            starRating: rating,
            isWinner: false,
            opponentHigherOvr: (winner.ovr ?? 74) >= (p.ovr ?? 74) + 2,
          });
          if (classicChance > 0 && engineRandom() < classicChance) {
            p.skill = Math.min(96, p.skill + 1);
          }
        } else if (isGreatMatch) {
          // Gran pelea (3.70★ - 4.04★): gana +2 Pop, protege momentum y puede ganar +1 Lucha frente a rival exigente
          popDelta = 2;
          momDelta = streak >= 4 ? -1 : 1;
          moraleDelta = -1;
          const greatChance = getPostMatchGrowthChance({
            prestige: state.prestige,
            trainingLevel: state.trainingLevel,
            academyLevel: state.facilities?.academyLevel ?? 1,
            age: p.age,
            currentOvr: p.ovr ?? 70,
            potential: p.potential ?? 90,
            starRating: rating,
            isWinner: false,
            opponentHigherOvr: (winner.ovr ?? 74) >= (p.ovr ?? 74) + 2,
          });
          if (greatChance > 0 && engineRandom() < greatChance) {
            p.skill = Math.min(96, p.skill + 1);
          }
        } else if (isGoodMatch) {
          // Buena pelea (3.35★ - 3.69★): +1 Popularidad, sin castigo de global ni momentum duro
          popDelta = 1;
          momDelta = streak >= 4 ? -1 : 0;
          moraleDelta = -1;
        } else if (!isBadMatch) {
          // Pelea correcta (2.65★ - 3.34★): una derrota aislada NO quita popularidad ni baja media
          popDelta = streak >= 4 && rating < 2.9 ? -1 : 0;
          momDelta = streak >= 3 ? -2 : 0;
          moraleDelta = streak >= 3 ? -3 : -1;
        } else {
          // Mala pelea (< 2.65★): castigo leve si es aislada, fuerte si acumula racha negativa
          popDelta = streak >= 3 ? (streak >= 4 ? -4 : -3) : -1;
          momDelta = streak >= 3 ? (streak >= 4 ? -9 : -6) : -2;
          moraleDelta = streak >= 3 ? (streak >= 4 ? -8 : -5) : -3;
        }

        // Castigo severo reservado a rachas continuas de derrotas (>=3) con malas peleas (<2.85★)
        if (isSlumpBadStreak) {
          if (isBadMatch && streak >= 3 && p.skill > 58) {
            p.skill = Math.max(56, p.skill - (streak >= 4 ? 2 : 1));
          } else if (streak >= 4 && p.skill > 58) {
            popDelta = Math.min(popDelta, -2);
            momDelta = Math.min(momDelta, -6);
            p.skill = Math.max(56, p.skill - 1);
          }
        }

        p.popularity = clamp(p.popularity + popDelta, 15, 99);
        p.momentum = clamp(p.momentum + momDelta, 15, 100);
        p.morale = clamp(p.morale + moraleDelta, 18, 100);
        p.psychology.careerSatisfaction = p.morale;

        const calcOvr = calculateWrestlerOvr(p);
        const preOvr = participantBeforeMap.get(p.id)?.ovr ?? p.ovr ?? calcOvr;
        if (calcOvr < preOvr && !isSlumpBadStreak) {
          p.ovr = preOvr;
        } else {
          p.ovr = calcOvr;
        }
      }
    }

    const participantProgress: MatchWrestlerProgress[] = participants.map((p) => {
      const before = participantBeforeMap.get(p.id)!;
      const threshold = calculateOvrThresholdProgress(p);
      const effectiveOvr = Math.max(p.ovr ?? threshold.ovr, 56);
      const slumpBadStreak =
        (p.satisfactionLog?.consecutiveLosses ?? 0) >= 3 && rating < 2.85;
      const finalOvr =
        !winningIds.has(p.id) && !slumpBadStreak && effectiveOvr < before.ovr
          ? before.ovr
          : effectiveOvr;
      return {
        wrestlerId: p.id,
        name: p.name,
        won: winningIds.has(p.id),
        ovrBefore: before.ovr,
        ovrAfter: finalOvr,
        ovrDelta: finalOvr - before.ovr,
        skillDelta: p.skill - before.skill,
        micDelta: p.mic - before.mic,
        popDelta: p.popularity - before.popularity,
        momentumDelta: p.momentum - before.momentum,
        pctToRiseOvr: threshold.pctToRiseOvr,
        pctToDropOvr: threshold.pctToDropOvr,
        levelProgressPct: threshold.levelProgressPct,
      };
    });

    if (belt) {
      const prevHolder = belt.holderId ? roster.find((r) => r.id === belt.holderId) : null;
      const prevPartner = belt.holderPartnerId
        ? roster.find((r) => r.id === belt.holderPartnerId)
        : null;
      const winnerPartner =
        belt.division === 'Parejas' && isTagMatch
          ? winner.id === wA.id
            ? wC
            : winner.id === wC?.id
            ? wA
            : winner.id === wB.id
            ? wD
            : wB
          : null;

      const prevHolderParticipated = Boolean(
        prevHolder &&
          participants.some((p) => p.id === prevHolder.id) &&
          (belt.division !== 'Parejas' ||
            !prevPartner ||
            participants.some((p) => p.id === prevPartner.id))
      );

      if (prevHolder && !winningIds.has(prevHolder.id) && prevHolderParticipated) {
        const reignWeeksBeforeLoss = Math.max(0, state.week - (belt.wonWeek ?? state.week));
        const isHotPotato = reignWeeksBeforeLoss < 4 && (belt.defenses ?? 0) === 0;
        if (isHotPotato) {
          hotPotatoIncidents += 1;
          belt.prestige = Math.max(15, (belt.prestige ?? 65) - 8);
          rating -= 0.25;
          highlights.push(`Penalización "Hot-Potato": reinado fugaz de ${prevHolder.name} (-8 Prestigio del Título)`);
        } else {
          belt.prestige = Math.min(100, (belt.prestige ?? 65) + (rating >= 3.9 ? 2 : 1));
        }

        prevHolder.titlesHeld = (prevHolder.titlesHeld ?? []).filter((id) => id !== belt.id);
        prevHolder.titleHeld = prevHolder.titlesHeld[0] ?? null;
        if (prevPartner) {
          prevPartner.titlesHeld = (prevPartner.titlesHeld ?? []).filter((id) => id !== belt.id);
          prevPartner.titleHeld = prevPartner.titlesHeld[0] ?? null;
        }
        const entryName = winnerPartner ? `${winner.name} & ${winnerPartner.name}` : winner.name;
        const prevTeamName = prevPartner ? `${prevHolder.name} & ${prevPartner.name}` : prevHolder.name;
        if (belt.reignHistory[0]) {
          belt.reignHistory[0].lostWeek = state.week;
          belt.reignHistory[0].lostToId = winner.id;
          belt.reignHistory[0].lostToName = entryName;
        }

        // Atomic update for winner(s): titlesHeld, careerStats.titleReigns, companyStints.titlesWon
        const newChamps = winnerPartner ? [winner, winnerPartner] : [winner];
        for (const wc of newChamps) {
          wc.titlesHeld = Array.from(new Set([...(wc.titlesHeld ?? []), belt.id]));
          wc.titleHeld = wc.titlesHeld[0] ?? belt.id;
          if (!wc.careerStats) {
            wc.careerStats = {
              matches: 0, wins: 0, losses: 0, mainEvents: 0, ppvAppearances: 0,
              titleReigns: 0, titleDefenses: 0, totalStarRating: 0, avgStarRating: 0,
              bestStarRating: 0, peakOvr: wc.ovr, peakPopularity: wc.popularity, daysAsChampionWeeks: 0,
            };
          }
          wc.careerStats.titleReigns = (wc.careerStats.titleReigns ?? 0) + 1;
          if (wc.companyStints && wc.companyStints[0]) {
            wc.companyStints[0].titlesWon = (wc.companyStints[0].titlesWon ?? 0) + 1;
          }
        }
        if (winnerPartner) {
          const team = tagTeams.find(
            (t) =>
              (t.memberIds[0] === winner.id && t.memberIds[1] === winnerPartner.id) ||
              (t.memberIds[1] === winner.id && t.memberIds[0] === winnerPartner.id)
          );
          if (team) {
            team.titlesWon = (team.titlesWon ?? 0) + 1;
            team.titleHistory = [`${belt.name} (Sem. ${state.week})`, ...(team.titleHistory ?? [])];
          }
        }
        belt.holderId = winner.id;
        belt.holderPartnerId = winnerPartner?.id ?? null;
        belt.wonWeek = state.week;
        belt.lastDefendedWeek = state.week;
        belt.defenses = 0;
        belt.history.unshift(`${entryName} (Sem. ${state.week})`);
        belt.reignHistory.unshift({
          championId: winner.id,
          championName: winner.name,
          partnerId: winnerPartner?.id ?? null,
          partnerName: winnerPartner?.name,
          defeatedId: prevHolder.id,
          defeatedName: prevTeamName,
          wonWeek: state.week,
          defenses: 0,
        });
        belt.stats.totalReigns = belt.reignHistory.length;
        titleChanged = `¡NUEVO CAMPEÓN: ${entryName} conquista el ${belt.name}!`;
        highlights.push(titleChanged);
        playerNewsItems.push({
          id: `wn_ptitle_${state.week}_${belt.id}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'campeonato',
          wrestlerId: winner.id,
          wrestlerName: entryName,
          headline: `${entryName} conquista el ${belt.name} en ${state.brand.name}`,
          detail: `Cambio titular estelar ante la afición de ${state.brand.city}.`,
        });
      } else if (!belt.holderId) {
        const entryName = winnerPartner ? `${winner.name} & ${winnerPartner.name}` : winner.name;
        const newChamps = winnerPartner ? [winner, winnerPartner] : [winner];
        for (const wc of newChamps) {
          wc.titlesHeld = Array.from(new Set([...(wc.titlesHeld ?? []), belt.id]));
          wc.titleHeld = wc.titlesHeld[0] ?? belt.id;
          if (!wc.careerStats) {
            wc.careerStats = {
              matches: 0, wins: 0, losses: 0, mainEvents: 0, ppvAppearances: 0,
              titleReigns: 0, titleDefenses: 0, totalStarRating: 0, avgStarRating: 0,
              bestStarRating: 0, peakOvr: wc.ovr, peakPopularity: wc.popularity, daysAsChampionWeeks: 0,
            };
          }
          wc.careerStats.titleReigns = (wc.careerStats.titleReigns ?? 0) + 1;
          if (wc.companyStints && wc.companyStints[0]) {
            wc.companyStints[0].titlesWon = (wc.companyStints[0].titlesWon ?? 0) + 1;
          }
        }
        if (winnerPartner) {
          const team = tagTeams.find(
            (t) =>
              (t.memberIds[0] === winner.id && t.memberIds[1] === winnerPartner.id) ||
              (t.memberIds[1] === winner.id && t.memberIds[0] === winnerPartner.id)
          );
          if (team) {
            team.titlesWon = (team.titlesWon ?? 0) + 1;
            team.titleHistory = [`${belt.name} (Sem. ${state.week})`, ...(team.titleHistory ?? [])];
          }
        }
        belt.holderId = winner.id;
        belt.holderPartnerId = winnerPartner?.id ?? null;
        belt.wonWeek = state.week;
        belt.lastDefendedWeek = state.week;
        belt.defenses = 0;
        belt.history.unshift(`${entryName} (Sem. ${state.week})`);
        belt.reignHistory.unshift({
          championId: winner.id,
          championName: winner.name,
          partnerId: winnerPartner?.id ?? null,
          partnerName: winnerPartner?.name,
          wonWeek: state.week,
          defenses: 0,
        });
        belt.stats.totalReigns = belt.reignHistory.length;
        titleChanged = `¡${entryName} gana el ${belt.name} vacante!`;
        highlights.push(titleChanged);
        playerNewsItems.push({
          id: `wn_ptitle_vac_${state.week}_${belt.id}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'campeonato',
          wrestlerId: winner.id,
          wrestlerName: entryName,
          headline: `${entryName} se corona con el ${belt.name} vacante`,
          detail: `Nuevo monarca oficial en ${state.brand.name}.`,
        });
      } else if (prevHolderParticipated && winningIds.has(prevHolder!.id)) {
        belt.defenses += 1;
        belt.lastDefendedWeek = state.week;
        belt.prestige = Math.min(100, (belt.prestige ?? 65) + (rating >= 3.7 ? 2 : 1));
        if (belt.reignHistory[0]) belt.reignHistory[0].defenses = belt.defenses;
      }

      if (!belt.holderId || prevHolderParticipated) {
        const currentReignWeeks = Math.max(1, state.week - (belt.wonWeek ?? state.week) + 1);
        belt.stats.longestReignWeeks = Math.max(
          belt.stats.longestReignWeeks ?? 1,
          currentReignWeeks
        );
        belt.stats.bestDefenseRating = Math.max(
          belt.stats.bestDefenseRating ?? 0,
          Number(rating.toFixed(2))
        );
      }
      belt.contenderIds = rankContendersForDivision(roster, belt.division, belt.holderId);
    }
    const syncedAfterBout = syncWrestlerTitles(roster, championships);
    roster.splice(0, roster.length, ...syncedAfterBout);

    if (contenderBelt && contenderEligible) {
      winner.momentum = Math.min(100, winner.momentum + 10);
      winner.contract.promisedTitleShot = true;
      winner.contract.promiseDeadlineWeek = state.week + 8;
      contenderBelt.contenderIds = [
        winner.id,
        ...contenderBelt.contenderIds.filter((cid) => cid !== winner.id),
      ].slice(0, 5);
      contenderCrowned = `${winner.name} es el Retador #1 al ${contenderBelt.name}`;
      highlights.push(`¡${contenderCrowned} (+10 Momentum)!`);
    }

    let injuryReport: string | undefined;
    const isExtreme =
      slot.matchType === 'Jaula de Acero' ||
      slot.matchType === 'Mesas y Escaleras' ||
      isFourWayMatchType(slot.matchType) ||
      slot.matchType === 'Triple Amenaza sin Descalificación' ||
      slot.matchType === 'Triple Amenaza con Escaleras' ||
      slot.matchType === 'Triple Amenaza en Jaula' ||
      slot.matchType === 'Parejas con Mesas y Escaleras' ||
      slot.matchType === 'Parejas en Jaula' ||
      slot.matchType === 'Último Hombre en Pie' ||
      slot.matchType === 'Iron Man (30 Min)' ||
      slot.matchType === 'Tornado en Parejas' ||
      slot.matchType === 'I Quit (Me Rindo)' ||
      slot.matchType === 'Lucha de Ambulancia';
    const medLevel = state.facilities?.medicalLevel ?? 1;
    const medRiskFactor = Math.max(0.4, 1 - (medLevel - 1) * 0.16);
    for (const p of participants) {
      const fatigueMult = getDeepFatiguePenalty(p).injuryRiskMult;
      const risk =
        ((p.stamina < 32 ? 0.2 : 0.02) + (isExtreme ? 0.065 : 0)) *
        medRiskFactor *
        eventCtx.injuryRiskMult *
        fatigueMult;
      if (engineRandom() < risk) {
        p.injuredWeeks =
          slot.matchType === 'Jaula de Acero' ||
          slot.matchType === 'Mesas y Escaleras' ||
          slot.matchType === 'Parejas con Mesas y Escaleras' ||
          slot.matchType === 'Parejas en Jaula' ||
          slot.matchType === 'Triple Amenaza con Escaleras' ||
          slot.matchType === 'Triple Amenaza en Jaula' ||
          slot.matchType === 'Fatal 4-Way con Mesas y Escaleras' ||
          slot.matchType === 'Fatal 4-Way en Jaula' ||
          slot.matchType === 'Último Hombre en Pie' ||
          slot.matchType === 'Lucha de Ambulancia'
            ? 2
            : 1;
        p.injuryHistoryCount = (p.injuryHistoryCount ?? p.careerStats?.injuries ?? 0) + 1;
        injuryReport = `${p.name} sufrió una lesión (${p.injuredWeeks} sem. de baja)`;
        if (useDepth) {
          const detail = rollLocalizedInjuryDetail(p, p.injuredWeeks, engineRandom);
          p.activeInjuryDetail = detail;
          p.chronicInjuryZone = detail.zone;
          injuryReport = `${p.name}: ${detail.label} (${p.injuredWeeks} sem. de baja)`;
        }
        highlights.push(injuryReport);
        if (p.careerStats) p.careerStats.injuries = (p.careerStats.injuries ?? 0) + 1;
        Object.assign(
          p,
          appendCareerMilestone(p, {
            week: state.week,
            type: 'lesion',
            title: `Baja médica tras ${slot.matchType}`,
            detail: `Lesión durante ${slot.matchType} (${p.injuredWeeks} sem. de recuperación).`,
            promotionName: state.brand.name,
          })
        );
        playerNewsItems.push({
          id: `wn_pinj_${state.week}_${p.id}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'lesion',
          wrestlerId: p.id,
          wrestlerName: p.name,
          headline: `Parte médico en ${state.brand.name}: ${p.name} (${p.injuredWeeks} sem. de baja)`,
          detail: `Sufrió desgaste físico severo durante ${slot.matchType} en la Semana ${state.week}.`,
        });
        break;
      }
    }

    const clampedRating = Number(
      Math.max(0.75, Math.min(5.0, rating + state.nextShowRatingMod * 0.4 + gmBonuses.matchRatingBonus)).toFixed(2)
    );

    const isMainEventSlot =
      mainEventBookingIdx >= 0
        ? state.booking[mainEventBookingIdx]?.slotIndex === slot.slotIndex
        : slot.slotIndex === state.booking.length - 1;
    const matchTitleSummary = `${slot.matchType}: ${participants.map((p) => p.name).join(' vs ')}`;
    // Record recent match history & lifetime career stats on every participant
    for (const p of participants) {
      const oppNames = participants.filter((o) => o.id !== p.id).map((o) => o.name);
      const wonMatch = winningIds.has(p.id);
      const entry: MatchHistoryEntry = {
        week: state.week,
        showName: showTitle,
        promotionName: state.brand.name,
        matchType: slot.matchType,
        opponentNames: oppNames,
        won: wonMatch,
        starRating: clampedRating,
        titleChanged: Boolean(titleChanged && wonMatch),
      };
      p.recentMatches = [entry, ...(p.recentMatches ?? [])].slice(0, 8);

      const wonBeltName = titleChanged && wonMatch && belt ? belt.name : undefined;
      const defendedBeltName =
        !titleChanged && wonMatch && belt && (belt.holderId === p.id || belt.holderPartnerId === p.id)
          ? belt.name
          : undefined;

      Object.assign(
        p,
        recordWrestlerMatchCareer(p, {
          week: state.week,
          promotionId: 'player',
          promotionName: state.brand.name,
          won: wonMatch,
          starRating: clampedRating,
          matchTitle: matchTitleSummary,
          isMainEvent: isMainEventSlot,
          isPPV,
          wonTitleName: wonBeltName,
          defendedTitleName: defendedBeltName,
        })
      );
    }

    const storyNarrative = buildStoryNarrative({
      storyline: slot.storyline,
      wA,
      wB,
      winner,
      matchType: slot.matchType,
      encounters: encountersCount,
      rivalry,
      titleChanged,
    });

    segments.push({
      slotIndex: slot.slotIndex,
      slotLabel: slot.slotLabel,
      category: 'combate',
      matchOrPromoName: `${slot.matchType}: ${participants.map((p) => p.name).join(' vs ')}`,
      participants: participants.map((p) => p.name),
      participantProgress,
      winnerName: winner.name,
      starRating: clampedRating,
      ratingBreakdown: extractSegmentRatingBreakdown(highlights, clampedRating),
      crowdReaction:
        clampedRating >= 4.25
          ? `¡Clásico instantáneo! La arena estalló tras el ${winner.finisher}`
          : clampedRating >= 3.3
          ? `Gran combate cerrado con ${winner.finisher}`
          : clampedRating >= 2.4
          ? 'Lucha sólida que cumplió su papel'
          : 'El público pidió más ritmo sobre la lona',
      storyNarrative,
      highlights,
      titleChanged,
      contenderCrowned,
      injuryReport,
      rivalryHeatDelta: heatDelta,
    });
  }

  // Card Variety & Abuse Modifiers
  const diversityBonus =
    usedSignatures.size >= 4 && duplicateSegmentCount < 2 ? (isPPV ? 0.22 : 0.16) : 0;
  const repetitionPenalty = duplicateSegmentCount >= 2 ? -0.22 : 0;
  const fundraisingAbusePenalty =
    fundraisingThisShow > 1 || (fundraisingThisShow > 0 && (state.consecutiveFundraisingWeeks ?? 0) >= 2)
      ? -0.28
      : 0;

  const mainEventSegIdx = findMainEventIndex(segments);
  const baseOverall =
    segments.length > 0
      ? segments.reduce(
          (acc, s, idx) => acc + s.starRating * (idx === mainEventSegIdx ? 1.4 : 1),
          0
        ) /
        (segments.length + 0.4)
      : 1.0;

  const craftBonuses = evaluateShowCraftBonuses({
    isPPV,
    segments,
    bookingSlots: state.booking,
    rosterBeforeShow: state.roster,
    hasHistoricRivalryPayoff: historicRivalryBonus,
    hasPpvRivalryPayoff: ppvRivalryPayoff,
    maxActiveRivalryHeat,
    repeatedMatchCount,
    duplicateSegmentCount,
    hasDoubleDuty,
  });

  const balancedRating = computeBalancedOverallRating({
    rawBaseOverall: baseOverall,
    isPPV,
    craft: craftBonuses,
    diversityBonus,
    repetitionPenalty,
    fundraisingAbusePenalty,
    nextShowRatingMod: state.nextShowRatingMod,
    collabBonus: collabLeague ? 0.25 : 0,
  });

  const depthMod = evaluateManagementDepthShowModifier({
    enabled: useDepth,
    lockerRoom: state.lockerRoom,
    staffRoster: state.staffRoster,
    directive: state.creativeDirective,
    segments,
    rosterBeforeShow: state.roster,
  });

  const themeEval = eventCtx.theme
    ? evaluateThemedCardMatch(eventCtx.theme.id, state.booking, state.roster)
    : { delta: 0, matchedCount: 0, mismatchCount: 0, note: '' };

  const magnoEval =
    eventCtx.showType === 'magno_evento' ? evaluateMagnoEventoCard(state) : null;

  const overallRating = Number(
    Math.max(
      0.75,
      Math.min(
        5.0,
        balancedRating.overallRating +
          depthMod.total +
          themeEval.delta +
          (magnoEval?.ratingDelta ?? 0)
      )
    ).toFixed(2)
  );

  // Track best match ever
  let bestMatchEver = state.bestMatchEver;
  for (const seg of segments) {
    if (
      seg.category === 'combate' &&
      (!bestMatchEver || seg.starRating > bestMatchEver.rating)
    ) {
      bestMatchEver = {
        title: seg.matchOrPromoName,
        rating: seg.starRating,
        week: state.week,
      };
    }
  }

  const yearTick = state.week % 48 === 0;
  let survivingRoster: Wrestler[] = [];
  let updatedRetiredLegends = state.retiredLegends.map((l) => ({ ...l }));
  const retirementNotices: string[] = [];
  const returnedLoanWrestlers: { wrestler: Wrestler; fromLeagueId: string }[] = [];
  const earlyDepartedWrestlers: Wrestler[] = [];
  const earlyDepartedIds = new Set<string>();

  const updatedLoans = (state.activeLoans ?? [])
    .map((ln) => ({ ...ln, weeksRemaining: ln.weeksRemaining - 1 }))
    .filter((ln) => ln.weeksRemaining > 0);

  for (const w of roster) {
    if (w.loanWeeksRemaining !== undefined) {
      w.loanWeeksRemaining -= 1;
      if (w.loanWeeksRemaining <= 0) {
        earlyDepartedWrestlers.push(w);
        earlyDepartedIds.add(w.id);
        if (w.originLeagueId) {
          returnedLoanWrestlers.push({
            fromLeagueId: w.originLeagueId,
            wrestler: {
              ...sanitizeDepartingWrestler(w, w.originLeagueId),
              loanWeeksRemaining: undefined,
              originLeagueId: undefined,
              originLeagueName: undefined,
            },
          });
        }
        retirementNotices.push(`${w.name} finalizó su cesión y regresó a ${w.originLeagueName}.`);
        continue;
      }
    }

    if (w.specialReturnWeeks !== undefined) {
      w.specialReturnWeeks -= 1;
      if (w.specialReturnWeeks <= 0) {
        earlyDepartedWrestlers.push(w);
        earlyDepartedIds.add(w.id);
        updatedRetiredLegends.unshift({
          ...sanitizeDepartingWrestler(w, undefined),
          retired: true,
          activeLegend: undefined,
          specialReturnWeeks: undefined,
        });
        retirementNotices.push(`${w.name} completó su aparición especial y regresó al Salón de Leyendas.`);
        continue;
      }
    }

    if (yearTick) {
      w.age += 1;
      w.bio = syncBioCurrentAge(w.bio, w.age);
      const annual = getAnnualGrowthDelta({
        age: w.age,
        prestige: state.prestige,
        academyLevel: state.facilities?.academyLevel ?? 1,
        currentOvr: w.ovr ?? 70,
        potential: w.potential ?? 86,
      });
      if (annual.skill > 0 || annual.mic > 0 || annual.pop > 0) {
        w.skill = clamp(w.skill + annual.skill, 55, 95);
        w.mic = clamp(w.mic + annual.mic, 50, 95);
        w.popularity = clamp(w.popularity + annual.pop, 35, 95);
      } else if (w.age >= 35) {
        const decline = w.age >= 39 ? 2 : 1;
        w.skill = clamp(w.skill - decline, 55, 95);
        w.stamina = clamp(w.stamina - 3, 60, 100);
      }
    }

    if (!w.originLeagueName && !w.activeLegend && w.specialReturnWeeks === undefined && w.age >= w.retirementAge) {
      earlyDepartedWrestlers.push(w);
      earlyDepartedIds.add(w.id);
      const cleanRetired = sanitizeDepartingWrestler(w, undefined);
      const hofCheck = inductToHallOfFameIfEligible(cleanRetired, state.week, state.brand.name);
      if (hofCheck.inducted) {
        playerNewsItems.push({
          id: `wn_phof_${state.week}_${w.id}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'historico',
          wrestlerId: w.id,
          wrestlerName: w.name,
          headline: `¡Salón de la Fama! ${w.name} recibe inducción oficial al retirarse`,
          detail: `Leyenda de ${state.brand.name} con trayectoria histórica (${w.careerStats?.titleReigns ?? 0} reinados · Mejor lucha ${(w.careerStats?.bestStarRating ?? 0).toFixed(2)}★).`,
        });
      }
      updatedRetiredLegends.unshift({
        ...hofCheck.wrestler,
        retired: true,
        specialReturnWeeks: undefined,
      });
      retirementNotices.push(`${w.name} se retiró honorablemente a los ${w.age} años${hofCheck.inducted ? ' e ingresa al Salón de la Fama' : ''}.`);
      continue;
    }

    if (w.injuredWeeks > 0 && w.lastBookedWeek !== state.week) {
      const medLvl = state.facilities?.medicalLevel ?? 1;
      w.injuredWeeks = Math.max(0, w.injuredWeeks - (medLvl >= 3 ? 2 : 1));
    }
    const medLvlForRec = state.facilities?.medicalLevel ?? 1;
    const deepRec = applyDeepWeeklyRecovery(w, w.lastBookedWeek === state.week, {
      medLevel: medLvlForRec,
      trainingLevel: state.trainingLevel,
      staffRoster: useDepth ? state.staffRoster : undefined,
      onTour: Boolean(eventCtx.activeTour),
    });
    w.stamina = deepRec.stamina;
    w.conditioning = deepRec.conditioning;
    w.accumulatedFatigue = deepRec.accumulatedFatigue;
    w.travelFatigue = deepRec.travelFatigue;
    w.consecutiveBookedWeeks = deepRec.consecutiveBookedWeeks;
    if (useDepth) {
      const medLvl = state.facilities?.medicalLevel ?? 1;
      const rec = applyWeeklyLocalizedRecovery(
        w,
        w.lastBookedWeek === state.week,
        medLvl,
        state.staffRoster
      );
      w.localizedFatigue = rec.localizedFatigue;
      w.activeInjuryDetail = rec.activeInjuryDetail;
    }

    const computedOvr = calculateWrestlerOvr(w);
    const prevShowOvr = w.prevOvr ?? w.ovr ?? computedOvr;
    const slumpBadLossStreak =
      w.lastBookedWeek === state.week &&
      !segments.some((seg) => seg.category === 'combate' && seg.winnerName === w.name) &&
      (w.satisfactionLog?.consecutiveLosses ?? 0) >= 3 &&
      (w.recentMatches?.[0]?.starRating ?? 3.0) < 2.85;
    const lostToday =
      w.lastBookedWeek === state.week &&
      !segments.some((seg) => seg.category === 'combate' && seg.winnerName === w.name);
    w.ovr = lostToday && !slumpBadLossStreak && computedOvr < prevShowOvr ? prevShowOvr : computedOvr;
    w.potential = calculateWrestlerPotential({ age: w.age, tier: w.tier, ovr: w.ovr, id: w.id });
    survivingRoster.push(w);
  }

  if (earlyDepartedIds.size > 0) {
    const cleanedEarly = cleanupPromotionAfterDepartures({
      roster: [...survivingRoster, ...earlyDepartedWrestlers],
      tagTeams,
      championships,
      rivalries,
      departingWrestlerIds: earlyDepartedIds,
      week: state.week,
      reasonLabel: 'retiro o fin de cesión',
    });
    survivingRoster = cleanedEarly.roster;
    tagTeams = cleanedEarly.tagTeams;
    championships = cleanedEarly.championships;
    rivalries = cleanedEarly.rivalries;
  }

  // Contract expirations, alerts (12m/6m/3m/1m), satisfaction & aspiration progress
  const contractStep = processWeeklyContractsAndSatisfaction(
    survivingRoster,
    championships,
    rivalries,
    state.week,
    state.brand.difficulty
  );
  survivingRoster = contractStep.activeRoster;

  const contractDepartedIds = new Set<string>();
  for (const expired of contractStep.expiredWrestlers) {
    contractDepartedIds.add(expired.id);
    retirementNotices.push(`${expired.name} terminó contrato y partió a la agencia libre.`);
  }

  for (const walker of contractStep.walkoutWrestlers) {
    contractDepartedIds.add(walker.id);
    retirementNotices.push(`¡Ruptura! ${walker.name} rompió su contrato y se fue a la agencia libre.`);
    playerNewsItems.push({
      id: `wn_pwalk_${state.week}_${walker.id}`,
      week: state.week,
      leagueId: 'player',
      leagueName: state.brand.name,
      country: state.brand.country,
      scope: 'nacional',
      category: 'crisis',
      wrestlerId: walker.id,
      wrestlerName: walker.name,
      headline: `¡Ruptura contractual en ${state.brand.name}! ${walker.name} deja la empresa`,
      detail: `Tras semanas de malestar sin resolver, ${walker.name} rompió su vínculo unilateralmente y entra en Agentes Libres.`,
    });
  }

  if (contractDepartedIds.size > 0) {
    const cleanedContractDepartures = cleanupPromotionAfterDepartures({
      roster: [
        ...survivingRoster,
        ...contractStep.expiredWrestlers,
        ...contractStep.walkoutWrestlers,
      ],
      tagTeams,
      championships,
      rivalries,
      departingWrestlerIds: contractDepartedIds,
      week: state.week,
      reasonLabel: 'salida contractual',
    });
    survivingRoster = cleanedContractDepartures.roster;
    tagTeams = cleanedContractDepartures.tagTeams;
    championships = cleanedContractDepartures.championships;
    rivalries = cleanedContractDepartures.rivalries;
  }

  // Safeguard: If retirements/expirations drop roster below 8, promote unique Academy rookie
  if (survivingRoster.length < 8) {
    const existingAll = [
      ...survivingRoster,
      ...state.leagues.flatMap((l) => l.roster),
      ...state.freeAgents,
      ...updatedRetiredLegends,
    ];
    const usedNames = new Set(existingAll.map((w) => w.name.toLowerCase()));
    const usedAliases = new Set(existingAll.map((w) => w.alias.toLowerCase()));
    const usedFinishers = new Set(existingAll.map((w) => w.finisher.toLowerCase()));
    const usedBios = new Set(existingAll.map((w) => w.bio.toLowerCase()));
    const usedPortraits = new Set(existingAll.map((w) => w.portraitUrl).filter(Boolean));
    const rookieId = `acad_auto_${state.week}_${Date.now()}`;
    const allowFemale =
      state.womensDivisionUnlocked !== false &&
      survivingRoster.filter((w) => w.gender === 'F').length < 3;
    const gender: Gender = allowFemale ? 'F' : 'M';
    const rookieName = pickUniqueName(state.brand.country, gender, rookieId, usedNames);
    const rookieAlias = pickUniqueAlias({
      country: state.brand.country,
      gender,
      style: 'Aéreo',
      seed: rookieId,
      usedAliases,
    });
    const rookieFinisher = pickUniqueFinisher({
      country: state.brand.country,
      style: 'Aéreo',
      seed: rookieId,
      usedFinishers,
    });
    const rookiePortrait = pickBestPortraitForWrestler(
      {
        id: rookieId,
        gender,
        style: 'Aéreo',
        nationality: state.brand.country,
        age: 20,
        avatar: { maskType: state.brand.country === 'MX' ? 'azteca' : 'none' },
      },
      usedPortraits,
      undefined,
      { strictUnused: true, strictRegion: true }
    );
    const rookieMeta = rookiePortrait ? getPortraitEntry(rookiePortrait) : undefined;
    const rookieBio = buildUniqueBiography({
      id: rookieId,
      name: rookieName,
      alias: rookieAlias,
      gender,
      age: 20,
      nationality: state.brand.country,
      style: 'Aéreo',
      alignment: 'Face',
      personality: 'Temerario Carismático',
      finisher: rookieFinisher,
      promotionName: state.brand.name,
      tier: 'Promesa',
      masked: rookieMeta ? Boolean(rookieMeta.masked) : state.brand.country === 'MX',
      visualTrait: rookieMeta?.bioTrait,
      usedBios,
    });
    const rookie = createCompleteWrestler({
      id: rookieId,
      name: rookieName,
      alias: rookieAlias,
      bio: rookieBio,
      age: 20,
      gender,
      nationality: state.brand.country,
      personality: 'Temerario Carismático',
      style: 'Aéreo',
      alignment: 'Face',
      tier: 'Promesa',
      skill: 70,
      mic: 66,
      charisma: 71,
      popularity: 50,
      salary: 3100,
      finisher: rookieFinisher,
      portraitUrl: rookiePortrait,
      accentColor: pickCharacterGearColor(rookieId),
      currentPromotionId: 'player',
      currentWeek: state.week,
    });
    survivingRoster.push(rookie);
  }

  const syncedPlayerTeams = syncRosterTagTeams(survivingRoster, tagTeams, 'player');
  survivingRoster = syncWrestlerTitles(syncedPlayerTeams.roster, championships);
  tagTeams = syncedPlayerTeams.tagTeams;

  for (const ch of championships) {
    ch.contenderIds = rankContendersForDivision(survivingRoster, ch.division, ch.holderId);
    if (ch.holderId) {
      const weeksSinceDefense = state.week - (ch.lastDefendedWeek ?? ch.wonWeek ?? 1);
      if (weeksSinceDefense >= 10 && (weeksSinceDefense - 10) % 4 === 0) {
        ch.prestige = Math.max(20, (ch.prestige ?? 60) - 1);
      }
    }
  }

  for (const r of rivalries) {
    if (!r.resolved) {
      r.weeksActive += 1;
      r.stage = deriveRivalryStage(r);
    }
  }

  const agedFreeAgents = [
    ...contractStep.walkoutWrestlers.map((w) => ({
      ...sanitizeDepartingWrestler(w, undefined),
      retired: false,
    })),
    ...contractStep.expiredWrestlers.map((w) => ({
      ...sanitizeDepartingWrestler(w, undefined),
      retired: false,
    })),
    ...state.freeAgents.map((fa) => {
      const cleanFa = sanitizeDepartingWrestler(fa, undefined);
      if (!yearTick) return { ...cleanFa, retired: false };
      const nextAge = cleanFa.age + 1;
      const ovr = calculateWrestlerOvr(cleanFa);
      return {
        ...cleanFa,
        retired: false,
        age: nextAge,
        bio: syncBioCurrentAge(cleanFa.bio, nextAge),
        ovr,
      };
    }),
  ];
  if (yearTick) {
    updatedRetiredLegends = updatedRetiredLegends.map((leg) => {
      const nextAge = leg.age + 1;
      return {
        ...leg,
        age: nextAge,
        bio: syncBioCurrentAge(leg.bio, nextAge),
      };
    });
  }

  // Player Factions Evolution
  const initialPlayerFactions =
    state.factions && state.factions.length > 0
      ? state.factions
      : seedInitialFactionsForPromotion('player', state.brand.name, survivingRoster, state.week, 2).factions;
  const factionTick = processFactionsWeeklyEvolution({
    promotionId: 'player',
    promotionName: state.brand.name,
    roster: survivingRoster,
    factions: initialPlayerFactions,
    week: state.week,
    country: state.brand.country,
    playerCountry: state.brand.country,
    activeFactionIdsThisWeek,
  });
  survivingRoster = factionTick.roster;
  const playerFactions = factionTick.factions;
  playerNewsItems.push(...factionTick.newsItems);

  const organicTick = processOrganicRosterDramaWeekly({
    roster: survivingRoster,
    tagTeams,
    rivalries,
    week: state.week,
    promotionName: state.brand.name,
    country: state.brand.country,
  });
  survivingRoster = organicTick.roster;
  tagTeams = organicTick.tagTeams;
  rivalries = organicTick.rivalries;
  playerNewsItems.push(...organicTick.newsItems);

  const syncedTeamsPostFac = syncRosterTagTeams(survivingRoster, tagTeams, 'player');
  survivingRoster = syncWrestlerTitles(syncedTeamsPostFac.roster, championships);
  tagTeams = syncedTeamsPostFac.tagTeams;

  // Calibrated Economy & Difficulty Curve + Deep Economy (Facilities, TV Clauses, Bank Loan, Merch)
  const eco = getDifficultyEconomyProfile(state.brand.difficulty);
  const diffRivalBoost = eco.rivalBoost;
  const facilities = state.facilities ?? DEFAULT_FACILITIES;

  const cityMult = CITY_PROFILES[state.brand.city]?.marketMult ?? 1.0;
  const hypeMultiplier =
    (isPPV ? 1.22 : 1.0) *
    (state.marketingBoostWeeks > 0 ? 1.15 : 1.0) *
    (state.brand.focus === 'espectaculo' ? 1.06 : 1.0) *
    (collabLeague ? 1.2 : 1.0) *
    cityMult *
    eventCtx.crowdMult *
    (1 + state.nextShowCrowdMod);

  const demandQualityFactor = Math.max(0.45, 0.52 + overallRating / 4.5);
  const rawDemand = Math.round(
    state.fans * 0.125 * demandQualityFactor * hypeMultiplier
  );
  const attendance = Math.min(arena.capacity, Math.max(220, rawDemand));
  const avgTicketPrice = isPPV
    ? 34
    : state.arenaTierIndex === 0
    ? 30
    : state.arenaTierIndex === 1
    ? 24
    : state.arenaTierIndex === 2
    ? 22
    : 21;
  const rawTicketRevenue = Math.round(
    attendance *
      avgTicketPrice *
      (state.brand.focus === 'espectaculo' ? 1.08 : 1.0) *
      eventCtx.ticketMult *
      eco.revenueMult
  );
  const ticketRevenue =
    rawTicketRevenue > 95000
      ? 95000 +
        Math.round(Math.min(125000, rawTicketRevenue - 95000) * 0.56) +
        Math.round(Math.max(0, rawTicketRevenue - 220000) * 0.3)
      : rawTicketRevenue;
  const tvRevenue = Math.min(
    210000,
    Math.round(
      tvDeal.weeklyPayout *
        (isPPV ? 1.18 : 1.0) *
        eco.revenueMult *
        tvTermsProfile.payoutMult
    )
  );
  const effectiveMerchFans = Math.sqrt(Math.max(1000, state.fans)) * 58;
  const merchFacilityMult = 1 + (facilities.merchLevel - 1) * 0.1;
  const factionMerchMod = 1 + Math.min(0.06, factionTick.factionMerchBonusPct / 320);
  const rawMerchRevenue = Math.round(
    (effectiveMerchFans * 0.72 + attendance * 2.0) *
      (0.62 + overallRating * 0.11) *
      eco.merchMult *
      merchFacilityMult *
      factionMerchMod *
      eventCtx.merchMult *
      (1 + gmBonuses.merchMultBonus)
  );
  const merchRevenue =
    rawMerchRevenue > 24000
      ? 24000 + Math.round((rawMerchRevenue - 24000) * 0.36)
      : rawMerchRevenue;

  const merchTopSellers: { name: string; amount: number }[] = [
    ...[...survivingRoster]
      .sort((a, b) => b.popularity + b.charisma * 0.3 - (a.popularity + a.charisma * 0.3))
      .slice(0, 3)
      .map((w, idx) => ({
        name: w.name,
        amount: Math.round(merchRevenue * (idx === 0 ? 0.28 : idx === 1 ? 0.18 : 0.12)),
      })),
    ...(playerFactions
      .filter((f) => f.active)
      .sort((a, b) => b.heat - a.heat)
      .slice(0, 1)
      .map((f) => ({
        name: `${f.name} (Facción)`,
        amount: Math.round(merchRevenue * 0.14),
      }))),
  ];

  // TV Contract Duration & Rating Clause Tracking (applies to upgraded TV deals tvDealIndex >= 1)
  let nextTvWeeksRemaining = Math.max(0, (state.tvContractWeeksRemaining ?? 24) - 1);
  let nextTvBreachWarnings = state.tvContractBreachWarnings ?? 0;
  let tvClausePenalty = 0;
  const recent4Avg =
    [overallRating, ...state.history.slice(0, 3).map((h) => h.overallRating)].reduce(
      (s, v) => s + v,
      0
    ) / Math.min(4, state.history.length + 1);
  const effectiveMinTvRating = Math.max(1.5, tvDeal.minAvgRating + tvTermsProfile.ratingThresholdDelta);
  if (state.tvDealIndex >= 1 && state.history.length >= 3) {
    if (recent4Avg + 0.15 < effectiveMinTvRating) {
      nextTvBreachWarnings += 1;
      if (nextTvBreachWarnings >= 3) {
        tvClausePenalty = tvTermsProfile.breachPenalty;
        nextTvBreachWarnings = 0;
        playerNewsItems.push({
          id: `wn_tvclause_${state.week}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'economia',
          headline: `Multa de cadena TV a ${state.brand.name} por rating bajo`,
          detail: `El promedio reciente (${recent4Avg.toFixed(2)}★) incumplió la cláusula de ${tvDeal.name} (${effectiveMinTvRating.toFixed(2)}★): multa de -$${tvClausePenalty.toLocaleString('es-ES')}.`,
        });
      }
    } else if (recent4Avg >= effectiveMinTvRating) {
      nextTvBreachWarnings = Math.max(0, nextTvBreachWarnings - 1);
    }
  }
  if (nextTvWeeksRemaining === 0) {
    nextTvWeeksRemaining = 24;
  }

  const titleDefensesThisShow = segments.filter((seg) => Boolean(seg.titleChanged)).length +
    state.booking.filter((sl) => Boolean(sl.championshipId)).length;
  const sponsorObjStep = evaluateSponsorObjectivesAfterShow({
    enabled: useEconomyDepth,
    week: state.week,
    activeSponsorIds: state.activeSponsorIds,
    existing: state.sponsorObjectives,
    overallRating,
    isPPV,
    prestige: state.prestige,
    recentHistory: state.history,
    titleDefensesThisShow,
  });
  for (const hl of sponsorObjStep.headlines) {
    playerNewsItems.push({
      id: `wn_spobj_${state.week}_${hl.length}`,
      week: state.week,
      leagueId: 'player',
      leagueName: state.brand.name,
      country: state.brand.country,
      scope: 'nacional',
      category: 'economia',
      headline: hl,
      detail: `Objetivo comercial completado en la Semana ${state.week}.`,
    });
  }

  const contractSponsorRevenue = Math.round(
    state.activeSponsorIds.reduce((sum, spId) => {
      const sp = SPONSOR_BRANDS.find((s) => s.id === spId);
      return sum + (sp ? sp.weeklyContractBonus : 0);
    }, 0) *
      (1 + gmBonuses.sponsorMultBonus)
  );
  const sponsorRevenue = contractSponsorRevenue + segmentCashTotal + sponsorObjStep.bonusCash;

  let loanPayrollExpense = 0;
  const ownPayrollExpense = survivingRoster.reduce((sum, w) => {
    const loan = updatedLoans.find((l) => l.wrestlerId === w.id);
    if (loan) {
      const share = Math.round(w.salary * (loan.salarySharePct / 100));
      loanPayrollExpense += share;
      return sum + share;
    }
    return sum + w.salary;
  }, 0);

  const prestigeOverhead = Math.round(
    state.prestige * (state.arenaTierIndex === 0 ? 55 : 132) * (1 + state.arenaTierIndex * 0.36) * eco.expenseMult
  );
  const cashManagementDrag =
    state.budget > 2550000 ? Math.round((state.budget - 2550000) * 0.075) : 0;
  const medicalAndCrewExpense = Math.round(
    (arena.capacity * 0.82 +
      survivingRoster.length * (state.arenaTierIndex === 0 ? 280 : 520) +
      (isPPV ? 13000 : state.arenaTierIndex === 0 ? 2400 : 5000) +
      state.trainingLevel * 1600) *
      eco.expenseMult +
      prestigeOverhead +
      cashManagementDrag
  );
  const debtInterestExpense =
    state.budget < 0 ? Math.round(Math.abs(state.budget) * eco.debtInterestRate) : 0;
  const productionExpense =
    Math.round(((isPPV ? 26000 : 8200) + state.arenaTierIndex * 9200) * eco.expenseMult) +
    stipulationExpenses +
    eventCtx.extraProductionCost;

  const staffWeeklyPayroll = useDepth ? getStaffWeeklyPayroll(state.staffRoster) : 0;
  const facilityUpkeepExpense = getFacilitiesWeeklyUpkeep(facilities) + staffWeeklyPayroll;
  const scoutWeeklyPayroll = (state.scouts ?? []).reduce((sum, sc) => sum + sc.weeklyCost, 0);
  const currentBankDebt = state.bankLoanDebt ?? 0;
  const bankLoanPaymentExpense = Math.min(currentBankDebt, state.bankLoanWeeklyPayment ?? 0);
  const nextBankLoanDebt = Math.max(0, currentBankDebt - bankLoanPaymentExpense);
  const nextBankLoanWeeklyPayment = nextBankLoanDebt > 0 ? (state.bankLoanWeeklyPayment ?? 0) : 0;

  const netProfit =
    ticketRevenue +
    tvRevenue +
    merchRevenue +
    sponsorRevenue -
    (ownPayrollExpense +
      winBonusExpense +
      arena.weeklyRent +
      productionExpense +
      medicalAndCrewExpense +
      debtInterestExpense +
      facilityUpkeepExpense +
      scoutWeeklyPayroll +
      bankLoanPaymentExpense +
      tvClausePenalty);

  // Debt morale & prestige consequences
  const consecutiveDebtWeeks = state.budget + netProfit < 0 ? (state.consecutiveDebtWeeks ?? 0) + 1 : 0;
  if (consecutiveDebtWeeks >= 2) {
    const hit = 4 + eco.moralePenalty;
    survivingRoster = survivingRoster.map((w) => {
      const shifted = shiftWrestlerMorale(w, -hit, 12);
      return {
        ...shifted,
        psychology: {
          ...shifted.psychology,
          boardTrust: Math.max(10, shifted.psychology.boardTrust - hit),
        },
      };
    });
  }

  const qualityTier = classifyShowQualityTier(overallRating);
  const ratingThreshold = 2.6 + state.prestige * 0.012;
  const ratingDiff = overallRating - ratingThreshold;
  const unclampedCrowdShift = Math.round(
    ratingDiff * (state.fans * (ratingDiff < 0 ? 0.022 : 0.036)) +
      (isPPV ? 1500 : 450) +
      (state.marketingBoostWeeks > 0 ? 1500 : 0) +
      (collabLeague ? 2600 : 0) +
      (historicRivalryBonus ? 4800 : 0)
  );
  // Proportional downside cap: bad shows hurt, but a single rough night never wipes out a fan base.
  const maxNegativeShiftPct = qualityTier === 'desastroso' ? 0.045 : qualityTier === 'malo' ? 0.028 : 0.016;
  const rawCrowdShift =
    unclampedCrowdShift < 0
      ? Math.max(-Math.round(state.fans * maxNegativeShiftPct), unclampedCrowdShift)
      : unclampedCrowdShift;
  const magnoStreaksEval =
    eventCtx.showType === 'magno_evento'
      ? applyMagnoEventoStreaks({
          existingStreaks: state.magnoEventoStreaks,
          segments,
          roster: state.roster,
          edition: eventCtx.magnoEdition ?? getMagnoEventoEdition(state.week),
          week: state.week,
          brandName: state.brand.name,
          brandCountry: state.brand.country,
        })
      : null;

  if (magnoStreaksEval) {
    playerNewsItems.push(...magnoStreaksEval.newsItems);
    if (magnoStreaksEval.momentumBoostIds.size > 0 || magnoStreaksEval.moraleHitIds.size > 0) {
      survivingRoster = survivingRoster.map((w) => {
        let next = w;
        const momBoost = magnoStreaksEval.momentumBoostIds.get(w.id);
        if (momBoost) {
          next = { ...next, momentum: clamp(next.momentum + momBoost, 0, 100) };
        }
        const morHit = magnoStreaksEval.moraleHitIds.get(w.id);
        if (morHit) {
          next = shiftWrestlerMorale(next, morHit, 12, 100);
        }
        return next;
      });
    }
  }

  const eventOutcomeEval = evaluateSpecialEventOutcome({
    ctx: eventCtx,
    week: state.week,
    brandName: state.brand.name,
    brandCountry: state.brand.country,
    overallRating,
    netProfit,
    themeMatchCount: themeEval.delta !== 0 ? themeEval.matchedCount : undefined,
    themeMismatchCount: themeEval.delta !== 0 ? themeEval.mismatchCount : undefined,
    themeRatingDelta: themeEval.delta !== 0 ? themeEval.delta : undefined,
    magnoPillars: magnoEval?.pillars,
    magnoExtraCash: (magnoEval?.extraBonusCash ?? 0) + (magnoStreaksEval?.extraBonusCash ?? 0),
    magnoExtraPrestige: magnoStreaksEval?.extraPrestige ?? 0,
    magnoStreakHighlights: magnoStreaksEval?.streakHighlights,
    magnoBrokenStreaks: magnoStreaksEval?.brokenStreaks,
  });
  if (eventOutcomeEval.newsItem) {
    playerNewsItems.push(eventOutcomeEval.newsItem);
  }
  if (eventOutcomeEval.bonusMorale !== 0) {
    survivingRoster = survivingRoster.map((w) =>
      shiftWrestlerMorale(w, eventOutcomeEval.bonusMorale, 12, 100)
    );
  }
  const adjustedNetProfit = netProfit + eventOutcomeEval.bonusCash;
  const adjustedSponsorRevenue = sponsorRevenue + eventOutcomeEval.bonusCash;

  const fansDelta =
    (rawCrowdShift > 0 ? Math.round(rawCrowdShift * eco.crowdGrowthMult) : rawCrowdShift) +
    eventOutcomeEval.bonusFans;
  const nextFans = Math.max(4000, state.fans + fansDelta);

  const fundraisingPrestigePenalty =
    fundraisingThisShow > 1 || (fundraisingThisShow > 0 && (state.consecutiveFundraisingWeeks ?? 0) >= 2)
      ? -1
      : 0;
  const debtPrestigePenalty = consecutiveDebtWeeks >= 2 ? -1 : 0;
  const prestigeExpectation = 2.55 + (state.prestige / 100) * 1.25;
  const prestigeGap = overallRating - prestigeExpectation;
  let earnedPrestigeDelta = 0;
  if (prestigeGap >= 0.85 && state.prestige < 82) {
    earnedPrestigeDelta = 2;
  } else if (prestigeGap >= (state.prestige >= 88 ? 0.35 : 0.18)) {
    earnedPrestigeDelta = state.prestige >= 92 && !isPPV ? 0 : 1;
  } else if (qualityTier === 'desastroso' || prestigeGap <= -1.05) {
    earnedPrestigeDelta = -2;
  } else if (qualityTier === 'malo' || prestigeGap <= -0.35) {
    earnedPrestigeDelta = -1;
  }
  const eventPrestigeBonus =
    (isPPV && prestigeGap >= 0.25 ? 1 : 0) +
    (collabLeague && overallRating >= 3.3 ? 1 : 0) +
    (historicRivalryBonus ? 2 : 0);
  const rawCombinedPrestigeDelta =
    clamp(earnedPrestigeDelta + eventPrestigeBonus, -2, 3) +
    fundraisingPrestigePenalty +
    debtPrestigePenalty +
    eventOutcomeEval.bonusPrestige;
  // Cap stacked negative prestige loss so a single bad night never nukes a company.
  const prestigeDelta = clamp(
    rawCombinedPrestigeDelta,
    consecutiveDebtWeeks >= 2 && (qualityTier === 'desastroso' || prestigeGap <= -1.05) ? -4 : -3,
    4
  );
  const nextPrestige = clamp(state.prestige + prestigeDelta, 10, 100);

  // Return loaned wrestlers to parent leagues before rival AI ticks
  const leaguesWithReturns = state.leagues.map((l) => {
    const ret = returnedLoanWrestlers.filter((r) => r.fromLeagueId === l.id).map((r) => r.wrestler);
    if (ret.length === 0) return l;
    const existingIds = new Set(l.roster.map((w) => w.id));
    const dedupedRet = ret.filter((w) => !existingIds.has(w.id));
    if (dedupedRet.length === 0) return l;
    const mergedRoster = syncWrestlerTitles([...l.roster, ...dedupedRet], l.championships);
    return { ...l, roster: mergedRoster };
  });

  // Autonomous Rival AI Ecosystem Tick
  const aiTick = simulateRivalEcosystemWeek({
    leagues: leaguesWithReturns,
    freeAgents: agedFreeAgents,
    retiredLegends: updatedRetiredLegends,
    excludeLegendIds: earlyDepartedIds,
    playerCountry: state.brand.country,
    counterProgramActive: state.counterProgramActive,
    isPPV,
    diffRivalBoost,
    week: state.week,
    yearTick,
  });

  // Mature Pre-Contracts that reach effectiveWeek <= state.week + 1
  let nextLeagues = aiTick.updatedLeagues;
  let nextFreeAgents = aiTick.updatedFreeAgents;
  const remainingPreContracts: PreContractAgreement[] = [];
  let maturedVisaExpense = 0;

  for (const pc of state.preContracts ?? []) {
    if (pc.effectiveWeek <= state.week + 1) {
      let incoming: Wrestler | undefined;
      for (const lig of nextLeagues) {
        const found = lig.roster.find((w) => w.id === pc.wrestlerId);
        if (found) {
          incoming = found;
          const cleanedSeller = cleanupPromotionAfterDepartures({
            roster: lig.roster,
            tagTeams: lig.tagTeams ?? [],
            championships: lig.championships,
            departingWrestlerIds: [pc.wrestlerId],
            week: state.week,
            reasonLabel: 'precontrato',
          });
          lig.roster = cleanedSeller.roster;
          lig.tagTeams = cleanedSeller.tagTeams;
          lig.championships = cleanedSeller.championships;
          const mainHolder = lig.championships[0]?.holderId
            ? lig.roster.find((w) => w.id === lig.championships[0].holderId)?.name
            : undefined;
          lig.championName = mainHolder ?? 'Vacante';
          lig.topStars = [...lig.roster]
            .sort((a, b) => b.skill + b.popularity - (a.skill + a.popularity))
            .slice(0, 5);
          break;
        }
      }
      if (!incoming) {
        incoming = nextFreeAgents.find((w) => w.id === pc.wrestlerId);
        if (incoming) {
          nextFreeAgents = nextFreeAgents.filter((w) => w.id !== pc.wrestlerId);
        }
      }
      if (incoming) {
        const durationWeeks = pc.offer.durationMonths * WEEKS_PER_MONTH;
        const visa = calculateVisaCost(incoming, state.brand.country);
        maturedVisaExpense += visa;
        const maturedWrestler = recordCompanyTransferStint(
          {
            ...sanitizeDepartingWrestler(incoming, 'player'),
            salary: pc.offer.weeklySalary,
            contractWeeks: durationWeeks,
            cardPosition: pc.offer.promisedPosition,
            originLeagueId: undefined,
            originLeagueName: undefined,
            contract: {
              ...incoming.contract,
              signedWeek: state.week + 1,
              durationMonths: pc.offer.durationMonths,
              expiryWeek: state.week + 1 + durationWeeks,
              salary: pc.offer.weeklySalary,
              winBonus: pc.offer.winBonus,
              clauses: [...pc.offer.clauses],
              promisedPosition: pc.offer.promisedPosition,
              promisedTitleShot: pc.offer.promisedTitleShot,
              promiseDeadlineWeek: pc.offer.promisedTitleShot ? state.week + 17 : undefined,
              renewalStatus: 'aceptada',
            },
          },
          {
            week: state.week + 1,
            newPromotionId: 'player',
            newPromotionName: state.brand.name,
            type: 'traspaso',
            exitReason: 'Precontrato firmado tras expiración previa',
          }
        );
        survivingRoster.push(maturedWrestler);
        survivingRoster = syncWrestlerTitles(survivingRoster, championships);
        retirementNotices.push(`Precontrato cumplido: ${incoming.name} llegó gratis al roster.`);
        playerNewsItems.push({
          id: `wn_pc_${state.week}_${incoming.id}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'fichaje',
          wrestlerId: incoming.id,
          wrestlerName: incoming.name,
          headline: `${incoming.name} completa precontrato y debuta en ${state.brand.name}`,
          detail: `Arriba tras finalizar su vínculo previo bajo contrato de ${pc.offer.durationMonths} meses.`,
        });
      }
    } else {
      remainingPreContracts.push(pc);
    }
  }

  const domesticRivals = nextLeagues.filter((l) => l.country === state.brand.country);
  const playerTvPoints = Number(
    ((overallRating * 0.72 + state.prestige * 0.025) * tvDeal.audienceBonus).toFixed(2)
  );
  const domesticRankings = [
    {
      id: 'player',
      name: state.brand.name,
      rating: overallRating,
      tvPoints: playerTvPoints,
      headline: showTitle,
    },
    ...domesticRivals.map((r) => ({
      id: r.id,
      name: r.name,
      rating: r.weeklyRating,
      tvPoints: Number(((r.weeklyRating * 0.72 + r.prestige * 0.025) * 1.25).toFixed(2)),
      headline: r.lastHeadline,
    })),
  ].sort((a, b) => b.tvPoints - a.tvPoints);

  const weeklyRank = domesticRankings.findIndex((r) => r.id === 'player') + 1;
  const countryName = eventCtx.countryLabel;

  const baseHeadline = collabLeague
    ? `¡Evento Internacional histórico junto a ${collabLeague.name} (${COUNTRIES[collabLeague.country].name})!`
    : weeklyRank === 1
    ? `¡Líder en ${countryName}! ${state.brand.name} dominó la audiencia de la Semana ${state.week}.`
    : overallRating >= 3.8
    ? `Show sobresaliente (${overallRating.toFixed(2)}★) que impulsa a ${state.brand.name} en ${countryName}.`
    : `Semana ${state.week} completada en ${state.brand.city} (${countryName}) · Puesto #${weeklyRank}.`;

  const summaryHeadline =
    retirementNotices.length > 0
      ? `${baseHeadline} · ${retirementNotices.join(' ')}`
      : baseHeadline;

  const criticReview = buildCriticReview({
    state,
    segments,
    overallRating,
    isPPV,
    usedDiversityCount: usedSignatures.size,
    duplicateSegmentCount,
    fundraisingAbused: fundraisingThisShow > 1 || (fundraisingThisShow > 0 && (state.consecutiveFundraisingWeeks ?? 0) >= 2),
    hotPotatoIncidents,
    historicRivalryBonus,
    contenderMatchCount,
  });

  const outcome: ShowOutcome = {
    week: state.week,
    isPPV,
    showTitle,
    overallRating,
    ratingBreakdown: buildShowRatingBreakdown({
      baseOverall,
      diversityBonus,
      repetitionPenalty,
      fundraisingAbusePenalty,
      nextShowRatingMod: state.nextShowRatingMod,
      collabBonus: collabLeague ? 0.25 : 0,
      ceilingCompressionDelta: balancedRating.ceilingCompressionDelta,
      craftItems: craftBonuses.items,
      depthItems: depthMod.items,
    }),
    tvRatingPoints: playerTvPoints,
    weeklyRank,
    countryLabel: countryName,
    collabLeagueName: collabLeague?.name,
    segments,
    financials: {
      ticketRevenue,
      tvRevenue,
      merchRevenue,
      sponsorRevenue: adjustedSponsorRevenue,
      payrollExpense: ownPayrollExpense,
      winBonusExpense,
      loanPayrollExpense,
      arenaRent: arena.weeklyRent,
      productionExpense,
      medicalAndCrewExpense,
      debtInterestExpense,
      visaExpense: maturedVisaExpense,
      facilityUpkeepExpense: facilityUpkeepExpense + scoutWeeklyPayroll,
      bankLoanPaymentExpense,
      netProfit: adjustedNetProfit - maturedVisaExpense,
      attendance,
      capacity: arena.capacity,
      merchTopSellers: merchTopSellers.map((m) => ({
        name: m.name,
        revenue: m.amount,
        source: m.name.includes('(Facción)') ? ('faccion' as const) : ('estrella' as const),
      })),
    },
    fansDelta,
    prestigeDelta,
    criticReview,
    rivalResults: domesticRankings.filter((r) => r.id !== 'player'),
    summaryHeadline,
    specialEventMeta: eventCtx.showType !== 'semanal' ? eventOutcomeEval.meta : undefined,
  };

  const nextWeek = state.week + 1;
  const nextIsPPV =
    nextWeek % 4 === 0 ||
    (state.specialEventsCalendar ?? []).some(
      (e) => e.status === 'programado' && e.week === nextWeek
    );
  const nextBudget = state.budget + adjustedNetProfit - maturedVisaExpense;
  const hitCampaignLimit =
    state.brand.campaignLength > 0 && state.week >= state.brand.campaignLength;
  const bankrupted = nextBudget < eco.bankruptcyLimit;

  // Progress Scouting Missions & Youth Academy
  const scoutingStateSlice: CareerState = {
    ...state,
    week: state.week,
    roster: survivingRoster,
    leagues: nextLeagues,
    freeAgents: nextFreeAgents,
    retiredLegends: aiTick.updatedLegends,
    facilities,
  };
  const baseProspects =
    state.academyProspects && state.academyProspects.length > 0
      ? state.academyProspects
      : seedInitialAcademyProspects(scoutingStateSlice);

  const missionProgress = progressScoutingMissionsWeek({
    ...scoutingStateSlice,
    academyProspects: baseProspects,
  });

  const academyStep = progressAcademyWeek({
    ...scoutingStateSlice,
    academyProspects: [...missionProgress.discoveredProspects, ...baseProspects].slice(0, 10),
  });

  // Apply real rival poaching from the academy into rival league rosters
  if (academyStep.poachedToLeagues.length > 0) {
    nextLeagues = nextLeagues.map((l) => {
      const poachedHere = academyStep.poachedToLeagues
        .filter((item) => item.leagueId === l.id)
        .map((item) => item.wrestler);
      if (poachedHere.length === 0) return l;
      const existingIds = new Set(l.roster.map((w) => w.id));
      const uniqueNew = poachedHere.filter((w) => !existingIds.has(w.id));
      if (uniqueNew.length === 0) return l;
      const updatedRoster = [...uniqueNew, ...l.roster];
      return {
        ...l,
        roster: updatedRoster,
        weeklyPayroll: updatedRoster.reduce((s, w) => s + (w.salary ?? 0), 0),
      };
    });
  }

  const nextAcademyHistory = [...academyStep.historyRecords, ...(state.academyHistory ?? [])].slice(0, 40);

  // End Game: Organic Market Transformation (mergers, acquisitions, sub-brands, new promotions, crises/closures)
  const marketEvo = processMarketEvolutionWeek(
    {
      ...state,
      roster: survivingRoster,
      leagues: nextLeagues,
      freeAgents: nextFreeAgents,
      retiredLegends: aiTick.updatedLegends,
      corporateHistory: state.corporateHistory ?? [],
      defunctLeagues: state.defunctLeagues ?? [],
    },
    engineRandom
  );
  nextLeagues = marketEvo.leagues;
  nextFreeAgents = marketEvo.freeAgents;
  if (marketEvo.playerRosterAdditions.length > 0) {
    const existingPlayerIds = new Set(survivingRoster.map((w) => w.id));
    const uniqueAdds = marketEvo.playerRosterAdditions.filter((w) => !existingPlayerIds.has(w.id));
    if (uniqueAdds.length > 0) {
      survivingRoster = [...survivingRoster, ...uniqueAdds];
    }
  }

  // Generate & refresh weekly incoming transfer/loan/trade offers from AI promotions!
  const incomingOfferStep = generateWeeklyIncomingOffers({
    ...state,
    week: nextWeek,
    budget: nextBudget,
    fans: nextFans,
    prestige: nextPrestige,
    roster: survivingRoster,
    leagues: nextLeagues,
    incomingOffers: state.incomingOffers ?? [],
  });

  // Update Global Universe Records & Season Snapshot on Week 48 multiples
  const nextUniverseRecords = updateUniverseRecords(state.universeRecords, {
    week: state.week,
    playerBrandName: state.brand.name,
    playerShowOutcome: outcome,
    playerRoster: survivingRoster,
    playerChampionships: championships,
    leagues: nextLeagues,
    retiredLegends: aiTick.updatedLegends,
  });

  let nextUniverseHistory = [...(state.universeHistory ?? [])];
  if (yearTick) {
    const currentSeason = Math.ceil(state.week / SEASON_LENGTH_WEEKS);
    const seasonSnap = buildSeasonEndSnapshot(
      {
        ...state,
        budget: nextBudget,
        fans: nextFans,
        prestige: nextPrestige,
        roster: survivingRoster,
        championships,
        leagues: nextLeagues,
        retiredLegends: aiTick.updatedLegends,
        corporateHistory: marketEvo.corporateHistory,
        defunctLeagues: marketEvo.defunctLeagues,
        rivalries,
        history: [outcome, ...state.history],
        lastShowOutcome: outcome,
        bestMatchEver,
      },
      currentSeason,
      state.week
    );
    nextUniverseHistory = [seasonSnap, ...nextUniverseHistory].slice(0, 40);
    playerNewsItems.push({
      id: `wn_season_${seasonSnap.season}`,
      week: state.week,
      leagueId: 'player',
      leagueName: state.brand.name,
      country: state.brand.country,
      scope: 'internacional',
      category: 'historico',
      headline: `Fin de Temporada ${seasonSnap.season}: ${seasonSnap.promotionOfTheYear.name} reina como Empresa del Año`,
      detail: `MVP del año: ${seasonSnap.wrestlerOfTheYear.name} · Mejor combate: ${seasonSnap.matchOfTheYear.title} (${seasonSnap.matchOfTheYear.rating.toFixed(2)}★).`,
    });
  }

  const mergedAlerts = [
    ...contractStep.newAlerts,
    ...(state.satisfactionAlerts ?? []),
  ].slice(0, 30);

  const mergedWorldNews = curateViralNewsFeed(
    [
      ...playerNewsItems,
      ...missionProgress.newsItems,
      ...academyStep.newsItems,
      ...marketEvo.worldNewsItems,
      ...incomingOfferStep.newsItems,
      ...aiTick.worldNewsItems,
      ...(state.worldNews ?? []),
    ],
    70
  );

  // Ensure active player & rival rosters retain unique portraits first across the full universe
  enforceUniqueAvatarsAndPhotos([
    survivingRoster,
    ...nextLeagues.map((l) => l.roster),
    nextFreeAgents,
    aiTick.updatedLegends,
  ]);

  // Update GM Career Stats, GM-Wrestler rapport & GM-League relationships
  if (gmBonuses.weeklyMoraleRecoveryBonus > 0) {
    survivingRoster = survivingRoster.map((w) =>
      w.lastBookedWeek === state.week
        ? shiftWrestlerMorale(w, gmBonuses.weeklyMoraleRecoveryBonus, 15, 100)
        : w
    );
  }

  let nextGmLeagueRelations = state.gmLeagueRelations ? { ...state.gmLeagueRelations } : undefined;
  if (collabLeague) {
    nextGmLeagueRelations = adjustGmLeagueRelation(
      nextGmLeagueRelations,
      collabLeague,
      12,
      state.week,
      `Show conjunto exitoso entre ${state.brand.shortCode} y ${collabLeague.shortCode}.`
    );
  }
  if (state.counterProgramActive) {
    for (const domRival of nextLeagues.filter((l) => l.country === state.brand.country)) {
      nextGmLeagueRelations = adjustGmLeagueRelation(
        nextGmLeagueRelations,
        domRival,
        -12,
        state.week,
        `Contraprogramación televisiva directa en ${state.brand.country}.`
      );
    }
  }
  if (eventOutcomeEval.tourDiplomaticDelta !== 0 && eventCtx.activeTour) {
    for (const tourRival of nextLeagues.filter((l) => l.country === eventCtx.activeTour!.country)) {
      nextGmLeagueRelations = adjustGmLeagueRelation(
        nextGmLeagueRelations,
        tourRival,
        eventOutcomeEval.tourDiplomaticDelta,
        state.week,
        `Gira internacional en ${COUNTRIES[eventCtx.activeTour!.country].name}.`
      );
    }
  }

  let nextGmWrestlerRelations = state.gmWrestlerRelations
    ? { ...state.gmWrestlerRelations }
    : undefined;
  for (const seg of segments) {
    if (seg.category === 'combate' && seg.winnerName) {
      const winnerW = survivingRoster.find((w) => w.name === seg.winnerName);
      if (winnerW) {
        const relBoost = seg.titleChanged ? 4 : seg.starRating >= 3.8 ? 3 : 1;
        nextGmWrestlerRelations = adjustGmWrestlerRelation(
          nextGmWrestlerRelations,
          winnerW.id,
          relBoost,
          seg.titleChanged
            ? `Coronado en tu cartelera (${seg.titleChanged}).`
            : `Victoria destacada en la Semana ${state.week}.`
        );
      }
    }
  }

  const titleChangesThisShow = segments.filter((s) => Boolean(s.titleChanged)).length;
  const repDelta =
    (overallRating >= 4.0 ? 2 : overallRating >= 3.55 ? 1 : overallRating < 2.15 ? -1 : 0) +
    (collabLeague ? 1 : 0) -
    (consecutiveDebtWeeks >= 3 ? 2 : 0);

  const nextGm = state.gm
    ? {
        ...state.gm,
        careerShowsBooked: state.gm.careerShowsBooked + 1,
        careerTitlesAwarded: state.gm.careerTitlesAwarded + titleChangesThisShow,
        bestShowRating: Math.max(state.gm.bestShowRating, overallRating),
        reputation: clamp(state.gm.reputation + repDelta, 1, 100),
      }
    : undefined;

  const nextGmCareerHistory = (state.gmCareerHistory ?? []).map((t, idx, arr) =>
    idx === arr.length - 1
      ? {
          ...t,
          showsBooked: t.showsBooked + 1,
          peakRating: Math.max(t.peakRating, overallRating),
        }
      : t
  );

  const nextState: CareerState = {
    ...state,
    screen: 'SHOW_RESULTS',
    budget: nextBudget,
    fans: nextFans,
    prestige: nextPrestige,
    championships,
    roster: survivingRoster,
    tagTeams,
    factions: playerFactions,
    freeAgents: nextFreeAgents,
    retiredLegends: aiTick.updatedLegends,
    rivalries,
    pairEncounters,
    recentPairWeeks,
    leagues: nextLeagues,
    activeLoans: updatedLoans,
    preContracts: remainingPreContracts,
    incomingOffers: incomingOfferStep.offers,
    marketMemory: pruneMarketMemory(state.marketMemory, nextWeek),
    scouts: missionProgress.updatedScouts,
    activeScoutingMissions: missionProgress.activeMissions,
    scoutingReports: [...missionProgress.newReports, ...(state.scoutingReports ?? [])].slice(0, 20),
    academyProspects: academyStep.prospects,
    academyHistory: nextAcademyHistory,
    corporateHistory: marketEvo.corporateHistory,
    defunctLeagues: marketEvo.defunctLeagues,
    facilities,
    tvContractWeeksRemaining: nextTvWeeksRemaining,
    tvContractBreachWarnings: nextTvBreachWarnings,
    bankLoanDebt: nextBankLoanDebt,
    bankLoanWeeklyPayment: nextBankLoanWeeklyPayment,
    merchTopSellers,
    universeHistory: nextUniverseHistory,
    universeRecords: nextUniverseRecords,
    satisfactionAlerts: mergedAlerts,
    booking: createEmptyBookingSlots(nextIsPPV),
    history: [outcome, ...state.history].slice(0, 40),
    lastShowOutcome: outcome,
    nextShowRatingMod: 0,
    nextShowCrowdMod: 0,
    activeCollabLeagueId: null,
    marketingBoostWeeks: Math.max(0, state.marketingBoostWeeks - 1),
    counterProgramActive: false,
    consecutiveFundraisingWeeks:
      fundraisingThisShow > 0 ? (state.consecutiveFundraisingWeeks ?? 0) + 1 : 0,
    consecutiveDebtWeeks,
    scoutCooldown: Math.max(0, state.scoutCooldown - 1),
    bestMatchEver,
    worldNews: mergedWorldNews,
    gm: nextGm,
    gmLeagueRelations: nextGmLeagueRelations,
    gmWrestlerRelations: nextGmWrestlerRelations,
    gmCareerHistory: nextGmCareerHistory,
    managementDepthEnabled: state.managementDepthEnabled,
    staffRoster: useDepth
      ? state.staffRoster ?? createDefaultStaffRoster(state.week)
      : state.staffRoster,
    creativeDirective: state.creativeDirective ?? 'equilibrada',
    lockerRoom: useDepth
      ? evaluateLockerRoom(survivingRoster, state.staffRoster, state.lockerRoom?.lastMeetingWeek)
      : state.lockerRoom,
    economyDepthEnabled: state.economyDepthEnabled,
    tvContractTerms: state.tvContractTerms ?? 'estandar',
    sponsorObjectives: useEconomyDepth ? sponsorObjStep.objectives : state.sponsorObjectives,
    livingUniverseEnabled: state.livingUniverseEnabled,
    emergentStories: useLivingUniverse
      ? (() => {
          const rolled = rollEmergentStoryEvent(state, engineRandom);
          const prev = state.emergentStories ?? [];
          return rolled
            ? [rolled, ...prev].slice(0, LIVING_UNIVERSE_CAPS.maxStoredEvents)
            : prev;
        })()
      : state.emergentStories,
    careerEventsEnabled: state.careerEventsEnabled,
    ...(useCareerEvents
      ? tickCareerEventsWeekly(state)
      : { draftState: state.draftState, guestStars: state.guestStars }),
    activeTour:
      eventOutcomeEval.nextActiveTour !== undefined
        ? eventOutcomeEval.nextActiveTour
        : state.activeTour,
    specialEventsCalendar: eventOutcomeEval.consumeScheduledEventId
      ? (state.specialEventsCalendar ?? []).map((e) =>
          e.id === eventOutcomeEval.consumeScheduledEventId ? { ...e, status: 'completado' } : e
        )
      : state.specialEventsCalendar,
    completedSpecialEvents: eventOutcomeEval.record
      ? [
          { ...eventOutcomeEval.record, netProfit: adjustedNetProfit - maturedVisaExpense },
          ...(state.completedSpecialEvents ?? []),
        ].slice(0, 30)
      : state.completedSpecialEvents,
    magnoEventoStreaks: magnoStreaksEval ? magnoStreaksEval.nextStreaks : state.magnoEventoStreaks,
    magnoEventoEditions: magnoStreaksEval
      ? Math.max(state.magnoEventoEditions ?? 0, eventCtx.magnoEdition ?? getMagnoEventoEdition(state.week))
      : state.magnoEventoEditions,
    gameOverReason: bankrupted ? 'bankrupt' : hitCampaignLimit ? 'completed' : undefined,
    ppvPrepActivities: undefined,
    ppvPrepWeek: undefined,
  };

  const stateWithJobMarket = generateWeeklyGmJobOffers(nextState);
  return { nextState: stateWithJobMarket, outcome };
}

export function takeBankLoan(
  state: CareerState,
  amount: number
): { ok: boolean; nextState: CareerState; message: string } {
  const cleanAmount = Math.round(amount / 1000) * 1000;
  if (cleanAmount < 25000) {
    return { ok: false, nextState: state, message: 'El préstamo bancario mínimo es de $25,000.' };
  }
  const maxCreditLimit = Math.round((80000 + state.prestige * 2500 + Math.sqrt(state.fans) * 180) / 5000) * 5000;
  const currentDebt = state.bankLoanDebt ?? 0;
  if (currentDebt + cleanAmount > maxCreditLimit) {
    return {
      ok: false,
      nextState: state,
      message: `Límite crediticio excedido (máximo total $${maxCreditLimit.toLocaleString('es-ES')}).`,
    };
  }
  const totalWithInterest = Math.round(cleanAmount * 1.06);
  const nextDebt = currentDebt + totalWithInterest;
  const weeklyPayment = Math.max(2500, Math.round(nextDebt / 12));
  return {
    ok: true,
    nextState: {
      ...state,
      budget: state.budget + cleanAmount,
      bankLoanDebt: nextDebt,
      bankLoanWeeklyPayment: weeklyPayment,
    },
    message: `Crédito aprobado: +$${cleanAmount.toLocaleString('es-ES')} líquidos (cuota semanal de $${weeklyPayment.toLocaleString('es-ES')}).`,
  };
}

export function repayBankLoan(
  state: CareerState,
  amount: number
): { ok: boolean; nextState: CareerState; message: string } {
  const debt = state.bankLoanDebt ?? 0;
  if (debt <= 0) {
    return { ok: false, nextState: state, message: 'No tienes deuda bancaria pendiente.' };
  }
  const pay = Math.min(debt, Math.max(0, Math.round(amount)));
  if (pay <= 0 || state.budget < pay) {
    return { ok: false, nextState: state, message: 'Presupuesto insuficiente para amortizar esa cantidad.' };
  }
  const nextDebt = debt - pay;
  return {
    ok: true,
    nextState: {
      ...state,
      budget: state.budget - pay,
      bankLoanDebt: nextDebt,
      bankLoanWeeklyPayment: nextDebt > 0 ? Math.max(2000, Math.round(nextDebt / 12)) : 0,
    },
    message:
      nextDebt === 0
        ? `¡Deuda liquidada por completo (-$${pay.toLocaleString('es-ES')})!`
        : `Abono realizado (-$${pay.toLocaleString('es-ES')}). Saldo pendiente: $${nextDebt.toLocaleString('es-ES')}.`,
  };
}

function buildCriticReview(input: {
  state: CareerState;
  segments: SegmentOutcome[];
  overallRating: number;
  isPPV: boolean;
  usedDiversityCount: number;
  duplicateSegmentCount: number;
  fundraisingAbused: boolean;
  hotPotatoIncidents: number;
  historicRivalryBonus: boolean;
  contenderMatchCount: number;
}): CriticReview {
  const critics = [
    { name: 'Elías "La Pluma" Márquez', outlet: 'Crónica Luchística Semanal' },
    { name: 'Claire Vance', outlet: 'RingVora Observer' },
    { name: 'Satoshi Kurokawa', outlet: 'Puroresu & Catch Digest' },
  ];
  const critic = critics[input.state.week % critics.length];

  const combats = input.segments.filter((s) => s.category === 'combate');
  const motn = [...combats].sort((a, b) => b.starRating - a.starRating)[0];
  const pros: string[] = [];
  const cons: string[] = [];

  if (motn && motn.starRating >= 3.6) {
    pros.push(`Combate de la Noche: ${motn.matchOrPromoName} (${motn.starRating.toFixed(2)}★).`);
  }
  if (input.usedDiversityCount >= 4) {
    pros.push('Ritmo variado con estilos y estipulaciones bien dosificadas.');
  }
  if (input.historicRivalryBonus) {
    pros.push('Desenlace histórico de rivalidad que quedará grabado en la memoria de la afición.');
  }
  if (input.contenderMatchCount > 0) {
    pros.push('Las luchas de aspirantes dieron sentido competitivo al ranking titular.');
  }
  if (combats.some((c) => Boolean(c.titleChanged))) {
    pros.push('Cambio titular con impacto directo en el panorama estelar.');
  }

  if (input.fundraisingAbused) {
    cons.push('Exceso evidente de segmentos de recaudación VIP: el público se cansó de la pausa comercial.');
  }
  if (input.hotPotatoIncidents > 0) {
    cons.push('Cambio de campeón demasiado apresurado ("hot-potato") que restó prestigio al cinturón.');
  }
  if (input.duplicateSegmentCount >= 2) {
    cons.push('Cartelera repetitiva con demasiadas estipulaciones idénticas en una misma noche.');
  }
  if (combats.some((c) => Boolean(c.injuryReport))) {
    cons.push('Desgaste físico severo que derivó en lesiones dentro del cuadrilátero.');
  }
  if (pros.length === 0) pros.push('El elenco sostuvo la función semanal con profesionalismo.');
  if (cons.length === 0 && input.overallRating < 3.8) {
    cons.push('Faltó un choque estelar de mayor calibre para romper la barrera de las 4 estrellas.');
  }

  const scoreLabel =
    input.overallRating >= 4.25
      ? 'A+ · Obra Maestra'
      : input.overallRating >= 3.7
      ? 'A · Muy Recomendado'
      : input.overallRating >= 3.1
      ? 'B · Función Sólida'
      : input.overallRating >= 2.4
      ? 'C · Irregular'
      : 'D · Decepcionante';

  const headline =
    input.overallRating >= 4.0
      ? `${input.state.brand.name} firma una noche memorable (${input.overallRating.toFixed(2)}★)`
      : input.fundraisingAbused
      ? `Crítica dura a ${input.state.brand.name}: demasiado negocio y poco ritmo`
      : input.hotPotatoIncidents > 0
      ? `Polémica por el reinado fugaz en ${input.state.brand.name}`
      : `Análisis de ${input.state.brand.name} (Sem. ${input.state.week}): ${scoreLabel}`;

  const verdict =
    input.overallRating >= 3.9
      ? `Función con pulso narrativo claro en ${input.state.brand.city}. ${motn ? `${motn.matchOrPromoName} cargó el peso de la velada.` : ''} La audiencia respondió de principio a fin.`
      : input.overallRating >= 2.9
      ? `Velada correcta con margen de mejora en la construcción de rivalidades y frescura de segmentos.`
      : `La cartelera sufrió altibajos de ritmo y decisiones cuestionables que enfriaron a la arena.`;

  return {
    criticName: critic.name,
    outlet: critic.outlet,
    headline,
    verdict,
    matchOfTheNight: motn ? `${motn.matchOrPromoName} (${motn.starRating.toFixed(2)}★)` : 'N/A',
    scoreLabel,
    pros,
    cons,
  };
}

export function generateFreshFreeAgents(
  week: number,
  existingState?: CareerState
): Wrestler[] {
  const styles: WrestlingStyle[] = ['Powerhouse', 'Aéreo', 'Técnico', 'Brawler', 'Showman'];
  const personalities: WrestlerPersonality[] = [
    'Líder Noble',
    'Calculador Frío',
    'Rebelde Imparable',
    'Showman Narcisista',
    'Guerrero Estoico',
    'Temerario Carismático',
  ];
  const countries: CountryCode[] = ['MX', 'JP', 'US', 'UK', 'CA'];

  const allExisting = existingState ? collectAllWrestlers(existingState) : [];
  const usedSigs = existingState ? getUsedAvatarSignatures(existingState) : new Set<string>();
  const usedPortraits = new Set<string>(
    allExisting.map((w) => w.portraitUrl).filter(Boolean)
  );
  const globalPhotoCounts = new Map<string, number>();
  for (const w of allExisting) {
    if (w.portraitUrl) {
      globalPhotoCounts.set(w.portraitUrl, (globalPhotoCounts.get(w.portraitUrl) ?? 0) + 1);
    }
  }

  const existingNames = new Set(allExisting.map((w) => w.name.toLowerCase()));
  const usedAliases = new Set(allExisting.map((w) => w.alias.toLowerCase()));
  const usedFinishers = new Set(allExisting.map((w) => w.finisher.toLowerCase()));
  const usedBios = new Set(allExisting.map((w) => w.bio.toLowerCase()));

  const generated: Wrestler[] = [];
  for (let i = 0; i < 4; i++) {
    const tierRoll = engineRandom();
    const tier = tierRoll > 0.72 ? 'Estelar' : tierRoll > 0.3 ? 'Media Cartelera' : 'Promesa';
    const base = tier === 'Estelar' ? 80 : tier === 'Media Cartelera' ? 72 : 65;
    const skill = Math.min(95, base + Math.floor(engineRandom() * 13));
    const mic = Math.min(95, base - 4 + Math.floor(engineRandom() * 18));
    const charisma = Math.min(95, base + Math.floor(engineRandom() * 15));
    const popularity = Math.min(92, base - 8 + Math.floor(engineRandom() * 18));
    const salary =
      tier === 'Estelar'
        ? 9500 + Math.floor(engineRandom() * 3500)
        : tier === 'Media Cartelera'
        ? 5500 + Math.floor(engineRandom() * 2000)
        : 3500 + Math.floor(engineRandom() * 1200);

    const style = styles[Math.floor(engineRandom() * styles.length)];
    let nationality: CountryCode = countries[Math.floor(engineRandom() * countries.length)];
    const gender: Gender = i % 3 === 0 ? 'F' : 'M';
    const personality = personalities[Math.floor(engineRandom() * personalities.length)];
    const alignment = engineRandom() > 0.5 ? 'Face' : 'Heel';

    const id = `gen_${week}_${i}_${Date.now()}_${Math.floor(engineRandom() * 999)}`;
    const accentColor = pickCharacterGearColor(id);
    const age =
      tier === 'Promesa'
        ? 20 + Math.floor(engineRandom() * 5)
        : 26 + Math.floor(engineRandom() * 12);
    const retirementAge = 43 + Math.floor(engineRandom() * 5);

    const wantsMaskHint = nationality === 'MX' && (style === 'Aéreo' || gender === 'F');
    const portraitUrl = pickBestPortraitForWrestler(
      {
        id,
        gender,
        style,
        nationality,
        age,
        avatar: { maskType: wantsMaskHint ? 'azteca' : 'none' },
      },
      usedPortraits,
      globalPhotoCounts,
      { strictUnused: true, strictRegion: true }
    );
    if (portraitUrl) {
      usedPortraits.add(portraitUrl);
      globalPhotoCounts.set(portraitUrl, (globalPhotoCounts.get(portraitUrl) ?? 0) + 1);
    }

    const portraitMeta = portraitUrl ? getPortraitEntry(portraitUrl) : undefined;
    if (portraitMeta?.id === 'wl_15') {
      nationality = 'US';
    } else if (portraitMeta && portraitMeta.regions.length > 0 && !portraitMeta.regions.includes(nationality)) {
      nationality = portraitMeta.regions[0];
    }

    let name = pickUniqueName(nationality, gender, `${id}_gen`, existingNames);
    let alias = pickUniqueAlias({
      country: nationality,
      gender,
      style,
      seed: id,
      usedAliases,
    });
    let finisher = pickUniqueFinisher({
      country: nationality,
      style,
      seed: id,
      usedFinishers,
    });

    if (portraitMeta?.persona) {
      const pName = portraitMeta.persona.names.find((c) => !existingNames.has(c.toLowerCase()));
      if (pName) {
        name = pName;
        existingNames.add(name.toLowerCase());
      }
      const pAlias = portraitMeta.persona.aliases.find((c) => !usedAliases.has(c.toLowerCase()));
      if (pAlias) {
        alias = pAlias;
        usedAliases.add(alias.toLowerCase());
      }
      const pFin = portraitMeta.persona.finishers.find((c) => !usedFinishers.has(c.toLowerCase()));
      if (pFin) {
        finisher = pFin;
        usedFinishers.add(finisher.toLowerCase());
      }
    }

    const maskType = portraitMeta?.masked ? 'azteca' : 'none';
    const bio = buildUniqueBiography({
      id,
      name,
      alias,
      gender,
      age,
      nationality,
      style,
      alignment,
      personality,
      finisher,
      promotionName: 'la agencia libre internacional',
      tier,
      masked: Boolean(portraitMeta?.masked),
      visualTrait: portraitMeta?.bioTrait,
      usedBios,
    });

    const created = createCompleteWrestler({
      id,
      name,
      alias,
      bio,
      age,
      retirementAge,
      gender,
      nationality,
      personality,
      style,
      alignment,
      tier,
      skill,
      mic,
      charisma,
      popularity,
      salary,
      finisher,
      portraitUrl,
      accentColor,
      avatarOverrides: { maskType },
      usedSignatures: usedSigs,
      currentWeek: week,
    });
    generated.push(created);
  }
  return generated;
}

const LEGACY_PORTRAIT_MAP: Record<string, string> = {
  '/src/assets/images/wrestler_portrait_titan_1797350210075.jpg': '/src/assets/images/portraits/titan.webp',
  '/src/assets/images/wrestler_portrait_viper_1797350210861.jpg': '/src/assets/images/portraits/viper.webp',
  '/src/assets/images/wrestler_portrait_crown_1797350211288.jpg': '/src/assets/images/portraits/crown.webp',
  '/src/assets/images/wrestler_portrait_valkyrie_1797351006934.jpg': '/src/assets/images/portraits/valkyrie.webp',
  '/src/assets/images/wrestler_portrait_samurai_1797351007929.jpg': '/src/assets/images/portraits/samurai.webp',
  '/src/assets/images/wrestler_portrait_luchadora_1797351010816.jpg': '/src/assets/images/portraits/luchadora.webp',
  '/src/assets/images/wrestler_portrait_giant_1797351010644.jpg': '/src/assets/images/portraits/giant.webp',
  '/src/assets/images/wrestler_portrait_showman_1797351010473.jpg': '/src/assets/images/portraits/showman.webp',
  '/src/assets/images/wrestler_portrait_british_1797351010975.jpg': '/src/assets/images/portraits/british.webp',
  '/src/assets/images/wrestler_portrait_titan_1797350210075.webp': '/src/assets/images/portraits/titan.webp',
  '/src/assets/images/wrestler_portrait_viper_1797350210861.webp': '/src/assets/images/portraits/viper.webp',
  '/src/assets/images/wrestler_portrait_crown_1797350211288.webp': '/src/assets/images/portraits/crown.webp',
  '/src/assets/images/wrestler_portrait_valkyrie_1797351006934.webp': '/src/assets/images/portraits/valkyrie.webp',
  '/src/assets/images/wrestler_portrait_samurai_1797351007929.webp': '/src/assets/images/portraits/samurai.webp',
  '/src/assets/images/wrestler_portrait_luchadora_1797351010816.webp': '/src/assets/images/portraits/luchadora.webp',
  '/src/assets/images/wrestler_portrait_giant_1797351010644.webp': '/src/assets/images/portraits/giant.webp',
  '/src/assets/images/wrestler_portrait_showman_1797351010473.webp': '/src/assets/images/portraits/showman.webp',
  '/src/assets/images/wrestler_portrait_british_1797351010975.webp': '/src/assets/images/portraits/british.webp',
  '/src/assets/images/free_relampago_177463408992.jpg': '/src/assets/images/extra_relampago_mx_1797463408992.webp',
  '/src/assets/images/free_relampago_177463408992.webp': '/src/assets/images/extra_relampago_mx_1797463408992.webp',
};

function upgradeLegacyAssetUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  if (LEGACY_PORTRAIT_MAP[url]) return LEGACY_PORTRAIT_MAP[url];
  if (url.startsWith('/src/assets/images/') && /\.(jpe?g|png)$/i.test(url)) {
    return url.replace(/\.(jpe?g|png)$/i, '.webp');
  }
  return url;
}

export function hydrateWrestler(
  w: Wrestler,
  idx: number,
  currentWeek = 1,
  promotionId?: string
): Wrestler {
  const knownMatch =
    STARTER_ROSTER.find((s) => s.id === w.id || s.name === w.name) ??
    FREE_AGENT_POOL.find((s) => s.id === w.id || s.name === w.name) ??
    INITIAL_RETIRED_LEGENDS.find((s) => s.id === w.id || s.name === w.name) ??
    INITIAL_LEAGUES.flatMap((l) => l.roster).find((s) => s.id === w.id || s.name === w.name);

  const resolvedGender: Gender = w.gender ?? knownMatch?.gender ?? 'M';
  const rawPortrait = w.portraitUrl ?? '';
  const legacyMapped = rawPortrait ? (upgradeLegacyAssetUrl(rawPortrait) ?? rawPortrait) : '';
  const rawEntry = legacyMapped ? getPortraitEntry(legacyMapped) : undefined;
  const knownPortrait = knownMatch?.portraitUrl ?? '';
  const knownEntry = knownPortrait ? getPortraitEntry(knownPortrait) : undefined;

  const mappedPortrait =
    rawEntry && rawEntry.gender === resolvedGender
      ? legacyMapped
      : knownEntry && knownEntry.gender === resolvedGender
      ? knownPortrait
      : pickBestPortraitForWrestler(
          {
            id: w.id || `hyd_${idx}`,
            gender: resolvedGender,
            style: w.style ?? knownMatch?.style ?? 'Técnico',
            nationality: w.nationality ?? knownMatch?.nationality ?? 'MX',
            age: w.age ?? knownMatch?.age ?? 27 + (idx % 11),
            avatar: w.avatar ?? knownMatch?.avatar,
          },
          new Set<string>(),
          undefined,
          { strictUnused: false, strictRegion: true }
        );

  return hydrateEcosystemWrestler(
    {
      ...w,
      age: w.age ?? knownMatch?.age ?? 27 + (idx % 11),
      retirementAge: w.retirementAge ?? knownMatch?.retirementAge ?? 45,
      gender: resolvedGender,
      nationality: w.nationality ?? knownMatch?.nationality ?? 'MX',
      lineage: w.lineage ?? knownMatch?.lineage,
      portraitUrl: mappedPortrait,
      avatar:
        w.avatar ??
        knownMatch?.avatar ??
        buildUniqueAvatar(
          w.id || `hyd_${idx}`,
          { secondaryColor: w.accentColor },
          undefined,
          resolvedGender
        ),
      bio:
        w.bio ||
        knownMatch?.bio ||
        `${w.name} es un competidor de estilo ${w.style} reconocido por su remate ${w.finisher}.`,
      personality: w.personality || knownMatch?.personality || 'Guerrero Estoico',
      momentum: w.momentum ?? 65,
    },
    currentWeek,
    promotionId
  );
}

export function hydrateCareerState(raw: CareerState): CareerState {
  const week = raw.week ?? 1;
  const country = raw.brand?.country ?? 'MX';
  const brand = {
    ...raw.brand,
    city: raw.brand?.city ?? COUNTRIES[country].cities[0],
    rosterQuality: raw.brand?.rosterQuality ?? 'equilibrado',
    difficulty: raw.brand?.difficulty ?? 'normal',
    startingBudgetTier: raw.brand?.startingBudgetTier ?? 'medio',
  };

  const roster = (raw.roster ?? []).map((w, i) => ({
    ...hydrateWrestler(w, i, week, 'player'),
    retired: false,
  }));
  const rosterIds = new Set(roster.map((w) => w.id));
  const freeAgents = (raw.freeAgents ?? []).map((w, i) => ({
    ...sanitizeDepartingWrestler(hydrateWrestler(w, i + 20, week), undefined),
    retired: false,
  }));
  const retiredLegends =
    Array.isArray(raw.retiredLegends) && raw.retiredLegends.length > 0
      ? raw.retiredLegends.map((w, i) => ({
          ...sanitizeDepartingWrestler(hydrateWrestler(w, i + 60, week), undefined),
          retired: true,
        }))
      : INITIAL_RETIRED_LEGENDS.map((l) => ({
          ...sanitizeDepartingWrestler({ ...l, avatar: { ...l.avatar } }, undefined),
          retired: true,
        }));

  const rawChamps = Array.isArray(raw.championships)
    ? raw.championships.filter(
        (c) => (c.division as string) !== 'Tríos' && !c.id.toLowerCase().includes('trios')
      )
    : [];

  let championships =
    rawChamps.length > 0
      ? rawChamps.map((c) => ({
          ...createChampionshipRecord({
            id: c.id,
            leagueId: c.leagueId ?? 'player',
            name: c.name,
            tier: c.tier,
            division: c.division ?? 'Masculina',
            prestige: c.prestige,
            prestigeBonus: c.prestigeBonus,
            creationCost: c.creationCost,
            holderId: c.holderId,
            holderPartnerId: c.holderPartnerId,
            wonWeek: c.wonWeek ?? 1,
            defenses: c.defenses ?? 0,
            contenderIds: rankContendersForDivision(roster, c.division ?? 'Masculina', c.holderId),
            imageUrl: upgradeLegacyAssetUrl(c.imageUrl),
          }),
          history: c.history?.length ? [...c.history] : [],
          reignHistory: c.reignHistory?.length ? [...c.reignHistory] : [],
        }))
      : INITIAL_CHAMPIONSHIPS.map((c) => ({ ...c, history: [...c.history] }));

  // Upgrade legacy leagues (pre-2.0 saves that lack full rosters/11 companies) cleanly!
  const hasFullEcosystemLeagues =
    Array.isArray(raw.leagues) &&
    raw.leagues.length >= 10 &&
    raw.leagues.every((l) => Array.isArray(l.roster) && l.roster.length >= 10);

  let leagues: CareerState['leagues'] = hasFullEcosystemLeagues
    ? raw.leagues.map((l) => {
        const cleanedChamps = (l.championships ?? [])
          .filter((c) => (c.division as string) !== 'Tríos' && !c.id.toLowerCase().includes('trios'))
          .map((c) => {
            const migratedUrl = upgradeLegacyAssetUrl(c.imageUrl);
            return {
              ...c,
              imageUrl: isValidBeltImageUrl(migratedUrl)
                ? migratedUrl
                : resolveBeltImageUrl({
                    id: c.id,
                    leagueId: c.leagueId ?? l.id,
                    name: c.name,
                    division: c.division ?? 'Masculina',
                    tier: c.tier ?? 'principal',
                  }),
            };
          });
        const hydratedRoster = l.roster
          .filter((w) => !rosterIds.has(w.id))
          .map((w, idx) => ({
            ...hydrateWrestler(w, idx + 120, week, l.id),
            retired: false,
          }));
        return {
          ...l,
          businessPersonality: resolvePromotionBusinessPersonality(l),
          championships: cleanedChamps,
          roster: hydratedRoster,
          topStars: (l.topStars ?? []).map((w, idx) => hydrateWrestler(w, idx + 120, week, l.id)),
        };
      })
    : (() => {
        const fresh11 = buildOfficialCompaniesEcosystem(week);
        const dropIdx = brand.managedCompanyId
          ? fresh11.findIndex((c) => c.id === brand.managedCompanyId)
          : fresh11.findIndex((c) => c.country === brand.country);
        const removeIdx = dropIdx >= 0 ? dropIdx : 0;
        return fresh11
          .filter((_, idx) => idx !== removeIdx)
          .map((c) => {
            const legacy = (raw.leagues ?? []).find((old) => old.id === c.id);
            const businessPersonality = resolvePromotionBusinessPersonality(c);
            return legacy
              ? {
                  ...c,
                  businessPersonality,
                  fans: Math.max(c.fans, legacy.fans),
                  prestige: Math.max(c.prestige, legacy.prestige),
                  collabCooldown: legacy.collabCooldown ?? 0,
                }
              : { ...c, businessPersonality };
          });
      })();

  const usedPlayerTeamNames = new Set<string>();
  const rawPlayerTagTeams: TagTeam[] =
    Array.isArray(raw.tagTeams) && raw.tagTeams.length > 0
      ? raw.tagTeams.map((t) => {
          const mA = roster.find((w) => w.id === t.memberIds[0]);
          const mB = roster.find((w) => w.id === t.memberIds[1]);
          const cleanName = sanitizeTagTeamName(t.name, mA, mB, t.id, usedPlayerTeamNames);
          usedPlayerTeamNames.add(cleanName.toLowerCase());
          return { ...t, promotionId: t.promotionId ?? 'player', name: cleanName };
        })
      : buildTagTeamsForRoster('player', roster, 3);
  const syncedPlayer = syncRosterTagTeams(roster, rawPlayerTagTeams, 'player');
  const hydratedBooking = (raw.booking ?? []).map((b, i) => ({
    ...createEmptyBookingSlots(false)[0],
    ...b,
    slotIndex: i,
    category: (b.category === 'combate' ? 'combate' : 'segmento') as 'combate' | 'segmento',
    wrestlerDId: b.wrestlerDId ?? null,
    championshipId: b.championshipId ?? null,
    isContenderMatch: b.isContenderMatch ?? false,
    contenderTitleId: b.contenderTitleId ?? null,
  }));
  const cleanedPlayer = cleanupPromotionAfterDepartures({
    roster: syncedPlayer.roster,
    tagTeams: syncedPlayer.tagTeams,
    championships,
    rivalries: raw.rivalries ?? [],
    booking: hydratedBooking,
    week,
    reasonLabel: 'sincronización',
  });
  const hydratedPlayerRoster = cleanedPlayer.roster;
  const tagTeams = cleanedPlayer.tagTeams;
  championships = cleanedPlayer.championships;

  leagues = leagues.map((l) => {
    const usedRivalNames = new Set<string>();
    const cleanTeams = (l.tagTeams ?? []).map((t) => {
      const mA = l.roster.find((w) => w.id === t.memberIds[0]);
      const mB = l.roster.find((w) => w.id === t.memberIds[1]);
      const cleanName = sanitizeTagTeamName(t.name, mA, mB, t.id, usedRivalNames);
      usedRivalNames.add(cleanName.toLowerCase());
      return { ...t, promotionId: t.promotionId ?? l.id, name: cleanName };
    });
    const syncedRival = syncRosterTagTeams(l.roster, cleanTeams, l.id);
    const cleanedRival = cleanupPromotionAfterDepartures({
      roster: syncedRival.roster,
      tagTeams: syncedRival.tagTeams,
      championships: l.championships,
      week,
      reasonLabel: 'sincronización',
    });
    return {
      ...l,
      roster: cleanedRival.roster,
      tagTeams: cleanedRival.tagTeams,
      championships: cleanedRival.championships,
      weeklyPayroll: cleanedRival.roster.reduce((s, w) => s + w.salary, 0),
    };
  });

  enforceUniqueAvatarsAndPhotos([
    hydratedPlayerRoster,
    ...leagues.map((l) => l.roster),
    freeAgents,
    retiredLegends,
  ]);

  leagues = seedInitialRivalStories(
    leagues.map((l) => ({
      ...l,
      topStars: [...l.roster]
        .sort((a, b) => b.skill + b.popularity - (a.skill + a.popularity))
        .slice(0, 5),
    })),
    week
  );

  const hydratedWorldNews =
    Array.isArray(raw.worldNews) && raw.worldNews.length > 0
      ? raw.worldNews
          .map((item) => ({
            ...item,
            scope:
              item.scope ??
              (item.country === brand.country || item.leagueId === 'player'
                ? ('nacional' as const)
                : ('internacional' as const)),
          }))
          .slice(0, 50)
      : seedInitialWorldNews(brand.country, leagues, freeAgents, week);

  const leaguesWithGms = leagues.map((l) => {
    const gm = resolveRivalGm(l);
    return {
      ...l,
      gm: {
        ...gm,
        portraitUrl: upgradeLegacyAssetUrl(gm.portraitUrl) ?? gm.portraitUrl,
      },
    };
  });

  const baseHydratedGm =
    raw.gm ??
    brand.gm ??
    createPresetPlayerGm({
      nationality: country,
      accentColor: brand.primaryColor ?? '#E5A93C',
    });
  const migratedGmPortrait = upgradeLegacyAssetUrl(baseHydratedGm.portraitUrl);
  const hydratedGm = {
    ...baseHydratedGm,
    portraitUrl: migratedGmPortrait ?? resolveGmPortraitUrl(baseHydratedGm),
  };

  const hydratedGmLeagueRelations = buildInitialGmLeagueRelations(
    hydratedGm,
    leaguesWithGms,
    week,
    raw.gmLeagueRelations ?? {}
  );

  const hydratedGmWrestlerRelations = buildInitialGmWrestlerRelations(
    hydratedGm,
    hydratedPlayerRoster,
    week,
    raw.gmWrestlerRelations ?? {}
  );

  const hydratedCareerHistory =
    Array.isArray(raw.gmCareerHistory) && raw.gmCareerHistory.length > 0
      ? raw.gmCareerHistory
      : [
          {
            companyId: brand.managedCompanyId ?? 'custom_player',
            companyName: brand.name,
            shortCode: brand.shortCode,
            country,
            startWeek: 1,
            showsBooked: Math.max(0, week - 1),
            peakRating: raw.history?.reduce((mx, s) => Math.max(mx, s.overallRating), 0) ?? 0,
          },
        ];

  const rawPlayerFactions: Faction[] =
    Array.isArray(raw.factions) && raw.factions.length > 0
      ? raw.factions
      : seedInitialFactionsForPromotion('player', brand.name, hydratedPlayerRoster, week, 2).factions;
  const syncedFactions = syncRosterFactions(hydratedPlayerRoster, rawPlayerFactions, 'player');
  const finalHydratedRoster = syncedFactions.roster.map((w) =>
    ensureWrestlerCareerData(w, 'player', brand.name, week)
  );
  const finalLeagues = leaguesWithGms.map((l) => {
    const rawRivalFactions =
      Array.isArray(l.factions) && l.factions.length > 0
        ? l.factions
        : seedInitialFactionsForPromotion(l.id, l.name, l.roster, week, 1).factions;
    const syncedRF = syncRosterFactions(l.roster, rawRivalFactions, l.id);
    return {
      ...l,
      financialStrategy:
        l.financialStrategy ??
        (l.budget >= 360000 ? 'expansion' : l.budget < 240000 ? 'austeridad' : 'equilibrio'),
      academyLevel: l.academyLevel ?? (l.prestige >= 70 ? 2 : 1),
      productionLevel: l.productionLevel ?? (l.prestige >= 70 ? 2 : 1),
      factions: syncedRF.factions,
      roster: syncedRF.roster.map((rw) => ensureWrestlerCareerData(rw, l.id, l.name, week)),
    };
  });

  const hydratedFacilities: PromotionFacilities = {
    academyLevel: raw.facilities?.academyLevel ?? 1,
    medicalLevel: raw.facilities?.medicalLevel ?? 1,
    productionLevel: raw.facilities?.productionLevel ?? 1,
    merchLevel: raw.facilities?.merchLevel ?? 1,
  };

  const rawAcademyProspects =
    Array.isArray(raw.academyProspects) && raw.academyProspects.length > 0
      ? raw.academyProspects
      : seedInitialAcademyProspects({
          ...raw,
          brand,
          roster: finalHydratedRoster,
          leagues: finalLeagues,
          freeAgents,
          retiredLegends,
          facilities: hydratedFacilities,
          womensDivisionUnlocked: raw.womensDivisionUnlocked ?? true,
        });

  const academyUsedPortraits = new Set<string>(
    [
      ...finalHydratedRoster,
      ...finalLeagues.flatMap((l) => l.roster),
      ...freeAgents,
      ...retiredLegends,
    ]
      .map((w) => w.portraitUrl)
      .filter(Boolean)
  );
  const hydratedAcademyProspects = rawAcademyProspects.map((p) => {
    const legacyMapped = p.portraitUrl ? (upgradeLegacyAssetUrl(p.portraitUrl) ?? p.portraitUrl) : '';
    const entry = legacyMapped ? getPortraitEntry(legacyMapped) : undefined;
    if (entry && entry.gender === p.gender && !academyUsedPortraits.has(legacyMapped)) {
      academyUsedPortraits.add(legacyMapped);
      return legacyMapped === p.portraitUrl ? p : { ...p, portraitUrl: legacyMapped };
    }
    const freshPortrait = pickBestPortraitForWrestler(
      {
        id: p.id,
        gender: p.gender,
        style: p.style,
        nationality: p.nationality,
        age: p.age,
        avatar: p.avatar,
      },
      academyUsedPortraits,
      undefined,
      { strictUnused: true, strictRegion: true }
    );
    if (freshPortrait) {
      academyUsedPortraits.add(freshPortrait);
    }
    return { ...p, portraitUrl: freshPortrait };
  });

  const hydratedCampaignSeed =
    typeof raw.campaignSeed === 'number' && Number.isFinite(raw.campaignSeed) && raw.campaignSeed > 0
      ? raw.campaignSeed >>> 0
      : hashStringToSeed(`${brand.managedCompanyId ?? brand.shortCode}:${brand.name}`);

  return {
    ...raw,
    campaignSeed: hydratedCampaignSeed,
    brand: { ...brand, gm: hydratedGm },
    gm: hydratedGm,
    gmLeagueRelations: hydratedGmLeagueRelations,
    gmWrestlerRelations: hydratedGmWrestlerRelations,
    gmCareerHistory: hydratedCareerHistory,
    womensDivisionUnlocked: raw.womensDivisionUnlocked ?? true,
    championships,
    roster: finalHydratedRoster,
    tagTeams,
    factions: syncedFactions.factions,
    freeAgents,
    retiredLegends,
    rivalries: cleanedPlayer.rivalries,
    leagues: finalLeagues,
    worldNews: hydratedWorldNews,
    activeLoans: raw.activeLoans ?? [],
    preContracts: raw.preContracts ?? [],
    incomingOffers: (raw.incomingOffers ?? []).filter((o) => o.status === 'pendiente' || o.expiresWeek >= week),
    marketMemory: raw.marketMemory
      ? pruneMarketMemory(raw.marketMemory, week)
      : createDefaultMarketMemory(),
    scouts: raw.scouts ?? [],
    activeScoutingMissions: raw.activeScoutingMissions ?? [],
    scoutingReports: raw.scoutingReports ?? [],
    academyProspects: hydratedAcademyProspects,
    facilities: hydratedFacilities,
    tvContractWeeksRemaining: raw.tvContractWeeksRemaining ?? 24,
    tvContractBreachWarnings: raw.tvContractBreachWarnings ?? 0,
    bankLoanDebt: raw.bankLoanDebt ?? 0,
    bankLoanWeeklyPayment: raw.bankLoanWeeklyPayment ?? 0,
    merchTopSellers: raw.merchTopSellers ?? [],
    universeHistory: raw.universeHistory ?? [],
    universeRecords: raw.universeRecords,
    lastCelebratedSeason: raw.lastCelebratedSeason ?? 0,
    satisfactionAlerts: raw.satisfactionAlerts ?? [],
    recentPairWeeks: raw.recentPairWeeks ?? {},
    eventCooldowns: raw.eventCooldowns ?? {},
    consecutiveFundraisingWeeks: raw.consecutiveFundraisingWeeks ?? 0,
    consecutiveDebtWeeks: raw.consecutiveDebtWeeks ?? 0,
    storyArcs: Array.isArray(raw.storyArcs) ? raw.storyArcs : [],
    activePressConference: raw.activePressConference ?? null,
    pressConferenceResolvedWeeks: Array.isArray(raw.pressConferenceResolvedWeeks)
      ? raw.pressConferenceResolvedWeeks
      : [],
    managementDepthEnabled: raw.managementDepthEnabled ?? true,
    creativeDirective: raw.creativeDirective ?? 'equilibrada',
    staffRoster:
      Array.isArray(raw.staffRoster) && raw.staffRoster.length > 0
        ? raw.staffRoster
        : createDefaultStaffRoster(week),
    lockerRoom: evaluateLockerRoom(
      finalHydratedRoster,
      Array.isArray(raw.staffRoster) && raw.staffRoster.length > 0
        ? raw.staffRoster
        : createDefaultStaffRoster(week),
      raw.lockerRoom?.lastMeetingWeek
    ),
    economyDepthEnabled: raw.economyDepthEnabled ?? true,
    tvContractTerms: raw.tvContractTerms ?? 'estandar',
    sponsorObjectives: syncSponsorObjectives(raw.activeSponsorIds ?? [], raw.sponsorObjectives),
    livingUniverseEnabled: raw.livingUniverseEnabled ?? true,
    emergentStories: Array.isArray(raw.emergentStories) ? raw.emergentStories : [],
    careerEventsEnabled: raw.careerEventsEnabled ?? true,
    draftState: raw.draftState,
    guestStars: Array.isArray(raw.guestStars) ? raw.guestStars : [],
    tournamentsEnabled: raw.tournamentsEnabled ?? true,
    tournaments: Array.isArray(raw.tournaments) ? raw.tournaments : [],
    marketEvolutionEnabled: raw.marketEvolutionEnabled ?? true,
    corporateHistory: Array.isArray(raw.corporateHistory) ? raw.corporateHistory : [],
    defunctLeagues: Array.isArray(raw.defunctLeagues) ? raw.defunctLeagues : [],
    academyHistory: Array.isArray(raw.academyHistory) ? raw.academyHistory : [],
    booking: cleanedPlayer.booking,
  };
}

export function checkCareerConsistency(state: CareerState): string[] {
  const issues: string[] = [];
  const seenIds = new Set<string>();
  const seenPortraits = new Map<string, string>();

  const checkWrestlerIdentity = (w: Wrestler, scope: string, allowRetired: boolean) => {
    if (seenIds.has(w.id)) {
      issues.push(`[ID duplicado] ${w.id} (${w.name}) aparece repetido en ${scope}`);
    } else {
      seenIds.add(w.id);
    }

    if (!allowRetired && w.retired) {
      issues.push(`[Retiro inválido] ${w.name} (${w.id}) está marcado como retired en ${scope}`);
    }

    if (w.portraitUrl) {
      const prevOwner = seenPortraits.get(w.portraitUrl);
      if (prevOwner) {
        issues.push(`[Retrato duplicado] ${w.portraitUrl} asignado a ${w.name} y ${prevOwner}`);
      } else {
        seenPortraits.set(w.portraitUrl, `${w.name} (${scope})`);
      }

      const meta = getPortraitEntry(w.portraitUrl);
      if (meta) {
        if (meta.gender !== w.gender) {
          issues.push(
            `[Género retrato] ${w.name} (${w.gender}) usa retrato ${w.portraitUrl} (${meta.gender})`
          );
        }
        if (meta.regions.length > 0 && !meta.regions.includes(w.nationality)) {
          issues.push(
            `[Nacionalidad retrato] ${w.name} (${w.nationality}) usa retrato ${w.portraitUrl} (${meta.regions.join(',')})`
          );
        }
      }
    }
  };

  for (const w of state.roster) checkWrestlerIdentity(w, 'player', false);
  for (const l of state.leagues) {
    for (const w of l.roster) checkWrestlerIdentity(w, l.id, false);
  }
  for (const fa of state.freeAgents) {
    checkWrestlerIdentity(fa, 'freeAgents', false);
    if (fa.titleHeld || (fa.titlesHeld?.length ?? 0) > 0 || fa.tagTeamId) {
      issues.push(`[Agente libre sucio] ${fa.name} conserva título o tagTeamId`);
    }
  }
  for (const leg of state.retiredLegends) {
    checkWrestlerIdentity(leg, 'retiredLegends', true);
    if (leg.titleHeld || (leg.titlesHeld?.length ?? 0) > 0 || leg.tagTeamId) {
      issues.push(`[Leyenda sucia] ${leg.name} conserva título o tagTeamId`);
    }
  }

  const checkPromotion = (params: {
    label: string;
    roster: Wrestler[];
    championships: Championship[];
    tagTeams: TagTeam[];
    rivalries?: Rivalry[];
    booking?: BookingSlot[];
  }) => {
    const byId = new Map(params.roster.map((w) => [w.id, w]));

    for (const c of params.championships) {
      if (c.holderPartnerId && !c.holderId) {
        issues.push(`[Título huérfano] ${c.name} en ${params.label} tiene holderPartnerId sin holderId`);
      }
      if (c.holderPartnerId && c.division !== 'Parejas') {
        issues.push(`[Partner inválido] ${c.name} (${c.division}) en ${params.label} tiene holderPartnerId`);
      }
      if (c.holderId && !byId.has(c.holderId)) {
        issues.push(`[Campeón ausente] ${c.holderId} del título ${c.name} no está en ${params.label}`);
      }
      if (c.holderPartnerId) {
        if (!byId.has(c.holderPartnerId)) {
          issues.push(
            `[Partner ausente] ${c.holderPartnerId} del título ${c.name} no está en ${params.label}`
          );
        } else if (c.holderPartnerId === c.holderId) {
          issues.push(`[Partner idéntico] ${c.name} en ${params.label} repite el mismo ID`);
        }
      }
    }

    for (const w of params.roster) {
      const expectedHeld = params.championships
        .filter((c) => c.holderId === w.id || c.holderPartnerId === w.id)
        .map((c) => c.id);
      const actualHeld = w.titlesHeld ?? [];
      const sameHeld =
        expectedHeld.length === actualHeld.length &&
        expectedHeld.every((id) => actualHeld.includes(id));
      if (!sameHeld) {
        issues.push(
          `[titlesHeld desincronizado] ${w.name} en ${params.label}: actual=[${actualHeld.join(',')}] vs esperado=[${expectedHeld.join(',')}]`
        );
      }
      const expectedPrimary = expectedHeld[0] ?? null;
      if ((w.titleHeld ?? null) !== expectedPrimary) {
        issues.push(
          `[titleHeld desincronizado] ${w.name} en ${params.label}: titleHeld=${w.titleHeld} vs ${expectedPrimary}`
        );
      }
    }

    const expectedTeamByMember = new Map<string, string>();
    for (const t of params.tagTeams) {
      if (t.memberIds.length !== 2 || t.memberIds[0] === t.memberIds[1]) {
        issues.push(`[TagTeam inválido] ${t.name} (${t.id}) en ${params.label}`);
        continue;
      }
      for (const mId of t.memberIds) {
        if (!byId.has(mId)) {
          issues.push(`[TagTeam miembro ausente] ${mId} en ${t.name} (${params.label})`);
        } else {
          expectedTeamByMember.set(mId, t.id);
        }
      }
    }
    for (const w of params.roster) {
      const expTeam = expectedTeamByMember.get(w.id) ?? null;
      if ((w.tagTeamId ?? null) !== expTeam) {
        issues.push(
          `[tagTeamId desincronizado] ${w.name} en ${params.label}: ${w.tagTeamId} vs ${expTeam}`
        );
      }
    }

    if (params.rivalries) {
      for (const r of params.rivalries) {
        if (!r.resolved && (!byId.has(r.wrestlerAId) || !byId.has(r.wrestlerBId))) {
          issues.push(
            `[Rivalidad abierta huérfana] ${r.id} en ${params.label} apunta a luchadores ausentes`
          );
        }
      }
    }

    if (params.booking) {
      for (const s of params.booking) {
        const slotIds = [s.wrestlerAId, s.wrestlerBId, s.wrestlerCId, s.wrestlerDId];
        for (const id of slotIds) {
          if (id && !byId.has(id)) {
            issues.push(`[Booking huérfano] Slot ${s.slotIndex} apunta a ${id} ausente`);
          }
        }
      }
    }
  };

  checkPromotion({
    label: 'player',
    roster: state.roster,
    championships: state.championships,
    tagTeams: state.tagTeams ?? [],
    rivalries: state.rivalries,
    booking: state.booking,
  });

  if (state.factions) {
    const pById = new Set(state.roster.map((w) => w.id));
    const expectedFaction = new Map<string, string>();
    for (const f of state.factions) {
      if (!f.active) continue;
      for (const mId of f.memberIds) {
        if (!pById.has(mId)) {
          issues.push(`[Facción miembro ausente] ${mId} en ${f.name} (player)`);
        } else {
          expectedFaction.set(mId, f.id);
        }
      }
    }
    for (const w of state.roster) {
      const exp = expectedFaction.get(w.id) ?? null;
      if ((w.factionId ?? null) !== exp) {
        issues.push(`[factionId desincronizado] ${w.name} en player: ${w.factionId} vs ${exp}`);
      }
    }
  }

  for (const l of state.leagues) {
    checkPromotion({
      label: l.id,
      roster: l.roster,
      championships: l.championships,
      tagTeams: l.tagTeams ?? [],
    });
  }

  return issues;
}
