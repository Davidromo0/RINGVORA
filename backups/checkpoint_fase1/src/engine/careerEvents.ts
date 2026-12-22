import { createCompleteWrestler, createSeededRandom } from '../data/wrestlerFactory';
import type {
  CareerState,
  CountryCode,
  DraftEventState,
  DraftProspect,
  Gender,
  GuestStarOffer,
  WorldNewsItem,
  WrestlerPersonality,
  WrestlingStyle,
} from '../types/game';

export const CAREER_EVENTS_CAPS = {
  draftIntervalWeeks: 12,
  draftProspectCount: 6,
  draftPicksPerSeason: 2,
  draftMinFee: 12000,
  draftMaxFee: 32000,
  guestRefreshWeeks: 4,
  guestMaxOffers: 3,
  guestMinFee: 18000,
  guestMaxFee: 42000,
  guestMaxRatingBonus: 0.14,
  guestMaxNextShowModTotal: 0.35,
  guestMaxFansBonus: 1800,
  maxWorldNews: 60,
} as const;

const DRAFT_FIRST_M = ['Mateo', 'Kenji', 'Lucas', 'Diego', 'Haruto', 'Axel', 'Santi', 'Noah', 'Riku', 'Tadeo', 'Liam', 'Bruno'];
const DRAFT_FIRST_F = ['Valeria', 'Hana', 'Camila', 'Aoi', 'Elena', 'Maya', 'Lucía', 'Sora', 'Nadia', 'Freya', 'Mina', 'Zoe'];
const DRAFT_LAST = ['Valdés', 'Sato', 'Mercer', 'Ríos', 'Takahashi', 'Kowalski', 'Vega', 'Hayes', 'Mori', 'Cruz', 'Ward', 'Delgado'];
const GUEST_NAMES: { name: string; alias: string; gender: Gender; nat: CountryCode; style: WrestlingStyle }[] = [
  { name: 'Rey Cobalto', alias: 'El Mito del Aire', gender: 'M', nat: 'MX', style: 'Aéreo' },
  { name: 'Tatsuya Kage', alias: 'Sombra de Tokio', gender: 'M', nat: 'JP', style: 'Técnico' },
  { name: 'Dakota Steele', alias: 'Icono Prime', gender: 'F', nat: 'US', style: 'Showman' },
  { name: 'Vega Tormenta', alias: 'Furia Dorada', gender: 'F', nat: 'MX', style: 'Aéreo' },
  { name: 'Magnus Brandt', alias: 'El Coloso del Norte', gender: 'M', nat: 'UK', style: 'Powerhouse' },
  { name: 'Elena Novak', alias: 'La Emperatriz', gender: 'F', nat: 'UK', style: 'Técnico' },
  { name: 'Colt Navarro', alias: 'El Bandido TV', gender: 'M', nat: 'US', style: 'Brawler' },
  { name: 'Aoi Hayashi', alias: 'Relámpago Rojo', gender: 'F', nat: 'JP', style: 'Aéreo' },
];
const STYLES: WrestlingStyle[] = ['Powerhouse', 'Aéreo', 'Técnico', 'Brawler', 'Showman'];
const PERSONALITIES: WrestlerPersonality[] = [
  'Líder Noble',
  'Calculador Frío',
  'Rebelde Imparable',
  'Showman Narcisista',
  'Guerrero Estoico',
  'Temerario Carismático',
  'Veterano Estratega',
  'Bestia Implacable',
];
const COUNTRIES_POOL: CountryCode[] = ['MX', 'US', 'JP', 'UK'];

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  const idx = Math.floor(rng() * arr.length) % arr.length;
  return arr[Math.max(0, idx)];
}

export function deriveCareerEventsSeed(state: CareerState, salt: number): number {
  let h = (state.week * 2654435761 + state.fans + state.prestige * 97 + salt) >>> 0;
  h ^= state.roster.length * 40503;
  return h >>> 0;
}

export function generateDraftClass(
  state: CareerState,
  rng: () => number = createSeededRandom(deriveCareerEventsSeed(state, 101))
): DraftEventState {
  const season = Math.max(1, Math.floor((state.week - 1) / CAREER_EVENTS_CAPS.draftIntervalWeeks) + 1);
  const usedNames = new Set(state.roster.map((w) => w.name.toLowerCase()));
  const prospects: DraftProspect[] = [];

  for (let i = 0; i < CAREER_EVENTS_CAPS.draftProspectCount; i++) {
    const gender: Gender = i % 3 === 0 ? 'F' : 'M';
    let name = '';
    for (let attempt = 0; attempt < 12; attempt++) {
      const first = pick(gender === 'F' ? DRAFT_FIRST_F : DRAFT_FIRST_M, rng);
      const last = pick(DRAFT_LAST, rng);
      const candidate = `${first} ${last}`;
      if (!usedNames.has(candidate.toLowerCase())) {
        name = candidate;
        usedNames.add(candidate.toLowerCase());
        break;
      }
    }
    if (!name) name = `Prospecto ${season}-${i + 1}`;

    const style = pick(STYLES, rng);
    const personality = pick(PERSONALITIES, rng);
    const nationality = pick(COUNTRIES_POOL, rng);
    const age = 19 + Math.floor(rng() * 6);
    const base = 66 + Math.floor(rng() * 14);
    const skill = clamp(base + Math.floor(rng() * 6) - 2, 62, 84);
    const mic = clamp(base + Math.floor(rng() * 10) - 4, 58, 86);
    const charisma = clamp(base + Math.floor(rng() * 10) - 3, 60, 88);
    const ovr = Math.round(skill * 0.45 + mic * 0.25 + charisma * 0.3);
    const potential = clamp(ovr + 8 + Math.floor(rng() * 12), ovr + 4, 96);
    const popularity = clamp(32 + Math.floor(rng() * 24), 28, 62);
    const salary = Math.round((1400 + (ovr - 62) * 140) / 100) * 100;
    const fee = clamp(
      Math.round((CAREER_EVENTS_CAPS.draftMinFee + (potential - 70) * 700) / 1000) * 1000,
      CAREER_EVENTS_CAPS.draftMinFee,
      CAREER_EVENTS_CAPS.draftMaxFee
    );

    prospects.push({
      id: `dp_s${season}_w${state.week}_${i + 1}`,
      name,
      alias: `Promesa ${style}`,
      gender,
      nationality,
      age,
      style,
      personality,
      ovr,
      potential,
      skill,
      mic,
      charisma,
      popularity,
      salary,
      fee,
      drafted: false,
    });
  }

  return {
    season,
    openWeek: state.week,
    active: true,
    picksRemaining: CAREER_EVENTS_CAPS.draftPicksPerSeason,
    prospects,
    draftedIds: [],
  };
}

export function generateGuestStarOffers(
  state: CareerState,
  rng: () => number = createSeededRandom(deriveCareerEventsSeed(state, 202))
): GuestStarOffer[] {
  const pool = [...GUEST_NAMES];
  const offers: GuestStarOffer[] = [];
  for (let i = 0; i < CAREER_EVENTS_CAPS.guestMaxOffers && pool.length > 0; i++) {
    const idx = Math.floor(rng() * pool.length);
    const pickEntry = pool.splice(idx, 1)[0];
    const popularity = clamp(76 + Math.floor(rng() * 18), 74, 94);
    const ovr = clamp(78 + Math.floor(rng() * 14), 76, 92);
    const charisma = clamp(78 + Math.floor(rng() * 16), 76, 95);
    const ratingBonus = Number(
      clamp(0.06 + rng() * 0.08, 0.06, CAREER_EVENTS_CAPS.guestMaxRatingBonus).toFixed(2)
    );
    const fansBonus = clamp(
      Math.round((800 + rng() * 1000) / 100) * 100,
      800,
      CAREER_EVENTS_CAPS.guestMaxFansBonus
    );
    const fee = clamp(
      Math.round((CAREER_EVENTS_CAPS.guestMinFee + (popularity - 74) * 1100) / 1000) * 1000,
      CAREER_EVENTS_CAPS.guestMinFee,
      CAREER_EVENTS_CAPS.guestMaxFee
    );

    offers.push({
      id: `gs_w${state.week}_${i + 1}_${Math.floor(rng() * 9999)}`,
      name: pickEntry.name,
      alias: pickEntry.alias,
      gender: pickEntry.gender,
      nationality: pickEntry.nat,
      style: pickEntry.style,
      ovr,
      popularity,
      charisma,
      fee,
      ratingBonus,
      fansBonus,
      weekExpires: state.week + 3,
      status: 'disponible',
    });
  }
  return offers;
}

/**
 * Advances Draft & Guest Star windows weekly.
 * Returns state unchanged without consuming rng when careerEventsEnabled !== true.
 */
export function tickCareerEventsWeekly(
  state: CareerState,
  rng?: () => number
): { draftState: DraftEventState | undefined; guestStars: GuestStarOffer[] | undefined } {
  if (state.careerEventsEnabled !== true) {
    return { draftState: state.draftState, guestStars: state.guestStars };
  }

  const nextWeek = state.week + 1;
  const localRng = rng ?? createSeededRandom(deriveCareerEventsSeed(state, nextWeek * 31));

  let draftState = state.draftState;
  const shouldOpenDraft =
    !draftState ||
    (nextWeek > draftState.openWeek &&
      nextWeek % CAREER_EVENTS_CAPS.draftIntervalWeeks === 0);
  if (shouldOpenDraft) {
    draftState = generateDraftClass({ ...state, week: nextWeek }, localRng);
  }

  let guestStars = (state.guestStars ?? []).map((g) =>
    g.status === 'disponible' && nextWeek > g.weekExpires
      ? { ...g, status: 'expirada' as const }
      : g
  );
  const hasAvailableGuest = guestStars.some((g) => g.status === 'disponible');
  if (!hasAvailableGuest || nextWeek % CAREER_EVENTS_CAPS.guestRefreshWeeks === 0) {
    guestStars = generateGuestStarOffers({ ...state, week: nextWeek }, localRng);
  }

  return { draftState, guestStars };
}

export function openDraftWindowNow(state: CareerState): {
  ok: boolean;
  nextState: CareerState;
  message: string;
} {
  if (state.draftState && state.draftState.active && state.draftState.picksRemaining > 0) {
    return { ok: false, nextState: state, message: 'Ya hay un Draft activo.' };
  }
  const draftState = generateDraftClass(state);
  return {
    ok: true,
    nextState: { ...state, draftState },
    message: `Draft de Temporada ${draftState.season} abierto (${draftState.prospects.length} prospectos).`,
  };
}

export function refreshGuestStarsNow(state: CareerState): CareerState {
  const guestStars = generateGuestStarOffers(
    state,
    createSeededRandom(deriveCareerEventsSeed(state, state.week * 13 + 777))
  );
  return { ...state, guestStars };
}

export function draftProspectToRoster(
  state: CareerState,
  prospectId: string
): { ok: boolean; nextState: CareerState; message: string } {
  const draft = state.draftState;
  if (!draft || !draft.active) {
    return { ok: false, nextState: state, message: 'No hay un Draft activo ahora mismo.' };
  }
  if (draft.picksRemaining <= 0) {
    return { ok: false, nextState: state, message: 'Ya usaste todos tus turnos de este Draft.' };
  }
  const prospect = draft.prospects.find((p) => p.id === prospectId);
  if (!prospect) {
    return { ok: false, nextState: state, message: 'Prospecto no encontrado.' };
  }
  if (prospect.drafted) {
    return { ok: false, nextState: state, message: 'Este prospecto ya fue seleccionado.' };
  }
  if (state.budget < prospect.fee) {
    return { ok: false, nextState: state, message: 'Presupuesto insuficiente para fichar este prospecto.' };
  }

  const newId = `wr_draft_${draft.season}_${prospect.id}`;
  const wrestler = createCompleteWrestler({
    id: newId,
    name: prospect.name,
    alias: prospect.alias,
    bio: `Talento seleccionado en el Draft de Temporada ${draft.season} (Sem. ${state.week}).`,
    age: prospect.age,
    gender: prospect.gender,
    nationality: prospect.nationality,
    personality: prospect.personality,
    style: prospect.style,
    alignment: prospect.popularity % 2 === 0 ? 'Face' : 'Heel',
    tier: 'Promesa',
    skill: prospect.skill,
    mic: prospect.mic,
    charisma: prospect.charisma,
    popularity: prospect.popularity,
    salary: prospect.salary,
    durationMonths: 12,
    finisher: `Impulso ${prospect.style}`,
    currentPromotionId: 'player',
    currentWeek: state.week,
  });

  const nextPicks = draft.picksRemaining - 1;
  const nextDraft: DraftEventState = {
    ...draft,
    picksRemaining: nextPicks,
    active: nextPicks > 0,
    draftedIds: [...draft.draftedIds, prospect.id],
    prospects: draft.prospects.map((p) => (p.id === prospect.id ? { ...p, drafted: true } : p)),
  };

  const newsItem: WorldNewsItem = {
    id: `wn_draft_${newId}`,
    week: state.week,
    leagueName: state.brand.name,
    country: state.brand.country,
    scope: 'nacional',
    category: 'fichaje',
    headline: `Draft T${draft.season}: ${state.brand.name} ficha a ${prospect.name}`,
    detail: `Prospecto de ${prospect.age} años (${prospect.style}, Pot. ${prospect.potential}) se suma al plantel.`,
    wrestlerId: wrestler.id,
    wrestlerName: wrestler.name,
  };

  return {
    ok: true,
    nextState: {
      ...state,
      budget: state.budget - prospect.fee,
      roster: [...state.roster, wrestler],
      draftState: nextDraft,
      worldNews: [newsItem, ...(state.worldNews ?? [])].slice(0, CAREER_EVENTS_CAPS.maxWorldNews),
    },
    message: `Seleccionado ${prospect.name} en el Draft (-$${prospect.fee.toLocaleString('es-ES')}).`,
  };
}

export function bookGuestStarAppearance(
  state: CareerState,
  offerId: string
): { ok: boolean; nextState: CareerState; message: string } {
  const list = state.guestStars ?? [];
  const offer = list.find((g) => g.id === offerId);
  if (!offer) {
    return { ok: false, nextState: state, message: 'Estrella invitada no encontrada.' };
  }
  if (offer.status !== 'disponible') {
    return { ok: false, nextState: state, message: 'Esta oferta ya no está disponible.' };
  }
  if (state.week > offer.weekExpires) {
    return { ok: false, nextState: state, message: 'Esta oferta de aparición ha expirado.' };
  }
  if (state.budget < offer.fee) {
    return { ok: false, nextState: state, message: 'Presupuesto insuficiente para contratar a esta estrella.' };
  }

  const cappedRatingBonus = clamp(offer.ratingBonus, 0, CAREER_EVENTS_CAPS.guestMaxRatingBonus);
  const cappedFansBonus = clamp(offer.fansBonus, 0, CAREER_EVENTS_CAPS.guestMaxFansBonus);
  const nextMod = Number(
    clamp(
      (state.nextShowRatingMod ?? 0) + cappedRatingBonus,
      -0.5,
      CAREER_EVENTS_CAPS.guestMaxNextShowModTotal
    ).toFixed(2)
  );

  const newsItem: WorldNewsItem = {
    id: `wn_guest_${offer.id}`,
    week: state.week,
    leagueName: state.brand.name,
    country: state.brand.country,
    scope: 'internacional',
    category: 'alianza',
    headline: `Estrella invitada: ${offer.name} aparecerá en ${state.brand.name}`,
    detail: `Aparición especial confirmada (+${cappedRatingBonus.toFixed(2)}★ máx. al próximo show y +${cappedFansBonus} fans).`,
  };

  return {
    ok: true,
    nextState: {
      ...state,
      budget: state.budget - offer.fee,
      fans: state.fans + cappedFansBonus,
      nextShowRatingMod: nextMod,
      guestStars: list.map((g) => (g.id === offerId ? { ...g, status: 'contratada' as const } : g)),
      worldNews: [newsItem, ...(state.worldNews ?? [])].slice(0, CAREER_EVENTS_CAPS.maxWorldNews),
    },
    message: `${offer.name} confirmado para el próximo show (+${cappedRatingBonus.toFixed(2)}★, +${cappedFansBonus} fans).`,
  };
}
