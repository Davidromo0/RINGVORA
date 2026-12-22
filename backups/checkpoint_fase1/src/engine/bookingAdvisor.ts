import {
  Championship,
  Faction,
  Rivalry,
  RivalryStage,
  Wrestler,
} from '../types/game';
import {
  areWrestlersCompatible,
  deriveRivalryStage,
  findRivalryBetween,
  getPairKey,
  isWrestlerEligibleForChampionship,
} from './simulator';

export type BookingRecBadge =
  | 'Rivalidad activa'
  | 'Rivalidad histórica'
  | 'Historia pendiente'
  | 'Choque titular'
  | 'Conflicto de facción'
  | 'Buena química'
  | 'Sin historia previa';

export interface SmartOpponentRecommendation {
  wrestler: Wrestler;
  score: number;
  badge: BookingRecBadge;
  tone: 'red' | 'gold' | 'emerald' | 'sky' | 'amber' | 'neutral';
  rivalryStage?: RivalryStage;
  rivalryHeat?: number;
  priorEncounters: number;
  recentRematch: boolean;
  hasFactionConflict: boolean;
  hasTitleStake: boolean;
  explanation: string;
}

export interface BookingAdvisorContext {
  anchor: Wrestler;
  candidates: Wrestler[];
  rivalries: Rivalry[];
  championships?: Championship[];
  targetChampionship?: Championship | null;
  factions?: Faction[];
  pairEncounters?: Record<string, number>;
  recentPairWeeks?: Record<string, number[]>;
  currentWeek?: number;
  disabledIds?: Set<string>;
}

const STAGE_LABELS: Record<RivalryStage, string> = {
  chispa: 'Chispa',
  escalada: 'Escalada',
  critica: 'Crítica',
  climax: 'Clímax',
  historica: 'Histórica',
};

function findFactionForWrestler(factions: Faction[] | undefined, wrestlerId: string): Faction | undefined {
  if (!factions) return undefined;
  return factions.find((f) => f.active && f.memberIds.includes(wrestlerId));
}

export function getSmartOpponentRecommendations(
  ctx: BookingAdvisorContext
): SmartOpponentRecommendation[] {
  const {
    anchor,
    candidates,
    rivalries,
    championships = [],
    targetChampionship,
    factions = [],
    pairEncounters = {},
    recentPairWeeks = {},
    currentWeek = 1,
    disabledIds,
  } = ctx;

  const anchorFaction = findFactionForWrestler(factions, anchor.id);
  const anchorOvr = anchor.ovr ?? Math.round((anchor.skill + anchor.popularity) / 2);

  const results: SmartOpponentRecommendation[] = [];

  for (const cand of candidates) {
    if (cand.id === anchor.id) continue;
    if (cand.retired) continue;
    if (disabledIds?.has(cand.id)) continue;
    if (cand.gender !== anchor.gender) continue;
    if (targetChampionship && !isWrestlerEligibleForChampionship(cand, targetChampionship)) {
      continue;
    }

    const pk = getPairKey(anchor.id, cand.id);
    const priorEncounters = pairEncounters[pk] ?? 0;
    const recentRematch = (recentPairWeeks[pk] ?? []).some((wk) => currentWeek - wk <= 2);

    const riv = findRivalryBetween(rivalries, anchor.id, cand.id);
    const rivalryStage = riv ? (riv.stage ?? deriveRivalryStage(riv)) : undefined;
    const isActiveRivalry = Boolean(riv && !riv.resolved);
    const isHistoricRivalry = Boolean(riv && (riv.isHistoric || rivalryStage === 'historica'));

    const candFaction = findFactionForWrestler(factions, cand.id);
    const hasFactionConflict = Boolean(
      anchorFaction && candFaction && anchorFaction.id !== candFaction.id
    );

    const anchorHoldsBelt = championships.some(
      (c) => c.holderId === anchor.id || c.holderPartnerId === anchor.id
    );
    const candHoldsBelt = championships.some(
      (c) => c.holderId === cand.id || c.holderPartnerId === cand.id
    );
    const isContenderForTarget = Boolean(
      targetChampionship &&
        (targetChampionship.holderId === cand.id ||
          targetChampionship.contenderIds?.includes(cand.id))
    );
    const isContenderForAnchorBelt = championships.some(
      (c) =>
        (c.holderId === anchor.id || c.holderPartnerId === anchor.id) &&
        c.contenderIds?.includes(cand.id)
    );
    const hasTitleStake = Boolean(
      isContenderForTarget || isContenderForAnchorBelt || (targetChampionship && (anchorHoldsBelt || candHoldsBelt))
    );

    const compat = areWrestlersCompatible(anchor, cand);
    const candOvr = cand.ovr ?? Math.round((cand.skill + cand.popularity) / 2);
    const ovrGap = Math.abs(anchorOvr - candOvr);
    const popAvg = (anchor.popularity + cand.popularity) / 2;

    let score = 40;
    const reasons: string[] = [];

    if (isActiveRivalry && riv) {
      const stageBonus =
        rivalryStage === 'climax'
          ? 34
          : rivalryStage === 'critica'
          ? 28
          : rivalryStage === 'escalada'
          ? 20
          : 14;
      score += 40 + stageBonus + Math.round(riv.heat * 0.25);
      reasons.push(
        `Rivalidad ${STAGE_LABELS[rivalryStage ?? 'chispa']} (${riv.heat}% calor, ${riv.weeksActive} sem.)`
      );
    } else if (isHistoricRivalry && riv) {
      score += 36 + Math.round(riv.heat * 0.15);
      reasons.push(`Revancha de rivalidad histórica (calor ${riv.heat}%)`);
    }

    if (hasTitleStake) {
      score += 24;
      reasons.push(
        isContenderForTarget || isContenderForAnchorBelt
          ? 'Retador oficial / interés titular'
          : 'Implicación de campeonato'
      );
    }

    if (hasFactionConflict && anchorFaction && candFaction) {
      score += 18;
      reasons.push(`Choque de facciones (${anchorFaction.name} vs ${candFaction.name})`);
    }

    if (compat.compatible) {
      score += 16;
      reasons.push(compat.reason);
    } else if (anchor.style !== cand.style) {
      score += 6;
      reasons.push(`Contraste ${anchor.style} vs ${cand.style}`);
    }

    if (anchor.alignment !== cand.alignment) {
      score += 10;
      reasons.push(`${anchor.alignment} vs ${cand.alignment}`);
    }

    if (ovrGap <= 6) score += 10;
    else if (ovrGap <= 12) score += 5;
    else if (ovrGap >= 20) score -= 8;

    score += Math.round((popAvg - 50) * 0.18);

    if (cand.injuredWeeks > 0) score -= 45;
    else if (cand.stamina < 45) score -= 18;
    else if (cand.stamina >= 75) score += 6;

    if (recentRematch) {
      score -= isActiveRivalry ? 4 : 22;
      if (!isActiveRivalry) reasons.push('Revancha reciente (últimas 2 sem.)');
    } else if (priorEncounters === 1 && !isActiveRivalry) {
      score += 12;
      reasons.push('1 choque previo: puede encender historia');
    } else if (priorEncounters >= 2 && !isActiveRivalry) {
      reasons.push(`${priorEncounters} duelos previos`);
    }

    let badge: BookingRecBadge = 'Sin historia previa';
    let tone: SmartOpponentRecommendation['tone'] = 'neutral';

    if (isActiveRivalry) {
      badge = 'Rivalidad activa';
      tone = rivalryStage === 'climax' || rivalryStage === 'critica' ? 'red' : 'amber';
    } else if (isHistoricRivalry) {
      badge = 'Rivalidad histórica';
      tone = 'gold';
    } else if (hasTitleStake) {
      badge = 'Choque titular';
      tone = 'gold';
    } else if (hasFactionConflict) {
      badge = 'Conflicto de facción';
      tone = 'sky';
    } else if (priorEncounters > 0) {
      badge = 'Historia pendiente';
      tone = 'sky';
    } else if (compat.compatible) {
      badge = 'Buena química';
      tone = 'emerald';
    }

    const explanation =
      reasons.length > 0
        ? reasons.slice(0, 2).join(' · ')
        : `Sin historia previa · energía ${cand.stamina}%`;

    results.push({
      wrestler: cand,
      score: Math.round(score),
      badge,
      tone,
      rivalryStage,
      rivalryHeat: riv?.heat,
      priorEncounters,
      recentRematch,
      hasFactionConflict,
      hasTitleStake,
      explanation,
    });
  }

  return results.sort((a, b) => b.score - a.score);
}
