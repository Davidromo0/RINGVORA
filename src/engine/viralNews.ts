import type { CountryCode, WorldNewsItem } from '../types/game';

export const VIRAL_NEWS_THRESHOLD = 65;

const SIGNATURE_EVENT_NAMES: Partial<Record<CountryCode, string[]>> = {
  US: ['ApexMania', 'Crown of War', 'Summer Slamdown', 'No Mercy Arena', 'Final Verdict'],
  MX: ['Noche de Máscaras', 'Aniversario de Oro', 'Guerra en la Arena', 'Juicio Final', 'La Catedral'],
  JP: ['Imperial Climax', 'Golden Budokan', 'Destruction Dome', 'Steel Honor', 'Yokohama Fury'],
  UK: ['Kingdom Classic', 'London Calling', 'British Supremacy', 'Crown Riot', 'Iron Empire'],
  CA: ['North Star Brawl', 'Maple Stampede', 'Winter War', 'Northern Crown', 'Ice Slam'],
};

const FALLBACK_EVENTS = [
  'Gala de Campeones',
  'Choque de Titanes',
  'Gran Velada Mundial',
  'Evento Estelar',
];

export function pickMegaEventName(
  shortCode: string,
  _leagueName: string,
  week: number,
  country?: CountryCode
): string {
  const pool = (country && SIGNATURE_EVENT_NAMES[country]) || FALLBACK_EVENTS;
  const idx = Math.abs(Math.floor(week / 4) + shortCode.charCodeAt(0) + (shortCode.charCodeAt(1) ?? 0)) % pool.length;
  return `${shortCode}: ${pool[idx]}`;
}

/**
 * Computes a real-world wrestling virality score (0..100).
 * Only genuinely shocking, historic, or dramatic stories clear VIRAL_NEWS_THRESHOLD (65).
 */
export function scoreNewsVirality(item: WorldNewsItem): number {
  if (typeof item.virality === 'number' && Number.isFinite(item.virality)) {
    return Math.max(0, Math.min(100, Math.round(item.virality)));
  }

  let score = 42;
  const text = `${item.headline} ${item.detail}`.toLowerCase();

  // Explicit high-impact event kinds
  if (item.eventKind === 'cambio_lider') score = 95;
  else if (item.eventKind === 'sorpresa_mundial') score = 92;
  else if (item.eventKind === 'fin_reinado') score = 90;
  else if (item.eventKind === 'despido_masivo') score = 88;
  else if (item.eventKind === 'mega_evento') score = 82;
  else if (item.eventKind === 'retiro_leyenda') score = 86;
  else if (item.eventKind === 'traspaso_bomba') score = 84;
  else if (item.eventKind === 'estrella_revelacion') score = 76;
  else if (item.eventKind === 'crisis_financiera') score = 78;
  else if (item.eventKind === 'escandalo') score = 80;
  else {
    // Infer virality for legacy saved items & player/system generated items
    if (item.category === 'historico') score = 86;
    else if (item.category === 'campeonato') score = 74;
    else if (item.category === 'crisis') score = 72;
    else if (item.category === 'fichaje') score = 62;
    else if (item.category === 'economia') score = 58;
    else if (item.category === 'oportunidad') score = 66;
    else if (item.category === 'lesion') score = 48;
    else if (item.category === 'faccion') score = 56;
    else if (item.category === 'alianza') score = 54;
    else if (item.category === 'historia_interna') score = 52;
  }

  // Real-world viral signal boosters
  if (/salón de la fama|hof|empresa del año|cima mundial|batacazo|fin de una era|destrona|terremoto/.test(text)) {
    score += 12;
  }
  if (/despiden|recortes|crisis|rompió su contrato|traición|regreso|leyenda|trueque|intercambio|bombazo|paraliz|decepción/.test(text)) {
    score += 10;
  }
  if (/mundial|estelar|clásico|4\.[3-9]★|5\.0★/.test(text)) {
    score += 6;
  }
  if (/\$[3-9]\d\d[\.,]\d{3}|\$1[\.,]\d{3}[\.,]\d{3}/.test(item.headline + ' ' + item.detail)) {
    score += 10;
  }

  // Noise dampeners for mundane weekly updates
  if (/1 sem\.|leve|entra en sus últimos 2 meses|desenlace en|cerraron su capítulo semanal/.test(text)) {
    score -= 18;
  }
  if (/precontrato|sin costo de traspaso/.test(text) && !/ovr (?:8|9)\d/.test(text)) {
    score -= 10;
  }

  return Math.max(10, Math.min(100, Math.round(score)));
}

export function classifyViralTag(
  virality: number,
  item: WorldNewsItem
): WorldNewsItem['viralTag'] {
  if (item.viralTag) return item.viralTag;
  if (item.eventKind === 'despido_masivo' || item.eventKind === 'crisis_financiera' || item.eventKind === 'escandalo') {
    return 'ÚLTIMA HORA';
  }
  if (virality >= 86) return 'BOMBAZO';
  if (item.eventKind === 'estrella_revelacion' || item.eventKind === 'traspaso_bomba') {
    return 'EXCLUSIVA';
  }
  if (virality >= VIRAL_NEWS_THRESHOLD) return 'VIRAL';
  return undefined;
}

export function isViralNewsItem(item: WorldNewsItem): boolean {
  return scoreNewsVirality(item) >= VIRAL_NEWS_THRESHOLD;
}

/**
 * Deduplicates, annotates virality/tags, filters ultra-noisy filler,
 * and sorts newest week first with highest-impact bombshell on top ("PORTADA").
 */
export function curateViralNewsFeed(
  items: WorldNewsItem[],
  maxTotal = 70
): WorldNewsItem[] {
  const seenIds = new Set<string>();
  const seenHeadlineWeek = new Set<string>();
  const enriched: WorldNewsItem[] = [];

  for (const raw of items) {
    if (!raw || !raw.headline) continue;
    if (seenIds.has(raw.id)) continue;
    const normKey = `${raw.week}::${raw.headline.trim().toLowerCase()}`;
    if (seenHeadlineWeek.has(normKey)) continue;
    seenIds.add(raw.id);
    seenHeadlineWeek.add(normKey);

    const virality = scoreNewsVirality(raw);
    // Drop mundane filler below threshold 40 so the feed stays punchy
    if (virality < 40) continue;

    const viralTag = classifyViralTag(virality, raw);
    enriched.push({
      ...raw,
      virality,
      viralTag,
    });
  }

  enriched.sort((a, b) => {
    if (b.week !== a.week) return b.week - a.week;
    return (b.virality ?? 0) - (a.virality ?? 0);
  });

  // Cap non-viral archive items per week so iconic viral stories remain visible across weeks
  const weeklyNonViralCount = new Map<number, number>();
  const balanced: WorldNewsItem[] = [];
  for (const item of enriched) {
    if ((item.virality ?? 0) >= VIRAL_NEWS_THRESHOLD) {
      balanced.push(item);
      continue;
    }
    const prev = weeklyNonViralCount.get(item.week) ?? 0;
    if (prev >= 2) continue;
    weeklyNonViralCount.set(item.week, prev + 1);
    balanced.push(item);
  }

  return balanced.slice(0, maxTotal);
}
