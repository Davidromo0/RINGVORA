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
