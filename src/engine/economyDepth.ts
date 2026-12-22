import { SPONSOR_BRANDS, TV_DEALS } from '../data/brands';
import type {
  CareerState,
  ContractClause,
  ShowOutcome,
  SponsorObjectiveState,
  TvContractTerms,
  Wrestler,
} from '../types/game';

/**
 * Documented caps and parameters for Round 2 Phase C (Economy & Contracts).
 * With `economyDepthEnabled === false`, all multipliers return neutral defaults (1.0 / 0)
 * for bit-for-bit parity with pre-Phase-C simulation outputs.
 */
export const ECONOMY_DEPTH_CAPS = {
  clubOptionSigningFee: 12000,
  clubOptionMaxWageRaisePct: 0.1,
  clauseAttachFee: 6000,
  sponsorBonusCycleMax: 10000,
  tvEarlyRenewWindowWeeks: 8,
  tvEarlyRenewBaseBonus: 18000,
  tvEarlyRenewMaxBonus: 48000,
  buyoutMinFee: 45000,
  buyoutMaxFee: 1800000,
} as const;

export interface AdvancedClauseMeta {
  clause: ContractClause;
  salaryModPct: number;
  moraleDelta: number;
  loyaltyDelta: number;
  summaryKey: 'economy.clause.releaseDesc' | 'economy.clause.clubOptionDesc' | 'economy.clause.merchDesc';
}

export const ADVANCED_CLAUSES: AdvancedClauseMeta[] = [
  {
    clause: 'Cláusula de Liberación',
    salaryModPct: 0.04,
    moraleDelta: 2,
    loyaltyDelta: 5,
    summaryKey: 'economy.clause.releaseDesc',
  },
  {
    clause: 'Opción del Club (+1 año)',
    salaryModPct: 0.06,
    moraleDelta: -2,
    loyaltyDelta: 2,
    summaryKey: 'economy.clause.clubOptionDesc',
  },
  {
    clause: 'Bono de Merchandising',
    salaryModPct: -0.05,
    moraleDelta: 6,
    loyaltyDelta: 6,
    summaryKey: 'economy.clause.merchDesc',
  },
];

export interface TvTermsProfile {
  id: TvContractTerms;
  payoutMult: number;
  ratingThresholdDelta: number;
  breachPenalty: number;
}

export const TV_TERMS_PROFILES: Record<TvContractTerms, TvTermsProfile> = {
  conservador: {
    id: 'conservador',
    payoutMult: 0.9,
    ratingThresholdDelta: -0.3,
    breachPenalty: 10000,
  },
  estandar: {
    id: 'estandar',
    payoutMult: 1.0,
    ratingThresholdDelta: 0,
    breachPenalty: 15000,
  },
  ambicioso: {
    id: 'ambicioso',
    payoutMult: 1.18,
    ratingThresholdDelta: 0.25,
    breachPenalty: 20000,
  },
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getTvTermsModifiers(
  terms: TvContractTerms | undefined,
  enabled: boolean
): TvTermsProfile {
  if (!enabled) return TV_TERMS_PROFILES.estandar;
  return TV_TERMS_PROFILES[terms ?? 'estandar'] ?? TV_TERMS_PROFILES.estandar;
}

/**
 * C.1 — Calculates release/buyout fee for a contracted wrestler.
 */
export function computeBuyoutFee(wrestler: Wrestler): number {
  const weeksLeft = Math.max(1, wrestler.contractWeeks ?? 12);
  const tierMult =
    wrestler.tier === 'Estelar' ? 1.55 : wrestler.tier === 'Media Cartelera' ? 1.15 : 0.85;
  const hasReleaseClause = Boolean(wrestler.contract?.clauses?.includes('Cláusula de Liberación'));
  const clauseMult = hasReleaseClause ? 1.45 : 1.0;
  const raw = Math.round(wrestler.salary * Math.min(48, weeksLeft) * 0.95 * tierMult * clauseMult);
  return clamp(raw, ECONOMY_DEPTH_CAPS.buyoutMinFee, ECONOMY_DEPTH_CAPS.buyoutMaxFee);
}

/**
 * C.1 — Exercises a wrestler's one-time 'Opción del Club (+1 año)' clause.
 */
export function exerciseClubOption(
  state: CareerState,
  wrestlerId: string
): { ok: boolean; nextState: CareerState; cost: number; message: string } {
  const target = state.roster.find((w) => w.id === wrestlerId);
  if (!target || !target.contract?.clauses?.includes('Opción del Club (+1 año)')) {
    return {
      ok: false,
      nextState: state,
      cost: 0,
      message: 'Este luchador no tiene Opción del Club (+1 año) disponible.',
    };
  }
  const fee = ECONOMY_DEPTH_CAPS.clubOptionSigningFee;
  if (state.budget < fee) {
    return {
      ok: false,
      nextState: state,
      cost: fee,
      message: `Fondos insuficientes ($${fee.toLocaleString('es-ES')}).`,
    };
  }

  const nextSalary = Math.round(
    target.salary * (1 + ECONOMY_DEPTH_CAPS.clubOptionMaxWageRaisePct)
  );
  const nextRoster = state.roster.map((w) => {
    if (w.id !== wrestlerId) return w;
    const nextClauses = (w.contract?.clauses ?? []).filter(
      (c) => c !== 'Opción del Club (+1 año)'
    );
    const nextWeeks = (w.contractWeeks ?? 0) + 48;
    return {
      ...w,
      salary: nextSalary,
      contractWeeks: nextWeeks,
      contract: {
        ...w.contract,
        salary: nextSalary,
        expiryWeek: state.week + nextWeeks,
        durationMonths: (w.contract?.durationMonths ?? 12) + 12,
        clauses: nextClauses,
        renewalStatus: 'aceptada' as const,
      },
    };
  });

  return {
    ok: true,
    cost: fee,
    nextState: {
      ...state,
      budget: state.budget - fee,
      roster: nextRoster,
    },
    message: `Opción ejecutada: ${target.name} renueva +48 sem. ($${nextSalary.toLocaleString('es-ES')}/sem.).`,
  };
}

/**
 * C.1 — Attaches an advanced clause to an active roster member with honest cost/wage trade-offs.
 */
export function attachAdvancedClause(
  state: CareerState,
  wrestlerId: string,
  clause: ContractClause
): { ok: boolean; nextState: CareerState; cost: number; message: string } {
  const meta = ADVANCED_CLAUSES.find((m) => m.clause === clause);
  if (!meta) {
    return { ok: false, nextState: state, cost: 0, message: 'Cláusula no válida.' };
  }
  const target = state.roster.find((w) => w.id === wrestlerId);
  if (!target || target.originLeagueName) {
    return { ok: false, nextState: state, cost: 0, message: 'Solo disponible para luchadores propios.' };
  }
  if (target.contract?.clauses?.includes(clause)) {
    return { ok: false, nextState: state, cost: 0, message: 'La cláusula ya está activa.' };
  }
  const fee = ECONOMY_DEPTH_CAPS.clauseAttachFee;
  if (state.budget < fee) {
    return { ok: false, nextState: state, cost: fee, message: `Fondos insuficientes ($${fee.toLocaleString('es-ES')}).` };
  }

  const nextSalary = Math.max(800, Math.round(target.salary * (1 + meta.salaryModPct)));
  const nextRoster = state.roster.map((w) => {
    if (w.id !== wrestlerId) return w;
    const nextMorale = clamp((w.morale ?? 70) + meta.moraleDelta, 0, 100);
    return {
      ...w,
      salary: nextSalary,
      morale: nextMorale,
      contract: {
        ...w.contract,
        salary: nextSalary,
        clauses: [...(w.contract?.clauses ?? []), clause],
      },
      psychology: {
        ...w.psychology,
        loyalty: clamp((w.psychology?.loyalty ?? 60) + meta.loyaltyDelta, 1, 100),
        careerSatisfaction: clamp((w.psychology?.careerSatisfaction ?? nextMorale) + meta.moraleDelta, 0, 100),
      },
    };
  });

  return {
    ok: true,
    cost: fee,
    nextState: {
      ...state,
      budget: state.budget - fee,
      roster: nextRoster,
    },
    message: `${clause} firmada con ${target.name} (nuevo salario $${nextSalary.toLocaleString('es-ES')}/sem.).`,
  };
}

const SPONSOR_TEMPLATES: Record<
  string,
  Pick<SponsorObjectiveState, 'targetType' | 'targetValue' | 'bonusPayout' | 'cycleWeeks'>
> = {
  sp_voltaje: { targetType: 'avg_rating', targetValue: 3.1, bonusPayout: 4000, cycleWeeks: 4 },
  sp_titan_auto: { targetType: 'ppv_rating', targetValue: 3.5, bonusPayout: 6500, cycleWeeks: 4 },
  sp_cronos: { targetType: 'prestige', targetValue: 64, bonusPayout: 8000, cycleWeeks: 4 },
  sp_arena_games: { targetType: 'title_defense', targetValue: 1, bonusPayout: 10000, cycleWeeks: 4 },
};

export const SPONSOR_ACTIVATION_RULES = {
  maxPaidPerShow: 1,
  unsignedMultiplier: 0.35,
  unsignedWeeklyCap: 12000,
  abuseRatingPenalty: -0.55,
  abuseMoraleDelta: -3,
} as const;

export interface SponsorActivationEvaluation {
  earned: number;
  popDelta: number;
  momentumDelta: number;
  moraleDelta: number;
  ratingDelta: number;
  isActiveSponsor: boolean;
  isAbused: boolean;
  status: 'active' | 'guest' | 'capped';
  note: string;
}

/**
 * Anti-exploit evaluator for "Activación de Marca" segments.
 * - Max 1 paid activation per show (2nd+ yields $0, boos, rating penalty & morale drop).
 * - Active signed sponsors pay full formula; unsigned guest sponsors pay 35% capped at $12,000.
 */
export function evaluateSponsorActivationBooking(input: {
  activationPayout: number;
  isActiveSponsor: boolean;
  activationIndexInShow: number; // 1-based within the current show
  starFactor: number; // 0..1
}): SponsorActivationEvaluation {
  const clampedStar = Math.max(0, Math.min(1, input.starFactor));
  if (input.activationIndexInShow > SPONSOR_ACTIVATION_RULES.maxPaidPerShow) {
    return {
      earned: 0,
      popDelta: 0,
      momentumDelta: 0,
      moraleDelta: SPONSOR_ACTIVATION_RULES.abuseMoraleDelta,
      ratingDelta: SPONSOR_ACTIVATION_RULES.abuseRatingPenalty,
      isActiveSponsor: input.isActiveSponsor,
      isAbused: true,
      status: 'capped',
      note: 'Tope alcanzado: máx. 1 activación pagada por show',
    };
  }

  const rawFull = Math.round(input.activationPayout * (0.7 + clampedStar * 0.55));
  if (input.isActiveSponsor) {
    return {
      earned: rawFull,
      popDelta: 1,
      momentumDelta: 4,
      moraleDelta: 0,
      ratingDelta: 0,
      isActiveSponsor: true,
      isAbused: false,
      status: 'active',
      note: 'Patrocinador activo · pago completo',
    };
  }

  const guestEarned = Math.min(
    SPONSOR_ACTIVATION_RULES.unsignedWeeklyCap,
    Math.round(rawFull * SPONSOR_ACTIVATION_RULES.unsignedMultiplier)
  );
  return {
    earned: guestEarned,
    popDelta: 0,
    momentumDelta: 1,
    moraleDelta: 0,
    ratingDelta: 0,
    isActiveSponsor: false,
    isAbused: false,
    status: 'guest',
    note: `Patrocinador invitado (tope $${SPONSOR_ACTIVATION_RULES.unsignedWeeklyCap.toLocaleString('es-ES')}) · firma el acuerdo para cobrar completo`,
  };
}

export function createSponsorObjective(sponsorId: string): SponsorObjectiveState {
  const tpl = SPONSOR_TEMPLATES[sponsorId] ?? {
    targetType: 'avg_rating' as const,
    targetValue: 3.2,
    bonusPayout: 3500,
    cycleWeeks: 4,
  };
  return {
    sponsorId,
    targetType: tpl.targetType,
    targetValue: tpl.targetValue,
    currentValue: 0,
    bonusPayout: Math.min(ECONOMY_DEPTH_CAPS.sponsorBonusCycleMax, tpl.bonusPayout),
    weeksLeft: tpl.cycleWeeks,
    cycleWeeks: tpl.cycleWeeks,
    streak: 0,
    satisfied: false,
  };
}

export function syncSponsorObjectives(
  activeSponsorIds: string[],
  existing?: SponsorObjectiveState[]
): SponsorObjectiveState[] {
  const byId = new Map((existing ?? []).map((o) => [o.sponsorId, o]));
  return activeSponsorIds
    .filter((id) => SPONSOR_BRANDS.some((s) => s.id === id))
    .map((id) => byId.get(id) ?? createSponsorObjective(id));
}

/**
 * C.2 — Evaluates sponsor objectives after a simulated show and returns capped cycle bonus.
 */
export function evaluateSponsorObjectivesAfterShow(input: {
  enabled: boolean;
  week: number;
  activeSponsorIds: string[];
  existing: SponsorObjectiveState[] | undefined;
  overallRating: number;
  isPPV: boolean;
  prestige: number;
  recentHistory: ShowOutcome[];
  titleDefensesThisShow: number;
}): { objectives: SponsorObjectiveState[]; bonusCash: number; headlines: string[] } {
  const synced = syncSponsorObjectives(input.activeSponsorIds, input.existing);
  if (!input.enabled || synced.length === 0) {
    return { objectives: synced, bonusCash: 0, headlines: [] };
  }

  const recent4 = [input.overallRating, ...input.recentHistory.slice(0, 3).map((h) => h.overallRating)];
  const avg4 = Number((recent4.reduce((a, b) => a + b, 0) / recent4.length).toFixed(2));
  let bonusCash = 0;
  const headlines: string[] = [];

  const updated = synced.map((obj) => {
    let nextCurrent = obj.currentValue;
    if (obj.targetType === 'avg_rating') {
      nextCurrent = avg4;
    } else if (obj.targetType === 'ppv_rating') {
      nextCurrent = input.isPPV ? input.overallRating : Math.max(obj.currentValue, input.overallRating);
    } else if (obj.targetType === 'prestige') {
      nextCurrent = input.prestige;
    } else if (obj.targetType === 'title_defense') {
      nextCurrent = obj.currentValue + input.titleDefensesThisShow;
    }

    const met = nextCurrent >= obj.targetValue;
    const nextWeeksLeft = obj.weeksLeft - 1;

    if (nextWeeksLeft <= 0) {
      if (met) {
        const reward = Math.min(ECONOMY_DEPTH_CAPS.sponsorBonusCycleMax, obj.bonusPayout);
        bonusCash += reward;
        const brandName = SPONSOR_BRANDS.find((s) => s.id === obj.sponsorId)?.name ?? obj.sponsorId;
        headlines.push(`Bono patrocinador ${brandName}: +$${reward.toLocaleString('es-ES')} (objetivo cumplido)`);
        return {
          ...obj,
          currentValue: obj.targetType === 'title_defense' ? 0 : nextCurrent,
          weeksLeft: obj.cycleWeeks,
          streak: obj.streak + 1,
          satisfied: true,
          lastRewardWeek: input.week,
        };
      }
      return {
        ...obj,
        currentValue: obj.targetType === 'title_defense' ? 0 : nextCurrent,
        weeksLeft: obj.cycleWeeks,
        streak: 0,
        satisfied: false,
      };
    }

    return {
      ...obj,
      currentValue: nextCurrent,
      weeksLeft: nextWeeksLeft,
      satisfied: met,
    };
  });

  return { objectives: updated, bonusCash, headlines };
}

/**
 * C.2 — Changes active TV contract risk/reward profile.
 */
export function setTvContractTerms(
  state: CareerState,
  terms: TvContractTerms
): CareerState {
  return {
    ...state,
    tvContractTerms: terms,
  };
}

/**
 * C.2 — Early TV contract renewal when <= 8 weeks remain, granting a performance-based signing bonus.
 */
export function renewTvDealEarly(
  state: CareerState
): { ok: boolean; nextState: CareerState; bonus: number; message: string } {
  const remaining = state.tvContractWeeksRemaining ?? 24;
  if (remaining > ECONOMY_DEPTH_CAPS.tvEarlyRenewWindowWeeks) {
    return {
      ok: false,
      nextState: state,
      bonus: 0,
      message: `Disponible cuando queden ≤ ${ECONOMY_DEPTH_CAPS.tvEarlyRenewWindowWeeks} semanas (restan ${remaining}).`,
    };
  }
  const avg4 =
    state.history.length > 0
      ? state.history.slice(0, 4).reduce((s, h) => s + h.overallRating, 0) /
        Math.min(4, state.history.length)
      : 2.8;
  const deal = TV_DEALS[state.tvDealIndex] ?? TV_DEALS[0];
  const bonus = clamp(
    Math.round(ECONOMY_DEPTH_CAPS.tvEarlyRenewBaseBonus + Math.max(0, avg4 - 2.5) * 14000 + state.tvDealIndex * 4500),
    ECONOMY_DEPTH_CAPS.tvEarlyRenewBaseBonus,
    ECONOMY_DEPTH_CAPS.tvEarlyRenewMaxBonus
  );

  return {
    ok: true,
    bonus,
    nextState: {
      ...state,
      budget: state.budget + bonus,
      tvContractWeeksRemaining: 24,
      tvContractBreachWarnings: 0,
    },
    message: `Acuerdo ${deal.name} renovado (+24 sem., bono +$${bonus.toLocaleString('es-ES')}).`,
  };
}
