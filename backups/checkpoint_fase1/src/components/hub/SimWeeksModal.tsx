import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Cpu,
  FastForward,
  Play,
  Square,
  Star,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
} from '../ui/icons';
import { formatGroupedInt, formatTitleChangeHeadline } from '../../engine/showPresentation';
import type { AsyncSimRunResult, SimProgressEvent } from '../../engine/simWorkerClient';
import { MultiWeekSimOptions, MultiWeekSimSummary } from '../../engine/weeklyOps';
import { useI18n } from '../../i18n';
import { soundEngine } from '../../utils/audio';
import { Badge, Drawer } from '../ui';

interface SimWeeksModalProps {
  currentWeek: number;
  budget: number;
  onClose: () => void;
  onRunSimulation: (weeks: number, options: MultiWeekSimOptions) => MultiWeekSimSummary | null;
  onRunSimulationAsync?: (
    weeks: number,
    options: MultiWeekSimOptions,
    hooks?: { onProgress?: (evt: SimProgressEvent) => void; signal?: AbortSignal }
  ) => Promise<AsyncSimRunResult | null>;
  onInspectLastShow: () => void;
}

const STOP_REASON_LABELS: Record<MultiWeekSimSummary['stopReason'], { label: string; tone: 'emerald' | 'amber' | 'red' | 'sky' }> = {
  completed: { label: 'Completado', tone: 'emerald' },
  pending_event: { label: 'Decisión urgente', tone: 'amber' },
  urgent_contract: { label: 'Contrato urgente', tone: 'amber' },
  star_injury: { label: 'Lesión de estrella', tone: 'red' },
  ppv: { label: 'Llegó un PPV', tone: 'sky' },
  bankrupt: { label: 'Quiebra', tone: 'red' },
  game_over: { label: 'Fin de campaña', tone: 'sky' },
  no_roster: { label: 'Plantilla insuficiente', tone: 'red' },
};

export const SimWeeksModal: React.FC<SimWeeksModalProps> = ({
  currentWeek,
  budget,
  onClose,
  onRunSimulation,
  onRunSimulationAsync,
  onInspectLastShow,
}) => {
  const { t, formatCurrency } = useI18n();
  const [weeks, setWeeks] = useState<number>(4);
  const [stopOnPendingEvent, setStopOnPendingEvent] = useState(true);
  const [stopOnUrgentContract, setStopOnUrgentContract] = useState(true);
  const [stopOnStarInjury, setStopOnStarInjury] = useState(true);
  const [stopOnPPV, setStopOnPPV] = useState(true);
  const [summary, setSummary] = useState<MultiWeekSimSummary | null>(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<SimProgressEvent | null>(null);
  const [perfStats, setPerfStats] = useState<{
    elapsedMs: number;
    maxMainThreadBlockMs: number;
    usedWorker: boolean;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const handleRun = async () => {
    soundEngine.playRingBell(true);
    setErrorMsg(null);
    const options: MultiWeekSimOptions = {
      stopOnPendingEvent,
      stopOnUrgentContract,
      stopOnStarInjury,
      stopOnPPV,
    };

    if (!onRunSimulationAsync) {
      const res = onRunSimulation(weeks, options);
      if (res) setSummary(res);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true);
    setProgress({
      completed: 0,
      total: weeks,
      week: currentWeek,
      elapsedMs: 0,
      maxMainThreadBlockMs: 0,
      usedWorker: true,
    });

    try {
      const res = await onRunSimulationAsync(weeks, options, {
        signal: controller.signal,
        onProgress: (evt) => setProgress(evt),
      });
      if (!res) return;
      setPerfStats({
        elapsedMs: res.elapsedMs,
        maxMainThreadBlockMs: res.maxMainThreadBlockMs,
        usedWorker: res.usedWorker,
      });
      if (res.cancelled && res.summary.weeksSimulated === 0) {
        setErrorMsg(t('sim.cancelledMsg'));
      } else {
        setSummary(res.summary);
      }
    } catch {
      setErrorMsg(t('sim.errorMsg'));
    } finally {
      abortRef.current = null;
      setRunning(false);
    }
  };

  const handleCancelRun = () => {
    soundEngine.playClick();
    abortRef.current?.abort();
  };

  const progressPct = progress
    ? Math.min(100, Math.round((progress.completed / Math.max(1, progress.total)) * 100))
    : 0;

  return (
    <Drawer
      onClose={() => {
        if (running) {
          abortRef.current?.abort();
        }
        onClose();
      }}
      size="lg"
      title={summary ? t('sim.reportTitle') : t('sim.title')}
      subtitle={
        summary
          ? `Semana ${summary.startWeek} → Semana ${summary.endWeek} (${summary.weeksSimulated} emitida${summary.weeksSimulated === 1 ? '' : 's'})`
          : `Semana actual ${currentWeek} · Caja ${formatCurrency(budget)}`
      }
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          {running ? (
            <button
              type="button"
              data-testid="sim-weeks-cancel"
              onClick={handleCancelRun}
              className="min-h-[44px] px-5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              {t('sim.cancelRun')}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onClose();
                }}
                className="min-h-[44px] px-4 rounded-xl bg-[#141923] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                {summary ? t('sim.backToHub') : t('common.cancel')}
              </button>
              {summary ? (
                summary.lastOutcome && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onInspectLastShow();
                    }}
                    className="min-h-[44px] px-5 rounded-xl bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Star className="w-4 h-4" />
                    {t('sim.inspectLast')}
                  </button>
                )
              ) : (
                <button
                  type="button"
                  data-testid="sim-weeks-start"
                  onClick={() => void handleRun()}
                  className="min-h-[44px] px-5 rounded-xl bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <FastForward className="w-4 h-4" />
                  {t('sim.start', { weeks })}
                </button>
              )}
            </>
          )}
        </div>
      }
    >
      {running ? (
        <div
          className="rounded-xl bg-[#0B0E14] border border-[#E5A93C]/35 p-5 space-y-4"
          role="status"
          data-testid="sim-weeks-progress"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Cpu className="w-4 h-4 text-[#E5A93C] animate-pulse" />
              <span>{t('sim.progressTitle')}</span>
            </div>
            <Badge tone="gold">
              {progress?.usedWorker ? t('sim.workerMode') : t('sim.syncFallback')}
            </Badge>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-300 font-mono-tabular">
              <span>
                {t('sim.progressLabel', {
                  current: progress?.completed ?? 0,
                  total: progress?.total ?? weeks,
                })}
              </span>
              <span>{progressPct}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[#E5A93C] transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
          {progress && (
            <div className="text-xs font-mono-tabular text-slate-400">
              {t('sim.progressMeta', {
                elapsed: progress.elapsedMs,
                maxBlock: progress.maxMainThreadBlockMs,
              })}
            </div>
          )}
        </div>
      ) : !summary ? (
        <div className="space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-amber-500/10 border border-amber-400/40 px-4 py-3 text-xs text-amber-200 flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="rounded-xl bg-[#0B0E14] border border-white/10 p-4 space-y-3">
            <div className="text-xs font-semibold text-white flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#E5A93C]" />
              Duración del avance automático
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[4, 8, 12].map((n) => (
                <button
                  key={n}
                  type="button"
                  data-testid={`sim-weeks-preset-${n}`}
                  onClick={() => {
                    soundEngine.playClick();
                    setWeeks(n);
                  }}
                  className={`min-h-[48px] rounded-xl border text-sm font-bold transition-colors cursor-pointer ${
                    weeks === n
                      ? 'bg-[#E5A93C] text-[#0B0E14] border-[#E5A93C]'
                      : 'bg-[#141923] text-slate-200 border-white/10 hover:border-white/25'
                  }`}
                >
                  {t('common.weeksCount', { count: n })}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Si la cartelera de una semana está vacía, el asistente generará una propuesta automática antes de emitir.
            </p>
          </div>

          <div className="rounded-xl bg-[#0B0E14] border border-white/10 p-4 space-y-2.5">
            <div className="text-xs font-semibold text-white flex items-center gap-2 mb-1">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Pausar automáticamente si ocurre:
            </div>
            {(
              [
                {
                  checked: stopOnPendingEvent,
                  onChange: setStopOnPendingEvent,
                  label: 'Decisión urgente de vestidor o directiva',
                },
                {
                  checked: stopOnUrgentContract,
                  onChange: setStopOnUrgentContract,
                  label: 'Contrato de luchador vence en 3 semanas o menos',
                },
                {
                  checked: stopOnStarInjury,
                  onChange: setStopOnStarInjury,
                  label: 'Lesión de una estrella (Estelar)',
                },
                {
                  checked: stopOnPPV,
                  onChange: setStopOnPPV,
                  label: 'Semana de PPV o evento anual',
                },
              ] as const
            ).map((opt) => (
              <label
                key={opt.label}
                className="flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-lg bg-[#141923] border border-white/10 text-xs text-slate-200 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={opt.checked}
                  onChange={(e) => opt.onChange(e.target.checked)}
                  className="w-4 h-4 accent-[#E5A93C] shrink-0"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl bg-[#0B0E14] border border-[#E5A93C]/35 p-4 flex items-start gap-3">
            {summary.stopReason === 'completed' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            )}
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={STOP_REASON_LABELS[summary.stopReason].tone}>
                  {STOP_REASON_LABELS[summary.stopReason].label}
                </Badge>
                <span className="text-xs font-mono-tabular text-slate-400">
                  {summary.weeksSimulated} sem. emitidas
                </span>
              </div>
              <p className="text-sm text-white leading-snug">{summary.stopDetail}</p>
              {perfStats && (
                <p className="text-xs font-mono-tabular text-slate-400" data-testid="sim-perf-stats">
                  {t('sim.progressMeta', {
                    elapsed: perfStats.elapsedMs,
                    maxBlock: perfStats.maxMainThreadBlockMs,
                  })}{' '}
                  · {perfStats.usedWorker ? t('sim.workerMode') : t('sim.syncFallback')}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/10">
              <div className="text-xs text-slate-400 flex items-center gap-1">
                <Star className="w-3.5 h-3.5 text-[#E5A93C]" />
                Rating medio
              </div>
              <div className="font-mono-tabular text-xl font-bold text-[#E5A93C] mt-1">
                {summary.avgRating.toFixed(2)}★
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/10">
              <div className="text-xs text-slate-400 flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                Balance caja
              </div>
              <div
                className={`font-mono-tabular text-lg font-bold mt-1 ${
                  summary.cashDelta >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {summary.cashDelta >= 0 ? '+' : ''}
                {formatCurrency(summary.cashDelta)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/10">
              <div className="text-xs text-slate-400 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-sky-400" />
                Fans
              </div>
              <div
                className={`font-mono-tabular text-lg font-bold mt-1 ${
                  summary.fansDelta >= 0 ? 'text-sky-300' : 'text-red-400'
                }`}
              >
                {summary.fansDelta >= 0 ? '+' : ''}
                {formatGroupedInt(summary.fansDelta)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/10">
              <div className="text-xs text-slate-400 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-[#E5A93C]" />
                Prestigio
              </div>
              <div className="font-mono-tabular text-lg font-bold text-white mt-1">
                {summary.prestigeDelta >= 0 ? '+' : ''}
                {summary.prestigeDelta} pts
              </div>
            </div>
          </div>

          {summary.bestShow && (
            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs text-slate-400">Mejor show del tramo</div>
                <div className="text-sm font-semibold text-white truncate">
                  {summary.bestShow.showTitle} (S{summary.bestShow.week})
                </div>
              </div>
              <Badge tone="gold">{summary.bestShow.rating.toFixed(2)}★</Badge>
            </div>
          )}

          {summary.titleChanges.length > 0 && (
            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-[#E5A93C]/30 space-y-1.5">
              <div className="text-xs font-semibold text-[#E5A93C] flex items-center gap-1.5">
                <Trophy className="w-4 h-4" />
                Cambios titulares ({summary.titleChanges.length})
              </div>
              {summary.titleChanges.slice(0, 4).map((tc, i) => (
                <div key={`${tc.week}_${i}`} className="text-xs text-slate-200">
                  S{tc.week}: {formatTitleChangeHeadline(tc.description)}
                </div>
              ))}
            </div>
          )}

          {summary.weeklyLog.length > 0 && (
            <div className="rounded-xl bg-[#0B0E14] border border-white/10 overflow-hidden">
              <div className="px-3.5 py-2 border-b border-white/10 text-xs font-semibold text-slate-300 flex items-center justify-between">
                <span>Registro semanal</span>
                <Play className="w-3.5 h-3.5 text-[#E5A93C]" />
              </div>
              <div className="divide-y divide-white/5 max-h-[200px] overflow-y-auto">
                {summary.weeklyLog.map((row) => (
                  <div
                    key={row.week}
                    className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-mono-tabular"
                  >
                    <span className="text-slate-300">
                      S{row.week} {row.isPPV ? '· PPV' : ''} · #{row.rank}
                    </span>
                    <span className="text-[#E5A93C] font-bold">{row.rating.toFixed(2)}★</span>
                    <span className={row.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                      {row.netProfit >= 0 ? '+' : ''}
                      {formatCurrency(row.netProfit)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
};
