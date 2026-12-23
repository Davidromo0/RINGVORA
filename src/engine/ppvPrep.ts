import { clamp } from '../data/wrestlerFactory';
import { getActiveShowEventContext } from './specialEvents';
import { CareerState, PpvPrepActivityState } from '../types/game';

interface PrepTemplate {
  kind: PpvPrepActivityState['kind'];
  title: (ctx: PrepTemplateCtx) => string;
  subtitle: (ctx: PrepTemplateCtx) => string;
  options: (ctx: PrepTemplateCtx) => PpvPrepActivityState['options'];
}

interface PrepTemplateCtx {
  eventTitle: string;
  city: string;
  brandName: string;
  topStarA: string;
  topStarB: string;
  rivalLeague: string;
}

const PREP_TEMPLATES: PrepTemplate[] = [
  {
    kind: 'conferencia',
    title: (c) => `Conferencia de Prensa · ${c.eventTitle}`,
    subtitle: (c) => `Los medios acreditados en ${c.city} esperan el tono oficial de la gran noche.`,
    options: (c) => [
      {
        id: 'opt_dep',
        label: 'Enfoque deportivo y respeto',
        tone: 'deportivo',
        quote: `"${c.eventTitle} se decidirá sobre la lona, sin excusas."`,
        fansDelta: 1200,
        hypeDelta: 3,
        moraleDelta: 4,
        rivalryHeatDelta: 4,
        cashDelta: 4000,
        prestigeDelta: 1,
        rivalRelationDelta: 5,
        ratingModDelta: 0.05,
        summary: 'La prensa especializada aplaudió la seriedad del evento y los patrocinadores respaldaron la transmisión.',
      },
      {
        id: 'opt_med',
        label: 'Promesa de espectáculo histórico',
        tone: 'mediatico',
        quote: `"Prepárense: ${c.topStarA} y ${c.topStarB} van a reventar las audiencias."`,
        fansDelta: 2400,
        hypeDelta: 6,
        moraleDelta: 2,
        rivalryHeatDelta: 8,
        cashDelta: 7500,
        prestigeDelta: 0,
        rivalRelationDelta: 0,
        ratingModDelta: 0.04,
        summary: 'La rueda de prensa se volvió tendencia nacional y disparó la venta de entradas de última hora.',
      },
      {
        id: 'opt_prov',
        label: `Dardo directo a ${c.rivalLeague}`,
        tone: 'provocador',
        quote: `"Nadie en ${c.rivalLeague} puede igualar lo que presentamos en ${c.city}."`,
        fansDelta: 1900,
        hypeDelta: 8,
        moraleDelta: 3,
        rivalryHeatDelta: 12,
        cashDelta: 5000,
        prestigeDelta: 0,
        rivalRelationDelta: -10,
        ratingModDelta: 0.07,
        summary: 'Las declaraciones incendiaron el debate mundial y elevaron la expectación al máximo.',
      },
    ],
  },
  {
    kind: 'careo_verbal',
    title: (c) => `Cara a Cara Estelar: ${c.topStarA} vs ${c.topStarB}`,
    subtitle: (c) => `Ambos protagonistas exigen un segmento final antes de sonar la campana en ${c.eventTitle}.`,
    options: (c) => [
      {
        id: 'opt_dep',
        label: 'Arbitraje estricto con seguridad',
        tone: 'deportivo',
        quote: `"Que las palabras vendan el duelo, pero sin llegar a las manos antes de tiempo."`,
        fansDelta: 1100,
        hypeDelta: 4,
        moraleDelta: 3,
        rivalryHeatDelta: 7,
        cashDelta: 0,
        prestigeDelta: 1,
        rivalRelationDelta: 0,
        ratingModDelta: 0.05,
        summary: 'La tensión controlada protegió el físico de las estrellas y dejó al público al borde del asiento.',
      },
      {
        id: 'opt_med',
        label: 'Firma pública de contrato con cámaras',
        tone: 'mediatico',
        quote: `"Firmemos frente a toda la prensa de ${c.city}."`,
        fansDelta: 2100,
        hypeDelta: 7,
        moraleDelta: 2,
        rivalryHeatDelta: 11,
        cashDelta: 6000,
        prestigeDelta: 0,
        rivalRelationDelta: 0,
        ratingModDelta: 0.06,
        summary: 'El careo televisado sumó millones de impresiones digitales y ventas de mercancía.',
      },
      {
        id: 'opt_prov',
        label: 'Dejar que el caos estalle sin guardia',
        tone: 'provocador',
        quote: `"Si no aguantan la presión, que lo demuestren aquí mismo."`,
        fansDelta: 2700,
        hypeDelta: 10,
        moraleDelta: -2,
        rivalryHeatDelta: 16,
        cashDelta: 2500,
        prestigeDelta: 0,
        rivalRelationDelta: 0,
        ratingModDelta: 0.08,
        summary: 'La trifulca en el escenario obligó a separar a los rivales entre ovaciones y abucheos ensordecedores.',
      },
    ],
  },
  {
    kind: 'campana_hype',
    title: (c) => `Campaña de Hype · ${c.city}`,
    subtitle: (c) => `Activa la presencia urbana y digital de ${c.brandName} en las horas previas a ${c.eventTitle}.`,
    options: (c) => [
      {
        id: 'opt_dep',
        label: 'Encuentro comunitario con aficionados',
        tone: 'deportivo',
        quote: `"Cercanía real con quienes llenan cada arena en ${c.city}."`,
        fansDelta: 2200,
        hypeDelta: 4,
        moraleDelta: 5,
        rivalryHeatDelta: 0,
        cashDelta: 3000,
        prestigeDelta: 1,
        rivalRelationDelta: 4,
        ratingModDelta: 0.02,
        summary: 'La ciudad respondió con cariño, mejorando la moral del vestidor y la imagen de marca.',
      },
      {
        id: 'opt_med',
        label: 'Despliegue masivo en pantallas y redes',
        tone: 'mediatico',
        quote: `"Que toda la ciudad sepa que esta noche es ${c.eventTitle}."`,
        fansDelta: 3200,
        hypeDelta: 8,
        moraleDelta: 1,
        rivalryHeatDelta: 4,
        cashDelta: -4500,
        prestigeDelta: 0,
        rivalRelationDelta: 0,
        ratingModDelta: 0.04,
        summary: 'La campaña saturó los medios locales y aseguró boletaje prácticamente agotado.',
      },
      {
        id: 'opt_prov',
        label: 'Vallas provocadoras frente a la arena rival',
        tone: 'provocador',
        quote: `"La verdadera lucha libre se vive en ${c.brandName}."`,
        fansDelta: 2600,
        hypeDelta: 9,
        moraleDelta: 2,
        rivalryHeatDelta: 9,
        cashDelta: -2500,
        prestigeDelta: 0,
        rivalRelationDelta: -8,
        ratingModDelta: 0.05,
        summary: 'La jugada mediática robó titulares a la competencia y agitó al público fanático.',
      },
    ],
  },
  {
    kind: 'anuncio_corporativo',
    title: (c) => `Activación de Patrocinadores · ${c.eventTitle}`,
    subtitle: () => `Los socios comerciales quieren presencia estratégica durante la cartelera especial.`,
    options: (c) => [
      {
        id: 'opt_dep',
        label: 'Integración discreta de prestigio',
        tone: 'deportivo',
        quote: `"El ring es sagrado; la marca brilla en la transmisión elegante."`,
        fansDelta: 900,
        hypeDelta: 2,
        moraleDelta: 2,
        rivalryHeatDelta: 0,
        cashDelta: 10000,
        prestigeDelta: 1,
        rivalRelationDelta: 0,
        ratingModDelta: 0.03,
        summary: 'Ingreso comercial limpio sin interferir con el ritmo dramático del show.',
      },
      {
        id: 'opt_med',
        label: 'Paquete premium VIP con firmas',
        tone: 'mediatico',
        quote: `"Experiencia de lujo para marcas y fanáticos en ${c.city}."`,
        fansDelta: 1600,
        hypeDelta: 5,
        moraleDelta: 0,
        rivalryHeatDelta: 2,
        cashDelta: 19500,
        prestigeDelta: 0,
        rivalRelationDelta: 2,
        ratingModDelta: 0.01,
        summary: 'Los patrocinadores aumentaron su inversión y cubrieron buena parte del costo de producción.',
      },
      {
        id: 'opt_prov',
        label: 'Bono de taquilla al ganador estelar',
        tone: 'provocador',
        quote: `"El vencedor entre ${c.topStarA} y ${c.topStarB} se lleva un cheque histórico."`,
        fansDelta: 1900,
        hypeDelta: 7,
        moraleDelta: 3,
        rivalryHeatDelta: 10,
        cashDelta: 13500,
        prestigeDelta: 0,
        rivalRelationDelta: 0,
        ratingModDelta: 0.05,
        summary: 'El incentivo económico elevó la intensidad competitiva del vestidor y el interés del público.',
      },
    ],
  },
  {
    kind: 'conflicto_backstage',
    title: () => `Tensión en Vestidores antes del PPV`,
    subtitle: (c) => `El nerviosismo previo a ${c.eventTitle} provocó un roce entre veteranos y jóvenes por el orden de la cartelera.`,
    options: () => [
      {
        id: 'opt_dep',
        label: 'Reunión rápida y reparto justo',
        tone: 'deportivo',
        quote: `"Todos brillan cuando el evento entero hace historia."`,
        fansDelta: 500,
        hypeDelta: 1,
        moraleDelta: 7,
        rivalryHeatDelta: 2,
        cashDelta: 0,
        prestigeDelta: 0,
        rivalRelationDelta: 0,
        ratingModDelta: 0.04,
        summary: 'El liderazgo calmado unió al vestidor y mejoró la química para la función.',
      },
      {
        id: 'opt_med',
        label: 'Grabar la discusión para el documental',
        tone: 'mediatico',
        quote: `"El realismo backstage vende más que mil promos."`,
        fansDelta: 1800,
        hypeDelta: 6,
        moraleDelta: -2,
        rivalryHeatDelta: 9,
        cashDelta: 4500,
        prestigeDelta: 0,
        rivalRelationDelta: 0,
        ratingModDelta: 0.03,
        summary: 'Las imágenes encendieron las redes sociales y dieron contexto dramático a la noche.',
      },
      {
        id: 'opt_prov',
        label: 'Canalizar el rencor en un reto oficial',
        tone: 'provocador',
        quote: `"Si hay cuentas pendientes, se resuelven con las cámaras encendidas."`,
        fansDelta: 1500,
        hypeDelta: 7,
        moraleDelta: 1,
        rivalryHeatDelta: 14,
        cashDelta: 0,
        prestigeDelta: 0,
        rivalRelationDelta: 0,
        ratingModDelta: 0.07,
        summary: 'La fricción real se convirtió en combustible narrativo directo para el evento.',
      },
    ],
  },
  {
    kind: 'evento_ciudad',
    title: (c) => `Festival y Alfombra Roja · ${c.city}`,
    subtitle: (c) => `La ciudad anfitriona celebra la llegada de ${c.eventTitle} con medios internacionales.`,
    options: (c) => [
      {
        id: 'opt_dep',
        label: 'Homenaje a leyendas locales',
        tone: 'deportivo',
        quote: `"Honramos la historia que hizo posible llenar esta arena."`,
        fansDelta: 1700,
        hypeDelta: 4,
        moraleDelta: 5,
        rivalryHeatDelta: 0,
        cashDelta: 2000,
        prestigeDelta: 1,
        rivalRelationDelta: 6,
        ratingModDelta: 0.04,
        summary: 'El gesto emocionó a los veteranos y sumó prestigio institucional a tu marca.',
      },
      {
        id: 'opt_med',
        label: 'Gala de alfombra roja con celebridades',
        tone: 'mediatico',
        quote: `"${c.eventTitle} trasciende el ring y toma la cultura popular."`,
        fansDelta: 2900,
        hypeDelta: 7,
        moraleDelta: 3,
        rivalryHeatDelta: 4,
        cashDelta: 9000,
        prestigeDelta: 1,
        rivalRelationDelta: 0,
        ratingModDelta: 0.03,
        summary: 'Cobertura masiva en televisión generalista e impulso claro en nuevos aficionados.',
      },
      {
        id: 'opt_prov',
        label: 'Emboscada sorpresa en la alfombra roja',
        tone: 'provocador',
        quote: `"Nadie está a salvo ni siquiera fuera de la arena."`,
        fansDelta: 2500,
        hypeDelta: 10,
        moraleDelta: -1,
        rivalryHeatDelta: 15,
        cashDelta: 3500,
        prestigeDelta: 0,
        rivalRelationDelta: -4,
        ratingModDelta: 0.08,
        summary: 'El clip se volvió viral al instante y convirtió la expectativa en urgencia total.',
      },
    ],
  },
];

function simpleSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function ensurePpvPrepActivities(state: CareerState): PpvPrepActivityState[] {
  const ctx = getActiveShowEventContext(state);
  if (!ctx.isPPV && state.week % 4 !== 0) return [];
  if (
    state.ppvPrepWeek === state.week &&
    Array.isArray(state.ppvPrepActivities) &&
    state.ppvPrepActivities.length > 0
  ) {
    return state.ppvPrepActivities;
  }

  const sortedRoster = [...state.roster].sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70));
  const hotRivalry = [...(state.rivalries ?? [])]
    .filter((r) => !r.resolved)
    .sort((a, b) => b.heat - a.heat)[0];
  const rivA = hotRivalry ? state.roster.find((w) => w.id === hotRivalry.wrestlerAId) : undefined;
  const rivB = hotRivalry ? state.roster.find((w) => w.id === hotRivalry.wrestlerBId) : undefined;
  const topStarA = rivA?.name ?? sortedRoster[0]?.name ?? 'Figura Estelar';
  const topStarB = rivB?.name ?? sortedRoster[1]?.name ?? 'Retador #1';
  const rivalLeague =
    [...state.leagues].sort((a, b) => b.prestige - a.prestige)[0]?.shortCode ?? 'la competencia';

  const tCtx: PrepTemplateCtx = {
    eventTitle: ctx.eventTitle,
    city: ctx.city,
    brandName: state.brand.name,
    topStarA,
    topStarB,
    rivalLeague,
  };

  // Pick 3 distinct, non-repeating activities rotating by week & event seed
  const seed = simpleSeed(`${state.week}:${ctx.showType}:${ctx.eventTitle}`);
  const pool = [...PREP_TEMPLATES];
  const chosen: PrepTemplate[] = [];
  for (let i = 0; i < 3 && pool.length > 0; i += 1) {
    const idx = (seed + i * 2) % pool.length;
    chosen.push(pool.splice(idx, 1)[0]);
  }

  return chosen.map((tpl, idx) => ({
    id: `ppv_prep_${state.week}_${tpl.kind}_${idx}`,
    week: state.week,
    eventTitle: ctx.eventTitle,
    kind: tpl.kind,
    title: tpl.title(tCtx),
    subtitle: tpl.subtitle(tCtx),
    completed: false,
    options: tpl.options(tCtx),
  }));
}

export function resolvePpvPrepActivity(
  state: CareerState,
  activityId: string,
  optionId: string
): CareerState {
  const activities = ensurePpvPrepActivities(state);
  const target = activities.find((a) => a.id === activityId);
  if (!target || target.completed) return state;
  const option = target.options.find((o) => o.id === optionId);
  if (!option) return state;

  const updatedActivities = activities.map((a) =>
    a.id === activityId
      ? {
          ...a,
          completed: true,
          chosenOptionId: option.id,
          summaryText: option.summary,
        }
      : a
  );

  // Boost hottest active rivalry if any
  let updatedRivalries = state.rivalries;
  if (option.rivalryHeatDelta !== 0 && state.rivalries.length > 0) {
    const hotIdx = state.rivalries.reduce(
      (bestIdx, cur, idx, arr) =>
        !cur.resolved && (bestIdx === -1 || cur.heat > arr[bestIdx].heat) ? idx : bestIdx,
      -1
    );
    if (hotIdx >= 0) {
      updatedRivalries = state.rivalries.map((r, idx) =>
        idx === hotIdx ? { ...r, heat: clamp(r.heat + option.rivalryHeatDelta, 0, 100) } : r
      );
    }
  }

  // Adjust top rival GM relation if applicable
  let updatedGmLeagueRels = state.gmLeagueRelations;
  if (option.rivalRelationDelta !== 0 && state.leagues.length > 0) {
    const topLeague = [...state.leagues].sort((a, b) => b.prestige - a.prestige)[0];
    if (topLeague && state.gmLeagueRelations?.[topLeague.id]) {
      const prev = state.gmLeagueRelations[topLeague.id];
      const nextScore = clamp(prev.score + option.rivalRelationDelta, -100, 100);
      updatedGmLeagueRels = {
        ...state.gmLeagueRelations,
        [topLeague.id]: { ...prev, score: nextScore },
      };
    }
  }

  const updatedRoster =
    option.moraleDelta !== 0
      ? state.roster.map((w) => ({
          ...w,
          morale: clamp(w.morale + option.moraleDelta, 10, 100),
        }))
      : state.roster;

  return {
    ...state,
    ppvPrepWeek: state.week,
    ppvPrepActivities: updatedActivities,
    fans: Math.max(4000, state.fans + option.fansDelta),
    budget: state.budget + option.cashDelta,
    prestige: clamp(state.prestige + option.prestigeDelta, 1, 100),
    nextShowCrowdMod: Number((state.nextShowCrowdMod + option.hypeDelta / 100).toFixed(3)),
    nextShowRatingMod: Number((state.nextShowRatingMod + option.ratingModDelta).toFixed(3)),
    roster: updatedRoster,
    rivalries: updatedRivalries,
    gmLeagueRelations: updatedGmLeagueRels,
  };
}
