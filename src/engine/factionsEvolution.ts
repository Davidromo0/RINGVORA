import { clamp, engineRandom } from '../data/wrestlerFactory';
import { BookingSlot, Faction, WorldNewsItem, Wrestler } from '../types/game';
import { appendCareerMilestone } from './careerHistory';
import { syncRosterFactions } from './factionsSystem';

function shiftMoraleLocal(w: Wrestler, delta: number, minVal = 8, maxVal = 100): Wrestler {
  const base = w.morale ?? w.psychology?.careerSatisfaction ?? 75;
  const next = clamp(Math.round(base + delta), minVal, maxVal);
  return {
    ...w,
    morale: next,
    psychology: {
      ...w.psychology,
      careerSatisfaction: next,
    },
  };
}

export function evaluateFactionMatchImpact(
  participants: Wrestler[],
  factions: Faction[],
  slot: BookingSlot
): {
  starMod: number;
  factionNote?: string;
  factionIdsInvolved: string[];
} {
  if (!factions || factions.length === 0 || participants.length < 2) {
    return { starMod: 0, factionIdsInvolved: [] };
  }

  const activeById = new Map(factions.filter((f) => f.active).map((f) => [f.id, f]));
  const participantFactions = participants
    .map((p) => (p.factionId ? activeById.get(p.factionId) : undefined))
    .filter((f): f is Faction => Boolean(f));

  if (participantFactions.length === 0) {
    return { starMod: 0, factionIdsInvolved: [] };
  }

  let starMod = 0;
  const notes: string[] = [];
  const factionIdsInvolved = Array.from(new Set(participantFactions.map((f) => f.id)));

  // Check if opposing factions meet -> Guerra de Facciones!
  for (let i = 0; i < participantFactions.length; i++) {
    for (let j = i + 1; j < participantFactions.length; j++) {
      const fA = participantFactions[i];
      const fB = participantFactions[j];
      if (fA.id === fB.id) {
        if (
          slot.matchType === 'Combate en Parejas' ||
          slot.matchType === 'Tornado en Parejas' ||
          slot.matchType === 'Parejas con Mesas y Escaleras' ||
          slot.matchType === 'Parejas en Jaula'
        ) {
          const chemBoost = fA.cohesion >= 70 ? 0.16 : fA.cohesion >= 50 ? 0.1 : -0.06;
          starMod += chemBoost;
          notes.push(
            chemBoost >= 0
              ? `Sincronía de "${fA.name}" (+${chemBoost.toFixed(2)}★)`
              : `Fricción interna en "${fA.name}" (${chemBoost.toFixed(2)}★)`
          );
        } else if (fA.tension >= 60) {
          starMod += 0.22;
          notes.push(`Tensión explosiva dentro de "${fA.name}" (+0.22★)`);
        }
      } else if (fA.alliedFactionId === fB.id || fB.alliedFactionId === fA.id) {
        starMod += 0.16;
        notes.push(`Alianza estratégica: ${fA.name} & ${fB.name} (+0.16★)`);
      } else if (fA.rivalFactionId === fB.id || fB.rivalFactionId === fA.id) {
        starMod += 0.24;
        notes.push(`Guerra declarada: ${fA.name} vs ${fB.name} (+0.24★)`);
      } else {
        starMod += 0.1;
        notes.push(`Choque de facciones: ${fA.name} vs ${fB.name} (+0.10★)`);
      }
      break;
    }
    if (notes.length > 0) break;
  }

  if (notes.length === 0 && participantFactions.length === 1) {
    const fac = participantFactions[0];
    if (fac.dominance >= 72) {
      starMod += 0.1;
      notes.push(`Respaldo de "${fac.name}" en ringside (+0.10★)`);
    }
  }

  return {
    starMod: Number(clamp(starMod, -0.2, 0.35).toFixed(2)),
    factionNote: notes[0],
    factionIdsInvolved,
  };
}

export function processFactionsWeeklyEvolution(params: {
  roster: Wrestler[];
  factions: Faction[];
  promotionId: string;
  promotionName: string;
  week: number;
  country: WorldNewsItem['country'];
  playerCountry: WorldNewsItem['country'];
  activeFactionIdsThisWeek?: Set<string>;
}): {
  roster: Wrestler[];
  factions: Faction[];
  newsItems: WorldNewsItem[];
  factionMerchBonusPct: number;
} {
  let nextRoster = [...params.roster];
  const newsItems: WorldNewsItem[] = [];
  const nextFactions: Faction[] = [];
  const activeFactionMap = new Map(params.factions.filter((f) => f.active).map((f) => [f.id, f]));

  for (const fac of params.factions) {
    if (!fac.active || fac.memberIds.length < 2) continue;

    const activeThisShow = params.activeFactionIdsThisWeek?.has(fac.id) ?? false;
    const members = fac.memberIds
      .map((id) => nextRoster.find((w) => w.id === id))
      .filter((w): w is Wrestler => Boolean(w));
    if (members.length < 2) continue;

    const avgMorale = members.reduce((s, w) => s + w.morale, 0) / members.length;
    const highEgoCount = members.filter((w) => w.psychology.ego >= 74).length;
    const hasActiveAlly = Boolean(fac.alliedFactionId && activeFactionMap.has(fac.alliedFactionId));

    let cohesion =
      fac.cohesion +
      (activeThisShow ? 2 : -1) +
      (avgMorale >= 75 ? 1 : -2) +
      (hasActiveAlly ? 1 : 0);
    let tension =
      fac.tension +
      (avgMorale < 62 ? 5 : -2) +
      (highEgoCount >= 2 ? 3 : 0) -
      (fac.cohesion >= 80 ? 1 : 0);
    let heat =
      fac.heat +
      (activeThisShow ? 4 : -1) +
      (fac.rivalFactionId ? 2 : 0) +
      (hasActiveAlly ? 1 : 0);

    cohesion = clamp(cohesion, 15, 100);
    tension = clamp(tension, 5, 100);
    heat = clamp(heat, 15, 100);

    let updatedFac: Faction = {
      ...fac,
      cohesion,
      tension,
      heat,
    };

    const scope: WorldNewsItem['scope'] =
      params.country === params.playerCountry || params.promotionId === 'player'
        ? 'nacional'
        : 'internacional';

    let triggeredMajorEvent = false;

    // 1. Organic faction betrayal / split if tension gets critical
    if (tension >= 82 && cohesion <= 52 && engineRandom() < 0.38) {
      triggeredMajorEvent = true;
      const disgruntled =
        members
          .filter((m) => m.id !== fac.leaderId)
          .sort((a, b) => a.morale - b.morale)[0] ?? members[members.length - 1];
      const leader = members.find((m) => m.id === fac.leaderId) ?? members[0];
      if (disgruntled && members.length >= 3) {
        const newAlign = disgruntled.alignment === 'Face' ? 'Heel' : 'Face';
        nextRoster = nextRoster.map((w) =>
          w.id === disgruntled.id
            ? appendCareerMilestone(
                {
                  ...shiftMoraleLocal(w, 8),
                  alignment: newAlign,
                  momentum: clamp(w.momentum + 12, 10, 100),
                },
                {
                  id: `ms_betray_${params.week}_${w.id}`,
                  week: params.week,
                  type: 'faccion',
                  title: `Traiciona a ${fac.name}`,
                  detail: `Rompió con ${leader.name} y giró a ${newAlign}.`,
                  promotionName: params.promotionName,
                }
              )
            : w
        );
        updatedFac = {
          ...updatedFac,
          memberIds: updatedFac.memberIds.filter((id) => id !== disgruntled.id),
          tension: 38,
          heat: clamp(updatedFac.heat + 14, 20, 100),
          history: [
            `¡Traición! ${disgruntled.name} atacó a ${leader.name} y abandonó el grupo (Sem. ${params.week}).`,
            ...updatedFac.history,
          ].slice(0, 8),
        };
        newsItems.push({
          id: `wn_facbetray_${params.promotionId}_${params.week}_${disgruntled.id}`,
          week: params.week,
          leagueId: params.promotionId === 'player' ? 'player' : params.promotionId,
          leagueName: params.promotionName,
          country: params.country,
          scope,
          category: 'historia_interna',
          eventKind: 'escandalo',
          virality: clamp(78 + Math.round((disgruntled.popularity + leader.popularity) / 10), 75, 96),
          wrestlerId: disgruntled.id,
          wrestlerName: disgruntled.name,
          headline: `¡Traición en ${fac.name}! ${disgruntled.name} rompe con ${leader.name}`,
          detail: `La tensión interna estalló en ${params.promotionName}: ${disgruntled.name} abandonó la facción y giró a ${newAlign}.`,
        });
      } else {
        newsItems.push({
          id: `wn_facsplit_${params.promotionId}_${params.week}_${fac.id}`,
          week: params.week,
          leagueId: params.promotionId === 'player' ? 'player' : params.promotionId,
          leagueName: params.promotionName,
          country: params.country,
          scope,
          category: 'historia_interna',
          eventKind: 'escandalo',
          virality: 76,
          headline: `Se disuelve "${fac.name}" en ${params.promotionName}`,
          detail: `Las diferencias entre ${leader.name} y ${disgruntled.name} provocaron la ruptura definitiva de la facción.`,
        });
        continue;
      }
    }

    // 2. Organic leadership coup / challenge when tension is high and a stronger or high-ego deputy rises
    if (!triggeredMajorEvent && tension >= 66 && members.length >= 3 && engineRandom() < 0.16) {
      const leader = members.find((m) => m.id === fac.leaderId) ?? members[0];
      const challenger = members
        .filter((m) => m.id !== leader.id)
        .sort((a, b) => (b.ovr ?? 65) + b.psychology.ego * 0.25 - ((a.ovr ?? 65) + a.psychology.ego * 0.25))[0];
      if (challenger && ((challenger.ovr ?? 65) >= (leader.ovr ?? 65) - 2 || challenger.psychology.ego >= 75)) {
        triggeredMajorEvent = true;
        updatedFac = {
          ...updatedFac,
          leaderId: challenger.id,
          tension: Math.max(30, tension - 22),
          cohesion: clamp(cohesion - 6, 20, 100),
          heat: clamp(heat + 12, 20, 100),
          history: [
            `¡Golpe de poder! ${challenger.name} desplazó a ${leader.name} como líder (Sem. ${params.week}).`,
            ...updatedFac.history,
          ].slice(0, 8),
        };
        nextRoster = nextRoster.map((w) => {
          if (w.id === challenger.id) {
            return { ...shiftMoraleLocal(w, 10), momentum: clamp(w.momentum + 10, 10, 100) };
          }
          if (w.id === leader.id) {
            return { ...shiftMoraleLocal(w, -10), momentum: clamp(w.momentum - 6, 10, 100) };
          }
          return w;
        });
        newsItems.push({
          id: `wn_faccoup_${params.promotionId}_${params.week}_${challenger.id}`,
          week: params.week,
          leagueId: params.promotionId === 'player' ? 'player' : params.promotionId,
          leagueName: params.promotionName,
          country: params.country,
          scope,
          category: 'historia_interna',
          eventKind: 'escandalo',
          virality: clamp(74 + Math.round(challenger.popularity / 6), 72, 92),
          wrestlerId: challenger.id,
          wrestlerName: challenger.name,
          headline: `¡Motín en ${fac.name}! ${challenger.name} le arrebata el liderazgo a ${leader.name}`,
          detail: `En plena crisis de poder dentro de ${params.promotionName}, ${challenger.name} asumió el mando y dejó herido el orgullo de ${leader.name}.`,
        });
      }
    }

    // 3. Organic recruitment by dominant/hot factions with room (< 5 members)
    if (
      !triggeredMajorEvent &&
      updatedFac.memberIds.length < 5 &&
      (updatedFac.dominance >= 62 || updatedFac.heat >= 68) &&
      engineRandom() < 0.08
    ) {
      const candidate = nextRoster
        .filter(
          (w) =>
            !w.factionId &&
            !w.retired &&
            w.injuredWeeks === 0 &&
            (updatedFac.alignment === 'Tweener' || w.alignment === updatedFac.alignment) &&
            !updatedFac.memberIds.includes(w.id)
        )
        .sort((a, b) => (b.momentum + b.popularity * 0.5) - (a.momentum + a.popularity * 0.5))[0];
      if (candidate) {
        updatedFac = {
          ...updatedFac,
          memberIds: [...updatedFac.memberIds, candidate.id],
          dominance: clamp(updatedFac.dominance + 3, 20, 100),
          heat: clamp(updatedFac.heat + 6, 20, 100),
          merchBoostPct: clamp(updatedFac.merchBoostPct + 2, 5, 35),
          history: [
            `${candidate.name} se unió oficialmente a ${updatedFac.name} (Sem. ${params.week}).`,
            ...updatedFac.history,
          ].slice(0, 8),
        };
        nextRoster = nextRoster.map((w) =>
          w.id === candidate.id
            ? appendCareerMilestone(
                {
                  ...shiftMoraleLocal(w, 6),
                  alignment: updatedFac.alignment === 'Tweener' ? w.alignment : updatedFac.alignment,
                  factionId: updatedFac.id,
                  momentum: clamp(w.momentum + 6, 10, 100),
                },
                {
                  id: `ms_facjoin_${params.week}_${w.id}`,
                  week: params.week,
                  type: 'faccion',
                  title: `Se une a ${updatedFac.name}`,
                  detail: `Refuerzo estratégico del grupo en ${params.promotionName}.`,
                  promotionName: params.promotionName,
                }
              )
            : w
        );
        newsItems.push({
          id: `wn_facjoin_${params.promotionId}_${params.week}_${candidate.id}`,
          week: params.week,
          leagueId: params.promotionId === 'player' ? 'player' : params.promotionId,
          leagueName: params.promotionName,
          country: params.country,
          scope,
          category: 'historia_interna',
          eventKind: 'sorpresa_mundial',
          virality: clamp(66 + Math.round(candidate.popularity / 5), 62, 86),
          wrestlerId: candidate.id,
          wrestlerName: candidate.name,
          headline: `¡Nuevo integrante! ${candidate.name} ficha por ${updatedFac.name}`,
          detail: `${updatedFac.name} amplía su poder en ${params.promotionName} incorporando a ${candidate.name} como nueva pieza clave.`,
        });
      }
    }

    if (updatedFac.memberIds.length >= 2) {
      nextFactions.push(updatedFac);
    }
  }

  const synced = syncRosterFactions(nextRoster, nextFactions, params.promotionId);
  const totalMerchBoostPct = synced.factions.reduce((s, f) => s + Math.round(f.merchBoostPct * 0.45), 0);

  return {
    roster: synced.roster,
    factions: synced.factions,
    newsItems,
    factionMerchBonusPct: clamp(totalMerchBoostPct, 0, 35),
  };
}
