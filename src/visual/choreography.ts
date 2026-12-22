import { SegmentOutcome } from '../types/game';
import { createVisualRng } from './rng';

export type ChoreographyPhase =
  | 'entrance'
  | 'faceoff'
  | 'clash'
  | 'finisher'
  | 'count'
  | 'celebration';

export interface ChoreographyBeat {
  id: string;
  phase: ChoreographyPhase;
  startMs: number;
  durationMs: number;
  label: string;
  sublabel?: string;
  /** Which corner initiates momentum: -1 left, 1 right, 0 mutual */
  actor: -1 | 0 | 1;
  intensity: number; // 0..1
  fxKind?: 'smoke' | 'sparks' | 'burst' | 'confetti';
  countNumber?: 1 | 2 | 3;
  shakePx?: number;
}

export type MatchChoreographyFormat = 'promo' | 'singles' | 'triple' | 'fatal4' | 'tag';

export interface MatchChoreography {
  seed: string;
  totalDurationMs: number;
  matchFormat: MatchChoreographyFormat;
  participants: string[];
  winnerName?: string;
  leftName: string;
  rightName: string;
  winnerSide: -1 | 1 | 0;
  isTitleChange: boolean;
  isClassic: boolean;
  isPromo: boolean;
  beats: ChoreographyBeat[];
}

const CLASH_LINES_ES = [
  'Intercambio explosivo en el centro del ring',
  'Contraataque aéreo desde la tercera cuerda',
  'Choque de antebrazos que enciende la arena',
  'Giro inesperado y cuenta rápida de dos',
  'Dominio técnico con llave al brazo',
  'Lanza brutal cerca del esquinero',
];

const FINISHER_LINES_ES = [
  '¡MOVIMIENTO FINAL!',
  '¡IMPACTO DECISIVO!',
  '¡REMATE DE CAMPEONATO!',
];

function detectMatchFormat(segment: SegmentOutcome): MatchChoreographyFormat {
  if (segment.category !== 'combate' || segment.participants.length < 2) {
    return 'promo';
  }
  const count = segment.participants.length;
  const isTag = /tag|parejas|duplas|relevos/i.test(segment.matchOrPromoName);
  if (isTag && count >= 4) return 'tag';
  if (count >= 4) return 'fatal4';
  if (count === 3) return 'triple';
  return 'singles';
}

function formatFaceoffSublabel(participants: string[], format: MatchChoreographyFormat): string {
  if (format === 'tag' && participants.length >= 4) {
    return `${participants[0]} & ${participants[2]} vs ${participants[1]} & ${participants[3]}`;
  }
  return participants.join(' vs ');
}

/**
 * Pure visual choreography generator driven strictly by visualRng.
 * NEVER touches simulation RNG or alters match outcome.
 */
export function buildMatchChoreography(
  segment: SegmentOutcome,
  showSeed: string | number
): MatchChoreography {
  const seed = `show_${showSeed}_slot_${segment.slotIndex}_${segment.matchOrPromoName}`;
  const rng = createVisualRng(seed);

  const matchFormat = detectMatchFormat(segment);
  const participants =
    segment.participants.length > 0
      ? [...segment.participants]
      : segment.category === 'combate'
      ? ['Rincón Azul', 'Rincón Rojo']
      : ['Rincón Azul'];

  const leftName = participants[0] ?? 'Rincón Azul';
  const rightName = participants[1] ?? (segment.category === 'combate' ? 'Rincón Rojo' : '');
  const isPromo = matchFormat === 'promo';
  const isTitleChange = Boolean(segment.titleChanged);
  const isClassic = segment.starRating >= 4.25;

  let winnerSide: -1 | 1 | 0 = 0;
  if (segment.winnerName) {
    const winIdx = participants.indexOf(segment.winnerName);
    if (matchFormat === 'tag') {
      winnerSide = winIdx === 0 || winIdx === 2 ? -1 : winIdx === 1 || winIdx === 3 ? 1 : 0;
    } else if (matchFormat === 'singles') {
      winnerSide = winIdx === 0 ? -1 : winIdx === 1 ? 1 : -1;
    } else if (winIdx >= 0) {
      winnerSide = winIdx % 2 === 0 ? -1 : 1;
    } else {
      winnerSide = 0;
    }
  }

  const beats: ChoreographyBeat[] = [];
  let cursor = 0;

  const push = (beat: Omit<ChoreographyBeat, 'id' | 'startMs'>) => {
    beats.push({
      ...beat,
      id: `${beat.phase}_${beats.length}`,
      startMs: cursor,
    });
    cursor += beat.durationMs;
  };

  if (isPromo) {
    push({
      phase: 'entrance',
      durationMs: 750,
      label: 'Entrada en escena',
      sublabel: segment.slotLabel,
      actor: -1,
      intensity: 0.65,
      fxKind: 'smoke',
    });
    push({
      phase: 'celebration',
      durationMs: 950,
      label: segment.crowdReaction || 'El público responde',
      sublabel: `${segment.starRating.toFixed(2)}★`,
      actor: -1,
      intensity: isClassic ? 0.95 : 0.72,
      fxKind: isClassic ? 'confetti' : 'sparks',
    });
    return {
      seed,
      totalDurationMs: cursor,
      matchFormat: 'promo',
      participants,
      winnerName: segment.winnerName,
      leftName,
      rightName: '',
      winnerSide: -1,
      isTitleChange,
      isClassic,
      isPromo: true,
      beats,
    };
  }

  push({
    phase: 'entrance',
    durationMs: 700,
    label: 'Entradas',
    sublabel: segment.slotLabel,
    actor: 0,
    intensity: isTitleChange || isClassic ? 0.9 : 0.68,
    fxKind: 'smoke',
  });

  push({
    phase: 'faceoff',
    durationMs: 650,
    label: matchFormat === 'singles' ? 'Careo en el centro' : 'Careo múltiple en el ring',
    sublabel: formatFaceoffSublabel(participants, matchFormat),
    actor: 0,
    intensity: 0.75,
    fxKind: 'sparks',
  });

  const clashCount =
    isTitleChange || isClassic || matchFormat !== 'singles'
      ? 3
      : rng.chance(0.5)
      ? 2
      : 1;
  for (let i = 0; i < clashCount; i++) {
    const actor: -1 | 1 =
      i % 2 === 0 ? (winnerSide === 1 ? -1 : 1) : winnerSide === 0 ? 1 : winnerSide;
    const spotlight =
      matchFormat !== 'singles' && participants.length >= 3
        ? participants[i % participants.length]
        : undefined;
    push({
      phase: 'clash',
      durationMs: 520,
      label: rng.pick(CLASH_LINES_ES),
      sublabel: spotlight ? `${spotlight} acelera el ritmo` : undefined,
      actor,
      intensity: 0.55 + i * 0.14,
      fxKind: 'sparks',
      shakePx: 3 + i,
    });
  }

  push({
    phase: 'finisher',
    durationMs: 680,
    label: rng.pick(FINISHER_LINES_ES),
    sublabel: segment.winnerName ? `${segment.winnerName} toma ventaja` : 'Cierre dramático',
    actor: winnerSide === 0 ? -1 : winnerSide,
    intensity: 1,
    fxKind: 'burst',
    shakePx: 7,
  });

  push({
    phase: 'count',
    durationMs: 320,
    label: '1',
    actor: 0,
    intensity: 0.65,
    countNumber: 1,
    shakePx: 2,
  });
  push({
    phase: 'count',
    durationMs: 320,
    label: '2',
    actor: 0,
    intensity: 0.8,
    countNumber: 2,
    shakePx: 3,
  });
  push({
    phase: 'count',
    durationMs: 420,
    label: '¡3!',
    sublabel: segment.titleChanged ? `¡NUEVO CAMPEÓN: ${segment.titleChanged}!` : undefined,
    actor: winnerSide,
    intensity: 1,
    countNumber: 3,
    fxKind: isTitleChange || isClassic ? 'confetti' : 'burst',
    shakePx: 6,
  });

  push({
    phase: 'celebration',
    durationMs: 900,
    label: segment.titleChanged
      ? `¡Nuevo Campeón!`
      : segment.winnerName
      ? `Victoria de ${segment.winnerName}`
      : 'Final del Combate',
    sublabel: `${segment.starRating.toFixed(2)}★ · ${segment.crowdReaction}`,
    actor: winnerSide,
    intensity: isTitleChange ? 1 : 0.78,
    fxKind: isTitleChange || isClassic ? 'confetti' : undefined,
  });

  return {
    seed,
    totalDurationMs: cursor,
    matchFormat,
    participants,
    winnerName: segment.winnerName,
    leftName,
    rightName,
    winnerSide,
    isTitleChange,
    isClassic,
    isPromo: false,
    beats,
  };
}

export function getBeatAtTime(
  choreography: MatchChoreography,
  elapsedMs: number
): { beat: ChoreographyBeat; index: number; progress: number; finished: boolean } {
  if (choreography.beats.length === 0) {
    throw new Error('MatchChoreography has no beats');
  }
  const clamped = Math.max(0, elapsedMs);
  for (let i = 0; i < choreography.beats.length; i++) {
    const b = choreography.beats[i];
    if (clamped < b.startMs + b.durationMs) {
      return {
        beat: b,
        index: i,
        progress: Math.min(1, Math.max(0, (clamped - b.startMs) / Math.max(1, b.durationMs))),
        finished: false,
      };
    }
  }
  const last = choreography.beats[choreography.beats.length - 1];
  return {
    beat: last,
    index: choreography.beats.length - 1,
    progress: 1,
    finished: true,
  };
}
