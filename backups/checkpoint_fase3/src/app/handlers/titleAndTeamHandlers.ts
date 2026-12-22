import { pickBestPortraitForWrestler } from '../../data/portraits';
import {
  createChampionshipRecord,
  createCompleteWrestler,
  syncWrestlerTitles,
} from '../../data/wrestlerFactory';
import {
  getUsedAvatarSignatures,
  shiftWrestlerMorale,
  syncRosterTagTeams,
} from '../../engine/simulator';
import {
  Alignment,
  CardPosition,
  CareerState,
  ChampionshipDivision,
  CountryCode,
  Division,
  Gender,
  TagTeam,
  WrestlerPersonality,
  WrestlingStyle,
} from '../../types/game';

export function createTagTeamInState(
  prev: CareerState,
  name: string,
  memberAId: string,
  memberBId: string,
  finisher: string
): CareerState {
  const wA = prev.roster.find((w) => w.id === memberAId);
  const wB = prev.roster.find((w) => w.id === memberBId);
  if (!wA || !wB) return prev;
  const teamId = `team_p_${Date.now()}`;
  const newTeam: TagTeam = {
    id: teamId,
    name: name.trim() || `${wA.name.split(' ')[0]} & ${wB.name.split(' ')[0]}`,
    promotionId: 'player',
    memberIds: [memberAId, memberBId],
    chemistry: wA.alignment === wB.alignment ? 80 : 64,
    wins: 0,
    losses: 0,
    finisher: finisher.trim() || 'Doble Impacto Final',
    active: true,
    formedWeek: prev.week,
    sharedMatches: 0,
    trust: wA.alignment === wB.alignment ? 74 : 52,
    tension: wA.alignment === wB.alignment ? 8 : 28,
    prestige: 45,
    popularity: Math.round((wA.popularity + wB.popularity) / 2),
    titlesWon: 0,
    titleHistory: [],
    rivalTeamIds: [],
    history: [`Sem. ${prev.week}: Equipo formado oficialmente por la directiva.`],
    originNote:
      wA.alignment === wB.alignment
        ? 'Alianza estratégica formada por el GM'
        : 'Alianza inesperada entre perfiles opuestos',
    status: 'activa',
  };
  const remainingTeams = (prev.tagTeams ?? []).filter(
    (t) => !t.memberIds.includes(memberAId) && !t.memberIds.includes(memberBId)
  );
  const synced = syncRosterTagTeams(prev.roster, [newTeam, ...remainingTeams], 'player');
  return { ...prev, tagTeams: synced.tagTeams, roster: synced.roster };
}

export function renameTagTeamInState(
  prev: CareerState,
  teamId: string,
  nextName: string,
  nextFinisher: string
): CareerState {
  return {
    ...prev,
    tagTeams: (prev.tagTeams ?? []).map((t) =>
      t.id === teamId
        ? {
            ...t,
            name: nextName.trim() || t.name,
            finisher: nextFinisher.trim() || t.finisher,
            history: [
              `Sem. ${prev.week}: Identidad actualizada a "${nextName.trim() || t.name}".`,
              ...(t.history ?? []),
            ].slice(0, 12),
          }
        : t
    ),
  };
}

export function swapTagTeamMemberInState(
  prev: CareerState,
  teamId: string,
  replaceIndex: 0 | 1,
  newMemberId: string
): CareerState {
  const newMember = prev.roster.find((w) => w.id === newMemberId);
  if (!newMember) return prev;
  const updatedTeams = (prev.tagTeams ?? [])
    .map((t) => {
      if (t.id !== teamId) return t.memberIds.includes(newMemberId) ? null : t;
      const otherId = t.memberIds[replaceIndex === 0 ? 1 : 0];
      const other = prev.roster.find((w) => w.id === otherId);
      if (!other || other.id === newMemberId || other.gender !== newMember.gender) return t;
      const nextMembers: [string, string] =
        replaceIndex === 0 ? [newMemberId, otherId] : [otherId, newMemberId];
      const baseChem = other.alignment === newMember.alignment ? 70 : 56;
      return {
        ...t,
        memberIds: nextMembers,
        chemistry: Math.min(84, Math.max(48, Math.round((t.chemistry + baseChem) / 2))),
        trust: 58,
        tension: other.alignment !== newMember.alignment ? 28 : 12,
        status: 'activa' as const,
        history: [
          `Sem. ${prev.week}: Cambio de integrante — ingresa ${newMember.name}.`,
          ...(t.history ?? []),
        ].slice(0, 12),
      };
    })
    .filter((t): t is TagTeam => Boolean(t));
  const synced = syncRosterTagTeams(prev.roster, updatedTeams, 'player');
  return { ...prev, tagTeams: synced.tagTeams, roster: synced.roster };
}

export function createChampionshipInState(
  prev: CareerState,
  params: {
    name: string;
    tier: 'principal' | 'secundario' | 'especial';
    division: ChampionshipDivision;
    prestigeBonus: number;
    cost: number;
    holderId: string | null;
    holderPartnerId?: string | null;
    imageUrl?: string;
  }
): CareerState {
  if (prev.budget < params.cost) return prev;
  const holder = params.holderId ? prev.roster.find((w) => w.id === params.holderId) : undefined;
  const partner = params.holderPartnerId
    ? prev.roster.find((w) => w.id === params.holderPartnerId)
    : undefined;
  const newBelt = createChampionshipRecord({
    id: `champ_${Date.now()}`,
    leagueId: 'player',
    name: params.name,
    tier: params.tier,
    division: params.division,
    prestigeBonus: params.prestigeBonus,
    creationCost: params.cost,
    holderId: params.holderId,
    holderName: holder?.name ?? null,
    holderPartnerId: params.holderPartnerId ?? null,
    holderPartnerName: partner?.name ?? null,
    wonWeek: prev.week,
    defenses: 0,
    imageUrl: params.imageUrl,
  });
  const nextChamps = [...prev.championships, newBelt];
  const moraleRoster = prev.roster.map((w) =>
    w.id === params.holderId || (params.holderPartnerId && w.id === params.holderPartnerId)
      ? shiftWrestlerMorale(w, 8)
      : w
  );
  return {
    ...prev,
    budget: prev.budget - params.cost,
    prestige: Math.min(100, prev.prestige + 2),
    championships: nextChamps,
    roster: syncWrestlerTitles(moraleRoster, nextChamps),
  };
}

export function setChampionshipHolderInState(
  prev: CareerState,
  championshipId: string,
  holderId: string | null,
  partnerId: string | null = null
): CareerState {
  const holder = holderId ? prev.roster.find((w) => w.id === holderId) : undefined;
  const partner = partnerId ? prev.roster.find((w) => w.id === partnerId) : undefined;
  const updatedChamps = prev.championships.map((c) => {
    if (c.id !== championshipId) return c;
    const reignHist = [...(c.reignHistory ?? [])];
    if (reignHist[0] && !reignHist[0].lostWeek) {
      reignHist[0] = { ...reignHist[0], lostWeek: prev.week };
    }
    if (holder) {
      reignHist.unshift({
        championId: holder.id,
        championName: holder.name,
        partnerName: partner?.name,
        wonWeek: prev.week,
        defenses: 0,
      });
    }
    return {
      ...c,
      holderId,
      holderPartnerId: partnerId,
      wonWeek: prev.week,
      defenses: 0,
      history: holder
        ? [
            `${holder.name}${partner ? ` & ${partner.name}` : ''} (Sem. ${prev.week})`,
            ...c.history,
          ].slice(0, 10)
        : c.history,
      reignHistory: reignHist.slice(0, 10),
      stats: {
        ...c.stats,
        totalReigns: holder ? (c.stats?.totalReigns ?? 0) + 1 : c.stats?.totalReigns ?? 0,
      },
    };
  });
  const moraleRoster = prev.roster.map((w) =>
    w.id === holderId || (partnerId && w.id === partnerId) ? shiftWrestlerMorale(w, 8) : w
  );
  return {
    ...prev,
    championships: updatedChamps,
    roster: syncWrestlerTitles(moraleRoster, updatedChamps),
  };
}

export interface CustomWrestlerPayload {
  id?: string;
  name: string;
  alias: string;
  bio: string;
  age: number;
  gender: Gender;
  division: Division;
  cardPosition: CardPosition;
  nationality: CountryCode;
  personality: WrestlerPersonality;
  finisher: string;
  alignment: Alignment;
  style: WrestlingStyle;
  portraitUrl: string;
  accentColor: string;
}

export function saveCustomWrestlerInState(
  prev: CareerState,
  data: CustomWrestlerPayload
): CareerState {
  if (data.id) {
    const usedInRoster = new Set(
      prev.roster.filter((w) => w.id !== data.id && Boolean(w.portraitUrl)).map((w) => w.portraitUrl)
    );
    const safePortrait =
      data.portraitUrl ||
      pickBestPortraitForWrestler(
        {
          id: data.id,
          gender: data.gender,
          style: data.style,
          nationality: data.nationality,
          age: data.age,
        },
        usedInRoster
      );
    return {
      ...prev,
      roster: prev.roster.map((w) =>
        w.id === data.id
          ? {
              ...w,
              name: data.name,
              alias: data.alias,
              bio: data.bio,
              gender: data.gender,
              division: data.division,
              cardPosition: data.cardPosition,
              nationality: data.nationality,
              personality: data.personality,
              finisher: data.finisher,
              alignment: data.alignment,
              style: data.style,
              portraitUrl: safePortrait,
              accentColor: data.accentColor,
            }
          : w
      ),
    };
  }
  if (prev.budget < 18000) return prev;
  const newId = `custom_${Date.now()}`;
  const usedInRoster = new Set(
    prev.roster.filter((w) => Boolean(w.portraitUrl)).map((w) => w.portraitUrl)
  );
  const safePortrait =
    data.portraitUrl ||
    pickBestPortraitForWrestler(
      {
        id: newId,
        gender: data.gender,
        style: data.style,
        nationality: data.nationality,
        age: data.age,
      },
      usedInRoster
    );
  const newWrestler = createCompleteWrestler({
    id: newId,
    name: data.name,
    alias: data.alias,
    bio: data.bio,
    age: data.age,
    retirementAge: 44 + Math.floor(Math.random() * 4),
    gender: data.gender,
    division: data.division,
    nationality: data.nationality,
    personality: data.personality,
    style: data.style,
    alignment: data.alignment,
    tier: 'Media Cartelera',
    skill: 76,
    mic: 75,
    charisma: 78,
    popularity: 64,
    momentum: 68,
    stamina: 98,
    morale: 95,
    salary: 5800,
    signingBonus: 18000,
    finisher: data.finisher,
    portraitUrl: safePortrait,
    accentColor: data.accentColor,
    currentPromotionId: 'player',
    usedSignatures: getUsedAvatarSignatures(prev),
    currentWeek: prev.week,
  });
  newWrestler.cardPosition = data.cardPosition;
  return {
    ...prev,
    budget: prev.budget - 18000,
    roster: [newWrestler, ...prev.roster],
  };
}
