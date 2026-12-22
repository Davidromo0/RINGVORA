import {
  CareerState,
  ShowOutcome,
  Wrestler,
} from '../types/game';
import { getSeasonAndCalendar } from './careerHistory';
import {
  buildShowRatingBreakdown,
  extractSegmentRatingBreakdown,
} from './ratingBreakdown';
import { buildAutoBookedSlots, rollDynamicEvent, simulateWeekShow } from './simulator';
import { advanceStoryArcsAfterShow, generatePpvPressConference } from './storyArcs';

export { buildShowRatingBreakdown, extractSegmentRatingBreakdown };

export type SimStopReason =
  | 'completed'
  | 'pending_event'
  | 'bankrupt'
  | 'game_over'
  | 'urgent_contract'
  | 'star_injury'
  | 'ppv'
  | 'no_roster';

export interface MultiWeekSimOptions {
  stopOnPendingEvent?: boolean;
  stopOnUrgentContract?: boolean;
  stopOnStarInjury?: boolean;
  stopOnPPV?: boolean;
}

export interface MultiWeekSimSummary {
  nextState: CareerState;
  lastOutcome: ShowOutcome | null;
  weeksSimulated: number;
  startWeek: number;
  endWeek: number;
  stopReason: SimStopReason;
  stopDetail: string;
  avgRating: number;
  bestShow: { week: number; showTitle: string; rating: number } | null;
  cashDelta: number;
  fansDelta: number;
  prestigeDelta: number;
  titleChanges: { week: number; description: string }[];
  injuries: { week: number; report: string }[];
  urgentContractsCount: number;
  weeklyLog: {
    week: number;
    rating: number;
    netProfit: number;
    isPPV: boolean;
    rank: number;
  }[];
}

export interface BatchRenewalCandidate {
  wrestler: Wrestler;
  renewalCost: number;
  newSalary: number;
  salaryDelta: number;
  addedWeeks: number;
  urgent: boolean;
}

export interface BatchRenewalResult {
  nextState: CareerState;
  renewedIds: string[];
  skippedIds: string[];
  totalCost: number;
  message: string;
}

export type NotificationPriority = 'alta' | 'media' | 'baja';

function hasAnyBookedParticipant(state: CareerState): boolean {
  return state.booking.some((s) =>
    Boolean(s.wrestlerAId || s.wrestlerBId || s.wrestlerCId || s.wrestlerDId)
  );
}

/**
 * Simulates a single week rapidly: auto-books if the card is empty, then runs
 * the standard show simulation without altering any formula or RNG order.
 */
export function simulateQuickWeek(state: CareerState): {
  ok: boolean;
  nextState: CareerState;
  outcome: ShowOutcome | null;
  autoBooked: boolean;
  message?: string;
} {
  const healthyCount = state.roster.filter((w) => w.injuredWeeks === 0).length;
  if (healthyCount < 2) {
    return {
      ok: false,
      nextState: state,
      outcome: null,
      autoBooked: false,
      message: 'No hay suficientes luchadores sanos para emitir la semana.',
    };
  }

  let prepared = state;
  let autoBooked = false;
  if (!hasAnyBookedParticipant(state)) {
    prepared = { ...state, booking: buildAutoBookedSlots(state) };
    autoBooked = true;
  }

  const { nextState, outcome } = simulateWeekShow(prepared);
  const withArcs = advanceStoryArcsAfterShow(nextState, prepared.booking, outcome);
  return {
    ok: true,
    nextState: withArcs,
    outcome,
    autoBooked,
  };
}

export interface MultiWeekSimHooks {
  onProgress?: (completedWeeks: number, totalWeeks: number, currentWeek: number) => void;
  shouldCancel?: () => boolean;
}

/**
 * Simulates up to N weeks automatically, halting early on critical events so
 * the player stays in control of important decisions.
 */
export function simulateMultipleWeeks(
  initialState: CareerState,
  requestedWeeks: number,
  options: MultiWeekSimOptions = {},
  hooks: MultiWeekSimHooks = {}
): MultiWeekSimSummary {
  const count = Math.max(1, Math.min(52, Math.floor(requestedWeeks)));
  const stopOnPendingEvent = options.stopOnPendingEvent ?? true;
  const stopOnUrgentContract = options.stopOnUrgentContract ?? true;
  const stopOnStarInjury = options.stopOnStarInjury ?? true;
  const stopOnPPV = options.stopOnPPV ?? false;

  const startWeek = initialState.week;
  const startBudget = initialState.budget;
  const startFans = initialState.fans;
  const startPrestige = initialState.prestige;

  let current = initialState;
  let lastOutcome: ShowOutcome | null = null;
  let stopReason: SimStopReason = 'completed';
  let stopDetail = `Se completaron ${count} semana(s) sin emergencias críticas.`;

  const weeklyLog: MultiWeekSimSummary['weeklyLog'] = [];
  const titleChanges: MultiWeekSimSummary['titleChanges'] = [];
  const injuries: MultiWeekSimSummary['injuries'] = [];
  let bestShow: MultiWeekSimSummary['bestShow'] = null;

  for (let i = 0; i < count; i++) {
    if (hooks.shouldCancel?.()) {
      stopDetail = `Simulación detenida tras ${weeklyLog.length} semana(s).`;
      break;
    }

    if (current.screen === 'GAME_OVER' || current.gameOverReason) {
      stopReason = current.gameOverReason === 'bankrupt' ? 'bankrupt' : 'game_over';
      stopDetail =
        current.gameOverReason === 'bankrupt'
          ? 'Simulación detenida por quiebra.'
          : 'Simulación detenida: fin de campaña alcanzado.';
      break;
    }

    if (stopOnPendingEvent && current.pendingEvent && i > 0) {
      stopReason = 'pending_event';
      stopDetail = `Decisión pendiente: "${current.pendingEvent.title}".`;
      break;
    }

    if (stopOnPPV && getSeasonAndCalendar(current.week).isPPV && i > 0) {
      stopReason = 'ppv';
      stopDetail = `Llegó la semana de PPV (Semana ${current.week}).`;
      break;
    }

    const res = simulateQuickWeek(current);
    if (!res.ok || !res.outcome) {
      stopReason = 'no_roster';
      stopDetail = res.message ?? 'Plantilla insuficiente para continuar simulando.';
      break;
    }

    const prevRosterById = new Map(current.roster.map((w) => [w.id, w]));
    current = res.nextState;
    lastOutcome = res.outcome;
    hooks.onProgress?.(i + 1, count, res.outcome.week);

    weeklyLog.push({
      week: res.outcome.week,
      rating: res.outcome.overallRating,
      netProfit: res.outcome.financials.netProfit,
      isPPV: res.outcome.isPPV,
      rank: res.outcome.weeklyRank,
    });

    if (!bestShow || res.outcome.overallRating > bestShow.rating) {
      bestShow = {
        week: res.outcome.week,
        showTitle: res.outcome.showTitle,
        rating: res.outcome.overallRating,
      };
    }

    let starInjuredThisWeek: string | null = null;
    for (const seg of res.outcome.segments) {
      if (seg.titleChanged) {
        titleChanges.push({ week: res.outcome.week, description: seg.titleChanged });
      }
      if (seg.injuryReport) {
        injuries.push({ week: res.outcome.week, report: seg.injuryReport });
        if (!starInjuredThisWeek) {
          for (const name of seg.participants) {
            const w = current.roster.find((r) => r.name === name);
            const prevW = w ? prevRosterById.get(w.id) : undefined;
            if (
              w &&
              w.injuredWeeks > 0 &&
              (!prevW || prevW.injuredWeeks === 0) &&
              w.cardPosition === 'Estelar'
            ) {
              starInjuredThisWeek = w.name;
              break;
            }
          }
        }
      }
    }

    if (current.screen === 'GAME_OVER' || current.gameOverReason) {
      stopReason = current.gameOverReason === 'bankrupt' ? 'bankrupt' : 'game_over';
      stopDetail =
        current.gameOverReason === 'bankrupt'
          ? `Quiebra declarada tras la Semana ${res.outcome.week}.`
          : `Campaña concluida en la Semana ${res.outcome.week}.`;
      break;
    }

    // Match continueFromShowResults: transition back to PLAYING and advance week
    const nextWeekState: CareerState = {
      ...current,
      screen: 'PLAYING',
      week: current.week + 1,
    };
    const nextPressConf = generatePpvPressConference(nextWeekState);
    const withPressState: CareerState = {
      ...nextWeekState,
      activePressConference: nextPressConf,
    };
    const evt = rollDynamicEvent(withPressState);
    current = evt
      ? {
          ...withPressState,
          eventCooldowns: {
            ...(withPressState.eventCooldowns ?? {}),
            [evt.category]: withPressState.week,
            ...(evt.templateId ? { [`tpl_${evt.templateId}`]: withPressState.week } : {}),
          },
          pendingEvent: evt,
        }
      : withPressState;

    if (stopOnPendingEvent && current.pendingEvent) {
      stopReason = 'pending_event';
      stopDetail = `Decisión urgente en Semana ${current.week}: "${current.pendingEvent.title}".`;
      break;
    }

    if (stopOnStarInjury && starInjuredThisWeek) {
      stopReason = 'star_injury';
      stopDetail = `Lesión de estrella en Semana ${res.outcome.week}: ${starInjuredThisWeek}.`;
      break;
    }

    const urgentContracts = current.roster.filter(
      (w) => w.contractWeeks > 0 && w.contractWeeks <= 3
    );
    if (stopOnUrgentContract && urgentContracts.length > 0 && i < count - 1) {
      stopReason = 'urgent_contract';
      stopDetail = `${urgentContracts.length} contrato(s) vencen en <= 3 semanas (${urgentContracts
        .slice(0, 2)
        .map((w) => w.name)
        .join(', ')}).`;
      break;
    }
  }

  const weeksSimulated = weeklyLog.length;
  const avgRating =
    weeksSimulated > 0
      ? Number(
          (weeklyLog.reduce((sum, item) => sum + item.rating, 0) / weeksSimulated).toFixed(2)
        )
      : 0;
  const urgentContractsCount = current.roster.filter(
    (w) => w.contractWeeks > 0 && w.contractWeeks <= 4
  ).length;

  return {
    nextState: current,
    lastOutcome,
    weeksSimulated,
    startWeek,
    endWeek: current.week,
    stopReason,
    stopDetail,
    avgRating,
    bestShow,
    cashDelta: current.budget - startBudget,
    fansDelta: current.fans - startFans,
    prestigeDelta: current.prestige - startPrestige,
    titleChanges,
    injuries,
    urgentContractsCount,
    weeklyLog,
  };
}

/**
 * Returns candidates eligible for batch renewal using the standard quick-renewal
 * fee formula from bookingAndRosterHandlers (salary * 2.5 upfront, +10% wage).
 */
export function getBatchRenewalCandidates(
  state: CareerState,
  maxWeeksRemaining = 24,
  addedWeeks = 24
): BatchRenewalCandidate[] {
  return state.roster
    .filter((w) => w.contractWeeks <= maxWeeksRemaining)
    .sort((a, b) => a.contractWeeks - b.contractWeeks || b.ovr - a.ovr)
    .map((w) => {
      const renewalCost = Math.round(w.salary * 2.5);
      const newSalary = Math.round(w.salary * 1.1);
      return {
        wrestler: w,
        renewalCost,
        newSalary,
        salaryDelta: newSalary - w.salary,
        addedWeeks,
        urgent: w.contractWeeks <= 8,
      };
    });
}

/**
 * Atomically renews multiple roster contracts in one click. Skips unaffordable
 * or nonexistent IDs cleanly and preserves exact state immutability.
 */
export function applyBatchRenewals(
  state: CareerState,
  wrestlerIds: string[],
  addedWeeks = 24
): BatchRenewalResult {
  const idSet = new Set(wrestlerIds);
  let remainingBudget = state.budget;
  let totalCost = 0;
  const renewedIds: string[] = [];
  const skippedIds: string[] = [];

  const updatedRoster = state.roster.map((w) => {
    if (!idSet.has(w.id)) return w;
    const fee = Math.round(w.salary * 2.5);
    if (remainingBudget < fee) {
      skippedIds.push(w.id);
      return w;
    }
    remainingBudget -= fee;
    totalCost += fee;
    renewedIds.push(w.id);
    return {
      ...w,
      contractWeeks: w.contractWeeks + addedWeeks,
      salary: Math.round(w.salary * 1.1),
      morale: Math.min(100, w.morale + 10),
    };
  });

  if (renewedIds.length === 0) {
    return {
      nextState: state,
      renewedIds,
      skippedIds,
      totalCost: 0,
      message:
        skippedIds.length > 0
          ? 'Presupuesto insuficiente para renovar los contratos seleccionados.'
          : 'No se seleccionaron contratos válidos para renovar.',
    };
  }

  const nextState: CareerState = {
    ...state,
    budget: remainingBudget,
    roster: updatedRoster,
  };

  const skipNote =
    skippedIds.length > 0 ? ` (${skippedIds.length} omitidos por liquidez)` : '';
  return {
    nextState,
    renewedIds,
    skippedIds,
    totalCost,
    message: `${renewedIds.length} contrato(s) renovados (+${addedWeeks} sem.) por -$${totalCost.toLocaleString(
      'es-ES'
    )}${skipNote}.`,
  };
}

/**
 * Classifies inbox messages into explicit triage priorities for Hub filtering.
 */
export function classifyInboxPriority(msg: {
  urgent?: boolean;
  tone: 'gold' | 'red' | 'amber' | 'emerald' | 'sky' | 'neutral';
  category: 'gm' | 'agentes' | 'directiva' | 'prensa';
  id: string;
}): NotificationPriority {
  if (
    msg.urgent ||
    msg.id.startsWith('evt_') ||
    msg.id === 'board_debt' ||
    msg.id.startsWith('incoff_')
  ) {
    return 'alta';
  }
  if (msg.category === 'prensa' || msg.id === 'board_welcome') {
    return 'baja';
  }
  return 'media';
}

const PRIORITY_RANK: Record<NotificationPriority, number> = {
  alta: 0,
  media: 1,
  baja: 2,
};

export function sortMessagesByPriority<
  T extends {
    urgent?: boolean;
    tone: 'gold' | 'red' | 'amber' | 'emerald' | 'sky' | 'neutral';
    category: 'gm' | 'agentes' | 'directiva' | 'prensa';
    id: string;
    week: number;
  }
>(messages: T[]): T[] {
  return [...messages].sort((a, b) => {
    const pa = PRIORITY_RANK[classifyInboxPriority(a)];
    const pb = PRIORITY_RANK[classifyInboxPriority(b)];
    if (pa !== pb) return pa - pb;
    return b.week - a.week;
  });
}
