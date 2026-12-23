import { CareerState } from '../types/game';

export const APP_VERSION = '1.0.0-beta.1';
const EVENTS_STORAGE_KEY = 'ringside_gm_local_events_v1';
const MAX_STORED_EVENTS = 100;

export type FunnelEventName =
  | 'nueva_partida'
  | 'primer_show'
  | 'semana_5'
  | 'semana_10'
  | 'abandono';

export interface LocalTelemetryEvent {
  event: FunnelEventName;
  at: string;
  week?: number;
  meta?: string;
  onceKey?: string;
}

export function loadLocalEvents(): LocalTelemetryEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(EVENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalTelemetryEvent[]) : [];
  } catch {
    return [];
  }
}

export function clearLocalEvents(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(EVENTS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Records an anonymous, local-only funnel event when the user explicitly opts in.
 * Zero network requests are ever made.
 */
export function recordLocalFunnelEvent(
  event: FunnelEventName,
  options: { optedIn: boolean; week?: number; meta?: string; oncePerKey?: string }
): LocalTelemetryEvent | null {
  if (!options.optedIn || typeof window === 'undefined') return null;

  try {
    const current = loadLocalEvents();
    if (
      options.oncePerKey &&
      current.some(
        (e) =>
          e.event === event &&
          (e.onceKey === options.oncePerKey || e.meta === options.oncePerKey)
      )
    ) {
      return null;
    }
    const entry: LocalTelemetryEvent = {
      event,
      at: new Date().toISOString(),
      week: options.week,
      meta: options.meta,
      ...(options.oncePerKey ? { onceKey: options.oncePerKey } : {}),
    };
    const next = [...current.slice(-(MAX_STORED_EVENTS - 1)), entry];
    window.localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(next));
    return entry;
  } catch {
    return null;
  }
}

/**
 * Formats a clipboard-ready feedback packet containing version, last 20 local
 * funnel events, and an anonymized career state summary.
 */
export function buildFeedbackReport(
  career: CareerState | null,
  events: LocalTelemetryEvent[] = loadLocalEvents()
): string {
  const recent = events.slice(-20);
  const summaryLines = career
    ? [
        `Empresa: ${career.brand.name} (${career.brand.shortCode}) · ${career.brand.country}`,
        `Semana: ${career.week} · Dificultad: ${career.brand.difficulty} · Shows: ${career.history.length}`,
        `Roster: ${career.roster.length} · Títulos: ${career.championships.length} · Prestigio: ${career.prestige}/100`,
        `Caja: $${career.budget.toLocaleString('es-ES')} · Fans: ${career.fans.toLocaleString('es-ES')}`,
      ]
    : ['Sin partida activa en pantalla.'];

  const eventLines =
    recent.length > 0
      ? recent.map(
          (e) =>
            `- [${e.at}] ${e.event}${e.week !== undefined ? ` (S${e.week})` : ''}${e.meta ? ` · ${e.meta}` : ''}`
        )
      : ['- Sin eventos registrados (registro local desactivado o vacío).'];

  return [
    `RingVora GM — Informe de Comentarios (ROMVORA STUDIOS)`,
    `Versión: ${APP_VERSION}`,
    `Generado: ${new Date().toISOString()}`,
    '',
    '== Resumen del estado ==',
    ...summaryLines,
    '',
    `== Últimos ${recent.length} eventos locales ==`,
    ...eventLines,
  ].join('\n');
}
