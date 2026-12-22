import { createSeededRandom } from '../data/wrestlerFactory';
import type {
  CareerState,
  TournamentFormat,
  TournamentMatch,
  TournamentStanding,
  TournamentState,
  WorldNewsItem,
} from '../types/game';

export const TOURNAMENT_CAPS = {
  maxActiveTournaments: 2,
  maxStoredTournaments: 8,
  maxPrestigeReward: 2,
  maxCashReward: 28000,
  maxFansReward: 2400,
  championMomentumBoost: 6,
  maxWorldNews: 60,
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

  // Round 1 populated with seeded participants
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

  // Subsequent rounds start empty and fill as winners advance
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

export function createTournament(
  state: CareerState,
  params: {
    name?: string;
    format: TournamentFormat;
    size: 4 | 8;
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
      message: `Máximo ${TOURNAMENT_CAPS.maxActiveTournaments} torneos activos a la vez.`,
    };
  }

  const effectiveSize: 4 | 8 = params.format === 'round_robin' ? 4 : params.size;
  const eligible = state.roster.filter((w) => !w.retired && w.injuredWeeks === 0);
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
    for (const id of uniqueIds) {
      const found = eligible.find((w) => w.id === id);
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
    const localRng = rng ?? createSeededRandom((state.week * 9973 + state.fans + existing.length * 131) >>> 0);
    const ranked = [...eligible].sort((a, b) => (b.ovr ?? b.skill) - (a.ovr ?? a.skill));
    const pool = ranked.slice(0, Math.min(ranked.length, effectiveSize + 6));
    // Deterministic Fisher-Yates shuffle on top pool
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(localRng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    selected = pool.slice(0, effectiveSize).map((w) => ({ id: w.id, name: w.name }));
  }

  const id = `trn_w${state.week}_${existing.length + 1}_${Math.abs(selected[0].id.length * 37)}`;
  const cleanName =
    params.name?.trim() ||
    (params.format === 'round_robin'
      ? `Liga ${state.brand.shortCode} S${state.week}`
      : `Copa ${state.brand.shortCode} S${state.week}`);

  const isRR = params.format === 'round_robin';
  const matches = isRR
    ? buildRoundRobinMatchesAndStandings(id, selected).matches
    : buildKnockoutMatches(id, selected);
  const standings = isRR
    ? buildRoundRobinMatchesAndStandings(id, selected).standings
    : undefined;

  const tournament: TournamentState = {
    id,
    name: cleanName,
    format: params.format,
    size: effectiveSize,
    createdWeek: state.week,
    status: 'activo',
    participantIds: selected.map((s) => s.id),
    matches,
    standings,
    prestigeReward: clamp(effectiveSize === 8 ? 2 : 1, 1, TOURNAMENT_CAPS.maxPrestigeReward),
    cashReward: clamp(
      isRR ? 22000 : effectiveSize === 8 ? 28000 : 16000,
      0,
      TOURNAMENT_CAPS.maxCashReward
    ),
    fansReward: clamp(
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
    message: `Torneo "${cleanName}" creado (${effectiveSize} participantes).`,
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
  if (!trn) {
    return { ok: false, nextState: state, message: 'Torneo no encontrado.' };
  }
  if (trn.status !== 'activo') {
    return { ok: false, nextState: state, message: 'Este torneo ya ha finalizado.' };
  }
  const match = trn.matches.find((m) => m.id === matchId);
  if (!match) {
    return { ok: false, nextState: state, message: 'Combate no encontrado.' };
  }
  if (match.completed) {
    return { ok: false, nextState: state, message: 'Este combate ya se resolvió.' };
  }
  if (!match.aId || !match.bId) {
    return { ok: false, nextState: state, message: 'Aún faltan participantes por definirse.' };
  }

  let winnerId = explicitWinnerId;
  if (winnerId && winnerId !== match.aId && winnerId !== match.bId) {
    return { ok: false, nextState: state, message: 'El ganador elegido no participa en este combate.' };
  }

  const wA = state.roster.find((w) => w.id === match.aId);
  const wB = state.roster.find((w) => w.id === match.bId);
  const localRng = rng ?? createSeededRandom((state.week * 4099 + match.round * 97 + match.slotInRound * 31) >>> 0);

  if (!winnerId) {
    const scoreA = (wA?.skill ?? 70) * 0.6 + (wA?.popularity ?? 60) * 0.4 + localRng() * 22;
    const scoreB = (wB?.skill ?? 70) * 0.6 + (wB?.popularity ?? 60) * 0.4 + localRng() * 22;
    winnerId = scoreA >= scoreB ? match.aId : match.bId;
  }
  const winnerName = winnerId === match.aId ? match.aName : match.bName;
  const avgSkill = ((wA?.skill ?? 70) + (wB?.skill ?? 70)) / 2;
  const rating = Number(clamp(2.4 + (avgSkill - 60) * 0.045 + localRng() * 0.65, 2.5, 4.9).toFixed(2));

  const nextMatches = trn.matches.map((m) =>
    m.id === matchId
      ? { ...m, winnerId, winnerName, rating, completed: true }
      : { ...m }
  );

  let nextStandings = trn.standings ? trn.standings.map((s) => ({ ...s })) : undefined;
  let championId: string | undefined;
  let championName: string | undefined;
  let nextStatus: TournamentState['status'] = trn.status;

  if (trn.format === 'eliminatoria') {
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

  const updatedTrn: TournamentState = {
    ...trn,
    matches: nextMatches,
    standings: nextStandings,
    status: nextStatus,
    championId: championId ?? trn.championId,
    championName: championName ?? trn.championName,
  };

  let nextBudget = state.budget;
  let nextFans = state.fans;
  let nextPrestige = state.prestige;
  let nextRoster = state.roster;
  let nextWorldNews = state.worldNews ?? [];

  if (nextStatus === 'completado' && championId && championName) {
    nextBudget += clamp(trn.cashReward, 0, TOURNAMENT_CAPS.maxCashReward);
    nextFans += clamp(trn.fansReward, 0, TOURNAMENT_CAPS.maxFansReward);
    nextPrestige = clamp(
      state.prestige + clamp(trn.prestigeReward, 0, TOURNAMENT_CAPS.maxPrestigeReward),
      1,
      100
    );
    nextRoster = state.roster.map((w) =>
      w.id === championId
        ? { ...w, momentum: clamp(w.momentum + TOURNAMENT_CAPS.championMomentumBoost, 0, 100) }
        : w
    );
    const newsItem: WorldNewsItem = {
      id: `wn_trn_${trn.id}`,
      week: state.week,
      leagueName: state.brand.name,
      country: state.brand.country,
      scope: 'nacional',
      category: 'campeonato',
      headline: `${championName} conquista "${trn.name}"`,
      detail: `Finalizó el torneo (${trn.format === 'round_robin' ? 'Liga' : 'Eliminatoria'}) con bono de prestigio y taquilla.`,
      wrestlerId: championId,
      wrestlerName: championName,
    };
    nextWorldNews = [newsItem, ...nextWorldNews].slice(0, TOURNAMENT_CAPS.maxWorldNews);
  }

  return {
    ok: true,
    nextState: {
      ...state,
      budget: nextBudget,
      fans: nextFans,
      prestige: nextPrestige,
      roster: nextRoster,
      worldNews: nextWorldNews,
      tournaments: list.map((t) => (t.id === tournamentId ? updatedTrn : t)),
    },
    message:
      nextStatus === 'completado' && championName
        ? `¡${championName} gana "${trn.name}"!`
        : `${winnerName} avanza (${rating.toFixed(2)}★).`,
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
