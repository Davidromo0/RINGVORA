import type { CareerState } from '../types/game';
import {
  simulateMultipleWeeks,
  type MultiWeekSimOptions,
  type MultiWeekSimSummary,
} from '../engine/weeklyOps';

export type SimWorkerRequest =
  | {
      type: 'SIM_WEEKS';
      id: number;
      state: CareerState;
      weeks: number;
      options: MultiWeekSimOptions;
    }
  | {
      type: 'CANCEL';
      id: number;
    };

export type SimWorkerResponse =
  | {
      type: 'PROGRESS';
      id: number;
      completed: number;
      total: number;
      week: number;
    }
  | {
      type: 'DONE';
      id: number;
      summary: MultiWeekSimSummary;
      cancelled: boolean;
    }
  | {
      type: 'ERROR';
      id: number;
      message: string;
    };

const cancelledIds = new Set<number>();

self.onmessage = (event: MessageEvent<SimWorkerRequest>) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === 'CANCEL') {
    cancelledIds.add(msg.id);
    return;
  }

  if (msg.type === 'SIM_WEEKS') {
    try {
      const summary = simulateMultipleWeeks(msg.state, msg.weeks, msg.options, {
        onProgress: (completed, total, week) => {
          const progress: SimWorkerResponse = {
            type: 'PROGRESS',
            id: msg.id,
            completed,
            total,
            week,
          };
          self.postMessage(progress);
        },
        shouldCancel: () => cancelledIds.has(msg.id),
      });
      const wasCancelled = cancelledIds.has(msg.id);
      cancelledIds.delete(msg.id);
      const done: SimWorkerResponse = {
        type: 'DONE',
        id: msg.id,
        summary,
        cancelled: wasCancelled,
      };
      self.postMessage(done);
    } catch (err) {
      cancelledIds.delete(msg.id);
      const errorMsg: SimWorkerResponse = {
        type: 'ERROR',
        id: msg.id,
        message: err instanceof Error ? err.message : 'Worker simulation failed',
      };
      self.postMessage(errorMsg);
    }
  }
};
