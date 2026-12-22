import { createSeededRandom } from '../data/wrestlerFactory';
import { appendCareerMilestone } from './careerHistory';
import { SPECIAL_EVENT_CAPS } from './specialEvents';
import type {
  CareerState,
  RoyalRumbleElimination,
  RoyalRumbleStats,
  TagTournamentEntry,
  TitleShotOpportunity,
  TournamentFormat,
  TournamentMatch,
  TournamentStanding,
  TournamentState,
  WorldNewsItem,
  Wrestler,
} from '../types/game';

export const TOURNAMENT_CAPS = {
  maxActiveTournaments: 2,
  maxStoredTournaments: 10,
  maxPrestigeReward: 2,
  maxCashReward: 28000,
  maxFansReward: 2400,
  championMomentumBoost: 6,
  maxWorldNews: 70,
  kotrPrestigeReward: 3,
  kotrCashReward: 42000,
  kotrFansReward: 3800,
  rumblePrestigeReward: 4,
  rumbleCashReward: 55000,
  rumbleFansReward: 5200,
  tagPrestigeReward: 2,
  tagCashReward: 32000,
  tagFansReward: 2800,
} as const;

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function buildKnockoutMatches(
  prefix: string,
  participants: { id: string; name: string }[]
): TournamentMatch[] {
  const size = participants.length;
  const matches: TournamentMatch[] = [];
  const totalRounds = Math.round(Math.log2(size));

  const r1Count = size / 2;
  for (let i = 0; i < r1Count; i++) {
    const a = participants[i * 2];
    const b = participants[i * 2 + 1];
    matches.push({
      id: `${prefix}_r1_m${i}`,
      round: 1,
      slotInRound: i,
      aId: a.id,
      bId: b.id,
      aName: a.name,
      bName: b.name,
      completed: false,
    });
  }

  let roundCount = r1Count / 2;
  for (let round = 2; round <= totalRounds; round++) {
    for (let i = 0; i < roundCount; i++) {
      matches.push({
        id: `${prefix}_r${round}_m${i}`,
        round,
        slotInRound: i,
        aId: null,
        bId: null,
        aName: 'Por definir',
        bName: 'Por definir',
        completed: false,
      });
    }
    roundCount = Math.max(1, roundCount / 2);
  }
  return matches;
}

function buildRoundRobinMatchesAndStandings(
  prefix: string,
  participants: { id: string; name: string }[]
): { matches: TournamentMatch[]; standings: TournamentStanding[] } {
  const standings: TournamentStanding[] = participants.map((p) => ({
    wrestlerId: p.id,
    wrestlerName: p.name,
    played: 0,
    wins: 0,
    losses: 0,
    points: 0,
  }));

  const matches: TournamentMatch[] = [];
  let idx = 0;
  for (let i = 0; i < participants.length; i++) {
    for (let j = i + 1; j < participants.length; j++) {
      matches.push({
        id: `${prefix}_rr_${idx}`,
        round: Math.floor(idx / 2) + 1,
        slotInRound: idx % 2,
        aId: participants[i].id,
        bId: participants[j].id,
        aName: participants[i].name,
        bName: participants[j].name,
        completed: false,
      });
      idx++;
    }
  }
  return { matches, standings };
}

function sortStandings(standings: TournamentStanding[]): TournamentStanding[] {
  return [...standings].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return a.wrestlerName.localeCompare(b.wrestlerName);
  });
}

function buildTagEntries(
  state: CareerState,
  targetSize: 4 | 8,
  rng: () => number
): TagTournamentEntry[] {
  const eligibleRoster = state.roster.filter((w) => !w.retired && w.injuredWeeks === 0);
  const byId = new Map(eligibleRoster.map((w) => [w.id, w]));
  const usedIds = new Set<string>();
  const entries: TagTournamentEntry[] = [];

  for (const team of state.tagTeams ?? []) {
    if (!team.active || entries.length >= targetSize) continue;
    const mA = byId.get(team.memberIds[0]);
    const mB = byId.get(team.memberIds[1]);
    if (mA && mB && !usedIds.has(mA.id) && !usedIds.has(mB.id)) {
      usedIds.add(mA.id);
      usedIds.add(mB.id);
      entries.push({
        teamId: team.id,
        teamName: team.name,
        memberIds: [mA.id, mB.id],
        memberNames: [mA.name, mB.name],
        isAutoPaired: false,
      });
    }
  }

  // Auto-pair remaining healthy wrestlers if more teams are needed
  const remaining = eligibleRoster.filter((w) => !usedIds.has(w.id));
  for (let i = remaining.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
  }
  while (entries.length < targetSize && remaining.length >= 2) {
    const a = remaining.shift()!;
    const b = remaining.shift()!;
    usedIds.add(a.id);
    usedIds.add(b.id);
    entries.push({
      teamId: `auto_${a.id}_${b.id}`,
      teamName: `${a.name.split(' ')[0]} & ${b.name.split(' ')[0]}`,
      memberIds: [a.id, b.id],
      memberNames: [a.name, b.name],
      isAutoPaired: true,
    });
  }

  return entries;
}

function defaultTournamentName(state: CareerState, format: TournamentFormat, size: number): string {
  switch (format) {
    case 'king_of_the_ring':
      return `Monarca del Ring ${state.brand.shortCode} S${state.week}`;
    case 'royal_rumble':
      return `Batalla Suprema (${size}) · S${state.week}`;
    case 'tag_team':
      return `Copa de Parejas ${state.brand.shortCode} S${state.week}`;
    case 'round_robin':
      return `Liga ${state.brand.shortCode} S${state.week}`;
    default:
      return `Copa ${state.brand.shortCode} S${state.week}`;
  }
}

export function createTournament(
  state: CareerState,
  params: {
    name?: string;
    format: TournamentFormat;
    size: 4 | 8 | 12 | 20;
    participantIds?: string[];
  },
  rng?: () => number
): { ok: boolean; nextState: CareerState; tournament?: TournamentState; message: string } {
  const existing = state.tournaments ?? [];
  const activeCount = existing.filter((t) => t.status === 'activo').length;
  if (activeCount >= TOURNAMENT_CAPS.maxActiveTournaments) {
    return {
      ok: false,
      nextState: state,
      message: `Máximo ${TOURNAMENT_CAPS.maxActiveTournaments} torneos/eventos activos a la vez.`,
    };
  }

  const localRng = rng ?? createSeededRandom((state.week * 9973 + state.fans + existing.length * 131) >>> 0);
  const eligible = state.roster.filter((w) => !w.retired && w.injuredWeeks === 0);

  let effectiveSize: 4 | 8 | 12 | 20 = params.size;
  if (params.format === 'round_robin') effectiveSize = 4;
  else if (params.format === 'king_of_the_ring') effectiveSize = 8;
  else if (params.format === 'royal_rumble') effectiveSize = params.size === 20 ? 20 : 12;
  else if (params.format === 'tag_team') effectiveSize = params.size === 8 ? 8 : 4;
  else effectiveSize = params.size === 8 ? 8 : 4;

  const id = `trn_${params.format}_w${state.week}_${existing.length + 1}_${Math.floor(localRng() * 900 + 100)}`;
  const cleanName = params.name?.trim() || defaultTournamentName(state, params.format, effectiveSize);

  // TAG TEAM TOURNAMENT
  if (params.format === 'tag_team') {
    const teamSize = effectiveSize as 4 | 8;
    const tagEntries = buildTagEntries(state, teamSize, localRng);
    if (tagEntries.length < teamSize) {
      return {
        ok: false,
        nextState: state,
        message: `Necesitas al menos ${teamSize * 2} luchadores sanos para formar ${teamSize} parejas.`,
      };
    }
    const matches = buildKnockoutMatches(
      id,
      tagEntries.map((te) => ({ id: te.teamId, name: te.teamName }))
    );
    const tournament: TournamentState = {
      id,
      name: cleanName,
      format: 'tag_team',
      size: teamSize,
      createdWeek: state.week,
      status: 'activo',
      participantIds: tagEntries.flatMap((te) => te.memberIds),
      tagEntries,
      matches,
      prestigeReward: TOURNAMENT_CAPS.tagPrestigeReward,
      cashReward: teamSize === 8 ? TOURNAMENT_CAPS.tagCashReward : 22000,
      fansReward: teamSize === 8 ? TOURNAMENT_CAPS.tagFansReward : 2000,
    };
    return {
      ok: true,
      nextState: {
        ...state,
        tournaments: [tournament, ...existing].slice(0, TOURNAMENT_CAPS.maxStoredTournaments),
      },
      tournament,
      message: `Torneo de Parejas "${cleanName}" creado (${teamSize} equipos).`,
    };
  }

  // ROYAL RUMBLE (allows legends/free-agents surprise entrants if roster < size)
  if (params.format === 'royal_rumble') {
    if (eligible.length < 6) {
      return {
        ok: false,
        nextState: state,
        message: 'Necesitas al menos 6 luchadores sanos para celebrar una Batalla Suprema.',
      };
    }
    const pool = [...eligible].sort((a, b) => (b.ovr ?? b.skill) - (a.ovr ?? a.skill));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(localRng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const selectedIds = pool.slice(0, effectiveSize).map((w) => w.id);
    const tournament: TournamentState = {
      id,
      name: cleanName,
      format: 'royal_rumble',
      size: effectiveSize,
      createdWeek: state.week,
      status: 'activo',
      participantIds: selectedIds,
      matches: [],
      prestigeReward: effectiveSize === 20 ? TOURNAMENT_CAPS.rumblePrestigeReward : 3,
      cashReward: effectiveSize === 20 ? TOURNAMENT_CAPS.rumbleCashReward : 38000,
      fansReward: effectiveSize === 20 ? TOURNAMENT_CAPS.rumbleFansReward : 3400,
    };
    return {
      ok: true,
      nextState: {
        ...state,
        tournaments: [tournament, ...existing].slice(0, TOURNAMENT_CAPS.maxStoredTournaments),
      },
      tournament,
      message: `"${cleanName}" listo para disputarse (${effectiveSize} entradas).`,
    };
  }

  // SINGLES (Eliminatoria, Round-Robin, King of the Ring)
  if (eligible.length < effectiveSize) {
    return {
      ok: false,
      nextState: state,
      message: `Necesitas al menos ${effectiveSize} luchadores sanos disponibles.`,
    };
  }

  let selected: { id: string; name: string }[] = [];
  if (params.participantIds && params.participantIds.length > 0) {
    const uniqueIds = [...new Set(params.participantIds)];
    for (const pid of uniqueIds) {
      const found = eligible.find((w) => w.id === pid);
      if (found) selected.push({ id: found.id, name: found.name });
    }
    if (selected.length !== effectiveSize) {
      return {
        ok: false,
        nextState: state,
        message: `Debes elegir exactamente ${effectiveSize} luchadores distintos y disponibles.`,
      };
    }
  } else {
    const ranked = [...eligible].sort((a, b) => (b.ovr ?? b.skill) - (a.ovr ?? a.skill));
    const pool = ranked.slice(0, Math.min(ranked.length, effectiveSize + 6));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(localRng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    selected = pool.slice(0, effectiveSize).map((w) => ({ id: w.id, name: w.name }));
  }

  const isRR = params.format === 'round_robin';
  const isKotr = params.format === 'king_of_the_ring';
  const rrData = isRR ? buildRoundRobinMatchesAndStandings(id, selected) : undefined;
  const matches = rrData ? rrData.matches : buildKnockoutMatches(id, selected);

  const tournament: TournamentState = {
    id,
    name: cleanName,
    format: params.format,
    size: effectiveSize,
    createdWeek: state.week,
    status: 'activo',
    participantIds: selected.map((s) => s.id),
    matches,
    standings: rrData?.standings,
    prestigeReward: isKotr
      ? TOURNAMENT_CAPS.kotrPrestigeReward
      : clamp(effectiveSize === 8 ? 2 : 1, 1, TOURNAMENT_CAPS.maxPrestigeReward),
    cashReward: isKotr
      ? TOURNAMENT_CAPS.kotrCashReward
      : clamp(
          isRR ? 22000 : effectiveSize === 8 ? 28000 : 16000,
          0,
          TOURNAMENT_CAPS.maxCashReward
        ),
    fansReward: isKotr
      ? TOURNAMENT_CAPS.kotrFansReward
      : clamp(
          isRR ? 2000 : effectiveSize === 8 ? 2400 : 1400,
          0,
          TOURNAMENT_CAPS.maxFansReward
        ),
  };

  return {
    ok: true,
    nextState: {
      ...state,
      tournaments: [tournament, ...existing].slice(0, TOURNAMENT_CAPS.maxStoredTournaments),
    },
    tournament,
    message: isKotr
      ? `Torneo Monarca del Ring "${cleanName}" creado (8 luchadores · corona + oportunidad titular).`
      : `Torneo "${cleanName}" creado (${effectiveSize} participantes).`,
  };
}

function getParticipantPower(
  state: CareerState,
  trn: TournamentState,
  participantId: string
): { skill: number; popularity: number } {
  if (trn.format === 'tag_team') {
    const entry = trn.tagEntries?.find((te) => te.teamId === participantId);
    if (entry) {
      const mA = state.roster.find((w) => w.id === entry.memberIds[0]);
      const mB = state.roster.find((w) => w.id === entry.memberIds[1]);
      const teamObj = (state.tagTeams ?? []).find((t) => t.id === entry.teamId);
      const chemBonus = teamObj ? (teamObj.chemistry - 50) * 0.25 : 0;
      return {
        skill: ((mA?.skill ?? 70) + (mB?.skill ?? 70)) / 2 + chemBonus,
        popularity: ((mA?.popularity ?? 60) + (mB?.popularity ?? 60)) / 2,
      };
    }
  }
  const w = state.roster.find((r) => r.id === participantId);
  return { skill: w?.skill ?? 70, popularity: w?.popularity ?? 60 };
}

function buildTitleShot(params: {
  state: CareerState;
  sourceType: TitleShotOpportunity['sourceType'];
  sourceName: string;
  division: 'Individual' | 'Parejas';
  wrestlerId: string;
  wrestlerName: string;
  partnerId?: string;
  partnerName?: string;
}): TitleShotOpportunity {
  const targetBelt =
    params.state.championships.find((c) =>
      params.division === 'Parejas' ? c.division === 'Parejas' : c.division !== 'Parejas'
    ) ?? params.state.championships[0];
  return {
    id: `tshot_${params.sourceType}_w${params.state.week}_${params.wrestlerId}`,
    sourceType: params.sourceType,
    sourceName: params.sourceName,
    wonWeek: params.state.week,
    division: params.division,
    wrestlerId: params.wrestlerId,
    wrestlerName: params.wrestlerName,
    partnerId: params.partnerId,
    partnerName: params.partnerName,
    targetChampionshipId: targetBelt?.id,
    targetChampionshipName: targetBelt?.name,
    status: 'disponible',
    expiresWeek: params.state.week + SPECIAL_EVENT_CAPS.titleShotExpiryWeeks,
  };
}

export function resolveTournamentMatch(
  state: CareerState,
  tournamentId: string,
  matchId: string,
  explicitWinnerId?: string,
  rng?: () => number
): { ok: boolean; nextState: CareerState; message: string } {
  const list = state.tournaments ?? [];
  const trn = list.find((t) => t.id === tournamentId);
  if (!trn) return { ok: false, nextState: state, message: 'Torneo no encontrado.' };
  if (trn.status !== 'activo') return { ok: false, nextState: state, message: 'Este torneo ya ha finalizado.' };
  if (trn.format === 'royal_rumble') {
    return { ok: false, nextState: state, message: 'Usa la simulación de Batalla Suprema para este evento.' };
  }

  const match = trn.matches.find((m) => m.id === matchId);
  if (!match) return { ok: false, nextState: state, message: 'Combate no encontrado.' };
  if (match.completed) return { ok: false, nextState: state, message: 'Este combate ya se resolvió.' };
  if (!match.aId || !match.bId) return { ok: false, nextState: state, message: 'Aún faltan participantes por definirse.' };

  let winnerId = explicitWinnerId;
  if (winnerId && winnerId !== match.aId && winnerId !== match.bId) {
    return { ok: false, nextState: state, message: 'El ganador elegido no participa en este combate.' };
  }

  const pA = getParticipantPower(state, trn, match.aId);
  const pB = getParticipantPower(state, trn, match.bId);
  const localRng = rng ?? createSeededRandom((state.week * 4099 + match.round * 97 + match.slotInRound * 31) >>> 0);

  if (!winnerId) {
    const scoreA = pA.skill * 0.6 + pA.popularity * 0.4 + localRng() * 22;
    const scoreB = pB.skill * 0.6 + pB.popularity * 0.4 + localRng() * 22;
    winnerId = scoreA >= scoreB ? match.aId : match.bId;
  }
  const winnerName = winnerId === match.aId ? match.aName : match.bName;
  const avgSkill = (pA.skill + pB.skill) / 2;
  const rating = Number(clamp(2.4 + (avgSkill - 60) * 0.045 + localRng() * 0.65, 2.5, 4.9).toFixed(2));

  const nextMatches = trn.matches.map((m) =>
    m.id === matchId ? { ...m, winnerId, winnerName, rating, completed: true } : { ...m }
  );

  let nextStandings = trn.standings ? trn.standings.map((s) => ({ ...s })) : undefined;
  let championId: string | undefined;
  let championName: string | undefined;
  let championPartnerId: string | undefined;
  let championPartnerName: string | undefined;
  let nextStatus: TournamentState['status'] = trn.status;

  if (trn.format === 'eliminatoria' || trn.format === 'king_of_the_ring' || trn.format === 'tag_team') {
    const nextRoundMatch = nextMatches.find(
      (m) => m.round === match.round + 1 && m.slotInRound === Math.floor(match.slotInRound / 2)
    );
    if (nextRoundMatch) {
      if (match.slotInRound % 2 === 0) {
        nextRoundMatch.aId = winnerId;
        nextRoundMatch.aName = winnerName;
      } else {
        nextRoundMatch.bId = winnerId;
        nextRoundMatch.bName = winnerName;
      }
    } else {
      championId = winnerId;
      championName = winnerName;
      nextStatus = 'completado';
    }
  } else {
    const loserId = winnerId === match.aId ? match.bId : match.aId;
    nextStandings = sortStandings(
      (nextStandings ?? []).map((s) => {
        if (s.wrestlerId === winnerId) {
          return { ...s, played: s.played + 1, wins: s.wins + 1, points: s.points + 3 };
        }
        if (s.wrestlerId === loserId) {
          return { ...s, played: s.played + 1, losses: s.losses + 1 };
        }
        return s;
      })
    );
    if (nextMatches.every((m) => m.completed) && nextStandings[0]) {
      championId = nextStandings[0].wrestlerId;
      championName = nextStandings[0].wrestlerName;
      nextStatus = 'completado';
    }
  }

  let nextBudget = state.budget;
  let nextFans = state.fans;
  let nextPrestige = state.prestige;
  let nextRoster = state.roster;
  let nextTagTeams = state.tagTeams;
  let nextWorldNews = state.worldNews ?? [];
  let nextTitleShots = state.pendingTitleShots ?? [];
  let titleShotAwardedId: string | undefined;
  const consequencesSummary: string[] = [];

  if (nextStatus === 'completado' && championId && championName) {
    const cashCap =
      trn.format === 'king_of_the_ring'
        ? TOURNAMENT_CAPS.kotrCashReward
        : trn.format === 'tag_team'
        ? TOURNAMENT_CAPS.tagCashReward
        : TOURNAMENT_CAPS.maxCashReward;
    const fansCap =
      trn.format === 'king_of_the_ring'
        ? TOURNAMENT_CAPS.kotrFansReward
        : trn.format === 'tag_team'
        ? TOURNAMENT_CAPS.tagFansReward
        : TOURNAMENT_CAPS.maxFansReward;
    const prestigeCap =
      trn.format === 'king_of_the_ring'
        ? TOURNAMENT_CAPS.kotrPrestigeReward
        : trn.format === 'tag_team'
        ? TOURNAMENT_CAPS.tagPrestigeReward
        : TOURNAMENT_CAPS.maxPrestigeReward;

    const awardedCash = clamp(trn.cashReward, 0, cashCap);
    const awardedFans = clamp(trn.fansReward, 0, fansCap);
    const awardedPrestige = clamp(trn.prestigeReward, 0, prestigeCap);

    nextBudget += awardedCash;
    nextFans += awardedFans;
    nextPrestige = clamp(state.prestige + awardedPrestige, 1, 100);
    consequencesSummary.push(
      `+$${awardedCash.toLocaleString('es-ES')}`,
      `+${awardedFans.toLocaleString('es-ES')} fans`,
      `+${awardedPrestige} prestigio`
    );

    if (trn.format === 'tag_team') {
      const winEntry = trn.tagEntries?.find((te) => te.teamId === championId);
      if (winEntry) {
        championId = winEntry.memberIds[0];
        championPartnerId = winEntry.memberIds[1];
        championName = `${winEntry.teamName}`;
        championPartnerName = winEntry.memberNames[1];
        nextRoster = state.roster.map((w) => {
          if (w.id === winEntry.memberIds[0] || w.id === winEntry.memberIds[1]) {
            const updated: Wrestler = {
              ...w,
              momentum: clamp(w.momentum + 8, 0, 100),
              popularity: clamp(w.popularity + 2, 10, 99),
              stamina: clamp(w.stamina - 6, 15, 100),
            };
            return appendCareerMilestone(updated, {
              week: state.week,
              type: 'premio',
              title: `Campeón de "${trn.name}"`,
              detail: `Ganó el torneo de parejas junto a ${w.id === winEntry.memberIds[0] ? winEntry.memberNames[1] : winEntry.memberNames[0]}.`,
              promotionName: state.brand.name,
            });
          }
          return w;
        });
        nextTagTeams = state.tagTeams.map((t) =>
          t.id === winEntry.teamId
            ? {
                ...t,
                chemistry: clamp(t.chemistry + 12, 0, 100),
                prestige: clamp((t.prestige ?? 50) + 10, 0, 100),
                wins: (t.wins ?? 0) + 2,
                titleHistory: [`${trn.name} (Sem. ${state.week})`, ...(t.titleHistory ?? [])],
              }
            : t
        );
        const shot = buildTitleShot({
          state,
          sourceType: 'tag_team',
          sourceName: trn.name,
          division: 'Parejas',
          wrestlerId: winEntry.memberIds[0],
          wrestlerName: winEntry.memberNames[0],
          partnerId: winEntry.memberIds[1],
          partnerName: winEntry.memberNames[1],
        });
        titleShotAwardedId = shot.id;
        nextTitleShots = [shot, ...nextTitleShots].slice(0, SPECIAL_EVENT_CAPS.maxPendingTitleShots);
        consequencesSummary.push(`+12 química de pareja`, `Oportunidad titular de Parejas garantizada`);
      }
    } else if (trn.format === 'king_of_the_ring') {
      nextRoster = state.roster.map((w) => {
        if (w.id !== championId) return w;
        const crowned: Wrestler = {
          ...w,
          momentum: clamp(w.momentum + 14, 0, 100),
          popularity: clamp(w.popularity + 5, 10, 99),
          morale: clamp(w.morale + 10, 10, 100),
          scoutingTag: 'Monarca del Ring',
        };
        return appendCareerMilestone(crowned, {
          week: state.week,
          type: 'premio',
          title: `Monarca del Ring · "${trn.name}"`,
          detail: 'Conquistó la corona del torneo eliminatorio de 8 y ganó una oportunidad titular.',
          promotionName: state.brand.name,
        });
      });
      const shot = buildTitleShot({
        state,
        sourceType: 'king_of_the_ring',
        sourceName: trn.name,
        division: 'Individual',
        wrestlerId: championId,
        wrestlerName: championName,
      });
      titleShotAwardedId = shot.id;
      nextTitleShots = [shot, ...nextTitleShots].slice(0, SPECIAL_EVENT_CAPS.maxPendingTitleShots);
      consequencesSummary.push(`+14 momentum, +5 popularidad`, `Corona "Monarca del Ring"`, `Oportunidad titular garantizada`);
    } else {
      nextRoster = state.roster.map((w) =>
        w.id === championId
          ? { ...w, momentum: clamp(w.momentum + TOURNAMENT_CAPS.championMomentumBoost, 0, 100) }
          : w
      );
      consequencesSummary.push(`+${TOURNAMENT_CAPS.championMomentumBoost} momentum al campeón`);
    }

    const newsItem: WorldNewsItem = {
      id: `wn_trn_${trn.id}`,
      week: state.week,
      leagueName: state.brand.name,
      country: state.brand.country,
      scope: 'nacional',
      category: 'campeonato',
      headline:
        trn.format === 'king_of_the_ring'
          ? `¡${championName} es coronado Monarca del Ring en "${trn.name}"!`
          : trn.format === 'tag_team'
          ? `${championName} conquista el torneo por parejas "${trn.name}"`
          : `${championName} conquista "${trn.name}"`,
      detail: consequencesSummary.join(' · '),
      wrestlerId: championId,
      wrestlerName: championName,
    };
    nextWorldNews = [newsItem, ...nextWorldNews].slice(0, TOURNAMENT_CAPS.maxWorldNews);
  }

  const updatedTrn: TournamentState = {
    ...trn,
    matches: nextMatches,
    standings: nextStandings,
    status: nextStatus,
    championId: championId ?? trn.championId,
    championName: championName ?? trn.championName,
    championPartnerId: championPartnerId ?? trn.championPartnerId,
    championPartnerName: championPartnerName ?? trn.championPartnerName,
    titleShotAwardedId: titleShotAwardedId ?? trn.titleShotAwardedId,
    consequencesSummary: consequencesSummary.length > 0 ? consequencesSummary : trn.consequencesSummary,
  };

  return {
    ok: true,
    nextState: {
      ...state,
      budget: nextBudget,
      fans: nextFans,
      prestige: nextPrestige,
      roster: nextRoster,
      tagTeams: nextTagTeams,
      worldNews: nextWorldNews,
      pendingTitleShots: nextTitleShots,
      tournaments: list.map((t) => (t.id === tournamentId ? updatedTrn : t)),
    },
    message:
      nextStatus === 'completado' && championName
        ? trn.format === 'king_of_the_ring'
          ? `¡${championName} conquista "${trn.name}" y gana oportunidad titular!`
          : `¡${championName} gana "${trn.name}"!`
        : `${winnerName} avanza (${rating.toFixed(2)}★).`,
  };
}

export function autoResolveTournament(
  state: CareerState,
  tournamentId: string,
  rng?: () => number
): { ok: boolean; nextState: CareerState; message: string } {
  const trn = (state.tournaments ?? []).find((t) => t.id === tournamentId);
  if (!trn) return { ok: false, nextState: state, message: 'Torneo no encontrado.' };
  if (trn.status !== 'activo') return { ok: false, nextState: state, message: 'Este torneo ya ha finalizado.' };
  if (trn.format === 'royal_rumble') {
    return simulateRoyalRumble(state, tournamentId, rng);
  }
  const localRng = rng ?? createSeededRandom((state.week * 8191 + trn.size * 37) >>> 0);
  let current = state;
  let lastMsg = 'Torneo completado.';
  for (let guard = 0; guard < 32; guard++) {
    const activeTrn = (current.tournaments ?? []).find((t) => t.id === tournamentId);
    if (!activeTrn || activeTrn.status === 'completado') break;
    const nextMatch = activeTrn.matches.find((m) => !m.completed && m.aId && m.bId);
    if (!nextMatch) break;
    const res = resolveTournamentMatch(current, tournamentId, nextMatch.id, undefined, localRng);
    if (!res.ok) return res;
    current = res.nextState;
    lastMsg = res.message;
  }
  return { ok: true, nextState: current, message: lastMsg };
}

export function simulateRoyalRumble(
  state: CareerState,
  tournamentId: string,
  rng?: () => number
): { ok: boolean; nextState: CareerState; message: string } {
  const list = state.tournaments ?? [];
  const trn = list.find((t) => t.id === tournamentId);
  if (!trn || trn.format !== 'royal_rumble') {
    return { ok: false, nextState: state, message: 'Evento Batalla Suprema no encontrado.' };
  }
  if (trn.status !== 'activo') {
    return { ok: false, nextState: state, message: 'Esta Batalla Suprema ya fue disputada.' };
  }

  const localRng = rng ?? createSeededRandom((state.week * 12289 + trn.size * 101) >>> 0);
  const rosterById = new Map(state.roster.map((w) => [w.id, w]));

  interface Entrant {
    id: string;
    name: string;
    power: number;
    entryNumber: number;
    isSurprise: boolean;
    isOwn: boolean;
  }

  const entrants: Entrant[] = [];
  const usedIds = new Set<string>();
  for (const pid of trn.participantIds) {
    const w = rosterById.get(pid);
    if (w) {
      usedIds.add(w.id);
      entrants.push({
        id: w.id,
        name: w.name,
        power: (w.ovr ?? w.skill) * 0.55 + w.popularity * 0.35 + w.momentum * 0.1,
        entryNumber: entrants.length + 1,
        isSurprise: false,
        isOwn: true,
      });
    }
  }

  // Surprise legends / free agents if needed to reach trn.size
  const surpriseCandidates = [
    ...state.retiredLegends.slice(0, 6),
    ...state.freeAgents.slice(0, 10),
  ];
  const surpriseNames: string[] = [];
  let sIdx = 0;
  while (entrants.length < trn.size && sIdx < surpriseCandidates.length) {
    const c = surpriseCandidates[sIdx++];
    if (!c || usedIds.has(c.id)) continue;
    usedIds.add(c.id);
    const label = c.retired ? `${c.name} (Sorpresa)` : `${c.name} (Invitado)`;
    surpriseNames.push(label);
    entrants.push({
      id: c.id,
      name: c.name,
      power: (c.ovr ?? c.skill) * 0.5 + c.popularity * 0.35 + 10,
      entryNumber: entrants.length + 1,
      isSurprise: true,
      isOwn: false,
    });
  }

  if (entrants.length < 4) {
    return { ok: false, nextState: state, message: 'No hay suficientes participantes para la Batalla Suprema.' };
  }

  // Shuffle entry order
  for (let i = entrants.length - 1; i > 0; i--) {
    const j = Math.floor(localRng() * (i + 1));
    [entrants[i], entrants[j]] = [entrants[j], entrants[i]];
  }
  entrants.forEach((e, idx) => {
    e.entryNumber = idx + 1;
  });

  // Ring simulation
  const inRing: Entrant[] = entrants.slice(0, 2);
  let nextEntryIdx = 2;
  const eliminations: RoyalRumbleElimination[] = [];
  const elimCounts = new Map<string, { name: string; count: number }>();
  const survivalScores = new Map<string, { name: string; score: number }>();
  for (const e of entrants) {
    elimCounts.set(e.id, { name: e.name, count: 0 });
    survivalScores.set(e.id, { name: e.name, score: 0 });
  }

  let elimOrder = 1;
  let finalFourNames: string[] = [];
  while (inRing.length > 1 || nextEntryIdx < entrants.length) {
    if (nextEntryIdx < entrants.length && (inRing.length < 6 || localRng() < 0.55)) {
      inRing.push(entrants[nextEntryIdx++]);
    }
    if (inRing.length < 2) continue;

    if (finalFourNames.length === 0 && nextEntryIdx >= entrants.length && inRing.length === 4) {
      finalFourNames = inRing.map((e) => e.name);
    }

    for (const r of inRing) {
      const prev = survivalScores.get(r.id)!;
      prev.score += 1;
    }

    // Choose victim (weighted inversely by power)
    const weights = inRing.map((e) => Math.max(8, 125 - e.power) + localRng() * 25);
    const totalW = weights.reduce((s, v) => s + v, 0);
    let pick = localRng() * totalW;
    let victimIdx = 0;
    for (let i = 0; i < weights.length; i++) {
      pick -= weights[i];
      if (pick <= 0) {
        victimIdx = i;
        break;
      }
    }
    const victim = inRing.splice(victimIdx, 1)[0];

    // Prefer own active wrestler slightly less vulnerable to eliminate surprises? Balanced by power
    const elimWeights = inRing.map((e) => Math.max(10, e.power * 0.8) + localRng() * 30);
    const eTotal = elimWeights.reduce((s, v) => s + v, 0);
    let ePick = localRng() * eTotal;
    let elimIdx = 0;
    for (let i = 0; i < elimWeights.length; i++) {
      ePick -= elimWeights[i];
      if (ePick <= 0) {
        elimIdx = i;
        break;
      }
    }
    const eliminator = inRing[elimIdx];
    const cnt = elimCounts.get(eliminator.id)!;
    cnt.count += 1;

    eliminations.push({
      order: elimOrder++,
      entryNumber: victim.entryNumber,
      eliminatedId: victim.id,
      eliminatedName: victim.name,
      eliminatedById: eliminator.id,
      eliminatedByName: eliminator.name,
      isSurprise: victim.isSurprise || undefined,
    });
  }

  let winner = inRing[0];
  // Guarantee if a non-own cameo won, runner-up from roster gets the title shot if winner is not in roster
  const winnerOwn = rosterById.get(winner.id);
  const titleShotRecipient =
    winnerOwn ??
    [...eliminations]
      .reverse()
      .map((el) => rosterById.get(el.eliminatedId))
      .find((w): w is Wrestler => Boolean(w));

  let mostElimId = winner.id;
  let mostElimName = winner.name;
  let mostElimCount = 0;
  for (const [id, info] of elimCounts.entries()) {
    if (info.count > mostElimCount) {
      mostElimCount = info.count;
      mostElimId = id;
      mostElimName = info.name;
    }
  }

  let ironId = winner.id;
  let ironName = winner.name;
  let ironScore = 0;
  for (const [id, info] of survivalScores.entries()) {
    if (info.score > ironScore) {
      ironScore = info.score;
      ironId = id;
      ironName = info.name;
    }
  }

  // Fatigue + small injury risk on own entrants
  let injuryNote: string | undefined;
  let nextRoster = state.roster.map((w) => {
    const entrant = entrants.find((e) => e.id === w.id);
    if (!entrant) return w;
    let updated: Wrestler = {
      ...w,
      stamina: clamp(w.stamina - (w.id === winner.id || w.id === ironId ? 20 : 12), 12, 100),
    };
    if (w.id === winner.id) {
      updated = appendCareerMilestone(
        {
          ...updated,
          momentum: clamp(updated.momentum + 16, 0, 100),
          popularity: clamp(updated.popularity + 6, 10, 99),
          morale: clamp(updated.morale + 10, 10, 100),
        },
        {
          week: state.week,
          type: 'premio',
          title: `Ganador de "${trn.name}"`,
          detail: `Sobrevivió a ${entrants.length} luchadores (entrada #${winner.entryNumber}).`,
          promotionName: state.brand.name,
        }
      );
    } else if (w.id === mostElimId && mostElimCount >= 3) {
      updated = {
        ...updated,
        momentum: clamp(updated.momentum + 8, 0, 100),
        popularity: clamp(updated.popularity + 3, 10, 99),
      };
    } else if (w.id === ironId) {
      updated = {
        ...updated,
        momentum: clamp(updated.momentum + 6, 0, 100),
        popularity: clamp(updated.popularity + 2, 10, 99),
      };
    }
    if (!injuryNote && w.id !== winner.id && localRng() < 0.06) {
      updated = { ...updated, injuredWeeks: 1 };
      injuryNote = `${w.name} terminó con golpe leve (1 sem. de baja)`;
    }
    return updated;
  });

  const awardedCash = clamp(trn.cashReward, 0, TOURNAMENT_CAPS.rumbleCashReward);
  const awardedFans = clamp(trn.fansReward, 0, TOURNAMENT_CAPS.rumbleFansReward);
  const awardedPrestige = clamp(trn.prestigeReward, 0, TOURNAMENT_CAPS.rumblePrestigeReward);

  const consequencesSummary: string[] = [
    `+$${awardedCash.toLocaleString('es-ES')}`,
    `+${awardedFans.toLocaleString('es-ES')} fans`,
    `+${awardedPrestige} prestigio`,
    `Máx. eliminaciones: ${mostElimName} (${mostElimCount})`,
    `Más Resistencia: ${ironName}`,
  ];
  if (injuryNote) consequencesSummary.push(injuryNote);

  let nextTitleShots = state.pendingTitleShots ?? [];
  let titleShotAwardedId: string | undefined;
  if (titleShotRecipient) {
    const shot = buildTitleShot({
      state,
      sourceType: 'royal_rumble',
      sourceName: trn.name,
      division: 'Individual',
      wrestlerId: titleShotRecipient.id,
      wrestlerName: titleShotRecipient.name,
    });
    titleShotAwardedId = shot.id;
    nextTitleShots = [shot, ...nextTitleShots].slice(0, SPECIAL_EVENT_CAPS.maxPendingTitleShots);
    consequencesSummary.push(`Oportunidad titular estelar para ${titleShotRecipient.name}`);
  }

  const exactFinalFour =
    finalFourNames.length === 4
      ? finalFourNames
      : [winner.name, ...eliminations.slice(-3).reverse().map((el) => el.eliminatedName)];

  const rumbleStats: RoyalRumbleStats = {
    totalEntrants: entrants.length,
    finalFour: exactFinalFour,
    ironManId: ironId,
    ironManName: ironName,
    ironManSurvivalOrder: ironScore,
    mostEliminationsId: mostElimId,
    mostEliminationsName: mostElimName,
    mostEliminationsCount: mostElimCount,
    surpriseEntrants: surpriseNames,
    eliminations,
    injuryNote,
  };

  const updatedTrn: TournamentState = {
    ...trn,
    status: 'completado',
    championId: winner.id,
    championName: winner.name,
    rumbleStats,
    titleShotAwardedId,
    consequencesSummary,
  };

  const newsItem: WorldNewsItem = {
    id: `wn_rr_${trn.id}`,
    week: state.week,
    leagueName: state.brand.name,
    country: state.brand.country,
    scope: 'internacional',
    category: 'campeonato',
    headline: `¡${winner.name} conquista "${trn.name}" tras eliminar a la competencia!`,
    detail: `Entrada #${winner.entryNumber} · Más Resistencia: ${ironName} · Más eliminaciones: ${mostElimName} (${mostElimCount}).`,
    wrestlerId: winner.id,
    wrestlerName: winner.name,
  };

  return {
    ok: true,
    nextState: {
      ...state,
      budget: state.budget + awardedCash,
      fans: state.fans + awardedFans,
      prestige: clamp(state.prestige + awardedPrestige, 1, 100),
      roster: nextRoster,
      worldNews: [newsItem, ...(state.worldNews ?? [])].slice(0, TOURNAMENT_CAPS.maxWorldNews),
      pendingTitleShots: nextTitleShots,
      tournaments: list.map((t) => (t.id === tournamentId ? updatedTrn : t)),
    },
    message: `¡${winner.name} gana "${trn.name}"! (Entrada #${winner.entryNumber}, ${mostElimName} lideró eliminaciones con ${mostElimCount}).`,
  };
}

export function abandonTournament(
  state: CareerState,
  tournamentId: string
): { ok: boolean; nextState: CareerState; message: string } {
  const list = state.tournaments ?? [];
  if (!list.some((t) => t.id === tournamentId)) {
    return { ok: false, nextState: state, message: 'Torneo no encontrado.' };
  }
  return {
    ok: true,
    nextState: {
      ...state,
      tournaments: list.filter((t) => t.id !== tournamentId),
    },
    message: 'Torneo cancelado.',
  };
}
