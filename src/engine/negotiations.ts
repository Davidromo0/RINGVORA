import {
  CardPosition,
  Championship,
  CompanyTransferDecision,
  ContractAlertLevel,
  ContractClause,
  ContractInterestMotive,
  ContractInterestResult,
  CountryCode,
  DifficultyMode,
  MarketMemoryEntry,
  MarketMemoryState,
  RivalPromotion,
  Rivalry,
  TransferOfferTerms,
  Wrestler,
  WrestlerEventAlert,
  WrestlerNegotiationDecision,
  WrestlerNegotiationOffer,
} from '../types/game';
import {
  WEEKS_PER_MONTH,
  clamp,
  engineRandom,
  getContractAlertLevel,
} from '../data/wrestlerFactory';
import { getDifficultyEconomyProfile } from '../data/brands';
import { getStarRetentionPressure } from './progressionBalance';

export const CONTRACT_INTEREST_THRESHOLDS = {
  accept: 66,
  needTime: 57,
  counter: 43,
} as const;

export type NegotiationVoiceCategory =
  | 'accepted'
  | 'counter_money'
  | 'counter_role'
  | 'counter_schedule'
  | 'need_time'
  | 'rejected_money'
  | 'rejected_project'
  | 'rejected_trust';

export const VOICE_VARIANTS_PER_CATEGORY = 8;

const VOICE_FALLBACK_TEXT: Record<
  NegotiationVoiceCategory,
  { thought: string; quote: string; decision: string }[]
> = {
  accepted: [
    { thought: 'Me valoraron con seriedad; toca responder en el ring.', quote: 'Me convenciste. El proyecto encaja con lo que busco.', decision: 'Firma cerrada por acuerdo total en cifras y rol.' },
    { thought: 'Por fin veo una directiva que apuesta por mi nombre.', quote: 'Cuenten conmigo: voy a darlo todo en cada cartelera.', decision: 'Propuesta aceptada con entusiasmo.' },
    { thought: 'Contrato justo y proyecto claro. Decisión fácil.', quote: 'Listo para firmar y poner mi firma en alto.', decision: 'Acuerdo sellado sin fricciones.' },
    { thought: 'Esto refleja el trabajo que vengo haciendo.', quote: 'Acepto. Es momento de escribir mi mejor etapa aquí.', decision: 'Condiciones económicas y deportivas validadas.' },
    { thought: 'Siento respaldo real del vestidor y del GM.', quote: 'Tenemos trato. Nos vemos en el centro del ring.', decision: 'Aprobación inmediata por confianza mutua.' },
    { thought: 'Estabilidad económica y vitrina competitiva.', quote: 'Me quedo tranquilo con lo acordado; a competir.', decision: 'El paquete cubre sus prioridades contractuales.' },
    { thought: 'Superó mis expectativas en lo importante.', quote: 'Acepto la oferta. No se van a arrepentir.', decision: 'Interés por encima del umbral de aceptación.' },
    { thought: 'Un paso firme para consolidar mi carrera.', quote: 'Perfecto. Hagámoslo oficial cuanto antes.', decision: 'Cierre positivo en todos los ejes clave.' },
  ],
  counter_money: [
    { thought: 'El interés es real, pero el cheque aún se queda corto.', quote: 'Si suben un poco el sueldo y el bono, lo cerramos.', decision: 'Contraoferta centrada en mejora salarial.' },
    { thought: 'Conozco mi valor en taquilla y no voy a regalarlo.', quote: 'Acerquen las cifras a lo que genero y firmo hoy.', decision: 'Exige ajuste económico para alcanzar su valoración.' },
    { thought: 'Me gusta el proyecto, aunque el bolsillo también manda.', quote: 'Vamos bien, solo falta mejorar el paquete económico.', decision: 'Diferencia económica moderada bloquea la firma.' },
    { thought: 'Otros mercados están pagando más por mi perfil.', quote: 'Compitan en salario con el mercado y hablamos serio.', decision: 'Presión salarial impide aceptar la cifra actual.' },
    { thought: 'No pido locuras, solo justicia salarial.', quote: 'Ajusten el salario base y me tendrán al cien.', decision: 'Reclama prima coherente con su estatus.' },
    { thought: 'Mi nombre vende boletos y debe reflejarse en nómina.', quote: 'El respeto empieza en la cifra semanal.', decision: 'Pide mejora directa en remuneración.' },
    { thought: 'Estamos cerca en números, no en el punto final.', quote: 'Estiren un poco más la oferta y estampo la firma.', decision: 'Contraoferta económica alcanzable.' },
    { thought: 'Puedo ceder en extras si el salario responde.', quote: 'Compensen la cifra semanal y dejamos el trato listo.', decision: 'Solicita compensación financiera adicional.' },
  ],
  counter_role: [
    { thought: 'No acepto retroceder de plano en la cartelera.', quote: 'Necesito garantías reales de mi lugar en el show.', decision: 'Contraoferta enfocada en rol y estatus.' },
    { thought: 'El dinero sirve, pero sin foco se apaga mi carrera.', quote: 'Asegúrenme protagonismo y el acuerdo fluye.', decision: 'Solicita mejora de posición en cartelera.' },
    { thought: 'Quiero competir por oro, no rellenar carteleras.', quote: 'Incluyan un plan titular claro para cerrar el trato.', decision: 'Demanda ambición deportiva por escrito.' },
    { thought: 'Mi estatus exige estar en los combates grandes.', quote: 'Protejan mi lugar en la parte alta del cartel.', decision: 'Reclama estatus acorde a su reputación.' },
    { thought: 'Una promesa verbal no me alcanza esta vez.', quote: 'Pongan el rol prometido en el contrato.', decision: 'Requiere garantía contractual de protagonismo.' },
    { thought: 'Estoy listo para cargar la empresa en los hombros.', quote: 'Denme la vitrina que me gané y firmo ya.', decision: 'Solicita proyección estelar o titular.' },
    { thought: 'Me importa cómo me verá el público cada semana.', quote: 'Mejor rol en pantalla y llegamos a un acuerdo.', decision: 'Busca alineación entre estatus y booking.' },
    { thought: 'Busco legado, no solo cobrar la semana.', quote: 'Aseguren mi camino al cinturón y cerramos hoy.', decision: 'Prioriza garantías deportivas sobre el resto.' },
  ],
  counter_schedule: [
    { thought: 'A estas alturas necesito dosificar el cuerpo.', quote: 'Ajusten las fechas mensuales y extendemos sin problema.', decision: 'Solicita calendario más sostenible.' },
    { thought: 'Prefiero menos desgaste para rendir al máximo en PPV.', quote: 'Con un calendario cuidado les doy mi mejor versión.', decision: 'Pide reducir fechas al mes para firmar.' },
    { thought: 'No quiero lesionarme por sobrecarga evitable.', quote: 'Bajen un poco la carga semanal y estamos hechos.', decision: 'Exige protección física en el calendario.' },
    { thought: 'El equilibrio entre ring y descanso es clave para mí.', quote: 'Incluyan fechas reducidas y cuentan conmigo.', decision: 'Condiciona la firma a menor desgaste.' },
    { thought: 'Puedo ser pieza clave sin luchar cada semana.', quote: 'Cuídenme la agenda y aseguro grandes combates.', decision: 'Contraoferta centrada en fechas por mes.' },
    { thought: 'Mi experiencia rinde mejor con pausas medidas.', quote: 'Revisen el número de apariciones y firmamos.', decision: 'Demanda calendario acorde a su edad/rol.' },
    { thought: 'Menos fechas pero de mayor impacto comercial.', quote: 'Apuesten por calidad de apariciones, no volumen.', decision: 'Prefiere rotación más espaciada.' },
    { thought: 'La familia y la salud también pesan en la firma.', quote: 'Dénme respiro en el calendario y acepto el resto.', decision: 'Requiere cláusula de calendario reducido.' },
  ],
  need_time: [
    { thought: 'Casi me convencen; falta pulir un detalle final.', quote: 'Estamos muy cerca. Solo revisemos un último ajuste.', decision: 'Pide un retoque menor antes de firmar.' },
    { thought: 'La base es buena, mi agente sugiere revisar el bono.', quote: 'Vamos en la dirección correcta, falta cerrar lo fino.', decision: 'Interés alto; negociación en recta final.' },
    { thought: 'Me atrae mucho la propuesta, quiero dormir tranquilo.', quote: 'Pulamos esos detalles y lo hacemos oficial.', decision: 'Faltan garantías menores para aceptar.' },
    { thought: 'Solo separan pequeñas cifras del apretón de manos.', quote: 'Un empujón más y no le doy más vueltas.', decision: 'Muy próximo al umbral de aceptación.' },
    { thought: 'El proyecto me gusta más de lo que esperaba.', quote: 'Dame margen para revisar el cierre con calma.', decision: 'Pide tiempo para ajustar términos finales.' },
    { thought: 'Un pequeño gesto de la directiva cierra esto hoy.', quote: 'Casi trato hecho; solo afinemos el contrato.', decision: 'Revisión final sin objeciones graves.' },
    { thought: 'Confío en que llegaremos a punto medio.', quote: 'Me interesa firmar, ajustemos el último punto.', decision: 'Propuesta competitiva pendiente de retoque.' },
    { thought: 'Si cumplen ese detalle extra, digo que sí.', quote: 'Déjame confirmar un ajuste puntual y firmamos.', decision: 'Acuerdo encaminado a corto plazo.' },
  ],
  rejected_money: [
    { thought: 'Esta cifra no refleja mi recorrido en absoluto.', quote: 'Con todo respeto, estamos demasiado lejos en salario.', decision: 'Rechazo por diferencia económica amplia.' },
    { thought: 'Aceptar esto sería devaluar mi propio nombre.', quote: 'No puedo firmar por debajo de mi piso de mercado.', decision: 'Oferta salarial insuficiente.' },
    { thought: 'Ni siquiera cubre lo que espero del mercado libre.', quote: 'Prefiero escuchar otras propuestas antes que firmar esto.', decision: 'Descarta oferta por falta de competitividad.' },
    { thought: 'Siento que subestiman mi aporte en taquilla.', quote: 'Cuando valoren mi trabajo en nómina volvemos a hablar.', decision: 'Brecha salarial impide negociar.' },
    { thought: 'La economía no cuadra ni con los bonos incluidos.', quote: 'Gracias por el interés, pero no llega a mis números.', decision: 'Rechazada por compensación baja.' },
    { thought: 'No voy a firmar un contrato que me perjudique.', quote: 'Esta propuesta se queda corta por mucho.', decision: 'Diferencia financiera no subsanable ahora.' },
    { thought: 'Hay empresas dispuestas a pagar bastante más.', quote: 'Si buscan ahorro, yo no soy la pieza adecuada.', decision: 'El mercado ofrece condiciones superiores.' },
    { thought: 'Demasiado riesgo para tan poca recompensa.', quote: 'Declino la oferta. Busco una valoración real.', decision: 'Rechazo directo por bajo incentivo económico.' },
  ],
  rejected_project: [
    { thought: 'Este rumbo deportivo no coincide con mis metas.', quote: 'No veo el proyecto adecuado para este momento de mi carrera.', decision: 'Rechazo por falta de encaje deportivo.' },
    { thought: 'Necesito un escenario distinto para crecer.', quote: 'Prefiero buscar un vestidor que impulse mi estilo.', decision: 'Incompatibilidad de proyecto y ambición.' },
    { thought: 'El prestigio y la vitrina aún no me convencen.', quote: 'Ahora mismo apunto a retos más grandes.', decision: 'Diferencia de nivel competitivo o prestigio.' },
    { thought: 'Aquí sentiría que mi carrera se estanca.', quote: 'Con respeto, debo rechazar para cuidar mi proyección.', decision: 'No percibe proyección suficiente.' },
    { thought: 'La motivación principal no queda cubierta.', quote: 'No es solo dinero: busco otro tipo de reto.', decision: 'Desalineación con su motivación personal.' },
    { thought: 'Prefiero mantener mis opciones abiertas.', quote: 'No veo mi lugar en este plan creativo.', decision: 'Rechazada por falta de garantías deportivas.' },
    { thought: 'Mi estilo merece una apuesta más clara.', quote: 'Declino la oferta hasta ver un proyecto sólido.', decision: 'Falta de atractivo estratégico.' },
    { thought: 'El momento no es el ideal para unir caminos.', quote: 'Mejor seguimos por rutas separadas esta temporada.', decision: 'Decisión de rechazar por visión de carrera.' },
  ],
  rejected_trust: [
    { thought: 'No puedo olvidar promesas que nunca llegaron.', quote: 'Sin confianza en la directiva no hay contrato posible.', decision: 'Rechazo por deterioro de confianza.' },
    { thought: 'Ya me decepcionaron antes; no repito el error.', quote: 'Prefiero empezar de cero en otro lugar.', decision: 'Promesas incumplidas bloquean la renovación.' },
    { thought: 'Las palabras aquí han perdido peso para mí.', quote: 'No voy a firmar promesas vacías otra vez.', decision: 'Confianza con la directiva bajo mínimos.' },
    { thought: 'La relación profesional está demasiado gastada.', quote: 'Lo mejor para ambos es tomar distancia.', decision: 'Fractura en la relación GM-talento.' },
    { thought: 'Siento falta de respeto en el trato reciente.', quote: 'Rechazo la oferta; prefiero salir al mercado.', decision: 'Desgaste moral impide continuidad.' },
    { thought: 'Necesito un aire nuevo donde cumplan su palabra.', quote: 'Con esta directiva ya no veo futuro común.', decision: 'Decide explorar el mercado libre.' },
    { thought: 'Incluso con mejoras, la herida sigue abierta.', quote: 'Mi decisión es firme: no extiendo el vínculo.', decision: 'Confianza insuficiente para renovar.' },
    { thought: 'Mi tranquilidad vale más que este contrato.', quote: 'No acepto. Gracias por los años aquí.', decision: 'Cierre negativo por baja satisfacción histórica.' },
  ],
};

export function createDefaultMarketMemory(): MarketMemoryState {
  return {
    rejectedOffers: [],
    priorNegotiations: [],
    deals: [],
    recentVariantKeys: [],
    companyCooldowns: {},
  };
}

export function pruneMarketMemory(
  memory: MarketMemoryState | undefined,
  currentWeek: number
): MarketMemoryState {
  const base = memory ?? createDefaultMarketMemory();
  const nextCooldowns: Record<string, number> = {};
  for (const [k, untilWeek] of Object.entries(base.companyCooldowns ?? {})) {
    if (untilWeek > currentWeek) nextCooldowns[k] = untilWeek;
  }
  return {
    rejectedOffers: (base.rejectedOffers ?? []).filter((e) => e.expiresWeek > currentWeek).slice(0, 60),
    priorNegotiations: (base.priorNegotiations ?? []).filter((e) => e.expiresWeek > currentWeek).slice(0, 60),
    deals: (base.deals ?? []).slice(0, 80),
    recentVariantKeys: (base.recentVariantKeys ?? []).slice(-5),
    companyCooldowns: nextCooldowns,
  };
}

export function isMarketOfferOnCooldown(
  memory: MarketMemoryState | undefined,
  leagueId: string,
  wrestlerId: string,
  currentWeek: number
): boolean {
  if (!memory) return false;
  const pairKey = `${leagueId}::${wrestlerId}`;
  const until = memory.companyCooldowns?.[pairKey];
  return typeof until === 'number' && until > currentWeek;
}

export function recordMarketMemoryEntry(
  memory: MarketMemoryState | undefined,
  entry: MarketMemoryEntry,
  currentWeek: number,
  cooldownWeeks = 0
): MarketMemoryState {
  const pruned = pruneMarketMemory(memory, currentWeek);
  const nextCooldowns = { ...pruned.companyCooldowns };
  if (entry.leagueId && cooldownWeeks > 0) {
    nextCooldowns[`${entry.leagueId}::${entry.wrestlerId}`] = Math.max(
      nextCooldowns[`${entry.leagueId}::${entry.wrestlerId}`] ?? 0,
      currentWeek + cooldownWeeks
    );
  }
  if (entry.kind === 'rejected_incoming' || entry.kind === 'walked_away') {
    return {
      ...pruned,
      rejectedOffers: [entry, ...pruned.rejectedOffers].slice(0, 60),
      companyCooldowns: nextCooldowns,
    };
  }
  if (entry.kind === 'rejected_negotiation') {
    return {
      ...pruned,
      priorNegotiations: [entry, ...pruned.priorNegotiations].slice(0, 60),
      companyCooldowns: nextCooldowns,
    };
  }
  return {
    ...pruned,
    deals: [entry, ...pruned.deals].slice(0, 80),
    companyCooldowns: nextCooldowns,
  };
}

export function pushRecentVariantKey(
  memory: MarketMemoryState | undefined,
  variantKey: string,
  currentWeek = 1
): MarketMemoryState {
  const pruned = pruneMarketMemory(memory, currentWeek);
  return {
    ...pruned,
    recentVariantKeys: [...pruned.recentVariantKeys.filter((k) => k !== variantKey), variantKey].slice(-5),
  };
}

export function selectNegotiationVoice(
  category: NegotiationVoiceCategory,
  seedStr: string,
  recentVariantKeys: string[] = []
): { variantKey: string; privateThought: string; spokenQuote: string; decisionNote: string } {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  const recentSet = new Set(recentVariantKeys.slice(-5));
  const candidates: number[] = [];
  for (let i = 0; i < VOICE_VARIANTS_PER_CATEGORY; i++) {
    const idx = ((hash + i) % VOICE_VARIANTS_PER_CATEGORY) + 1;
    const key = `neg.voice.${category}.v${idx}`;
    if (!recentSet.has(key)) candidates.push(idx);
  }
  const chosenIdx = candidates.length > 0 ? candidates[0] : (hash % VOICE_VARIANTS_PER_CATEGORY) + 1;
  const variantKey = `neg.voice.${category}.v${chosenIdx}`;
  const fallback = VOICE_FALLBACK_TEXT[category][chosenIdx - 1];
  return {
    variantKey,
    privateThought: fallback.thought,
    spokenQuote: fallback.quote,
    decisionNote: fallback.decision,
  };
}

const POSITION_ORDER: Record<CardPosition, number> = {
  Desarrollo: 1,
  Apertura: 2,
  'Media Cartelera': 3,
  'Co-Estelar': 4,
  Estelar: 5,
};

export function calculateMarketValue(
  w: Wrestler,
  employerPrestige = 55,
  currentWeek = 1
): number {
  const baseQuality = w.skill * 0.45 + w.popularity * 0.4 + w.charisma * 0.15;
  // Steep elite valuation curve: prospects stay reachable (~$60k-$120k),
  // breakout stars transform small-company budgets (~$380k-$620k),
  // and prime world champions command blockbuster fees ($800k-$1.5M+).
  const rawBase = Math.pow(Math.max(40, baseQuality), 3.15) * 0.21;

  const ageFactor =
    w.age <= 22
      ? 1.24
      : w.age <= 27
      ? 1.32
      : w.age <= 32
      ? 1.2
      : w.age <= 37
      ? 0.9
      : 0.58;

  const weeksLeft = Math.max(
    0,
    w.contract ? w.contract.expiryWeek - currentWeek : w.contractWeeks
  );
  const contractFactor =
    weeksLeft === 0
      ? 0.28
      : weeksLeft <= 12
      ? 0.56
      : weeksLeft <= 24
      ? 0.85
      : weeksLeft >= 48
      ? 1.3
      : 1.04;

  const isChamp = Boolean((w.titlesHeld?.length ?? 0) > 0 || w.titleHeld);
  const titleFactor = isChamp ? 1.48 : 1.0;
  const starFactor =
    w.cardPosition === 'Estelar'
      ? 1.36
      : w.cardPosition === 'Co-Estelar'
      ? 1.15
      : 0.95;
  // Narrower prestige factor so small companies capture fair value when selling developed stars
  const prestigeFactor = 0.84 + (employerPrestige / 100) * 0.52;

  return Math.round(
    (rawBase * ageFactor * contractFactor * titleFactor * starFactor * prestigeFactor) / 1000
  ) * 1000;
}

export interface WrestlerNegotiationProfile {
  expectedSalary: number;
  expectedSigningBonus: number;
  expectedWinBonus: number;
  preferredMonths: number;
  preferredPosition: CardPosition;
  preferredDatesPerMonth: number;
  valuedClauses: ContractClause[];
  dealBreakers: string[];
  motivationPitch: string;
  competingPressureSalary: number;
  topCompetingLeagueName?: string;
  renewalCapApplied?: boolean;
  renewalMotives?: ContractInterestMotive[];
}

export function getExpectedSalary(
  w: Wrestler,
  targetPrestige: number,
  isTopLeagueOffer: boolean,
  difficulty: DifficultyMode = 'normal'
): number {
  const eco = getDifficultyEconomyProfile(difficulty);
  const qualityAnchor = Math.round(w.skill * 52 + w.popularity * 32 + w.charisma * 8);
  const marketSalary = Math.max(w.salary, qualityAnchor);
  const greedMult = 0.88 + (w.psychology.financialGreed / 100) * 0.36;
  const prestigeMult = 0.92 + (targetPrestige / 100) * 0.25;
  const topBonus = isTopLeagueOffer ? 1.08 : 1.0;
  const motivationMult =
    w.motivation === 'Dinero'
      ? 1.12
      : w.motivation === 'Legado' && targetPrestige >= 72
      ? 0.94
      : w.motivation === 'Lealtad' && w.age >= 34
      ? 0.96
      : w.motivation === 'Desarrollo' && w.age <= 24
      ? 0.95
      : 1.0;
  return (
    Math.round(
      (marketSalary * greedMult * prestigeMult * topBonus * motivationMult * eco.salaryExpectationMult) / 100
    ) * 100
  );
}

export function buildNegotiationProfile(
  wrestler: Wrestler,
  context: {
    targetPrestige: number;
    targetCountry?: CountryCode;
    difficulty?: DifficultyMode;
    isRenewal?: boolean;
    competingOffers?: { leagueName: string; offerSalary: number }[];
  }
): WrestlerNegotiationProfile {
  const difficulty = context.difficulty ?? 'normal';
  const isTopLeagueOffer = context.targetPrestige >= 75;
  const isEarlyRenewal = Boolean(context.isRenewal && wrestler.contractWeeks > 20);
  const rawExpectedSalary = getExpectedSalary(
    wrestler,
    context.targetPrestige,
    isTopLeagueOffer,
    difficulty
  );

  // Market salary anchor used to guard realistic renewals (>=90% paid won't demand >+30% without motive)
  const marketSalaryAnchor = Math.max(
    1000,
    Math.round(wrestler.skill * 52 + wrestler.popularity * 32 + wrestler.charisma * 8)
  );
  const holdsTitle = Boolean((wrestler.titlesHeld?.length ?? 0) > 0 || wrestler.titleHeld);
  const hasCompetingOffer = (context.competingOffers?.length ?? 0) > 0;
  const hasBrokenPromise = (wrestler.satisfactionLog?.unfulfilledPromises ?? 0) > 0;
  const lowMorale = (wrestler.psychology?.careerSatisfaction ?? wrestler.morale ?? 70) < 52;
  const wOvrForRenewal = wrestler.ovr ?? 70;
  const retentionPressure = getStarRetentionPressure({
    wrestler,
    targetPrestige: context.targetPrestige,
  });
  const breakoutStar =
    (wrestler.age <= 26 && wrestler.psychology.ambition >= 76 && wOvrForRenewal >= 75) ||
    (retentionPressure.outgrown && wOvrForRenewal >= 76);
  const renewalMotives: ContractInterestMotive[] = [];
  if (hasCompetingOffer) renewalMotives.push('competing_offer');
  if (holdsTitle) renewalMotives.push('title_holder');
  if (hasBrokenPromise) renewalMotives.push('broken_promise');
  if (lowMorale) renewalMotives.push('low_morale');
  if (breakoutStar) renewalMotives.push('ambition_breakout');

  let expectedSalary = isEarlyRenewal
    ? Math.max(
        wrestler.salary,
        Math.min(
          Math.round((wrestler.salary * 1.18) / 100) * 100,
          rawExpectedSalary
        )
      )
    : rawExpectedSalary;

  let renewalCapApplied = false;
  if (
    context.isRenewal &&
    wrestler.salary >= marketSalaryAnchor * 0.9 &&
    renewalMotives.length === 0
  ) {
    const maxAsk = Math.round((wrestler.salary * 1.3) / 100) * 100;
    if (expectedSalary > maxAsk) {
      expectedSalary = maxAsk;
      renewalCapApplied = true;
    }
  }

  const highestCompeting = [...(context.competingOffers ?? [])].sort(
    (a, b) => b.offerSalary - a.offerSalary
  )[0];
  const competingPressureSalary = highestCompeting
    ? Math.max(expectedSalary, highestCompeting.offerSalary)
    : expectedSalary;

  const bonusFactor =
    wrestler.motivation === 'Dinero'
      ? 2.8
      : wrestler.tier === 'Estelar'
      ? 2.2
      : wrestler.tier === 'Media Cartelera'
      ? 1.6
      : 1.1;
  const expectedSigningBonus = context.isRenewal
    ? Math.round((expectedSalary * (bonusFactor * 0.55)) / 500) * 500
    : Math.max(
        Math.round((wrestler.signingBonus * 0.55) / 500) * 500,
        Math.round((expectedSalary * bonusFactor) / 500) * 500
      );

  const expectedWinBonus =
    Math.round(
      (expectedSalary * (wrestler.psychology.competitiveness >= 75 || wrestler.motivation === 'Competitividad' ? 0.24 : 0.16)) / 100
    ) * 100;

  // Duration preferences: young ambitious -> 12m flexibility, veteran/loyal -> 18-24m, star -> 24m if prestigious else 18m
  const preferredMonths =
    wrestler.age >= 34 || wrestler.motivation === 'Lealtad'
      ? 24
      : wrestler.age <= 25 && (wrestler.psychology.ambition >= 72 || wrestler.motivation === 'Ambición')
      ? 12
      : wrestler.tier === 'Estelar'
      ? context.targetPrestige >= 65
        ? 24
        : 18
      : 12;

  const preferredPosition: CardPosition =
    wrestler.tier === 'Estelar'
      ? 'Estelar'
      : wrestler.cardPosition === 'Desarrollo' && (wrestler.ovr ?? 70) >= 75
      ? 'Media Cartelera'
      : wrestler.cardPosition;

  const preferredDatesPerMonth =
    wrestler.age >= 36 || wrestler.motivation === 'Legado'
      ? 2
      : wrestler.age >= 32
      ? 3
      : 4;

  const valuedClauses: ContractClause[] = [];
  if (wrestler.popularity >= 68 || wrestler.motivation === 'Popularidad') {
    valuedClauses.push('Bono de Merchandising');
  }
  if (wrestler.tier === 'Estelar' || wrestler.psychology.ego >= 76 || wrestler.motivation === 'Popularidad') {
    valuedClauses.push('Garantía Estelar');
  }
  if (
    wrestler.motivation === 'Ambición' ||
    wrestler.motivation === 'Competitividad' ||
    (wrestler.aspirations ?? []).some(
      (a) => a.status === 'activa' && (a.type === 'world_title' || a.type === 'secondary_title')
    )
  ) {
    valuedClauses.push('Oportunidad Titular');
  }
  if (wrestler.psychology.competitiveness >= 72 || wrestler.motivation === 'Dinero' || wrestler.motivation === 'Competitividad') {
    valuedClauses.push('Bono por Victoria');
  }
  if (wrestler.age >= 34 || wrestler.motivation === 'Legado') {
    valuedClauses.push('Calendario Reducido');
  }
  if (wrestler.psychology.loyalty >= 68 || wrestler.motivation === 'Lealtad' || wrestler.motivation === 'Liderazgo') {
    valuedClauses.push('Cláusula No Traspaso');
  }
  if (wrestler.psychology.loyalty >= 65 && !valuedClauses.includes('Cláusula de Liberación')) {
    valuedClauses.push('Cláusula de Liberación');
  }

  const dealBreakers: string[] = [];
  const wOvr = wrestler.ovr ?? 70;
  if (retentionPressure.reason) {
    dealBreakers.push(retentionPressure.reason);
  } else if ((wrestler.tier === 'Estelar' || wOvr >= 75) && context.targetPrestige < 55) {
    dealBreakers.push(
      `Empresa pequeña (Prestigio ${context.targetPrestige}/100): exige prima superior y garantías deportivas.`
    );
  }
  if (wrestler.age >= 35) {
    dealBreakers.push('Veterano: penaliza agendas de 4 fechas/mes sin descanso.');
  }
  if (wrestler.psychology.ego >= 78) {
    dealBreakers.push(`No acepta descender de su rol (${preferredPosition}).`);
  }
  if (highestCompeting) {
    dealBreakers.push(
      `Tiene sondeo rival de ${highestCompeting.leagueName} (~$${highestCompeting.offerSalary.toLocaleString('es-ES')}/sem.).`
    );
  }

  const motivationLabels: Record<Wrestler['motivation'], string> = {
    Dinero: 'Prioriza salario semanal fuerte y bono de firma inmediato.',
    Popularidad: 'Busca gran proyección televisiva, micrófono y vitrina estelar.',
    Ambición: 'Exige ascenso en la cartelera y oportunidad titular escrita.',
    Competitividad: 'Valora bono por victoria competitivo y retos por campeonatos.',
    Lealtad: 'Responde a contratos largos, estabilidad en su país y cláusula no traspaso.',
    Liderazgo: 'Busca proyecto serio donde encabezar el vestidor y proteger su rol.',
    Legado: 'Responde mejor a prestigio deportivo, calendario cuidado (2-3 fechas/mes) y rivalidades.',
    Desarrollo: 'Prioriza minutos frecuentes en el ring (4 fechas/mes) y crecimiento deportivo.',
  };

  return {
    expectedSalary,
    expectedSigningBonus,
    expectedWinBonus,
    preferredMonths,
    preferredPosition,
    preferredDatesPerMonth,
    valuedClauses: Array.from(new Set(valuedClauses)).slice(0, 4),
    dealBreakers,
    motivationPitch: motivationLabels[wrestler.motivation],
    competingPressureSalary,
    topCompetingLeagueName: highestCompeting?.leagueName,
    renewalCapApplied,
    renewalMotives,
  };
}

export function getTransferDifficultyLabel(
  w: Wrestler,
  sellerLeague: RivalPromotion,
  currentWeek: number
): { label: 'Accesible' | 'Moderada' | 'Alta' | 'Intransferible'; color: string } {
  const hasNTC = w.contract?.clauses.includes('Cláusula No Traspaso');
  const isChamp = Boolean((w.titlesHeld?.length ?? 0) > 0 || w.titleHeld);
  const weeksLeft = Math.max(0, (w.contract?.expiryWeek ?? currentWeek + 12) - currentWeek);
  const unhappy = w.psychology.careerSatisfaction < 48;

  if ((hasNTC && w.psychology.loyalty >= 75) || (isChamp && sellerLeague.prestige >= 82 && weeksLeft > 24)) {
    return { label: 'Intransferible', color: 'text-red-400' };
  }
  if ((isChamp || w.cardPosition === 'Estelar') && !unhappy && weeksLeft > 12) {
    return { label: 'Alta', color: 'text-amber-400' };
  }
  if (unhappy || weeksLeft <= 12 || w.cardPosition === 'Apertura' || w.cardPosition === 'Desarrollo') {
    return { label: 'Accesible', color: 'text-emerald-400' };
  }
  return { label: 'Moderada', color: 'text-sky-400' };
}

/**
 * STAGE 1: Seller Company evaluates Buyer Company's transfer/loan offer.
 */
export function evaluateCompanyTransferOffer(
  target: Wrestler,
  sellerLeague: RivalPromotion,
  terms: TransferOfferTerms,
  playerRoster: Wrestler[],
  playerPrestige: number,
  currentWeek: number,
  gmContext?: {
    gmNegotiationBonus?: number;
    gmLeagueRelationScore?: number;
  }
): CompanyTransferDecision {
  const valuation = calculateMarketValue(target, sellerLeague.prestige, currentWeek);
  const weeksLeft = Math.max(
    0,
    target.contract ? target.contract.expiryWeek - currentWeek : target.contractWeeks
  );
  const sameDivisionCount = sellerLeague.roster.filter(
    (w) => w.division === target.division && !w.retired
  ).length;

  const offeredWrestlers = playerRoster.filter((w) =>
    terms.playerWrestlerIds.includes(w.id)
  );
  const offeredWrestlersValue = offeredWrestlers.reduce(
    (sum, w) => sum + calculateMarketValue(w, playerPrestige, currentWeek),
    0
  );
  const totalOfferValue = terms.cashOffer + offeredWrestlersValue;

  const sellerPrincipalChamp = sellerLeague.championships.some(
    (c) => c.tier === 'principal' && c.holderId === target.id
  );
  const hasChampionProtection =
    target.contract?.clauses.includes('Protección Campeón') &&
    Boolean((target.titlesHeld?.length ?? 0) > 0 || target.titleHeld);

  // Loan Evaluation Branch
  if (terms.preferLoan) {
    if (sellerPrincipalChamp) {
      return {
        status: 'rejected',
        headline: `${sellerLeague.name} rechaza ceder a su campeón`,
        reason: `${target.name} porta un cinturón principal en ${sellerLeague.name} y es pieza clave de sus eventos estelares.`,
      };
    }
    const loanWeeks = terms.loanWeeks ?? 6;
    const minLoanFee = Math.round((valuation * 0.14 * (loanWeeks / 6)) / 500) * 500;
    const minShare = target.cardPosition === 'Estelar' ? 75 : 55;
    const share = terms.loanSalarySharePct ?? 60;

    if (terms.cashOffer >= minLoanFee && share >= minShare) {
      return {
        status: 'loan_only',
        headline: `${sellerLeague.name} aprueba la cesión por ${loanWeeks} semanas`,
        reason: `Acuerdo de préstamo cerrado con cargo de $${terms.cashOffer.toLocaleString('es-ES')} y cobertura del ${share}% salarial.`,
        suggestedLoanWeeks: loanWeeks,
        suggestedLoanFee: terms.cashOffer,
        suggestedSalarySharePct: share,
      };
    }

    return {
      status: 'counter',
      headline: `${sellerLeague.name} pide mejores condiciones de préstamo`,
      reason: `Para liberar temporalmente a ${target.name} exigen al menos $${minLoanFee.toLocaleString('es-ES')} y cubrir el ${minShare}% de su ficha semanal.`,
      demandedCash: minLoanFee,
      suggestedLoanWeeks: loanWeeks,
      suggestedLoanFee: minLoanFee,
      suggestedSalarySharePct: minShare,
    };
  }

  // Hard Rejection: Cornerstone / Principal Champion with long contract & high loyalty
  if (
    sellerPrincipalChamp &&
    sellerLeague.prestige >= 75 &&
    weeksLeft > 20 &&
    target.psychology.careerSatisfaction >= 65
  ) {
    return {
      status: 'rejected',
      headline: `${sellerLeague.name} declara intransferible a ${target.name}`,
      reason: `Es su campeón principal con contrato vigente (${Math.ceil(weeksLeft / WEEKS_PER_MONTH)} meses) y valor comercial estratégico.`,
    };
  }

  // Division thinness guard
  if (sameDivisionCount <= 4 && offeredWrestlers.length === 0) {
    return {
      status: 'counter',
      headline: `${sellerLeague.name} necesita reemplazo en la división ${target.division}`,
      reason: `Su plantilla en la división ${target.division} quedaría corta. Incluya al menos un luchador en la operación o suba la oferta.`,
      demandedCash: Math.round((valuation * 1.25) / 500) * 500,
      demandedExtraWrestler: true,
    };
  }

  // Contract expiring soon -> seller might refuse cheap transfer & gamble on retaining or ask to wait
  if (weeksLeft <= 8 && terms.cashOffer < valuation * 0.7 && offeredWrestlers.length === 0) {
    return {
      status: 'wait_expiry',
      headline: `${sellerLeague.name} prefiere retenerlo hasta fin de contrato`,
      reason: `Restan pocas semanas de contrato (${weeksLeft} sem.). La directiva vendedora solo acepta una oferta superior a $${Math.round(valuation * 0.85).toLocaleString('es-ES')} o esperar a que quede libre.`,
      demandedCash: Math.round((valuation * 0.85) / 500) * 500,
    };
  }

  // Multiplier based on title/role/seller strength + GM negotiation & diplomacy
  let requiredMultiplier = 1.0;
  if (hasChampionProtection) requiredMultiplier += 0.35;
  if (target.cardPosition === 'Estelar') requiredMultiplier += 0.2;
  if (target.psychology.careerSatisfaction < 48) requiredMultiplier -= 0.22; // Wrestler pushing for exit lowers price!
  if (sellerLeague.budget < 250000) requiredMultiplier -= 0.1; // Cash-strapped seller negotiates easier
  const relScore = gmContext?.gmLeagueRelationScore ?? 0;
  const negDiscount = (gmContext?.gmNegotiationBonus ?? 0) * 0.008;
  const relModifier = relScore >= 25 ? -Math.min(0.14, relScore * 0.0018) : relScore <= -25 ? Math.min(0.18, Math.abs(relScore) * 0.0022) : 0;
  requiredMultiplier = Math.max(0.58, requiredMultiplier - negDiscount + relModifier);

  const requiredValue = Math.round((valuation * requiredMultiplier) / 500) * 500;

  if (totalOfferValue >= requiredValue) {
    return {
      status: 'accepted',
      headline: `Acuerdo entre empresas con ${sellerLeague.name}`,
      reason: `${sellerLeague.name} aceptó el paquete por ${target.name}. Ahora debes negociar directamente los términos contractuales con el talento.`,
    };
  }

  if (totalOfferValue >= requiredValue * 0.62) {
    const gapCash = Math.max(5000, Math.round((requiredValue - offeredWrestlersValue) / 500) * 500);
    const needExtraPlayer =
      target.cardPosition === 'Estelar' && offeredWrestlers.length === 0 && terms.cashOffer < requiredValue * 0.85;

    return {
      status: 'counter',
      headline: `Contraoferta de ${sellerLeague.name}`,
      reason: needExtraPlayer
        ? `${sellerLeague.name} valora a ${target.name} como estelar y exige $${gapCash.toLocaleString('es-ES')} o sumar un luchador competitivo al traspaso.`
        : `La oferta se queda corta respecto a la tasación actual. Exigen $${gapCash.toLocaleString('es-ES')} en efectivo junto con los talentos incluidos.`,
      demandedCash: gapCash,
      demandedExtraWrestler: needExtraPlayer,
      suggestedLoanWeeks: 8,
      suggestedLoanFee: Math.round((valuation * 0.2) / 500) * 500,
      suggestedSalarySharePct: 70,
    };
  }

  return {
    status: 'rejected',
    headline: `${sellerLeague.name} rechaza la propuesta por insuficiente`,
    reason: `Tu oferta ($${totalOfferValue.toLocaleString('es-ES')}) está muy por debajo del valor de mercado ($${requiredValue.toLocaleString('es-ES')}).`,
    demandedCash: requiredValue,
  };
}

/**
 * Single source of truth for a wrestler's interest in a contract offer (0..100).
 * Used uniformly by renewals, free-agent negotiations, incoming offers, and rival AI signings.
 */
export function computeContractInterest(
  wrestler: Wrestler,
  offer: WrestlerNegotiationOffer,
  context: {
    targetCountry: CountryCode;
    targetPrestige: number;
    targetRosterAvgSkill?: number;
    isRenewal: boolean;
    isFreeAgent: boolean;
    currentEmployerPrestige?: number;
    difficulty?: DifficultyMode;
    competingOffers?: { leagueName: string; offerSalary: number }[];
    gmNegotiationBonus?: number;
    gmWrestlerRelationScore?: number;
  }
): ContractInterestResult {
  const profile = buildNegotiationProfile(wrestler, {
    targetPrestige: context.targetPrestige,
    targetCountry: context.targetCountry,
    difficulty: context.difficulty ?? 'normal',
    isRenewal: context.isRenewal,
    competingOffers: context.competingOffers,
  });

  const anchorSalary = Math.max(
    profile.expectedSalary,
    Math.round(profile.competingPressureSalary * 0.96)
  );
  const salaryRatio = offer.weeklySalary / Math.max(1000, anchorSalary);
  const motives = new Set<ContractInterestMotive>();

  const base =
    48 +
    Math.round((context.gmNegotiationBonus ?? 0) * 0.85) +
    (typeof context.gmWrestlerRelationScore === 'number'
      ? Math.round(context.gmWrestlerRelationScore * 0.12)
      : 0);

  // 1. Weekly salary component (strictly monotonic with offered wage)
  const greedScale = wrestler.motivation === 'Dinero' ? 1.24 : 1.0;
  const moneyWeight = (22 + (wrestler.psychology.financialGreed / 100) * 26) * greedScale;
  const salaryDelta = salaryRatio - 1;
  const salaryComp =
    salaryDelta >= 0
      ? moneyWeight * (0.62 + Math.min(1.15, salaryDelta * 2.4))
      : -moneyWeight * Math.min(1.85, Math.abs(salaryDelta) * 2.85);
  if (salaryRatio >= 1.1) motives.add('salary_strong');
  else if (salaryRatio >= 0.95) motives.add('salary_fair');
  else motives.add('salary_low');

  // 2. Bonuses & competing bids
  let bonusesComp = 0;
  const offeredSign = offer.signingBonus ?? 0;
  const signRatio = offeredSign / Math.max(1500, profile.expectedSigningBonus);
  if (signRatio >= 1.2) bonusesComp += wrestler.motivation === 'Dinero' ? 13 : 9;
  else if (signRatio >= 0.85) bonusesComp += 5;
  else if (signRatio < 0.25 && !context.isRenewal) {
    bonusesComp -= wrestler.motivation === 'Dinero' || wrestler.psychology.financialGreed >= 80 ? 18 : 8;
  } else if (signRatio < 0.5 && !context.isRenewal) {
    bonusesComp -= wrestler.motivation === 'Dinero' ? 10 : 5;
  }
  if ((context.competingOffers?.length ?? 0) > 0) {
    motives.add('competing_offer');
    if (offer.weeklySalary < profile.competingPressureSalary * 1.1) {
      bonusesComp -= context.targetPrestige < 55 ? 16 : 11;
    }
  }
  const winRatio = offer.winBonus / Math.max(400, profile.expectedWinBonus);
  if (offer.clauses.includes('Bono por Victoria') || offer.winBonus > 0) {
    if (winRatio >= 1.0) bonusesComp += wrestler.motivation === 'Competitividad' ? 9 : 6;
    else if (winRatio >= 0.65) bonusesComp += 3;
  }
  if ((offer.performanceBonus ?? 0) > 0) {
    const perfRatio = (offer.performanceBonus ?? 0) / Math.max(400, profile.expectedSalary * 0.12);
    bonusesComp += Math.min(10, Math.round(perfRatio * (wrestler.motivation === 'Competitividad' ? 7 : 5)));
  }

  // 3. Schedule
  let scheduleComp = 0;
  const datesPerMonth = offer.datesPerMonth ?? 4;
  if (wrestler.age >= 34 || wrestler.motivation === 'Legado') {
    if (datesPerMonth <= profile.preferredDatesPerMonth || offer.clauses.includes('Calendario Reducido')) {
      scheduleComp += 9;
      motives.add('schedule_relief');
    } else if (datesPerMonth >= 4) {
      scheduleComp -= 6;
      motives.add('schedule_heavy');
    }
  } else if (datesPerMonth <= 2 && (wrestler.psychology.ambition >= 75 || wrestler.motivation === 'Desarrollo')) {
    scheduleComp -= 4;
  }

  // 4. Card position & ego
  const curPosRank = POSITION_ORDER[wrestler.cardPosition];
  const offPosRank = POSITION_ORDER[offer.promisedPosition];
  const posDiff = offPosRank - curPosRank;
  let roleComp = 0;
  if (posDiff >= 1) {
    roleComp = 11 + (wrestler.psychology.ambition / 100) * 10;
    motives.add('role_upgrade');
  } else if (posDiff === 0) {
    roleComp = 4;
  } else {
    roleComp = -(16 + (wrestler.psychology.ego / 100) * 18) * Math.abs(posDiff);
    motives.add('role_demotion');
  }

  // 5. Promises & clauses (including ADVANCED_CLAUSES)
  let promisesComp = 0;
  const wantsTitleByAspiration = (wrestler.aspirations ?? []).some(
    (a) => a.status === 'activa' && (a.type === 'world_title' || a.type === 'secondary_title')
  );
  if (offer.promisedTitleShot || offer.clauses.includes('Oportunidad Titular')) {
    const titleBoost =
      wrestler.motivation === 'Ambición' || wrestler.motivation === 'Competitividad' || wantsTitleByAspiration
        ? 15
        : 10;
    promisesComp += titleBoost + (wrestler.psychology.competitiveness / 100) * 8;
    motives.add('title_promise');
  } else if (wrestler.motivation === 'Ambición' && wrestler.tier === 'Estelar') {
    promisesComp -= 9;
  }
  if (offer.clauses.includes('Garantía Estelar')) promisesComp += wrestler.motivation === 'Popularidad' ? 10 : 7;
  if (offer.clauses.includes('Cláusula No Traspaso')) {
    promisesComp += wrestler.motivation === 'Lealtad' || wrestler.motivation === 'Liderazgo' ? 10 : 6;
  }
  if (offer.clauses.includes('Cláusula de Liberación')) {
    promisesComp += wrestler.psychology.loyalty >= 65 ? 5 : 2;
  }
  if (offer.clauses.includes('Opción del Club (+1 año)')) {
    promisesComp -= wrestler.psychology.ambition >= 75 ? 5 : 2;
  }
  if (offer.clauses.includes('Bono de Merchandising')) {
    promisesComp += wrestler.popularity >= 65 || wrestler.motivation === 'Popularidad' ? 9 : 6;
  }
  if (offer.exclusivity === 'abierto_indies') {
    promisesComp += wrestler.motivation === 'Desarrollo' || wrestler.age <= 27 ? 6 : 3;
  }
  if (offer.exitClause) {
    promisesComp += context.targetPrestige < 65 || wrestler.psychology.ambition >= 70 ? 6 : 3;
  }

  // 6. Duration preference
  let durationComp = 0;
  if (offer.durationMonths >= 24 && wrestler.age <= 26 && wrestler.psychology.ambition >= 75 && context.targetPrestige < 70) {
    durationComp -= offer.exitClause ? 3 : 8;
    motives.add('duration_mismatch');
  } else if (offer.durationMonths >= 18 && (wrestler.age >= 34 || wrestler.motivation === 'Lealtad')) {
    durationComp += 7;
    motives.add('duration_fit');
  } else if (offer.durationMonths <= 6 && wrestler.age >= 34) {
    durationComp -= 4;
    motives.add('duration_mismatch');
  } else if (offer.durationMonths === profile.preferredMonths) {
    durationComp += 3;
    motives.add('duration_fit');
  }

  // 7. Country & prestige context
  let contextComp = 0;
  if (wrestler.nationality === context.targetCountry) {
    contextComp += wrestler.motivation === 'Lealtad' ? 12 : 7;
    motives.add('home_country');
  }
  if (context.targetPrestige >= 72) {
    const presBoost = wrestler.motivation === 'Popularidad' || wrestler.motivation === 'Legado' ? 12 : 8;
    contextComp += presBoost + (wrestler.psychology.fameDrive / 100) * 8;
    motives.add('prestige_boost');
  } else if (context.targetPrestige < 64) {
    const retention = getStarRetentionPressure({
      wrestler,
      targetPrestige: context.targetPrestige,
    });
    if (retention.penalty > 0) {
      contextComp -= retention.penalty;
      motives.add('prestige_drop');
    } else if ((wrestler.ovr ?? 70) >= 72 && context.targetPrestige < 46) {
      contextComp -= 10;
      motives.add('prestige_drop');
    }
  }
  if ((context.targetRosterAvgSkill ?? 0) >= 78) contextComp += 5;

  // 8. Loyalty, morale, early renewal & broken promises
  let loyaltyComp = 0;
  const isEarlyRenewal = Boolean(context.isRenewal && wrestler.contractWeeks > 20);
  if (isEarlyRenewal && offer.weeklySalary >= wrestler.salary) {
    loyaltyComp += 4;
    motives.add('early_renewal');
  }
  const hasBrokenPromise = (wrestler.satisfactionLog?.unfulfilledPromises ?? 0) > 0;
  if (hasBrokenPromise) {
    loyaltyComp -= 8;
    motives.add('broken_promise');
  }
  const holdsTitle = Boolean((wrestler.titlesHeld?.length ?? 0) > 0 || wrestler.titleHeld);
  if (holdsTitle) motives.add('title_holder');
  if ((wrestler.psychology?.careerSatisfaction ?? wrestler.morale ?? 70) < 52) {
    motives.add('low_morale');
  }

  if (!context.isRenewal && !context.isFreeAgent) {
    const employerPres = context.currentEmployerPrestige ?? 60;
    const prestigeDrop = Math.max(0, employerPres - context.targetPrestige);
    loyaltyComp -= (wrestler.psychology.loyalty / 100) * 24;
    if (holdsTitle) loyaltyComp -= 12;
    if (wrestler.psychology.careerSatisfaction >= 78) {
      loyaltyComp -= 10;
      motives.add('loyalty_stay');
    }
    if (prestigeDrop >= 15) {
      loyaltyComp -= Math.round(prestigeDrop * 0.65);
      motives.add('prestige_drop');
    }
    if (wrestler.contract?.clauses.includes('Cláusula No Traspaso')) {
      motives.add('ntc_block');
    }
  }

  const rawScore =
    base +
    salaryComp +
    bonusesComp +
    scheduleComp +
    roleComp +
    promisesComp +
    durationComp +
    contextComp +
    loyaltyComp;

  return {
    interest: clamp(Math.round(rawScore), 0, 100),
    components: {
      base: Math.round(base),
      salary: Math.round(salaryComp),
      bonuses: Math.round(bonusesComp),
      schedule: Math.round(scheduleComp),
      role: Math.round(roleComp),
      promisesAndClauses: Math.round(promisesComp),
      duration: Math.round(durationComp),
      contextAndPrestige: Math.round(contextComp),
      loyaltyAndMorale: Math.round(loyaltyComp),
    },
    motives: Array.from(motives),
    thresholds: { ...CONTRACT_INTEREST_THRESHOLDS },
  };
}

/**
 * STAGE 2 (and Direct Free Agent / Contract Renewal Negotiation):
 * Wrestler evaluates salary, signing bonus, win bonus, dates/month, duration, card position, title promise, clauses, prestige & loyalty.
 */
export function evaluateWrestlerNegotiation(
  wrestler: Wrestler,
  offer: WrestlerNegotiationOffer,
  context: {
    targetCompanyName: string;
    targetCountry: CountryCode;
    targetPrestige: number;
    targetRosterAvgSkill: number;
    isRenewal: boolean;
    isFreeAgent: boolean;
    currentEmployerPrestige?: number;
    difficulty?: DifficultyMode;
    competingOffers?: { leagueName: string; offerSalary: number }[];
    gmNegotiationBonus?: number;
    gmWrestlerRelationScore?: number;
    recentVariantKeys?: string[];
  }
): WrestlerNegotiationDecision {
  const profile = buildNegotiationProfile(wrestler, {
    targetPrestige: context.targetPrestige,
    targetCountry: context.targetCountry,
    difficulty: context.difficulty ?? 'normal',
    isRenewal: context.isRenewal,
    competingOffers: context.competingOffers,
  });

  const interestResult = computeContractInterest(wrestler, offer, context);
  const score = interestResult.interest;

  const expectedSalary = profile.expectedSalary;
  const anchorSalary = Math.max(
    expectedSalary,
    Math.round(profile.competingPressureSalary * 0.96)
  );
  const salaryRatio = offer.weeklySalary / Math.max(1000, anchorSalary);
  const curPosRank = POSITION_ORDER[wrestler.cardPosition];
  const offPosRank = POSITION_ORDER[offer.promisedPosition];
  const offeredSign = offer.signingBonus ?? 0;
  const signRatio = offeredSign / Math.max(1500, profile.expectedSigningBonus);
  const datesPerMonth = offer.datesPerMonth ?? 4;
  const isEarlyRenewal = Boolean(context.isRenewal && wrestler.contractWeeks > 20);
  const hasBrokenPromise = (wrestler.satisfactionLog?.unfulfilledPromises ?? 0) > 0;
  const wantsTitleByAspiration = (wrestler.aspirations ?? []).some(
    (a) => a.status === 'activa' && (a.type === 'world_title' || a.type === 'secondary_title')
  );

  // Hard loyalty block: NTC
  if (
    !context.isRenewal &&
    !context.isFreeAgent &&
    wrestler.contract?.clauses.includes('Cláusula No Traspaso') &&
    score < 70
  ) {
    const voice = selectNegotiationVoice(
      'rejected_trust',
      `${wrestler.id}|ntc|${context.targetCompanyName}|${offer.weeklySalary}`,
      context.recentVariantKeys
    );
    return {
      status: 'rejected',
      headline: `${wrestler.name} activa su Cláusula No Traspaso`,
      reason: `Aunque su empresa aceptó el traspaso, ${wrestler.name} rechaza mudarse a ${context.targetCompanyName} por lealtad (${wrestler.psychology.loyalty}/100) y estabilidad deportiva.`,
      privateThought: voice.privateThought,
      spokenQuote: voice.spokenQuote,
      decisionNote: voice.decisionNote,
      responseVariantKey: voice.variantKey,
      motives: interestResult.motives,
      interest: interestResult,
    };
  }

  // Renewal friction if morale/trust collapsed
  if (context.isRenewal && wrestler.satisfactionLog?.refusesRenewal && salaryRatio < 1.32) {
    const voice = selectNegotiationVoice(
      'rejected_trust',
      `${wrestler.id}|refuse|${offer.weeklySalary}|${wrestler.psychology.boardTrust}`,
      context.recentVariantKeys
    );
    return {
      status: 'rejected',
      headline: `${wrestler.name} rechaza renovar contrato`,
      reason: `Su confianza en la directiva (${wrestler.psychology.boardTrust}/100) y satisfacción (${wrestler.psychology.careerSatisfaction}/100) están fracturadas. Planea escuchar ofertas en el mercado libre.`,
      privateThought: voice.privateThought,
      spokenQuote: voice.spokenQuote,
      decisionNote: voice.decisionNote,
      responseVariantKey: voice.variantKey,
      motives: interestResult.motives,
      interest: interestResult,
    };
  }

  const lowballBonusBlock =
    !context.isRenewal &&
    signRatio < 0.35 &&
    (wrestler.motivation === 'Dinero' || wrestler.psychology.financialGreed >= 80) &&
    salaryRatio < 1.12;

  const voiceSeed = `${wrestler.id}|${offer.weeklySalary}|${offer.durationMonths}|${offer.promisedPosition}|${wrestler.personality}`;

  if (score >= CONTRACT_INTEREST_THRESHOLDS.accept && !lowballBonusBlock) {
    const voice = selectNegotiationVoice('accepted', voiceSeed, context.recentVariantKeys);
    return {
      status: 'accepted',
      headline: isEarlyRenewal
        ? `¡${wrestler.name} renueva anticipadamente con ${context.targetCompanyName}!`
        : `¡${wrestler.name} firma con ${context.targetCompanyName}!`,
      reason: `El salario ($${offer.weeklySalary.toLocaleString('es-ES')}/sem.), su bono inicial y el proyecto como ${offer.promisedPosition} encajan con su motivación de ${wrestler.motivation}.`,
      privateThought: voice.privateThought,
      spokenQuote: voice.spokenQuote,
      decisionNote: voice.decisionNote,
      responseVariantKey: voice.variantKey,
      motives: interestResult.motives,
      interest: interestResult,
      isEarlyRenewal,
    };
  }

  if (score >= CONTRACT_INTEREST_THRESHOLDS.counter) {
    const demandedSalary =
      Math.round((anchorSalary * (wrestler.psychology.ego >= 75 ? 1.14 : 1.06)) / 100) * 100;
    const demandedSigningBonus =
      offeredSign < profile.expectedSigningBonus ? profile.expectedSigningBonus : undefined;
    const demandedWinBonus =
      offer.winBonus < profile.expectedWinBonus ? profile.expectedWinBonus : undefined;
    const demandedDatesPerMonth =
      datesPerMonth > profile.preferredDatesPerMonth ? profile.preferredDatesPerMonth : undefined;
    const wantTitle =
      !offer.promisedTitleShot &&
      (wrestler.motivation === 'Ambición' || wantsTitleByAspiration || wrestler.psychology.ambition >= 68);
    const wantPosition: CardPosition | undefined =
      offPosRank < curPosRank
        ? wrestler.cardPosition
        : wrestler.tier === 'Estelar' && offer.promisedPosition !== 'Estelar'
        ? 'Estelar'
        : undefined;

    const asks: string[] = [];
    if (demandedSalary > offer.weeklySalary) {
      asks.push(`$${demandedSalary.toLocaleString('es-ES')}/sem.`);
    }
    if (demandedSigningBonus && demandedSigningBonus > offeredSign) {
      asks.push(`bono de firma de $${demandedSigningBonus.toLocaleString('es-ES')}`);
    }
    if (wantPosition) asks.push(`estatus ${wantPosition}`);
    if (wantTitle) asks.push('oportunidad titular');
    if (demandedDatesPerMonth) asks.push(`${demandedDatesPerMonth} fechas/mes`);
    const competingNote =
      profile.topCompetingLeagueName && offer.weeklySalary < profile.competingPressureSalary
        ? ` (${profile.topCompetingLeagueName} también presiona por su firma)`
        : '';

    if (score >= CONTRACT_INTEREST_THRESHOLDS.needTime && !wantPosition && offer.weeklySalary >= anchorSalary * 0.94) {
      const voice = selectNegotiationVoice('need_time', voiceSeed, context.recentVariantKeys);
      return {
        status: 'need_time',
        headline: `${wrestler.name} pide ajustar los detalles finales`,
        reason: `Ve con buenos ojos firmar con ${context.targetCompanyName}, pero pide ${asks.length > 0 ? asks.join(', ') : `alcanzar $${demandedSalary.toLocaleString('es-ES')}/sem.`}${competingNote}.`,
        privateThought: voice.privateThought,
        spokenQuote: voice.spokenQuote,
        decisionNote: voice.decisionNote,
        responseVariantKey: voice.variantKey,
        motives: interestResult.motives,
        interest: interestResult,
        isEarlyRenewal,
        demandedSalary,
        demandedSigningBonus,
        demandedWinBonus,
        demandedDatesPerMonth,
        demandedPosition: wantPosition,
        demandedTitleShot: wantTitle,
      };
    }

    const counterCategory: NegotiationVoiceCategory =
      wantPosition || wantTitle
        ? 'counter_role'
        : demandedDatesPerMonth
        ? 'counter_schedule'
        : 'counter_money';
    const voice = selectNegotiationVoice(counterCategory, voiceSeed, context.recentVariantKeys);

    return {
      status: 'counter',
      headline: `Contraoferta personal de ${wrestler.name}`,
      reason: `Para cerrar el acuerdo solicita ${asks.length > 0 ? asks.join(', ') : `$${demandedSalary.toLocaleString('es-ES')}/sem.`}${competingNote}.`,
      privateThought: voice.privateThought,
      spokenQuote: voice.spokenQuote,
      decisionNote: voice.decisionNote,
      responseVariantKey: voice.variantKey,
      motives: interestResult.motives,
      interest: interestResult,
      isEarlyRenewal,
      demandedSalary,
      demandedSigningBonus,
      demandedWinBonus,
      demandedDatesPerMonth,
      demandedPosition: wantPosition,
      demandedTitleShot: wantTitle,
      demandedClause:
        wrestler.tier === 'Estelar' && !offer.clauses.includes('Garantía Estelar')
          ? 'Garantía Estelar'
          : wrestler.age >= 35 && !offer.clauses.includes('Calendario Reducido')
          ? 'Calendario Reducido'
          : undefined,
    };
  }

  const rejCategory: NegotiationVoiceCategory =
    hasBrokenPromise || (context.gmWrestlerRelationScore ?? 0) <= -25
      ? 'rejected_trust'
      : salaryRatio < 0.88
      ? 'rejected_money'
      : 'rejected_project';
  const rejVoice = selectNegotiationVoice(rejCategory, voiceSeed, context.recentVariantKeys);
  return {
    status: 'rejected',
    headline: `${wrestler.name} rechaza la oferta contractual`,
    reason: context.isRenewal
      ? `Considera que el paquete ($${offer.weeklySalary.toLocaleString('es-ES')}/sem.) y rol actual no cumplen con su meta de ${wrestler.motivation.toLowerCase()}.`
      : `Prefiere esperar otras propuestas: tu oferta quedó lejos de su valor esperado ($${anchorSalary.toLocaleString('es-ES')}/sem.) o de su motivación (${wrestler.motivation}).`,
    privateThought: rejVoice.privateThought,
    spokenQuote: rejVoice.spokenQuote,
    decisionNote: rejVoice.decisionNote,
    responseVariantKey: rejVoice.variantKey,
    motives: interestResult.motives,
    interest: interestResult,
    isEarlyRenewal,
    demandedSalary: Math.round((anchorSalary * 1.12) / 100) * 100,
    demandedSigningBonus: profile.expectedSigningBonus,
  };
}

/**
 * Weekly update for contracts, alert milestones (12m, 6m, 3m, 1m, expired),
 * professional satisfaction, unfulfilled promises, and aspiration progress.
 */
export function processWeeklyContractsAndSatisfaction(
  roster: Wrestler[],
  championships: Championship[],
  rivalries: Rivalry[],
  week: number,
  difficulty: DifficultyMode
): {
  activeRoster: Wrestler[];
  expiredWrestlers: Wrestler[];
  walkoutWrestlers: Wrestler[];
  newAlerts: WrestlerEventAlert[];
} {
  const activeRoster: Wrestler[] = [];
  const expiredWrestlers: Wrestler[] = [];
  const walkoutWrestlers: Wrestler[] = [];
  const newAlerts: WrestlerEventAlert[] = [];

  for (const w of roster) {
    // Sync contract expiry countdown
    const weeksLeft = Math.max(0, (w.contract?.expiryWeek ?? week + w.contractWeeks) - week);
    w.contractWeeks = weeksLeft;
    if (w.contract) {
      w.salary = w.contract.salary;
    }

    // Track booking & satisfaction log
    const bookedThisWeek = w.lastBookedWeek === week;
    if (!w.satisfactionLog) {
      w.satisfactionLog = { weeksWithoutBooking: 0, consecutiveLosses: 0, unfulfilledPromises: 0 };
    }

    if (bookedThisWeek) {
      w.satisfactionLog.weeksWithoutBooking = 0;
    } else if (w.injuredWeeks === 0) {
      w.satisfactionLog.weeksWithoutBooking += 1;
    }

    let satDelta = 0;

    // 1. Unbooked frustration
    const patienceTol = w.psychology.patience >= 75 ? 4 : w.psychology.patience >= 50 ? 3 : 2;
    if (w.satisfactionLog.weeksWithoutBooking >= patienceTol) {
      satDelta -= w.cardPosition === 'Estelar' ? 6 : 4;
    } else if (bookedThisWeek) {
      satDelta += 2;
    }

    // 2. Losing streak impact
    if (w.satisfactionLog.consecutiveLosses >= 3) {
      satDelta -= 4 + Math.round(w.psychology.ego * 0.04);
    }

    // 3. Underpaid relative to current popularity/skill
    const marketSal = getExpectedSalary(w, 60, false);
    if (w.salary < marketSal * 0.72) {
      satDelta -= 2;
    }

    // 4. Promise fulfillment check (promised title shot)
    if (w.contract?.promisedTitleShot && ((w.titlesHeld?.length ?? 0) > 0 || w.titleHeld)) {
      w.contract.promisedTitleShot = false;
      w.psychology.boardTrust = clamp(w.psychology.boardTrust + 10, 10, 100);
      satDelta += 8;
    } else if (
      w.contract?.promisedTitleShot &&
      w.contract.promiseDeadlineWeek &&
      week > w.contract.promiseDeadlineWeek
    ) {
      w.contract.promisedTitleShot = false;
      w.satisfactionLog.unfulfilledPromises += 1;
      w.psychology.boardTrust = clamp(w.psychology.boardTrust - 15, 5, 100);
      satDelta -= 14;
    }

    const diffPenalty = difficulty === 'dificil' ? -1 : 0;
    // Single source of truth: morale carries all event/segment/talk/match changes into weekly processing
    const baseMorale = clamp(w.morale ?? w.psychology?.careerSatisfaction ?? 75, 8, 100);
    const nextMorale = clamp(baseMorale + satDelta + diffPenalty, 8, 100);
    w.morale = nextMorale;
    w.psychology.careerSatisfaction = nextMorale;
    if (w.contract) {
      w.contract.contractSatisfaction = clamp(
        Math.round((nextMorale + w.psychology.boardTrust) / 2),
        10,
        100
      );
    }

    // 5. Update Aspirations dynamically
    for (const asp of w.aspirations ?? []) {
      if (asp.status !== 'activa') continue;
      if (asp.type === 'world_title') {
        const holdsPrincipal = championships.some(
          (c) => c.tier === 'principal' && (c.holderId === w.id || c.holderPartnerId === w.id)
        );
        if (holdsPrincipal) {
          asp.status = 'cumplida';
          asp.progress = 100;
          asp.resolvedWeek = week;
          w.psychology.careerSatisfaction = clamp(w.psychology.careerSatisfaction + 12, 10, 100);
          w.morale = w.psychology.careerSatisfaction;
        } else {
          asp.progress = clamp(Math.round(w.momentum * 0.8), 10, 90);
        }
      } else if (asp.type === 'secondary_title') {
        if ((w.titlesHeld?.length ?? 0) > 0 || w.titleHeld) {
          asp.status = 'cumplida';
          asp.progress = 100;
          asp.resolvedWeek = week;
        } else {
          asp.progress = clamp(Math.round(w.momentum * 0.7), 10, 85);
        }
      } else if (asp.type === 'tag_title') {
        const holdsTag = championships.some(
          (c) => c.division === 'Parejas' && (c.holderId === w.id || c.holderPartnerId === w.id)
        );
        if (holdsTag) {
          asp.status = 'cumplida';
          asp.progress = 100;
          asp.resolvedWeek = week;
        }
      } else if (asp.type === 'face_of_company') {
        if (w.popularity >= 86) {
          asp.status = 'cumplida';
          asp.progress = 100;
          asp.resolvedWeek = week;
        } else {
          asp.progress = clamp(Math.round((w.popularity / 86) * 100), 15, 95);
        }
      } else if (asp.type === 'win_rivalry') {
        const resolvedWin = rivalries.some(
          (r) => r.resolved && (r.wrestlerAId === w.id || r.wrestlerBId === w.id)
        );
        if (resolvedWin) {
          asp.status = 'cumplida';
          asp.progress = 100;
          asp.resolvedWeek = week;
        }
      }
    }

    // 6. Contract Expiration & Milestone Alerts (12m, 6m, 3m, 1m, expired)
    if (!w.originLeagueName && w.specialReturnWeeks === undefined && w.loanWeeksRemaining === undefined) {
      if (weeksLeft <= 0) {
        // Free agent walkout if not renewed!
        w.titleHeld = null;
        w.titlesHeld = [];
        w.tagTeamId = null;
        w.currentPromotionId = undefined;
        w.contract.renewalStatus = 'rechazada';
        expiredWrestlers.push(w);
        newAlerts.push({
          id: `al_exp_${w.id}_${week}`,
          week,
          wrestlerId: w.id,
          wrestlerName: w.name,
          kind: 'contract_expired',
          title: `Contrato vencido: ${w.name}`,
          detail: `${w.name} finalizó su vínculo sin acuerdo de renovación y pasó a la agencia libre.`,
          urgent: true,
        });
        continue;
      }

      // Rare unilateral walkout when chronically dissatisfied (careerSatisfaction <= 20 & wantsToLeave)
      if (
        walkoutWrestlers.length === 0 &&
        roster.length >= 10 &&
        w.psychology.careerSatisfaction <= 20 &&
        w.satisfactionLog.wantsToLeave &&
        (w.psychology.loyalty < 65 || w.psychology.careerSatisfaction <= 14) &&
        engineRandom() < 0.1
      ) {
        w.titleHeld = null;
        w.titlesHeld = [];
        w.tagTeamId = null;
        w.currentPromotionId = undefined;
        w.contract.renewalStatus = 'rechazada';
        w.morale = Math.max(42, w.morale + 18);
        w.psychology.careerSatisfaction = w.morale;
        walkoutWrestlers.push(w);
        newAlerts.push({
          id: `al_walkout_${w.id}_${week}`,
          week,
          wrestlerId: w.id,
          wrestlerName: w.name,
          kind: 'release_request',
          title: `¡Ruptura contractual!: ${w.name}`,
          detail: `Tras semanas de malestar crónico, ${w.name} rompió su contrato unilateralmente y se declaró agente libre.`,
          urgent: true,
        });
        continue;
      }

      const alertLvl: ContractAlertLevel = getContractAlertLevel(weeksLeft);
      const prevLvl = w.contract.lastAlertLevel;
      if (alertLvl !== prevLvl && alertLvl !== 'estable' && alertLvl !== 'vencido') {
        w.contract.lastAlertLevel = alertLvl;
        if (alertLvl === '6m') w.contract.renewalStatus = 'abierta';
        const labelMap: Record<Exclude<ContractAlertLevel, 'estable' | 'vencido'>, { kind: WrestlerEventAlert['kind']; txt: string; urgent: boolean }> = {
          '12m': { kind: 'contract_12m', txt: 'Entra en su último año de contrato (12 meses).', urgent: false },
          '6m': { kind: 'contract_6m', txt: 'Ventana de renovación abierta: restan 6 meses de contrato.', urgent: false },
          '3m': { kind: 'contract_3m', txt: 'Riesgo alto de fuga: restan menos de 3 meses de contrato.', urgent: true },
          '1m': { kind: 'contract_1m', txt: '¡Prioridad máxima! Queda 1 mes antes de perder al talento.', urgent: true },
        };
        const info = labelMap[alertLvl];
        if (info) {
          newAlerts.push({
            id: `al_${alertLvl}_${w.id}_${week}`,
            week,
            wrestlerId: w.id,
            wrestlerName: w.name,
            kind: info.kind,
            title: `Seguimiento Contractual (${alertLvl.toUpperCase()}) · ${w.name}`,
            detail: info.txt,
            urgent: info.urgent,
          });
        }
      }
    }

    // 7. Contextual Dissatisfaction Alerts & Recovery (rate-limited: max 1 every 4 weeks per wrestler)
    // Recovery: wrestlers change their mind when salary, booking, trust, and morale improve!
    if (
      w.satisfactionLog.wantsToLeave &&
      w.psychology.careerSatisfaction >= 62 &&
      w.satisfactionLog.weeksWithoutBooking < 2 &&
      w.salary >= marketSal * 0.85
    ) {
      w.satisfactionLog.wantsToLeave = false;
    }
    if (
      w.satisfactionLog.refusesRenewal &&
      w.psychology.boardTrust >= 58 &&
      w.psychology.careerSatisfaction >= 62
    ) {
      w.satisfactionLog.refusesRenewal = false;
    }

    const canFireContextAlert =
      !w.satisfactionLog.lastContextualEventWeek ||
      week - w.satisfactionLog.lastContextualEventWeek >= 4;

    if (canFireContextAlert && w.psychology.careerSatisfaction < 46) {
      w.satisfactionLog.lastContextualEventWeek = week;
      const leavePressure =
        (w.psychology.ambition * 0.45) +
        (w.psychology.financialGreed * 0.25) -
        (w.psychology.loyalty * 0.45);
      if (w.satisfactionLog.weeksWithoutBooking >= 3 || (leavePressure >= 18 && w.psychology.careerSatisfaction < 38)) {
        w.satisfactionLog.wantsToLeave = true;
        newAlerts.push({
          id: `al_unbook_${w.id}_${week}`,
          week,
          wrestlerId: w.id,
          wrestlerName: w.name,
          kind: 'release_request',
          title: `Solicitud de minutos o salida · ${w.name}`,
          detail: `${w.name} lleva ${w.satisfactionLog.weeksWithoutBooking} semanas sin luchar y evalúa pedir su liberación si no recibe protagonismo.`,
          urgent: true,
        });
      } else if (w.salary < marketSal * 0.78) {
        newAlerts.push({
          id: `al_raise_${w.id}_${week}`,
          week,
          wrestlerId: w.id,
          wrestlerName: w.name,
          kind: 'raise_demand',
          title: `Exigencia de mejora salarial · ${w.name}`,
          detail: `Su rendimiento supera su sueldo actual ($${w.salary.toLocaleString('es-ES')}/sem.). Pide una renegociación acorde a su estatus.`,
          urgent: false,
        });
      } else if (w.psychology.boardTrust < 40) {
        w.satisfactionLog.refusesRenewal = true;
        newAlerts.push({
          id: `al_refuse_${w.id}_${week}`,
          week,
          wrestlerId: w.id,
          wrestlerName: w.name,
          kind: 'refuse_renewal',
          title: `Tensión con la directiva · ${w.name}`,
          detail: `Las promesas incumplidas redujeron su confianza (${w.psychology.boardTrust}/100); podría negarse a renovar sin un giro urgente.`,
          urgent: true,
        });
      }
    }

    activeRoster.push(w);
  }

  return { activeRoster, expiredWrestlers, walkoutWrestlers, newAlerts };
}

/**
 * Calculates visa & relocation cost for signing a foreign wrestler outside the company's home country.
 */
export function calculateVisaCost(wrestler: Wrestler, companyCountry: CountryCode): number {
  if (wrestler.nationality === companyCountry) return 0;
  const ovrFactor = wrestler.ovr ?? Math.round((wrestler.skill + wrestler.popularity) / 2);
  const tierExtra =
    wrestler.tier === 'Estelar' ? 3500 : wrestler.tier === 'Media Cartelera' ? 1500 : 0;
  return Math.round((4500 + ovrFactor * 95 + tierExtra) / 500) * 500;
}

/**
 * Gates commercial negotiations (transfers, loans, collabs) with stronger rival promotions
 * based on player prestige, fan base, and budget.
 */
export function evaluateCompanyCommercialAccess(
  league: RivalPromotion,
  playerPrestige: number,
  playerBudget: number,
  playerFans: number
): {
  allowed: boolean;
  tierLabel: 'Par / Accesible' | 'Media Alta' | 'Élite Mundial';
  missingReasons: string[];
  summary: string;
} {
  const isElite = league.prestige >= 80 || league.globalRank <= 2;
  const isUpper = !isElite && league.prestige >= 64;

  if (isElite) {
    const reqPrestige = Math.max(60, league.prestige - 22);
    const reqFans = 85000;
    const reqBudget = 260000;
    const missing: string[] = [];
    if (playerPrestige < reqPrestige) missing.push(`Prestigio ${reqPrestige}+ (tienes ${playerPrestige})`);
    if (playerFans < reqFans) {
      missing.push(`${(reqFans / 1000).toFixed(0)}k fans (tienes ${(playerFans / 1000).toFixed(1)}k)`);
    }
    if (playerBudget < reqBudget && playerPrestige < reqPrestige + 8) {
      missing.push(`Caja $${(reqBudget / 1000).toFixed(0)}k+`);
    }
    return {
      allowed: missing.length === 0,
      tierLabel: 'Élite Mundial',
      missingReasons: missing,
      summary:
        missing.length === 0
          ? `${league.name} reconoce tu estatus internacional y acepta negociar.`
          : `Empresa élite bloqueada. Requiere: ${missing.join(' · ')}.`,
    };
  }

  if (isUpper) {
    const reqPrestige = Math.max(42, league.prestige - 22);
    const reqFans = 42000;
    const missing: string[] = [];
    if (playerPrestige < reqPrestige) missing.push(`Prestigio ${reqPrestige}+ (tienes ${playerPrestige})`);
    if (playerFans < reqFans) {
      missing.push(`${(reqFans / 1000).toFixed(0)}k fans (tienes ${(playerFans / 1000).toFixed(1)}k)`);
    }
    return {
      allowed: missing.length === 0,
      tierLabel: 'Media Alta',
      missingReasons: missing,
      summary:
        missing.length === 0
          ? `Relación comercial abierta con ${league.name}.`
          : `Requiere mayor reconocimiento: ${missing.join(' · ')}.`,
    };
  }

  return {
    allowed: true,
    tierLabel: 'Par / Accesible',
    missingReasons: [],
    summary: `Negociación directa disponible con ${league.name}.`,
  };
}

/**
 * Flags rival wrestlers who are realistically transfer-listed (unhappy, surplus, or expiring non-champions).
 */
export function isWrestlerTransferListed(
  w: Wrestler,
  league: RivalPromotion,
  currentWeek: number
): { listed: boolean; reason?: string } {
  if (w.retired) return { listed: false };
  const weeksLeft = Math.max(0, w.contract ? w.contract.expiryWeek - currentWeek : w.contractWeeks);
  if (w.psychology.careerSatisfaction < 55) {
    return { listed: true, reason: 'Descontento en vestidores' };
  }
  const holdsAnyBelt = Boolean((w.titlesHeld?.length ?? 0) > 0 || w.titleHeld);
  if (!holdsAnyBelt && weeksLeft <= 12) {
    return { listed: true, reason: 'Últimos meses de contrato' };
  }
  if (!holdsAnyBelt && league.roster.length >= 21 && w.cardPosition === 'Desarrollo') {
    return { listed: true, reason: 'Excedente de rotación' };
  }
  return { listed: false };
}

/**
 * Evaluates a free Pre-Contract agreement for a rival wrestler entering their final 12 weeks.
 */
export function evaluatePreContractOffer(
  wrestler: Wrestler,
  sellerLeague: RivalPromotion,
  offer: WrestlerNegotiationOffer,
  context: {
    targetCompanyName: string;
    targetCountry: CountryCode;
    targetPrestige: number;
    targetRosterAvgSkill: number;
    currentWeek: number;
    difficulty?: DifficultyMode;
  }
): WrestlerNegotiationDecision {
  const weeksLeft = Math.max(
    0,
    wrestler.contract ? wrestler.contract.expiryWeek - context.currentWeek : wrestler.contractWeeks
  );
  if (weeksLeft > 12) {
    return {
      status: 'rejected',
      headline: 'Ventana de precontrato aún cerrada',
      reason: `${wrestler.name} tiene ${weeksLeft} semanas de contrato con ${sellerLeague.name}. Solo puedes negociar un precontrato gratuito cuando resten 12 semanas o menos.`,
    };
  }

  return evaluateWrestlerNegotiation(wrestler, offer, {
    targetCompanyName: context.targetCompanyName,
    targetCountry: context.targetCountry,
    targetPrestige: context.targetPrestige + 4,
    targetRosterAvgSkill: context.targetRosterAvgSkill,
    isRenewal: false,
    isFreeAgent: true,
    currentEmployerPrestige: sellerLeague.prestige,
    difficulty: context.difficulty,
  });
}

/**
 * Evaluates whether the player's promotion has the prestige and budget to lure a Retired Legend,
 * applying realistic small-company premiums and competing rival league pressure.
 */
export function evaluateLegendInvitation(
  legend: Wrestler,
  companyPrestige: number,
  companyBudget: number,
  leagues: RivalPromotion[]
): {
  allowed: boolean;
  fee: number;
  minPrestige: number;
  competingLeagueName?: string;
  reason: string;
} {
  const ovr = legend.ovr ?? 82;
  const minPrestige = ovr >= 86 || legend.popularity >= 90 ? 48 : 34;
  const baseFee = Math.round(legend.signingBonus * 0.65);
  const competingLeague = leagues.find(
    (l) =>
      l.prestige >= Math.max(60, companyPrestige + 8) &&
      l.budget >= baseFee + 120000 &&
      (l.country === legend.nationality || l.philosophy === 'Hegemonía Global')
  );
  const smallCompanySurcharge = companyPrestige < 55 ? 1.28 : companyPrestige < 72 ? 1.08 : 1.0;
  const rivalCompetitionMult = competingLeague ? 1.12 : 1.0;
  const fee = Math.round((baseFee * smallCompanySurcharge * rivalCompetitionMult) / 500) * 500;

  if (companyPrestige < minPrestige) {
    return {
      allowed: false,
      fee,
      minPrestige,
      competingLeagueName: competingLeague?.name,
      reason: `${legend.name} exige Prestigio ${minPrestige}+ para aceptar un regreso especial (tienes ${companyPrestige}).`,
    };
  }
  if (companyBudget < fee) {
    return {
      allowed: false,
      fee,
      minPrestige,
      competingLeagueName: competingLeague?.name,
      reason: `Requiere $${fee.toLocaleString('es-ES')} para cubrir su caché de regreso${competingLeague ? ` ante el interés de ${competingLeague.name}` : ''}.`,
    };
  }
  return {
    allowed: true,
    fee,
    minPrestige,
    competingLeagueName: competingLeague?.name,
    reason: competingLeague
      ? `Disponible con prima competitiva frente al sondeo de ${competingLeague.name}.`
      : 'Disponible para aparición especial de 2 semanas.',
  };
}
