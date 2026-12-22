import { TagTeam, WorldNewsItem, Wrestler } from '../types/game';

export function deriveTagTeamStyle(mA?: Wrestler, mB?: Wrestler): string {
  if (!mA || !mB) return 'Dupla Consolidada';
  if (mA.style === 'Aéreo' && mB.style === 'Aéreo') return 'Dúo Aéreo y Velocidad';
  if (mA.style === 'Powerhouse' && mB.style === 'Powerhouse') return 'Fuerza Bruta';
  if (mA.style === 'Técnico' && mB.style === 'Técnico') return 'Maestros Técnicos';
  if (mA.style === 'Brawler' && mB.style === 'Brawler') return 'Guerreros de Calle';
  if (mA.alignment !== mB.alignment) return 'Alianza Inesperada';
  if (
    (mA.style === 'Powerhouse' && mB.style === 'Aéreo') ||
    (mA.style === 'Aéreo' && mB.style === 'Powerhouse')
  ) {
    return 'Contraste Dinámico';
  }
  return `${mA.style} / ${mB.style}`;
}

export function hydrateTagTeamStats(
  team: TagTeam,
  mA?: Wrestler,
  mB?: Wrestler
): Required<
  Pick<
    TagTeam,
    | 'styleLabel'
    | 'sharedMatches'
    | 'trust'
    | 'tension'
    | 'prestige'
    | 'popularity'
    | 'titlesWon'
    | 'titleHistory'
    | 'rivalTeamIds'
    | 'history'
    | 'status'
  >
> {
  const combinedPop = mA && mB ? Math.round((mA.popularity + mB.popularity) / 2) : 55;
  const totalMatches = Math.max(0, team.wins + team.losses);
  return {
    styleLabel: team.styleLabel ?? deriveTagTeamStyle(mA, mB),
    sharedMatches: team.sharedMatches ?? totalMatches,
    trust: team.trust ?? Math.min(95, Math.max(40, team.chemistry - 2)),
    tension: team.tension ?? (mA && mB && mA.alignment !== mB.alignment ? 28 : 8),
    prestige: team.prestige ?? Math.min(95, 42 + team.wins * 4 + (team.titlesWon ?? 0) * 14),
    popularity: team.popularity ?? combinedPop,
    titlesWon: team.titlesWon ?? 0,
    titleHistory: team.titleHistory ?? [],
    rivalTeamIds: team.rivalTeamIds ?? [],
    history: team.history ?? [],
    status: team.status ?? ((team.tension ?? 0) >= 65 ? 'en_crisis' : 'activa'),
  };
}

export interface TagMatchSide {
  members: [Wrestler, Wrestler];
  won: boolean;
}

export function applyTagMatchProgression(params: {
  tagTeams: TagTeam[];
  sides: [TagMatchSide, TagMatchSide];
  rating: number;
  week: number;
  titleWonName?: string;
  promotionId?: string;
}): { tagTeams: TagTeam[]; newsItems: WorldNewsItem[]; createdTeam?: TagTeam } {
  const {
    sides,
    rating,
    week,
    titleWonName,
    promotionId = 'player',
  } = params;
  const nextTeams: TagTeam[] = params.tagTeams.map((t) => ({
    ...t,
    history: t.history ? [...t.history] : [],
    titleHistory: t.titleHistory ? [...t.titleHistory] : [],
    rivalTeamIds: t.rivalTeamIds ? [...t.rivalTeamIds] : [],
  }));
  const newsItems: WorldNewsItem[] = [];

  const matchedTeams: (TagTeam | undefined)[] = [undefined, undefined];

  for (let i = 0; i < 2; i++) {
    const side = sides[i];
    const [mA, mB] = side.members;
    const team = nextTeams.find(
      (t) =>
        (t.memberIds[0] === mA.id && t.memberIds[1] === mB.id) ||
        (t.memberIds[0] === mB.id && t.memberIds[1] === mA.id)
    );
    if (!team) continue;
    matchedTeams[i] = team;

    const meta = hydrateTagTeamStats(team, mA, mB);
    team.styleLabel = meta.styleLabel;
    team.sharedMatches = meta.sharedMatches + 1;

    if (side.won) {
      team.wins += 1;
      team.chemistry = Math.min(100, team.chemistry + (rating >= 3.8 ? 4 : 2));
      team.trust = Math.min(100, meta.trust + 4);
      team.tension = Math.max(0, meta.tension - 5);
      team.prestige = Math.min(100, meta.prestige + (titleWonName ? 10 : rating >= 3.8 ? 4 : 2));
      team.popularity = Math.min(100, meta.popularity + (rating >= 3.8 ? 3 : 2));
      if (meta.status === 'en_crisis' && team.tension < 45) {
        team.status = 'reconciliada';
        team.history = [
          `Sem. ${week}: Superaron sus diferencias y volvieron a triunfar juntos.`,
          ...(team.history ?? []),
        ].slice(0, 12);
      } else {
        team.status = 'activa';
      }
      if (titleWonName) {
        team.titlesWon = meta.titlesWon + 1;
        team.titleHistory = [
          `Sem. ${week}: Ganaron ${titleWonName}`,
          ...(team.titleHistory ?? []),
        ].slice(0, 10);
        team.history = [
          `Sem. ${week}: Se coronaron campeones (${titleWonName}).`,
          ...(team.history ?? []),
        ].slice(0, 12);
      }
    } else {
      team.losses += 1;
      team.chemistry = Math.min(100, team.chemistry + 1); // Shared ring time still builds familiarity
      const egoFriction = mA.psychology.ego >= 75 || mB.psychology.ego >= 75 ? 10 : 5;
      team.trust = Math.max(10, meta.trust - 3);
      team.tension = Math.min(100, meta.tension + egoFriction);
      team.prestige = Math.max(20, meta.prestige - 1);
      if (team.tension >= 65 && meta.status !== 'en_crisis') {
        team.status = 'en_crisis';
        team.history = [
          `Sem. ${week}: Tensión creciente tras derrota; riesgo de traición o ruptura.`,
          ...(team.history ?? []),
        ].slice(0, 12);
        newsItems.push({
          id: `wn_tag_crisis_${week}_${team.id}`,
          week,
          leagueId: promotionId,
          leagueName: 'Plantilla',
          country: mA.nationality,
          scope: 'nacional',
          category: 'crisis',
          wrestlerId: mA.id,
          wrestlerName: mA.name,
          headline: `Grietas internas en ${team.name}`,
          detail: `${mA.name} y ${mB.name} mostraron frustración tras perder juntos (tensión ${team.tension}%).`,
        });
      }
    }
  }

  // Register rival teams against each other
  if (matchedTeams[0] && matchedTeams[1] && matchedTeams[0].id !== matchedTeams[1].id) {
    const t0 = matchedTeams[0];
    const t1 = matchedTeams[1];
    if (!t0.rivalTeamIds?.includes(t1.id)) {
      t0.rivalTeamIds = [...(t0.rivalTeamIds ?? []), t1.id].slice(-5);
    }
    if (!t1.rivalTeamIds?.includes(t0.id)) {
      t1.rivalTeamIds = [...(t1.rivalTeamIds ?? []), t0.id].slice(-5);
    }
  }

  // Organic dynamic formation: if a winning duo has no permanent team yet and delivered a great match
  let createdTeam: TagTeam | undefined;
  for (let i = 0; i < 2; i++) {
    if (matchedTeams[i]) continue;
    const side = sides[i];
    if (!side.won || rating < 3.6) continue;
    const [mA, mB] = side.members;
    const alreadyInTeam = nextTeams.some(
      (t) => t.memberIds.includes(mA.id) || t.memberIds.includes(mB.id)
    );
    if (alreadyInTeam) continue;
    const originNote =
      mA.alignment !== mB.alignment
        ? 'Rivales forzados a hacer equipo que descubrieron gran química'
        : 'Dupla formada orgánicamente tras destacar juntos en el ring';
    const newTeam: TagTeam = {
      id: `team_dyn_${week}_${mA.id}_${mB.id}`,
      name: `${mA.name.split(' ')[0]} & ${mB.name.split(' ')[0]}`,
      promotionId,
      memberIds: [mA.id, mB.id],
      chemistry: mA.alignment === mB.alignment ? 76 : 64,
      wins: 1,
      losses: 0,
      finisher: 'Combinación Estelar',
      active: true,
      styleLabel: deriveTagTeamStyle(mA, mB),
      formedWeek: week,
      sharedMatches: 1,
      trust: mA.alignment === mB.alignment ? 72 : 52,
      tension: mA.alignment === mB.alignment ? 8 : 30,
      prestige: 46,
      popularity: Math.round((mA.popularity + mB.popularity) / 2),
      titlesWon: titleWonName ? 1 : 0,
      titleHistory: titleWonName ? [`Sem. ${week}: Ganaron ${titleWonName}`] : [],
      rivalTeamIds: matchedTeams[1 - i] ? [matchedTeams[1 - i]!.id] : [],
      history: [`Sem. ${week}: ${originNote}.`],
      originNote,
      status: 'activa',
    };
    nextTeams.unshift(newTeam);
    createdTeam = newTeam;
    newsItems.push({
      id: `wn_tag_form_${week}_${newTeam.id}`,
      week,
      leagueId: promotionId,
      leagueName: 'Plantilla',
      country: mA.nationality,
      scope: 'nacional',
      category: 'historia_interna',
      wrestlerId: mA.id,
      wrestlerName: mA.name,
      headline: `Nace una nueva pareja: ${newTeam.name}`,
      detail: `${mA.name} y ${mB.name} brillaron juntos (${rating.toFixed(1)}★). ${originNote}.`,
    });
    break;
  }

  return { tagTeams: nextTeams, newsItems, createdTeam };
}

export function renameTagTeam(
  team: TagTeam,
  nextName: string,
  nextFinisher: string,
  week: number
): TagTeam {
  const cleanName = nextName.trim() || team.name;
  const cleanFinisher = nextFinisher.trim() || team.finisher;
  return {
    ...team,
    name: cleanName,
    finisher: cleanFinisher,
    history: [
      `Sem. ${week}: Identidad actualizada a "${cleanName}" (remate: ${cleanFinisher}).`,
      ...(team.history ?? []),
    ].slice(0, 12),
  };
}

export function swapTagTeamMember(
  team: TagTeam,
  replaceIndex: 0 | 1,
  newMember: Wrestler,
  otherMember: Wrestler | undefined,
  week: number
): TagTeam {
  const nextMembers: [string, string] =
    replaceIndex === 0
      ? [newMember.id, team.memberIds[1]]
      : [team.memberIds[0], newMember.id];
  const baseChem = otherMember && otherMember.alignment === newMember.alignment ? 68 : 56;
  return {
    ...team,
    memberIds: nextMembers,
    chemistry: Math.min(82, Math.max(48, Math.round((team.chemistry + baseChem) / 2))),
    trust: 58,
    tension: otherMember && otherMember.alignment !== newMember.alignment ? 28 : 12,
    styleLabel: deriveTagTeamStyle(
      replaceIndex === 0 ? newMember : otherMember,
      replaceIndex === 1 ? newMember : otherMember
    ),
    status: 'activa',
    history: [
      `Sem. ${week}: Cambio de integrante — ingresa ${newMember.name}.`,
      ...(team.history ?? []),
    ].slice(0, 12),
  };
}
