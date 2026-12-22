/**
 * Lightweight typed event bus connecting visual animations/effects with audio cues
 * and subtitle announcements. Pure TS so it can be unit-tested without a DOM.
 */
export type VisualEventType =
  | 'ui:tab'
  | 'ui:press'
  | 'ui:toast'
  | 'contract:stamp'
  | 'title:celebration'
  | 'show:entrance'
  | 'show:impact'
  | 'show:finisher'
  | 'show:count'
  | 'show:reveal'
  | 'fx:burst'
  | 'fx:confetti'
  | 'fx:sparks'
  | 'fx:smoke';

export interface VisualEventPayload {
  type: VisualEventType;
  intensity?: number; // 0..1
  x?: number; // normalized 0..1
  y?: number; // normalized 0..1
  color?: string;
  label?: string;
  seed?: string | number;
  meta?: Record<string, string | number | boolean>;
}

type Listener = (event: VisualEventPayload) => void;

const listeners = new Map<VisualEventType | '*', Set<Listener>>();

export function onVisualEvent(type: VisualEventType | '*', listener: Listener): () => void {
  let set = listeners.get(type);
  if (!set) {
    set = new Set();
    listeners.set(type, set);
  }
  set.add(listener);
  return () => {
    set?.delete(listener);
  };
}

export function emitVisualEvent(event: VisualEventPayload): void {
  listeners.get(event.type)?.forEach((fn) => fn(event));
  listeners.get('*')?.forEach((fn) => fn(event));
}

export function clearVisualEventListeners(): void {
  listeners.clear();
}
