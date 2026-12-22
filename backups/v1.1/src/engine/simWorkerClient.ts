import type { CareerState } from '../types/game';
import {
  simulateMultipleWeeks,
  type MultiWeekSimOptions,
  type MultiWeekSimSummary,
} from './weeklyOps';
import type { SimWorkerRequest, SimWorkerResponse } from '../workers/sim.worker';

export interface SimProgressEvent {
  completed: number;
  total: number;
  week: number;
  elapsedMs: number;
  maxMainThreadBlockMs: number;
  usedWorker: boolean;
}

export interface AsyncSimRunResult {
  summary: MultiWeekSimSummary;
  cancelled: boolean;
  elapsedMs: number;
  maxMainThreadBlockMs: number;
  usedWorker: boolean;
}

let nextRunId = 1;

function createFrameBlockTracker(): { stop: () => number; getMax: () => number } {
  let maxBlock = 0;
  let active = true;
  let last = typeof performance !== 'undefined' ? performance.now() : Date.now();
  let rafId = 0;

  const canRaf = typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function';
  const tick = () => {
    if (!active) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const delta = Math.max(0, now - last);
    if (delta > maxBlock) maxBlock = delta;
    last = now;
    rafId = window.requestAnimationFrame(tick);
  };

  if (canRaf) {
    rafId = window.requestAnimationFrame(tick);
  }

  return {
    getMax: () => Math.round(maxBlock * 10) / 10,
    stop: () => {
      active = false;
      if (canRaf && rafId) {
        window.cancelAnimationFrame(rafId);
      }
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const delta = Math.max(0, now - last);
      if (delta > maxBlock) maxBlock = delta;
      return Math.round(maxBlock * 10) / 10;
    },
  };
}

/**
 * Runs multi-week simulation off the main thread in a dedicated Web Worker,
 * measuring main-thread frame blockage via `performance.now()`. Falls back
 * synchronously if `Worker` is unavailable (e.g. restricted sandbox/tests).
 */
export async function runMultiWeekSimulationAsync(
  state: CareerState,
  weeks: number,
  options: MultiWeekSimOptions,
  hooks: {
    onProgress?: (event: SimProgressEvent) => void;
    signal?: AbortSignal;
  } = {}
): Promise<AsyncSimRunResult> {
  const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const tracker = createFrameBlockTracker();
  const safeTotal = Math.max(1, Math.min(52, Math.floor(weeks)));

  const canUseWorker =
    typeof window !== 'undefined' && typeof window.Worker === 'function';

  if (canUseWorker) {
    let worker: Worker | null = null;
    try {
      worker = new Worker(new URL('../workers/sim.worker.ts', import.meta.url), {
        type: 'module',
      });
    } catch {
      worker = null;
    }

    if (worker) {
      const id = nextRunId++;
      return await new Promise<AsyncSimRunResult>((resolve, reject) => {
        let settled = false;
        const activeWorker = worker!;

        const cleanup = () => {
          hooks.signal?.removeEventListener('abort', onAbort);
          activeWorker.terminate();
        };

        const onAbort = () => {
          const cancelMsg: SimWorkerRequest = { type: 'CANCEL', id };
          try {
            activeWorker.postMessage(cancelMsg);
          } catch {
            // Worker already stopped
          }
          // Terminate immediately if user clicked Stop and worker is mid-step
          if (!settled) {
            settled = true;
            const maxBlock = tracker.stop();
            const elapsedMs = Math.round(
              (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startTime
            );
            cleanup();
            resolve({
              summary: {
                nextState: state,
                lastOutcome: null,
                weeksSimulated: 0,
                startWeek: state.week,
                endWeek: state.week,
                stopReason: 'completed',
                stopDetail: 'Simulación detenida por el jugador.',
                avgRating: 0,
                bestShow: null,
                cashDelta: 0,
                fansDelta: 0,
                prestigeDelta: 0,
                titleChanges: [],
                injuries: [],
                urgentContractsCount: 0,
                weeklyLog: [],
              },
              cancelled: true,
              elapsedMs,
              maxMainThreadBlockMs: maxBlock,
              usedWorker: true,
            });
          }
        };

        if (hooks.signal?.aborted) {
          onAbort();
          return;
        }
        hooks.signal?.addEventListener('abort', onAbort, { once: true });

        activeWorker.onmessage = (evt: MessageEvent<SimWorkerResponse>) => {
          const msg = evt.data;
          if (!msg || msg.id !== id || settled) return;

          if (msg.type === 'PROGRESS') {
            const elapsedMs = Math.round(
              (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startTime
            );
            hooks.onProgress?.({
              completed: msg.completed,
              total: msg.total,
              week: msg.week,
              elapsedMs,
              maxMainThreadBlockMs: tracker.getMax(),
              usedWorker: true,
            });
          } else if (msg.type === 'DONE') {
            settled = true;
            const maxBlock = tracker.stop();
            const elapsedMs = Math.round(
              (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startTime
            );
            cleanup();
            resolve({
              summary: msg.summary,
              cancelled: msg.cancelled,
              elapsedMs,
              maxMainThreadBlockMs: maxBlock,
              usedWorker: true,
            });
          } else if (msg.type === 'ERROR') {
            settled = true;
            tracker.stop();
            cleanup();
            reject(new Error(msg.message));
          }
        };

        activeWorker.onerror = () => {
          if (settled) return;
          settled = true;
          cleanup();
          // Fallback transparently to direct execution if worker fails to boot
          const syncStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
          const summary = simulateMultipleWeeks(state, safeTotal, options, {
            shouldCancel: () => Boolean(hooks.signal?.aborted),
            onProgress: (completed, total, week) => {
              hooks.onProgress?.({
                completed,
                total,
                week,
                elapsedMs: Math.round(
                  (typeof performance !== 'undefined' ? performance.now() : Date.now()) - syncStart
                ),
                maxMainThreadBlockMs: tracker.getMax(),
                usedWorker: false,
              });
            },
          });
          const elapsedMs = Math.round(
            (typeof performance !== 'undefined' ? performance.now() : Date.now()) - syncStart
          );
          const maxBlock = tracker.stop();
          resolve({
            summary,
            cancelled: Boolean(hooks.signal?.aborted),
            elapsedMs,
            maxMainThreadBlockMs: maxBlock,
            usedWorker: false,
          });
        };

        const req: SimWorkerRequest = {
          type: 'SIM_WEEKS',
          id,
          state,
          weeks: safeTotal,
          options,
        };
        activeWorker.postMessage(req);
      });
    }
  }

  // Synchronous fallback (no Worker support)
  const summary = simulateMultipleWeeks(state, safeTotal, options, {
    shouldCancel: () => Boolean(hooks.signal?.aborted),
    onProgress: (completed, total, week) => {
      const elapsedMs = Math.round(
        (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startTime
      );
      hooks.onProgress?.({
        completed,
        total,
        week,
        elapsedMs,
        maxMainThreadBlockMs: tracker.getMax(),
        usedWorker: false,
      });
    },
  });
  const elapsedMs = Math.round(
    (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startTime
  );
  const maxBlock = tracker.stop();
  return {
    summary,
    cancelled: Boolean(hooks.signal?.aborted),
    elapsedMs,
    maxMainThreadBlockMs: maxBlock,
    usedWorker: false,
  };
}
