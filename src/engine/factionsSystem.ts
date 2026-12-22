import { clamp, engineRandom } from '../data/wrestlerFactory';
import {
  Faction,
  FactionAlignment,
  FactionStyle,
  WorldNewsItem,
  Wrestler,
} from '../types/game';
import { appendCareerMilestone } from './careerHistory';

export { evaluateFactionMatchImpact, processFactionsWeeklyEvolution } from './factionsEvolution';

const FACTION_NAMES_POOL = [
  'La Orden Dorada',
  'Sindicato del Hierro',
  'Legión Nocturna',
  'Vanguardia Imperial',
  'Pacto de Fuego',
  'Dinastía del Ring',
  'La Guardia Negra',
  'Alianza Suprema',
  'Cártel de Campeones',
  'Frente Rebelde',
  'Casa del Sol Naciente',
  'Escuadrón Cero',
];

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

export function syncRosterFactions(
  roster: Wrestler[],
  factions: Faction[] | undefined,
  promotionId: string
): { roster: Wrestler[]; factions: Faction[] } {
  const byId = new Map(roster.map((w) => [w.id, w]));
  const assignedMemberToFaction = new Map<string, string>();
  const cleanedFactions: Faction[] = [];

  for (const fac of factions ?? []) {
    if (!fac.active) continue;
    const validMembers: string[] = [];
    for (const mId of fac.memberIds) {
      if (byId.has(mId) && !assignedMemberToFaction.has(mId)) {
        validMembers.push(mId);
      }
    }
    if (validMembers.length < 2) {
      continue;
    }
    const leaderId = validMembers.includes(fac.leaderId) ? fac.leaderId : validMembers[0];
    for (const mId of validMembers) {
      assignedMemberToFaction.set(mId, fac.id);
    }

    const avgOvr =
      validMembers.reduce((sum, id) => sum + (byId.get(id)?.ovr ?? 70), 0) /
      validMembers.length;
    const champCount = validMembers.filter(
      (id) => (byId.get(id)?.titlesHeld?.length ?? 0) > 0 || byId.get(id)?.titleHeld
    ).length;

    cleanedFactions.push({
      ...fac,
      promotionId,
      leaderId,
      memberIds: validMembers,
      dominance: clamp(Math.round((avgOvr - 58) * 2.1 + champCount * 14 + validMembers.length * 4), 25, 99),
      merchBoostPct: clamp(Math.round(4 + validMembers.length * 2.5 + fac.heat * 0.08), 5, 28),
    });
  }

  const activeFactionIds = new Set(cleanedFactions.map((f) => f.id));
  const sanitizedFactions = cleanedFactions.map((f) => ({
    ...f,
    rivalFactionId: f.rivalFactionId && activeFactionIds.has(f.rivalFactionId) && f.rivalFactionId !== f.id ? f.rivalFactionId : null,
    alliedFactionId: f.alliedFactionId && activeFactionIds.has(f.alliedFactionId) && f.alliedFactionId !== f.id ? f.alliedFactionId : null,
  }));

  const syncedRoster = roster.map((w) => {
    const fId = assignedMemberToFaction.get(w.id) ?? null;
    if ((w.factionId ?? null) === fId) return w;
    return { ...w, factionId: fId };
  });

  return { roster: syncedRoster, factions: sanitizedFactions };
}

export function seedInitialFactionsForPromotion(
  promotionId: string,
  promotionName: string,
  roster: Wrestler[],
  week = 1,
  maxFactions = 2
): { roster: Wrestler[]; factions: Faction[] } {
  if (roster.length < 7) return { roster, factions: [] };

  const usedIds = new Set<string>();
  const created: Faction[] = [];
  const heels = roster.filter((w) => w.alignment === 'Heel').sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70));
  const faces = roster.filter((w) => w.alignment === 'Face').sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70));

  const tryBuild = (
    pool: Wrestler[],
    alignment: FactionAlignment,
    style: FactionStyle,
    name: string,
    suffix: string
  ) => {
    const picks = pool.filter((w) => !usedIds.has(w.id)).slice(0, 3);
    if (picks.length < 3) return;
    picks.forEach((p) => usedIds.add(p.id));
    created.push({
      id: `fac_${promotionId}_${suffix}_${week}`,
      name,
      promotionId,
      leaderId: picks[0].id,
      memberIds: picks.map((p) => p.id),
      alignment,
      style,
      cohesion: 76,
      dominance: 68,
      tension: 18,
      heat: 62,
      merchBoostPct: 14,
      formedWeek: week,
      active: true,
      history: [`Fundación oficial en ${promotionName} liderada por ${picks[0].name} (Sem. ${week}).`],
    });
  };

  let hash = 0;
  for (let i = 0; i < promotionId.length; i++) hash = (hash * 31 + promotionId.charCodeAt(i)) >>> 0;

  tryBuild(
    heels,
    'Heel',
    'Imperio Corporativo',
    FACTION_NAMES_POOL[hash % FACTION_NAMES_POOL.length],
    'a'
  );
  if (maxFactions >= 2 && roster.length >= 12) {
    tryBuild(
      faces,
      'Face',
      'Hermandad Aérea',
      FACTION_NAMES_POOL[(hash + 5) % FACTION_NAMES_POOL.length],
      'b'
    );
  }
  if (maxFactions >= 3 && roster.length >= 20) {
    const remaining = roster
      .filter((w) => !usedIds.has(w.id))
      .sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70));
    const hasMixed =
      remaining.some((w) => w.alignment === 'Face') &&
      remaining.some((w) => w.alignment === 'Heel');
    const thirdAlign: FactionAlignment = hasMixed
      ? 'Tweener'
      : remaining[0]?.alignment ?? 'Heel';
    const thirdPool =
      thirdAlign === 'Tweener'
        ? remaining
        : remaining.filter((w) => w.alignment === thirdAlign);
    tryBuild(
      thirdPool.length >= 3 ? thirdPool : remaining,
      thirdAlign,
      thirdAlign === 'Face' ? 'Élite Técnica' : 'Caos Callejero',
      FACTION_NAMES_POOL[(hash + 9) % FACTION_NAMES_POOL.length],
      'c'
    );
  }

  if (created.length >= 2) {
    created[0].rivalFactionId = created[1].id;
    created[1].rivalFactionId = created[0].id;
  }
  if (created.length === 3) {
    // Wire 3rd faction as opportunistic rival to the 2nd or ally of 1st if matching alignment
    if (created[2].alignment === created[0].alignment) {
      created[2].alliedFactionId = created[0].id;
      created[0].alliedFactionId = created[2].id;
      created[2].rivalFactionId = created[1].id;
    } else {
      created[2].rivalFactionId = created[0].id;
    }
  }

  return syncRosterFactions(roster, created, promotionId);
}

export function createFaction(params: {
  roster: Wrestler[];
  factions: Faction[];
  promotionId: string;
  promotionName: string;
  name: string;
  leaderId: string;
  memberIds: string[];
  alignment: FactionAlignment;
  style: FactionStyle;
  week: number;
}): { ok: boolean; message: string; roster: Wrestler[]; factions: Faction[] } {
  const cleanName = params.name.trim();
  if (cleanName.length < 3) {
    return { ok: false, message: 'El nombre de la facción debe tener al menos 3 caracteres.', roster: params.roster, factions: params.factions };
  }
  const uniqueMembers = Array.from(new Set([params.leaderId, ...params.memberIds])).filter((id) =>
    params.roster.some((w) => w.id === id)
  );
  if (uniqueMembers.length < 2 || uniqueMembers.length > 5) {
    return { ok: false, message: 'Una facción requiere entre 2 y 5 miembros de tu elenco.', roster: params.roster, factions: params.factions };
  }
  const alreadyAssigned = uniqueMembers.find((id) =>
    params.factions.some((f) => f.active && f.memberIds.includes(id))
  );
  if (alreadyAssigned) {
    const wName = params.roster.find((w) => w.id === alreadyAssigned)?.name ?? 'Uno de los elegidos';
    return { ok: false, message: `${wName} ya pertenece a otra facción activa.`, roster: params.roster, factions: params.factions };
  }

  const leader = params.roster.find((w) => w.id === params.leaderId) ?? params.roster[0];
  const newFaction: Faction = {
    id: `fac_${params.promotionId}_${params.week}_${Math.floor(Math.random() * 9999)}`,
    name: cleanName,
    promotionId: params.promotionId,
    leaderId: leader.id,
    memberIds: uniqueMembers,
    alignment: params.alignment,
    style: params.style,
    cohesion: 78,
    dominance: 60,
    tension: 15,
    heat: 58,
    merchBoostPct: 12,
    formedWeek: params.week,
    active: true,
    history: [`Facción creada en Sem. ${params.week} bajo el liderazgo de ${leader.name}.`],
  };

  let nextRoster = params.roster.map((w) => {
    if (!uniqueMembers.includes(w.id)) return w;
    return appendCareerMilestone(shiftMoraleLocal(w, 6), {
      id: `ms_fac_${params.week}_${w.id}_${newFaction.id}`,
      week: params.week,
      type: 'faccion',
      title: `Se une a ${cleanName}`,
      detail: `Integrante fundador${w.id === leader.id ? ' y líder' : ''} de la facción ${cleanName}.`,
      promotionName: params.promotionName,
    });
  });

  const synced = syncRosterFactions(nextRoster, [newFaction, ...params.factions], params.promotionId);
  return {
    ok: true,
    message: `Facción "${cleanName}" oficializada con ${uniqueMembers.length} miembros (+6 Moral).`,
    roster: synced.roster,
    factions: synced.factions,
  };
}

export function addFactionMember(params: {
  roster: Wrestler[];
  factions: Faction[];
  promotionId: string;
  promotionName: string;
  factionId: string;
  wrestlerId: string;
  week: number;
}): { ok: boolean; message: string; roster: Wrestler[]; factions: Faction[] } {
  const fac = params.factions.find((f) => f.id === params.factionId && f.active);
  const target = params.roster.find((w) => w.id === params.wrestlerId);
  if (!fac || !target) {
    return { ok: false, message: 'Facción o luchador no válido.', roster: params.roster, factions: params.factions };
  }
  if (fac.memberIds.length >= 5) {
    return { ok: false, message: 'El límite es de 5 miembros por facción.', roster: params.roster, factions: params.factions };
  }
  if (target.factionId) {
    return { ok: false, message: `${target.name} ya forma parte de otra facción.`, roster: params.roster, factions: params.factions };
  }

  const nextFactions = params.factions.map((f) =>
    f.id === fac.id
      ? {
          ...f,
          memberIds: [...f.memberIds, target.id],
          cohesion: clamp(f.cohesion - 4, 20, 100),
          heat: clamp(f.heat + 6, 10, 100),
          history: [`${target.name} se incorporó en la Sem. ${params.week}.`, ...f.history].slice(0, 8),
        }
      : f
  );
  const nextRoster = params.roster.map((w) =>
    w.id === target.id
      ? appendCareerMilestone(shiftMoraleLocal(w, 5), {
          week: params.week,
          type: 'faccion',
          title: `Ingresa a ${fac.name}`,
          detail: `Nuevo miembro de ${fac.name}.`,
          promotionName: params.promotionName,
        })
      : w
  );
  const synced = syncRosterFactions(nextRoster, nextFactions, params.promotionId);
  return {
    ok: true,
    message: `${target.name} se unió a "${fac.name}".`,
    roster: synced.roster,
    factions: synced.factions,
  };
}

export function removeFactionMember(params: {
  roster: Wrestler[];
  factions: Faction[];
  promotionId: string;
  factionId: string;
  wrestlerId: string;
  week: number;
}): { ok: boolean; message: string; roster: Wrestler[]; factions: Faction[] } {
  const fac = params.factions.find((f) => f.id === params.factionId && f.active);
  const target = params.roster.find((w) => w.id === params.wrestlerId);
  if (!fac || !target) {
    return { ok: false, message: 'Facción o miembro no encontrado.', roster: params.roster, factions: params.factions };
  }
  const remaining = fac.memberIds.filter((id) => id !== target.id);
  const nextFactions = params.factions
    .map((f) =>
      f.id === fac.id
        ? {
            ...f,
            memberIds: remaining,
            active: remaining.length >= 2,
            leaderId: f.leaderId === target.id ? remaining[0] ?? '' : f.leaderId,
            tension: clamp(f.tension + 10, 0, 100),
            history: [`${target.name} salió del grupo (Sem. ${params.week}).`, ...f.history].slice(0, 8),
          }
        : f
    )
    .filter((f) => f.active);

  const synced = syncRosterFactions(
    params.roster.map((w) => (w.id === target.id ? shiftMoraleLocal(w, -4) : w)),
    nextFactions,
    params.promotionId
  );
  return {
    ok: true,
    message:
      remaining.length < 2
        ? `${target.name} salió y "${fac.name}" quedó disuelta por falta de miembros.`
        : `${target.name} abandonó "${fac.name}".`,
    roster: synced.roster,
    factions: synced.factions,
  };
}

export function setFactionLeader(params: {
  factions: Faction[];
  factionId: string;
  newLeaderId: string;
  roster: Wrestler[];
  week: number;
}): Faction[] {
  const leaderName = params.roster.find((w) => w.id === params.newLeaderId)?.name ?? 'Nuevo líder';
  return params.factions.map((f) =>
    f.id === params.factionId && f.memberIds.includes(params.newLeaderId)
      ? {
          ...f,
          leaderId: params.newLeaderId,
          tension: clamp(f.tension + 8, 0, 100),
          history: [`Relevo de mando: ${leaderName} asume el liderazgo (Sem. ${params.week}).`, ...f.history].slice(0, 8),
        }
      : f
  );
}

export function dissolveFaction(params: {
  roster: Wrestler[];
  factions: Faction[];
  promotionId: string;
  factionId: string;
}): { roster: Wrestler[]; factions: Faction[] } {
  const remaining = params.factions.filter((f) => f.id !== params.factionId);
  return syncRosterFactions(params.roster, remaining, params.promotionId);
}

export function setFactionRelation(params: {
  factions: Faction[];
  factionId: string;
  targetFactionId: string | null;
  relation: 'rival' | 'aliada';
}): Faction[] {
  return params.factions.map((f) => {
    if (f.id === params.factionId) {
      return params.relation === 'rival'
        ? {
            ...f,
            rivalFactionId: params.targetFactionId,
            alliedFactionId: f.alliedFactionId === params.targetFactionId ? null : f.alliedFactionId,
          }
        : {
            ...f,
            alliedFactionId: params.targetFactionId,
            rivalFactionId: f.rivalFactionId === params.targetFactionId ? null : f.rivalFactionId,
          };
    }
    if (params.targetFactionId && f.id === params.targetFactionId) {
      return params.relation === 'rival'
        ? {
            ...f,
            rivalFactionId: params.factionId,
            alliedFactionId: f.alliedFactionId === params.factionId ? null : f.alliedFactionId,
          }
        : {
            ...f,
            alliedFactionId: params.factionId,
            rivalFactionId: f.rivalFactionId === params.factionId ? null : f.rivalFactionId,
          };
    }
    return f;
  });
}
