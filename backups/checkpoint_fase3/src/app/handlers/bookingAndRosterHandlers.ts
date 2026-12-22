import {
  WEEKS_PER_MONTH,
  cleanupPromotionAfterDepartures,
  sanitizeDepartingWrestler,
} from '../../data/wrestlerFactory';
import { adjustGmWrestlerRelation, getGmGameplayBonuses } from '../../engine/gmSystem';
import {
  evaluateWrestlerNegotiation,
  pushRecentVariantKey,
  recordMarketMemoryEntry,
} from '../../engine/negotiations';
import {
  createEmptyBookingSlots,
  createExtraBookingSlot,
  isChampionshipBookableForParticipants,
  isTagMatchType,
  isWrestlerEligibleForChampionship,
  shiftWrestlerMorale,
} from '../../engine/simulator';
import {
  BookingSlot,
  CareerState,
  SlotCategory,
  Wrestler,
  WrestlerNegotiationDecision,
  WrestlerNegotiationOffer,
} from '../../types/game';

export {
  createTagTeamInState,
  renameTagTeamInState,
  swapTagTeamMemberInState,
  createChampionshipInState,
  setChampionshipHolderInState,
  saveCustomWrestlerInState,
  type CustomWrestlerPayload,
} from './titleAndTeamHandlers';

export function updateBookingSlotInState(
  prev: CareerState,
  slotIndex: number,
  patch: Partial<BookingSlot>
): CareerState {
  return {
    ...prev,
    booking: prev.booking.map((s) => {
      if (s.slotIndex !== slotIndex) return s;
      let nextSlot: BookingSlot = { ...s, ...patch };
      const participants = [
        nextSlot.wrestlerAId,
        nextSlot.wrestlerBId,
        nextSlot.wrestlerCId,
        nextSlot.wrestlerDId,
      ]
        .map((id) => prev.roster.find((w) => w.id === id))
        .filter((w): w is Wrestler => Boolean(w));

      if (nextSlot.category === 'combate' && nextSlot.championshipId) {
        const champ = prev.championships.find((c) => c.id === nextSlot.championshipId);
        if (champ) {
          const check = isChampionshipBookableForParticipants(
            champ,
            participants,
            isTagMatchType(nextSlot.matchType),
            prev.roster
          );
          if (!check.valid) nextSlot = { ...nextSlot, championshipId: null };
        } else {
          nextSlot = { ...nextSlot, championshipId: null };
        }
      }

      if (
        nextSlot.category === 'combate' &&
        nextSlot.isContenderMatch &&
        nextSlot.contenderTitleId
      ) {
        const contenderBelt = prev.championships.find((c) => c.id === nextSlot.contenderTitleId);
        if (
          contenderBelt &&
          participants.some((p) => !isWrestlerEligibleForChampionship(p, contenderBelt))
        ) {
          nextSlot = { ...nextSlot, isContenderMatch: false, contenderTitleId: null };
        }
      }
      return nextSlot;
    }),
  };
}

export function addBookingSlotInState(prev: CareerState, category: SlotCategory): CareerState {
  const maxSlots = prev.week % 4 === 0 ? 10 : 8;
  if (prev.booking.length >= maxSlots) return prev;
  return { ...prev, booking: [...prev.booking, createExtraBookingSlot(prev.booking.length, category)] };
}

export function removeBookingSlotInState(prev: CareerState, slotIndex: number): CareerState {
  const baseSlots = prev.week % 4 === 0 ? 8 : 6;
  if (prev.booking.length <= baseSlots) return prev;
  return {
    ...prev,
    booking: prev.booking
      .filter((s) => s.slotIndex !== slotIndex)
      .map((s, idx) => ({ ...s, slotIndex: idx })),
  };
}

export function clearBookingInState(prev: CareerState): CareerState {
  return { ...prev, booking: createEmptyBookingSlots(prev.week % 4 === 0) };
}

export function reorderBookingSlotsInState(
  prev: CareerState,
  fromIndex: number,
  toIndex: number
): CareerState {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= prev.booking.length ||
    toIndex >= prev.booking.length
  ) {
    return prev;
  }
  const positionalLabels = prev.booking.map((s) => s.slotLabel);
  const next = [...prev.booking];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return {
    ...prev,
    booking: next.map((slot, idx) => ({
      ...slot,
      slotIndex: idx,
      slotLabel: positionalLabels[idx] ?? slot.slotLabel,
    })),
  };
}

export function turnWrestlerAlignmentInState(prev: CareerState, wrestlerId: string): CareerState {
  if (prev.budget < 5000) return prev;
  return {
    ...prev,
    budget: prev.budget - 5000,
    roster: prev.roster.map((w) =>
      w.id === wrestlerId ? { ...w, alignment: w.alignment === 'Face' ? 'Heel' : 'Face' } : w
    ),
  };
}

export function renewWrestlerContractInState(prev: CareerState, wrestlerId: string): CareerState {
  const target = prev.roster.find((w) => w.id === wrestlerId);
  if (!target || prev.budget < target.signingBonus) return prev;
  const nextExpiry = Math.max(prev.week, target.contract.expiryWeek) + 24;
  return {
    ...prev,
    budget: prev.budget - target.signingBonus,
    roster: prev.roster.map((w) =>
      w.id === wrestlerId
        ? {
            ...w,
            contractWeeks: nextExpiry - prev.week,
            morale: Math.min(100, w.morale + 10),
            psychology: { ...w.psychology, careerSatisfaction: Math.min(100, w.morale + 10) },
            contract: {
              ...w.contract,
              expiryWeek: nextExpiry,
              durationMonths: Math.round((nextExpiry - prev.week) / WEEKS_PER_MONTH),
              renewalStatus: 'aceptada',
              lastAlertLevel: 'estable',
            },
          }
        : w
    ),
    satisfactionAlerts: (prev.satisfactionAlerts ?? []).filter(
      (a) => a.wrestlerId !== wrestlerId || !a.kind.startsWith('contract_')
    ),
  };
}

export function evaluateAndApplyRenewal(
  career: CareerState,
  wrestlerId: string,
  offer: WrestlerNegotiationOffer
): { decision: WrestlerNegotiationDecision; nextState?: CareerState; notice?: string } {
  const target = career.roster.find((w) => w.id === wrestlerId);
  if (!target) {
    return {
      decision: { status: 'rejected', headline: 'No encontrado', reason: 'Luchador no hallado.' },
    };
  }
  const avgSkill =
    career.roster.reduce((s, w) => s + w.skill, 0) / Math.max(1, career.roster.length);
  const gmBonuses = getGmGameplayBonuses(career.gm);
  const gmWrestlerRel = career.gmWrestlerRelations?.[wrestlerId]?.score ?? 0;

  const decision = evaluateWrestlerNegotiation(target, offer, {
    targetCompanyName: career.brand.name,
    targetCountry: career.brand.country,
    targetPrestige: career.prestige,
    targetRosterAvgSkill: avgSkill,
    isRenewal: true,
    isFreeAgent: false,
    currentEmployerPrestige: career.prestige,
    difficulty: career.brand.difficulty,
    gmNegotiationBonus: gmBonuses.negotiationScoreBonus,
    gmWrestlerRelationScore: gmWrestlerRel,
    recentVariantKeys: career.marketMemory?.recentVariantKeys,
  });

  const nextMemBase = decision.responseVariantKey
    ? pushRecentVariantKey(career.marketMemory, decision.responseVariantKey, career.week)
    : career.marketMemory;

  if (decision.status !== 'accepted') {
    const nextMem =
      decision.status === 'rejected'
        ? recordMarketMemoryEntry(
            nextMemBase,
            {
              id: `mm_ren_rej_${career.week}_${wrestlerId}`,
              week: career.week,
              expiresWeek: career.week + 6,
              kind: 'rejected_negotiation',
              wrestlerId,
              summary: `${target.name} rechazó la renovación de $${offer.weeklySalary.toLocaleString('es-ES')}/sem.`,
              amount: offer.weeklySalary,
            },
            career.week
          )
        : nextMemBase;
    return {
      decision,
      nextState: nextMem !== career.marketMemory ? { ...career, marketMemory: nextMem } : undefined,
    };
  }
  const renewalBonus = offer.signingBonus ?? Math.round(offer.weeklySalary * 1.5);
  const nextExpiry = career.week + offer.durationMonths * WEEKS_PER_MONTH;
  return {
    decision,
    notice: `¡${target.name} firmó renovación por ${offer.durationMonths} meses!`,
    nextState: {
      ...career,
      budget: career.budget - renewalBonus,
      marketMemory: nextMemBase,
      gmWrestlerRelations: adjustGmWrestlerRelation(
        career.gmWrestlerRelations,
        wrestlerId,
        5,
        'Renovación de contrato acordada con el GM.'
      ),
      roster: career.roster.map((w) =>
        w.id === wrestlerId
          ? {
              ...w,
              salary: offer.weeklySalary,
              cardPosition: offer.promisedPosition,
              contractWeeks: offer.durationMonths * WEEKS_PER_MONTH,
              morale: Math.min(100, w.morale + 12),
              psychology: {
                ...w.psychology,
                careerSatisfaction: Math.min(100, w.morale + 12),
                boardTrust: Math.min(100, w.psychology.boardTrust + 10),
              },
              satisfactionLog: {
                ...w.satisfactionLog,
                wantsToLeave: false,
                refusesRenewal: false,
              },
              contract: {
                ...w.contract,
                signedWeek: career.week,
                durationMonths: offer.durationMonths,
                expiryWeek: nextExpiry,
                salary: offer.weeklySalary,
                winBonus: offer.winBonus,
                clauses: [...offer.clauses],
                promisedPosition: offer.promisedPosition,
                promisedTitleShot: offer.promisedTitleShot,
                promiseDeadlineWeek: offer.promisedTitleShot ? career.week + 16 : undefined,
                datesPerMonth: offer.datesPerMonth,
                renewalStatus: 'aceptada',
                lastAlertLevel: offer.durationMonths <= 6 ? '6m' : 'estable',
              },
            }
          : w
      ),
      satisfactionAlerts: (career.satisfactionAlerts ?? []).map((a) =>
        a.wrestlerId === wrestlerId ? { ...a, resolved: true } : a
      ),
    },
  };
}

export function releaseWrestlerInState(prev: CareerState, wrestlerId: string): CareerState {
  if (prev.roster.length <= 4) return prev;
  const target = prev.roster.find((w) => w.id === wrestlerId);
  if (!target) return prev;
  const cleaned = cleanupPromotionAfterDepartures({
    roster: prev.roster,
    tagTeams: prev.tagTeams ?? [],
    championships: prev.championships,
    rivalries: prev.rivalries,
    booking: prev.booking,
    departingWrestlerIds: [wrestlerId],
    week: prev.week,
    reasonLabel: 'liberación de contrato',
  });
  const releasedAgent = sanitizeDepartingWrestler(target, undefined);
  return {
    ...prev,
    championships: cleaned.championships,
    tagTeams: cleaned.tagTeams,
    roster: cleaned.roster,
    rivalries: cleaned.rivalries,
    freeAgents:
      target.originLeagueName && target.originLeagueId !== 'player'
        ? prev.freeAgents
        : [releasedAgent, ...prev.freeAgents],
    booking: cleaned.booking,
  };
}
