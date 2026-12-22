import type { SegmentOutcome } from '../types/game';

export type SegmentSoundCue =
  | 'title_change'
  | 'injury'
  | 'crowd_huge'
  | 'crowd_big'
  | 'main_event'
  | 'reveal';

export type ShowCelebrationMood = 'legendary' | 'great' | 'solid' | 'rough';

/**
 * Formats a segment title-change message without duplicating the winner name or
 * the "¡NUEVO CAMPEÓN:" prefix already emitted by the simulator (Bug #7).
 */
export function formatTitleChangeHeadline(
  rawTitleChanged: string,
  winnerName?: string
): string {
  let cleaned = rawTitleChanged.trim();
  // Strip outer exclamation marks while preserving internal text
  cleaned = cleaned.replace(/^¡+\s*/, '').replace(/\s*!+$/, '').trim();
  // Strip duplicated simulator prefixes like "NUEVO CAMPEÓN: " / "NUEVA CAMPEONA: "
  cleaned = cleaned.replace(/^NUEV[OA]\s+CAMPE[ÓO]N[A]?\s*:\s*/i, '').trim();

  if (!cleaned) {
    return winnerName ? `${winnerName} se corona campeón` : 'Nuevo campeón coronado';
  }

  const normalizedWinner = winnerName?.trim();
  if (!normalizedWinner) return cleaned;

  const lowerCleaned = cleaned.toLowerCase();
  const lowerWinner = normalizedWinner.toLowerCase();
  if (lowerCleaned.startsWith(lowerWinner)) {
    return cleaned;
  }
  if (/(^|\s)(conquista|gana|retiene|alza|obtiene|logra)\s/i.test(cleaned)) {
    return cleaned;
  }
  return `${normalizedWinner} conquista ${cleaned}`;
}

/**
 * Joins multiple championship change headlines cleanly for the celebration banner.
 */
export function formatCombinedTitleChanges(
  segments: Pick<SegmentOutcome, 'winnerName' | 'titleChanged'>[]
): string {
  return segments
    .filter((s) => Boolean(s.titleChanged))
    .map((s) => formatTitleChangeHeadline(s.titleChanged!, s.winnerName))
    .join(' · ');
}

/**
 * Chooses the primary WebAudio sound cue for a newly revealed show segment.
 */
export function getSegmentSoundCue(
  segment: Pick<SegmentOutcome, 'starRating' | 'titleChanged' | 'injuryReport' | 'slotLabel'>,
  isFinalSegment: boolean
): SegmentSoundCue {
  if (segment.titleChanged) return 'title_change';
  if (segment.injuryReport) return 'injury';
  if (segment.starRating >= 4.4) return 'crowd_huge';
  if (segment.starRating >= 4.0) return 'crowd_big';
  if (isFinalSegment || /estelar|main event/i.test(segment.slotLabel)) return 'main_event';
  return 'reveal';
}

/**
 * Summarizes the broadcast atmosphere from the final show rating.
 */
export function getShowCelebrationMood(overallRating: number): {
  mood: ShowCelebrationMood;
  label: string;
} {
  if (overallRating >= 4.25) {
    return { mood: 'legendary', label: 'Noche histórica' };
  }
  if (overallRating >= 3.75) {
    return { mood: 'great', label: 'Gran emisión' };
  }
  if (overallRating >= 3.0) {
    return { mood: 'solid', label: 'Show sólido' };
  }
  return { mood: 'rough', label: 'Noche difícil' };
}

/**
 * Returns the index of the real Main Event in a booking card or show outcome:
 * always the last combat slot (`category === 'combate'`). Falls back to the
 * last item only if there are no combats at all, or -1 if empty.
 */
export function findMainEventIndex<T extends { category: 'combate' | 'segmento' }>(
  items: T[]
): number {
  if (items.length === 0) return -1;
  for (let i = items.length - 1; i >= 0; i--) {
    if (items[i].category === 'combate') return i;
  }
  return items.length - 1;
}

/**
 * Returns the real Main Event SegmentOutcome (last `category === 'combate'`).
 */
export function findMainEventSegment(segments: SegmentOutcome[]): SegmentOutcome | null {
  const idx = findMainEventIndex(segments);
  return idx >= 0 ? segments[idx] : null;
}

/**
 * Formats integers with explicit thousands grouping in es-ES locale
 * (including 4-digit numbers such as 3.002 or 1.624).
 */
const GROUPED_INT_FORMATTER = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 0,
  useGrouping: 'always',
});

export function formatGroupedInt(value: number): string {
  return GROUPED_INT_FORMATTER.format(Math.round(value));
}

export function isReducedMotionActive(): boolean {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('reduce-motion')) {
    return true;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

export type SegmentBadgeId =
  | 'main_event'
  | 'title_match'
  | 'classic'
  | 'rivalry'
  | 'upset'
  | 'standout';

export interface SegmentBadge {
  id: SegmentBadgeId;
  labelKey:
    | 'results.badge.mainEvent'
    | 'results.badge.titleMatch'
    | 'results.badge.classic'
    | 'results.badge.rivalry'
    | 'results.badge.upset'
    | 'results.badge.standout';
  tone: 'gold' | 'red' | 'emerald' | 'sky' | 'amber';
}

/**
 * Documented thresholds for match/segment editorial badges in ShowResultsModal.
 */
export const SEGMENT_BADGE_THRESHOLDS = {
  classicStars: 4.25,
  standoutStars: 3.75,
  historicRivalryHeatDelta: 12,
  upsetOvrGap: 4,
} as const;

export function isUpsetSegment(segment: SegmentOutcome): boolean {
  const prog = segment.participantProgress;
  if (!prog || prog.length < 2) return false;
  const winners = prog.filter((p) => p.won);
  const losers = prog.filter((p) => !p.won);
  if (winners.length === 0 || losers.length === 0) return false;
  const winnerAvgOvr = winners.reduce((s, p) => s + p.ovrBefore, 0) / winners.length;
  const loserAvgOvr = losers.reduce((s, p) => s + p.ovrBefore, 0) / losers.length;
  return loserAvgOvr - winnerAvgOvr >= SEGMENT_BADGE_THRESHOLDS.upsetOvrGap;
}

export function getSegmentBadges(
  segment: SegmentOutcome,
  isFinalSegment: boolean
): SegmentBadge[] {
  const badges: SegmentBadge[] = [];
  const isMain = isFinalSegment || /estelar|main event/i.test(segment.slotLabel);
  if (isMain) {
    badges.push({ id: 'main_event', labelKey: 'results.badge.mainEvent', tone: 'gold' });
  }
  const isTitle =
    Boolean(segment.titleChanged) ||
    /campeonato|título|titular|title/i.test(segment.matchOrPromoName) ||
    segment.highlights.some((h) => /título|campeón|campeona|defiende|retiene/i.test(h));
  if (isTitle) {
    badges.push({ id: 'title_match', labelKey: 'results.badge.titleMatch', tone: 'amber' });
  }
  if (segment.starRating >= SEGMENT_BADGE_THRESHOLDS.classicStars) {
    badges.push({ id: 'classic', labelKey: 'results.badge.classic', tone: 'gold' });
  } else if (segment.category === 'combate' && segment.starRating >= SEGMENT_BADGE_THRESHOLDS.standoutStars) {
    badges.push({ id: 'standout', labelKey: 'results.badge.standout', tone: 'sky' });
  }
  const isHistoricRivalry =
    segment.rivalryHeatDelta >= SEGMENT_BADGE_THRESHOLDS.historicRivalryHeatDelta ||
    segment.highlights.some((h) => /rivalidad|feudo|rivalry/i.test(h));
  if (isHistoricRivalry) {
    badges.push({ id: 'rivalry', labelKey: 'results.badge.rivalry', tone: 'red' });
  }
  if (isUpsetSegment(segment)) {
    badges.push({ id: 'upset', labelKey: 'results.badge.upset', tone: 'emerald' });
  }
  return badges;
}

function stableHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Generates contextual, non-repeating broadcast narrative lines for every segment
 * in a show, grounded strictly in real ShowOutcome facts. Pure and deterministic.
 */
export function buildShowNarratives(
  segments: SegmentOutcome[],
  showSeed: string | number
): Record<number, string> {
  const used = new Set<string>();
  const out: Record<number, string> = {};
  const mainEventIdx = findMainEventIndex(segments);

  segments.forEach((seg, idx) => {
    const isFinal = idx === mainEventIdx;
    const baseText = (seg.storyNarrative ?? '').trim();
    const winner = seg.winnerName || seg.participants[0] || 'La arena';
    const rival = seg.participants.find((p) => p !== winner) || seg.participants[1];
    const stars = `${seg.starRating.toFixed(2)}★`;
    const seed = stableHash(`${showSeed}_${seg.slotIndex}_${seg.matchOrPromoName}`);

    const candidates: string[] = [];

    if (seg.titleChanged) {
      const headline = formatTitleChangeHeadline(seg.titleChanged, seg.winnerName);
      candidates.push(
        `Noche de consagración: ${headline} ante una ovación inolvidable (${stars}).`,
        `El cuadrilátero estalla cuando ${headline} sella el desenlace en ${seg.slotLabel.toLowerCase()} (${stars}).`,
        `Momento histórico de la emisión: ${headline} tras un choque de ${stars}.`
      );
    }

    if (seg.injuryReport) {
      candidates.push(
        `Alarma médica tras ${seg.matchOrPromoName}: ${seg.injuryReport}. El vestuario queda pendiente de su evolución (${stars}).`,
        `Victoria agridulce en ${seg.slotLabel.toLowerCase()}: ${winner} cierra el cruce (${stars}), pero ${seg.injuryReport}.`
      );
    }

    if (isUpsetSegment(seg) && rival) {
      candidates.push(
        `Contra todo pronóstico, ${winner} sorprende a ${rival} en un desenlace de ${stars} que sacude las quinielas.`,
        `Campanada en ${seg.slotLabel.toLowerCase()}: ${winner} supera a ${rival} y deja boquiabierto al público (${stars}).`
      );
    }

    if (seg.category === 'combate' && seg.starRating >= SEGMENT_BADGE_THRESHOLDS.classicStars && rival) {
      candidates.push(
        `Clásico de la cartelera (${stars}): ${winner} doblega a ${rival} tras un intercambio eléctrico que puso a la arena en pie.`,
        `Cruce memorable en ${seg.slotLabel.toLowerCase()}: ${winner} y ${rival} elevan el nivel de la velada hasta ${stars}.`,
        `La crítica ya señala el ${winner} vs ${rival} (${stars}) como referencia de la temporada.`
      );
    }

    if (seg.rivalryHeatDelta >= SEGMENT_BADGE_THRESHOLDS.historicRivalryHeatDelta && rival) {
      candidates.push(
        `La tensión estalla entre ${winner} y ${rival} (+${seg.rivalryHeatDelta} calor de rivalidad) en una batalla de ${stars}.`,
        `Ajuste de cuentas en ${seg.slotLabel.toLowerCase()}: ${winner} golpea primero ante ${rival} (+${seg.rivalryHeatDelta} calor, ${stars}).`
      );
    }

    if (seg.category === 'segmento') {
      candidates.push(
        `En micrófono, ${seg.participants.join(' y ')} mantienen la atención del recinto y preparan el terreno (${stars}).`,
        `${seg.matchOrPromoName} sacude la emisión en ${seg.slotLabel.toLowerCase()} con una reacción medida en ${stars}.`,
        `Giro narrativo en backstage y rampa: ${seg.participants[0] ?? 'el elenco'} marca el pulso de la noche (${stars}).`
      );
    }

    if (rival && seg.category === 'combate') {
      candidates.push(
        `En ${seg.slotLabel.toLowerCase()}, ${winner} impone su ritmo sobre ${rival} y se lleva la cuenta oficial (${stars}).`,
        `${winner} resiste la presión de ${rival} y conquista una victoria clave en el bloque #${seg.slotIndex + 1} (${stars}).`,
        `El árbitro decreta el triunfo de ${winner} frente a ${rival} tras un duelo calificado con ${stars}.`,
        `Duelo táctico en la lona: ${winner} aprovecha el momento decisivo ante ${rival} (${stars}).`,
        isFinal
          ? `Como evento estelar, ${winner} cierra la transmisión venciendo a ${rival} (${stars}).`
          : `Un capítulo sólido de la velada: ${winner} supera a ${rival} en ${seg.matchOrPromoName} (${stars}).`
      );
    }

    if (baseText) {
      candidates.unshift(baseText);
    }

    // Fallback guaranteed unique line per slotIndex
    const fallbackUnique = `${seg.slotLabel} (#${seg.slotIndex + 1}): ${seg.matchOrPromoName} concluye con ${stars}${seg.winnerName ? ` y triunfo de ${seg.winnerName}` : ''}.`;

    let chosen = '';
    const startOffset = seed % Math.max(1, candidates.length);
    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[(startOffset + i) % candidates.length].trim();
      if (cand && !used.has(cand)) {
        chosen = cand;
        break;
      }
    }
    if (!chosen) {
      chosen = used.has(fallbackUnique) ? `${fallbackUnique} [${idx + 1}]` : fallbackUnique;
    }
    used.add(chosen);
    out[seg.slotIndex] = chosen;
  });

  return out;
}
