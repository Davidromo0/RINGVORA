import { RatingBreakdownItem } from '../types/game';

const DELTA_PATTERN = /\(([+-]\d+(?:\.\d+)?)★(?:[^)]*)\)/;

/**
 * Parses explicit star modifiers from segment highlight lines without altering
 * the underlying rating simulation.
 */
export function extractSegmentRatingBreakdown(
  highlights: string[],
  finalRating: number
): RatingBreakdownItem[] {
  const modifiers: RatingBreakdownItem[] = [];
  let sumMods = 0;

  for (const raw of highlights) {
    const match = raw.match(DELTA_PATTERN);
    if (!match) continue;
    const delta = Number(match[1]);
    if (!Number.isFinite(delta) || delta === 0) continue;
    const label = raw.replace(DELTA_PATTERN, '').replace(/\s+/g, ' ').trim();
    if (!label) continue;
    sumMods += delta;
    modifiers.push({
      label,
      delta: Number(delta.toFixed(2)),
      kind: delta > 0 ? 'bonus' : 'penalty',
    });
  }

  const base = Number((finalRating - sumMods).toFixed(2));
  return [
    { label: 'Base técnica del segmento', delta: base, kind: 'base' },
    ...modifiers,
  ];
}

/**
 * Builds the structured show-level rating breakdown from the exact values
 * computed by simulateWeekShow.
 */
export function buildShowRatingBreakdown(params: {
  baseOverall: number;
  diversityBonus: number;
  repetitionPenalty: number;
  fundraisingAbusePenalty: number;
  nextShowRatingMod: number;
  collabBonus: number;
  ceilingCompressionDelta?: number;
  craftItems?: RatingBreakdownItem[];
  depthItems?: RatingBreakdownItem[];
}): RatingBreakdownItem[] {
  const items: RatingBreakdownItem[] = [
    {
      label: 'Media ponderada de segmentos',
      delta: Number(params.baseOverall.toFixed(2)),
      kind: 'base',
    },
  ];
  if (params.ceilingCompressionDelta && params.ceilingCompressionDelta < -0.005) {
    items.push({
      label: 'Ajuste de techo de calidad',
      delta: Number(params.ceilingCompressionDelta.toFixed(2)),
      kind: 'penalty',
    });
  }
  if (params.craftItems && params.craftItems.length > 0) {
    for (const ci of params.craftItems) {
      if (ci.delta === 0) continue;
      items.push({
        label: ci.label,
        delta: Number(ci.delta.toFixed(2)),
        kind: ci.kind,
      });
    }
  }
  if (params.depthItems && params.depthItems.length > 0) {
    for (const di of params.depthItems) {
      if (di.delta === 0) continue;
      items.push({
        label: di.label,
        delta: Number(di.delta.toFixed(2)),
        kind: di.kind,
      });
    }
  }
  if (params.diversityBonus !== 0) {
    items.push({
      label: 'Variedad y ritmo de cartelera',
      delta: Number(params.diversityBonus.toFixed(2)),
      kind: params.diversityBonus > 0 ? 'bonus' : 'penalty',
    });
  }
  if (params.collabBonus !== 0) {
    items.push({
      label: 'Colaboración internacional',
      delta: Number(params.collabBonus.toFixed(2)),
      kind: 'bonus',
    });
  }
  if (params.nextShowRatingMod !== 0) {
    items.push({
      label: 'Modificador semanal (evento / entorno)',
      delta: Number(params.nextShowRatingMod.toFixed(2)),
      kind: params.nextShowRatingMod > 0 ? 'bonus' : 'penalty',
    });
  }
  if (params.repetitionPenalty !== 0) {
    items.push({
      label: 'Penalización por cruces repetidos',
      delta: Number(params.repetitionPenalty.toFixed(2)),
      kind: 'penalty',
    });
  }
  if (params.fundraisingAbusePenalty !== 0) {
    items.push({
      label: 'Exceso de segmentos comerciales',
      delta: Number(params.fundraisingAbusePenalty.toFixed(2)),
      kind: 'penalty',
    });
  }
  return items;
}
