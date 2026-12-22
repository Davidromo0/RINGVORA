import { ARENA_TIERS, TV_DEALS } from '../../data/brands';
import { sanitizeDepartingWrestler } from '../../data/wrestlerFactory';
import { adjustGmLeagueRelation } from '../../engine/gmSystem';
import { CareerState } from '../../types/game';

export function extendLoanInState(prev: CareerState, loanId: string, extraWeeks = 4): CareerState {
  const loan = (prev.activeLoans ?? []).find((l) => l.id === loanId);
  if (!loan || !loan.canExtend) return prev;
  const extraFee = Math.round((loan.fee * 0.65) / 500) * 500;
  if (prev.budget < extraFee) return prev;
  return {
    ...prev,
    budget: prev.budget - extraFee,
    activeLoans: (prev.activeLoans ?? []).map((l) =>
      l.id === loanId
        ? {
            ...l,
            durationWeeks: l.durationWeeks + extraWeeks,
            weeksRemaining: l.weeksRemaining + extraWeeks,
            extendedCount: l.extendedCount + 1,
            canExtend: l.extendedCount + 1 < 2,
          }
        : l
    ),
    roster: prev.roster.map((w) =>
      w.id === loan.wrestlerId
        ? { ...w, loanWeeksRemaining: (w.loanWeeksRemaining ?? 0) + extraWeeks }
        : w
    ),
  };
}

export function inviteRetiredLegendInState(
  prev: CareerState,
  legendId: string
): { nextState: CareerState; legendName: string } {
  const legend = prev.retiredLegends.find((l) => l.id === legendId);
  if (!legend) return { nextState: prev, legendName: 'Leyenda' };
  const fee = Math.round(legend.signingBonus * 0.65);
  if (prev.budget < fee) return { nextState: prev, legendName: legend.name };
  return {
    legendName: legend.name,
    nextState: {
      ...prev,
      budget: prev.budget - fee,
      fans: prev.fans + 2500,
      prestige: Math.min(100, prev.prestige + 2),
      retiredLegends: prev.retiredLegends.filter((l) => l.id !== legendId),
      roster: [
        {
          ...sanitizeDepartingWrestler(legend, 'player'),
          retired: false,
          specialReturnWeeks: 2,
          contractWeeks: 2,
          stamina: 95,
          morale: 98,
          psychology: { ...legend.psychology, careerSatisfaction: 98 },
        },
        ...prev.roster,
      ],
    },
  };
}

export function createRivalryInState(
  prev: CareerState,
  wrestlerAId: string,
  wrestlerBId: string
): { nextState: CareerState; duplicate: boolean } {
  const exists = prev.rivalries.some(
    (r) =>
      !r.resolved &&
      ((r.wrestlerAId === wrestlerAId && r.wrestlerBId === wrestlerBId) ||
        (r.wrestlerAId === wrestlerBId && r.wrestlerBId === wrestlerAId))
  );
  if (exists) return { nextState: prev, duplicate: true };
  return {
    duplicate: false,
    nextState: {
      ...prev,
      rivalries: [
        ...prev.rivalries,
        {
          id: `riv_${Date.now()}`,
          wrestlerAId,
          wrestlerBId,
          heat: 35,
          weeksActive: 1,
          resolved: false,
          titleInvolved: false,
          originNote: 'Iniciada por el General Manager',
        },
      ],
    },
  };
}

export function launchMarketingInState(prev: CareerState): CareerState {
  if (prev.budget < 25000 || prev.marketingBoostWeeks > 0) return prev;
  return { ...prev, budget: prev.budget - 25000, marketingBoostWeeks: 2 };
}

export function counterProgramInState(prev: CareerState): CareerState {
  if (prev.budget < 18000 || prev.counterProgramActive) return prev;
  let nextRels = prev.gmLeagueRelations;
  for (const dl of prev.leagues.filter((l) => l.country === prev.brand.country)) {
    nextRels = adjustGmLeagueRelation(
      nextRels,
      dl,
      -6,
      prev.week,
      'Contra-programación directa en horario televisivo.'
    );
  }
  return {
    ...prev,
    budget: prev.budget - 18000,
    counterProgramActive: true,
    gmLeagueRelations: nextRels,
  };
}

export function startInternationalCollabInState(prev: CareerState, leagueId: string): CareerState {
  if (prev.budget < 32000 || prev.activeCollabLeagueId) return prev;
  const t = prev.leagues.find((l) => l.id === leagueId);
  if (!t || t.collabCooldown > 0) return prev;
  return {
    ...prev,
    budget: prev.budget - 32000,
    activeCollabLeagueId: leagueId,
    leagues: prev.leagues.map((l) => (l.id === leagueId ? { ...l, collabCooldown: 4 } : l)),
    gmLeagueRelations: adjustGmLeagueRelation(
      prev.gmLeagueRelations,
      t,
      6,
      prev.week,
      'Función conjunta internacional confirmada entre ambas oficinas.'
    ),
  };
}

export function toggleSponsorInState(prev: CareerState, sponsorId: string): CareerState {
  const active = prev.activeSponsorIds.includes(sponsorId);
  return {
    ...prev,
    activeSponsorIds: active
      ? prev.activeSponsorIds.filter((id) => id !== sponsorId)
      : [...prev.activeSponsorIds, sponsorId],
  };
}

export function upgradeArenaInState(prev: CareerState, tierIndex: number): CareerState {
  const target = ARENA_TIERS[tierIndex];
  if (!target || prev.budget < target.upgradeCost || prev.prestige < target.minPrestige) {
    return prev;
  }
  return {
    ...prev,
    budget: prev.budget - target.upgradeCost,
    arenaTierIndex: tierIndex,
    prestige: Math.min(100, prev.prestige + 4),
  };
}

export function signTvDealInState(prev: CareerState, dealIndex: number): CareerState {
  if (!TV_DEALS[dealIndex]) return prev;
  return {
    ...prev,
    tvDealIndex: dealIndex,
    tvContractWeeksRemaining: 24,
    tvContractBreachWarnings: 0,
    prestige: Math.min(100, prev.prestige + 3),
  };
}

export function upgradeTrainingInState(prev: CareerState): CareerState {
  if (prev.trainingLevel >= 3) return prev;
  const cost = prev.trainingLevel === 1 ? 55000 : 120000;
  if (prev.budget < cost) return prev;
  return { ...prev, budget: prev.budget - cost, trainingLevel: prev.trainingLevel + 1 };
}
