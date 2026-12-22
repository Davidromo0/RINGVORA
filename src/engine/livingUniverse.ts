import { adjustGmLeagueRelation } from './gmSystem';
import type {
  CareerState,
  EmergentStoryEvent,
  EmergentStoryKind,
  Rivalry,
  WorldNewsItem,
} from '../types/game';

export const LIVING_UNIVERSE_CAPS = {
  maxStoredEvents: 12,
  maxPendingEvents: 6,
  rollChancePerWeek: 0.42,
  maxRivalryHeatDelta: 16,
  maxFansDelta: 2500,
  maxPrestigeDelta: 1,
  maxRelationDelta: 6,
  ignoreInvasionRelationDelta: -1,
  maxWorldNews: 60,
} as const;

export interface UniversePulseSummary {
  activeRivalries: number;
  hotRivalries: number;
  pendingEmergent: number;
  capitalizedEmergent: number;
  hottestLeague: {
    id: string;
    name: string;
    shortCode: string;
    prestige: number;
    powerRating: number;
  } | null;
  avgWorldPrestige: number;
  tension: 'calmado' | 'movido' | 'caliente';
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function pick<T>(arr: readonly T[], rng: () => number): T | undefined {
  if (arr.length === 0) return undefined;
  const idx = Math.floor(rng() * arr.length) % arr.length;
  return arr[Math.max(0, idx)];
}

/**
 * Deterministically rolls at most one emergent living-universe event for the current week.
 * Returns null without consuming rng when livingUniverseEnabled !== true.
 */
export function rollEmergentStoryEvent(
  state: CareerState,
  rng: () => number = Math.random
): EmergentStoryEvent | null {
  if (state.livingUniverseEnabled !== true) return null;

  const existing = state.emergentStories ?? [];
  const pendingCount = existing.filter((e) => e.status === 'pendiente').length;
  if (pendingCount >= LIVING_UNIVERSE_CAPS.maxPendingEvents) return null;

  const roll = rng();
  if (roll > LIVING_UNIVERSE_CAPS.rollChancePerWeek) return null;

  const activeRoster = state.roster.filter((w) => !w.retired);
  if (activeRoster.length < 2) return null;

  const activeRivalries = state.rivalries.filter((r) => !r.resolved);
  const candidates: EmergentStoryKind[] = ['locker_feud', 'media_scoop'];
  if (state.leagues.length > 0) candidates.push('invasion_threat');
  const prospects = activeRoster.filter((w) => w.age <= 27 || w.tier === 'Promesa');
  if (prospects.length > 0) candidates.push('rising_prospect');
  if (state.retiredLegends.length > 0) candidates.push('legend_challenge');

  const kind = pick(candidates, rng) ?? 'media_scoop';
  const id = `em_${state.week}_${kind}_${Math.floor(rng() * 100000)}`;

  if (kind === 'invasion_threat') {
    const league =
      [...state.leagues].sort((a, b) => b.powerRating - a.powerRating)[
        Math.floor(rng() * Math.min(4, state.leagues.length))
      ] ?? state.leagues[0];
    const star = pick(activeRoster, rng) ?? activeRoster[0];
    return {
      id,
      week: state.week,
      kind,
      title: `${league.shortCode} provoca un cruce`,
      summary: `${league.name} mencionó a ${star.name} en su último show y calentó el circuito internacional.`,
      status: 'pendiente',
      wrestlerAId: star.id,
      wrestlerAName: star.name,
      leagueId: league.id,
      leagueName: league.name,
      rivalryHeatDelta: 0,
      fansDelta: clamp(1600, 0, LIVING_UNIVERSE_CAPS.maxFansDelta),
      prestigeDelta: clamp(1, 0, LIVING_UNIVERSE_CAPS.maxPrestigeDelta),
      relationDelta: clamp(-2, -LIVING_UNIVERSE_CAPS.maxRelationDelta, LIVING_UNIVERSE_CAPS.maxRelationDelta),
    };
  }

  if (kind === 'locker_feud') {
    const existingRivalry = pick(activeRivalries, rng);
    if (existingRivalry) {
      const a = activeRoster.find((w) => w.id === existingRivalry.wrestlerAId);
      const b = activeRoster.find((w) => w.id === existingRivalry.wrestlerBId);
      if (a && b) {
        return {
          id,
          week: state.week,
          kind,
          title: `Chispa en backstage: ${a.name} vs ${b.name}`,
          summary: `Una discusión fuera de cámara reavivó su feudo y el público pide respuesta inmediata.`,
          status: 'pendiente',
          wrestlerAId: a.id,
          wrestlerBId: b.id,
          wrestlerAName: a.name,
          wrestlerBName: b.name,
          rivalryHeatDelta: clamp(14, 0, LIVING_UNIVERSE_CAPS.maxRivalryHeatDelta),
          fansDelta: clamp(1100, 0, LIVING_UNIVERSE_CAPS.maxFansDelta),
          prestigeDelta: 0,
          relationDelta: 0,
        };
      }
    }

    const sortedByPop = [...activeRoster].sort((a, b) => b.popularity - a.popularity);
    const topPool = sortedByPop.slice(0, Math.min(8, sortedByPop.length));
    const a = pick(topPool, rng) ?? sortedByPop[0];
    const bPool = topPool.filter((w) => w.id !== a.id);
    const b = pick(bPool, rng) ?? sortedByPop.find((w) => w.id !== a.id)!;
    return {
      id,
      week: state.week,
      kind,
      title: `Nueva tensión: ${a.name} y ${b.name}`,
      summary: `Ambos chocaron tras el último evento y la prensa sugiere convertirlo en rivalidad oficial.`,
      status: 'pendiente',
      wrestlerAId: a.id,
      wrestlerBId: b.id,
      wrestlerAName: a.name,
      wrestlerBName: b.name,
      rivalryHeatDelta: clamp(12, 0, LIVING_UNIVERSE_CAPS.maxRivalryHeatDelta),
      fansDelta: clamp(950, 0, LIVING_UNIVERSE_CAPS.maxFansDelta),
      prestigeDelta: 0,
      relationDelta: 0,
    };
  }

  if (kind === 'rising_prospect') {
    const prospect = pick(prospects, rng) ?? activeRoster[0];
    const vetPool = activeRoster.filter((w) => w.id !== prospect.id);
    const vet =
      vetPool.sort((a, b) => b.popularity - a.popularity)[0] ?? activeRoster[1];
    return {
      id,
      week: state.week,
      kind,
      title: `Ascenso viral de ${prospect.name}`,
      summary: `Un clip de ${prospect.name} se volvió tendencia y los fans piden un duelo frente a ${vet.name}.`,
      status: 'pendiente',
      wrestlerAId: prospect.id,
      wrestlerBId: vet.id,
      wrestlerAName: prospect.name,
      wrestlerBName: vet.name,
      rivalryHeatDelta: clamp(10, 0, LIVING_UNIVERSE_CAPS.maxRivalryHeatDelta),
      fansDelta: clamp(1400, 0, LIVING_UNIVERSE_CAPS.maxFansDelta),
      prestigeDelta: 0,
      relationDelta: 0,
    };
  }

  if (kind === 'legend_challenge') {
    const legend = pick(state.retiredLegends, rng);
    const champId = state.championships[0]?.holderId;
    const target =
      activeRoster.find((w) => w.id === champId) ??
      [...activeRoster].sort((a, b) => b.popularity - a.popularity)[0];
    const legendName = legend?.name ?? 'una leyenda';
    return {
      id,
      week: state.week,
      kind,
      title: `Reto histórico de ${legendName}`,
      summary: `${legendName} elogió a ${target.name} en un podcast y abrió la puerta a una aparición especial.`,
      status: 'pendiente',
      wrestlerAId: target.id,
      wrestlerAName: target.name,
      rivalryHeatDelta: 0,
      fansDelta: clamp(1800, 0, LIVING_UNIVERSE_CAPS.maxFansDelta),
      prestigeDelta: clamp(1, 0, LIVING_UNIVERSE_CAPS.maxPrestigeDelta),
      relationDelta: 0,
    };
  }

  const headliner = [...activeRoster].sort((a, b) => b.popularity - a.popularity)[0];
  return {
    id,
    week: state.week,
    kind: 'media_scoop',
    title: `Exclusiva en portada: ${headliner.name}`,
    summary: `Un medio especializado destacó la racha de ${state.brand.name} y generó expectativa extra.`,
    status: 'pendiente',
    wrestlerAId: headliner.id,
    wrestlerAName: headliner.name,
    rivalryHeatDelta: 0,
    fansDelta: clamp(1250, 0, LIVING_UNIVERSE_CAPS.maxFansDelta),
    prestigeDelta: clamp(1, 0, LIVING_UNIVERSE_CAPS.maxPrestigeDelta),
    relationDelta: 0,
  };
}

export function resolveEmergentStoryEvent(
  state: CareerState,
  eventId: string,
  choice: 'capitalizar' | 'ignorar'
): { ok: boolean; nextState: CareerState; message: string } {
  const list = state.emergentStories ?? [];
  const target = list.find((e) => e.id === eventId);
  if (!target) {
    return { ok: false, nextState: state, message: 'Evento no encontrado.' };
  }
  if (target.status !== 'pendiente') {
    return { ok: false, nextState: state, message: 'Este evento ya fue gestionado.' };
  }

  const leagueRef = target.leagueId
    ? state.leagues.find((l) => l.id === target.leagueId)
    : undefined;

  if (choice === 'ignorar') {
    const relDelta =
      target.kind === 'invasion_threat' ? LIVING_UNIVERSE_CAPS.ignoreInvasionRelationDelta : 0;
    const nextRelations =
      leagueRef && relDelta !== 0
        ? adjustGmLeagueRelation(
            state.gmLeagueRelations,
            leagueRef,
            relDelta,
            state.week,
            `Ignoró provocación en semana ${state.week}.`
          )
        : state.gmLeagueRelations;

    const updatedEvents = list.map((e) =>
      e.id === eventId
        ? {
            ...e,
            status: 'ignorada' as const,
            resolutionNote: relDelta !== 0 ? `Ignorada (${relDelta} rel. GM)` : 'Ignorada',
          }
        : e
    );

    return {
      ok: true,
      nextState: {
        ...state,
        gmLeagueRelations: nextRelations,
        emergentStories: updatedEvents,
      },
      message: `Historia ignorada: ${target.title}.`,
    };
  }

  // Capitalizar — apply strictly capped deltas
  const fansGain = clamp(target.fansDelta, 0, LIVING_UNIVERSE_CAPS.maxFansDelta);
  const prestigeGain = clamp(target.prestigeDelta, 0, LIVING_UNIVERSE_CAPS.maxPrestigeDelta);
  const heatGain = clamp(target.rivalryHeatDelta, 0, LIVING_UNIVERSE_CAPS.maxRivalryHeatDelta);
  const relDelta = clamp(
    target.relationDelta,
    -LIVING_UNIVERSE_CAPS.maxRelationDelta,
    LIVING_UNIVERSE_CAPS.maxRelationDelta
  );

  let nextRivalries: Rivalry[] = [...state.rivalries];
  let rivalryNote = '';
  if (target.wrestlerAId && target.wrestlerBId && heatGain > 0) {
    const aExists = state.roster.some((w) => w.id === target.wrestlerAId && !w.retired);
    const bExists = state.roster.some((w) => w.id === target.wrestlerBId && !w.retired);
    if (aExists && bExists) {
      const idx = nextRivalries.findIndex(
        (r) =>
          !r.resolved &&
          ((r.wrestlerAId === target.wrestlerAId && r.wrestlerBId === target.wrestlerBId) ||
            (r.wrestlerAId === target.wrestlerBId && r.wrestlerBId === target.wrestlerAId))
      );
      if (idx >= 0) {
        const curr = nextRivalries[idx];
        const nextHeat = clamp(curr.heat + heatGain, 0, 100);
        nextRivalries[idx] = { ...curr, heat: nextHeat };
        rivalryNote = `Feudo +${heatGain} calor`;
      } else {
        nextRivalries.unshift({
          id: `riv_em_${state.week}_${Date.now() % 10000}`,
          wrestlerAId: target.wrestlerAId,
          wrestlerBId: target.wrestlerBId,
          heat: clamp(32 + heatGain, 32, 100),
          weeksActive: 0,
          resolved: false,
          titleInvolved: false,
          originNote: target.title,
        });
        rivalryNote = `Nueva rivalidad (${clamp(32 + heatGain, 32, 100)} calor)`;
      }
    }
  }

  const nextRelations =
    leagueRef && relDelta !== 0
      ? adjustGmLeagueRelation(
          state.gmLeagueRelations,
          leagueRef,
          relDelta,
          state.week,
          `Capitalizó historia emergente: ${target.title}.`
        )
      : state.gmLeagueRelations;

  const newsItem: WorldNewsItem = {
    id: `wn_em_${target.id}`,
    week: state.week,
    leagueId: leagueRef?.id,
    leagueName: leagueRef?.name ?? state.brand.name,
    country: leagueRef?.country ?? state.brand.country,
    scope: target.kind === 'invasion_threat' ? 'internacional' : 'nacional',
    category: target.kind === 'invasion_threat' ? 'alianza' : 'historia_interna',
    headline: target.title,
    detail: target.summary,
    wrestlerId: target.wrestlerAId,
    wrestlerName: target.wrestlerAName,
  };

  const parts: string[] = [];
  if (fansGain > 0) parts.push(`+${fansGain} fans`);
  if (prestigeGain > 0) parts.push(`+${prestigeGain} prestigio`);
  if (rivalryNote) parts.push(rivalryNote);

  const updatedEvents = list.map((e) =>
    e.id === eventId
      ? {
          ...e,
          status: 'capitalizada' as const,
          resolutionNote: parts.join(' · ') || 'Capitalizada',
        }
      : e
  );

  return {
    ok: true,
    nextState: {
      ...state,
      fans: Math.max(100, state.fans + fansGain),
      prestige: clamp(state.prestige + prestigeGain, 1, 100),
      rivalries: nextRivalries,
      gmLeagueRelations: nextRelations,
      worldNews: [newsItem, ...(state.worldNews ?? [])].slice(0, LIVING_UNIVERSE_CAPS.maxWorldNews),
      emergentStories: updatedEvents,
    },
    message: `Capitalizada: ${target.title}${parts.length ? ` (${parts.join(' · ')})` : ''}.`,
  };
}

export function computeUniversePulseSummary(state: CareerState): UniversePulseSummary {
  const activeRivalriesList = state.rivalries.filter((r) => !r.resolved);
  const hotRivalries = activeRivalriesList.filter((r) => r.heat >= 70).length;
  const stories = state.emergentStories ?? [];
  const pendingEmergent = stories.filter((e) => e.status === 'pendiente').length;
  const capitalizedEmergent = stories.filter((e) => e.status === 'capitalizada').length;

  const sortedLeagues = [...state.leagues].sort(
    (a, b) => b.prestige * 0.5 + b.powerRating * 0.5 - (a.prestige * 0.5 + a.powerRating * 0.5)
  );
  const top = sortedLeagues[0] ?? null;
  const avgWorldPrestige =
    state.leagues.length > 0
      ? Math.round(
          state.leagues.reduce((sum, l) => sum + l.prestige, 0) / state.leagues.length
        )
      : state.prestige;

  const score = hotRivalries * 2 + pendingEmergent * 1.5 + Math.min(3, activeRivalriesList.length);
  const tension: UniversePulseSummary['tension'] =
    score >= 6 ? 'caliente' : score >= 3 ? 'movido' : 'calmado';

  return {
    activeRivalries: activeRivalriesList.length,
    hotRivalries,
    pendingEmergent,
    capitalizedEmergent,
    hottestLeague: top
      ? {
          id: top.id,
          name: top.name,
          shortCode: top.shortCode,
          prestige: top.prestige,
          powerRating: top.powerRating,
        }
      : null,
    avgWorldPrestige,
    tension,
  };
}
