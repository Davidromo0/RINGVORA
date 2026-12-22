import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  FastForward,
  Newspaper,
  Pause,
  Play,
  RotateCcw,
  StepForward,
  Star,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
} from './ui/icons';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { getDifficultyEconomyProfile } from '../data/brands';
import { extractSegmentRatingBreakdown } from '../engine/ratingBreakdown';
import {
  buildShowNarratives,
  formatGroupedInt,
  getSegmentBadges,
  getSegmentSoundCue,
  getShowCelebrationMood,
} from '../engine/showPresentation';
import { useI18n } from '../i18n';
import { CareerState } from '../types/game';
import { soundEngine } from '../utils/audio';
import { assetUrl } from '../utils/assets';
import { WrestlerAvatar } from './WrestlerAvatar';
import { ChampionCelebrationBanner } from './results/ChampionCelebrationBanner';
import { MatchArenaStage } from './results/MatchArenaStage';
import { Badge, MagneticButton } from './ui';

interface ShowResultsModalProps {
  state: CareerState;
  onContinue: () => void;
  onRestart: () => void;
  onOpenWrestlerByRef?: (wrestlerId?: string, wrestlerName?: string) => void;
  onOpenLeague?: (leagueId: string) => void;
  onOpenChampionship?: (championshipId: string) => void;
}

export const ShowResultsModal: React.FC<ShowResultsModalProps> = ({
  state,
  onContinue,
  onRestart,
  onOpenWrestlerByRef,
  onOpenLeague,
  onOpenChampionship,
}) => {
  const outcome = state.lastShowOutcome;
  const { t } = useI18n();
  const prefersReduced = useReducedMotion();
  const [showFinancials, setShowFinancials] = useState(false);

  const reduceAnim =
    Boolean(prefersReduced) ||
    (typeof document !== 'undefined' &&
      document.documentElement.classList.contains('reduce-motion'));
  const reduceFlashes =
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('reduce-flashes');

  const [activeStageSlot, setActiveStageSlot] = useState<number | undefined>(undefined);
  const [replayNonce, setReplayNonce] = useState(0);
  const totalSegments = outcome?.segments.length ?? 0;
  const [revealedCount, setRevealedCount] = useState<number>(() =>
    reduceAnim ? totalSegments : Math.min(1, totalSegments)
  );
  const [isPaused, setIsPaused] = useState(false);
  const [displayRating, setDisplayRating] = useState<number>(() =>
    reduceAnim || !outcome ? outcome?.overallRating ?? 0 : 0
  );
  const lastSoundedIndexRef = React.useRef<number>(-1);

  const findWrestlerByName = (name?: string) => {
    if (!name) return undefined;
    const low = name.trim().toLowerCase();
    return (
      state.roster.find((w) => w.name.toLowerCase() === low) ??
      state.freeAgents.find((w) => w.name.toLowerCase() === low) ??
      state.leagues
        .flatMap((l) => (l.roster?.length ? l.roster : l.topStars))
        .find((w) => w.name.toLowerCase() === low)
    );
  };

  const handleReplayShowPresentation = () => {
    if (!outcome) return;
    soundEngine.playClick();
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    }
    lastSoundedIndexRef.current = -1;
    setIsPaused(false);
    setReplayNonce((n) => n + 1);
    setRevealedCount(Math.min(1, outcome.segments.length));
    setDisplayRating(0);
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      // Ensure post-layout paint also resets scroll position (e.g., on mobile browsers)
      const raf = requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      });
      setShowFinancials(false);
      setIsPaused(false);
      lastSoundedIndexRef.current = -1;
      if (!outcome) return () => cancelAnimationFrame(raf);
      if (reduceAnim) {
        setRevealedCount(outcome.segments.length);
        setDisplayRating(outcome.overallRating);
        return () => cancelAnimationFrame(raf);
      }
      setRevealedCount(Math.min(1, outcome.segments.length));
      setDisplayRating(0);
      return () => cancelAnimationFrame(raf);
    }
    setShowFinancials(false);
    setIsPaused(false);
    lastSoundedIndexRef.current = -1;
    if (!outcome) return;
    if (reduceAnim) {
      setRevealedCount(outcome.segments.length);
      setDisplayRating(outcome.overallRating);
      return;
    }
    setRevealedCount(Math.min(1, outcome.segments.length));
    setDisplayRating(0);
  }, [outcome, reduceAnim]);

  useEffect(() => {
    if (!outcome || reduceAnim || isPaused || revealedCount >= outcome.segments.length) return;
    const timer = window.setTimeout(() => {
      setRevealedCount((prev) => Math.min(outcome.segments.length, prev + 1));
    }, 650);
    return () => window.clearTimeout(timer);
  }, [outcome, reduceAnim, isPaused, revealedCount]);

  useEffect(() => {
    if (!outcome || reduceAnim) return;
    const idx = revealedCount - 1;
    if (idx < 0 || idx <= lastSoundedIndexRef.current) return;
    const seg = outcome.segments[idx];
    if (!seg) return;
    lastSoundedIndexRef.current = idx;
    const isFinal = idx === outcome.segments.length - 1;
    const cue = getSegmentSoundCue(seg, isFinal);
    if (cue === 'title_change') {
      soundEngine.playTitleChange();
    } else if (cue === 'injury') {
      soundEngine.playInjuryAlert();
    } else if (cue === 'crowd_huge') {
      soundEngine.playCrowdPop('huge');
    } else if (cue === 'crowd_big') {
      soundEngine.playCrowdPop('big');
    } else {
      soundEngine.playSegmentReveal(cue === 'main_event');
    }
  }, [outcome, revealedCount, reduceAnim]);

  useEffect(() => {
    if (!outcome) return;
    if (reduceAnim || revealedCount >= outcome.segments.length) {
      if (reduceAnim) {
        setDisplayRating(outcome.overallRating);
        return;
      }
      const target = outcome.overallRating;
      const start = performance.now();
      const duration = 500;
      let rafId = 0;
      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayRating(target * eased);
        if (progress < 1) {
          rafId = window.requestAnimationFrame(tick);
        }
      };
      rafId = window.requestAnimationFrame(tick);
      return () => window.cancelAnimationFrame(rafId);
    }
  }, [outcome, revealedCount, reduceAnim]);

  if (!outcome) return null;

  const isRevealing = revealedCount < totalSegments;
  const visibleSegments = outcome.segments.slice(0, revealedCount);
  const revealedTitleChanges = visibleSegments.filter((s) => Boolean(s.titleChanged));
  const narrativeBySlot = buildShowNarratives(
    outcome.segments,
    `w${outcome.week}_${outcome.showTitle}`
  );

  const isGameOver = state.screen === 'GAME_OVER' || Boolean(state.gameOverReason);
  const isBankrupt = state.gameOverReason === 'bankrupt';
  const eco = getDifficultyEconomyProfile(state.brand.difficulty);

  const totalIncome =
    outcome.financials.ticketRevenue +
    outcome.financials.tvRevenue +
    outcome.financials.merchRevenue +
    outcome.financials.sponsorRevenue;
  const totalExpenses =
    outcome.financials.payrollExpense +
    outcome.financials.arenaRent +
    outcome.financials.productionExpense +
    (outcome.financials.loanPayrollExpense ?? 0) +
    (outcome.financials.medicalAndCrewExpense ?? 0) +
    (outcome.financials.facilityUpkeepExpense ?? 0) +
    (outcome.financials.bankLoanPaymentExpense ?? 0) +
    (outcome.financials.visaExpense ?? 0) +
    (outcome.financials.winBonusExpense ?? 0) +
    (outcome.financials.debtInterestExpense ?? 0);

  const standings = [
    {
      leagueId: 'player',
      name: state.brand.name,
      isPlayer: true,
      rating: outcome.overallRating,
      tvPoints: outcome.tvRatingPoints,
      headline: outcome.summaryHeadline,
    },
    ...outcome.rivalResults.map((r) => {
      const matched = state.leagues.find((l) => l.name === r.name);
      return {
        leagueId: matched?.id ?? null,
        name: r.name,
        isPlayer: false,
        rating: r.rating,
        tvPoints: r.tvPoints,
        headline: r.headline,
      };
    }),
  ].sort((a, b) => b.tvPoints - a.tvPoints);

  return (
    <div className="min-h-screen bg-[#0B0E14] text-[#F1F5F9] py-6 sm:py-8 px-4 sm:px-6 overflow-x-hidden">
      <div className="max-w-5xl mx-auto space-y-6 min-w-0">
        {/* Top Broadcast Summary Header with Arena Backdrop */}
        <div className="relative rounded-2xl bg-[#141923] border border-white/10 overflow-hidden">
          <img
            src={assetUrl('/src/assets/images/arena_hero_banner_1797350210202.webp')}
            alt="Arena del evento"
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-20"
          />
          <div className="relative p-5 sm:p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#E5A93C] mb-1">
                  {isGameOver
                    ? isBankrupt
                      ? 'Fin de Carrera · Bancarrota'
                      : `Temporada Finalizada · ${state.brand.campaignLength} Semanas`
                    : outcome.isPPV
                    ? `Resultados Oficiales PPV · ${outcome.countryLabel} · Semana ${outcome.week}`
                    : `Resultados de Emisión · ${outcome.countryLabel} · Semana ${outcome.week}`}
                </div>
                <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white">
                  {outcome.showTitle}
                </h1>
                <p className="text-sm text-slate-300 mt-1">{outcome.summaryHeadline}</p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 shrink-0 pt-4 md:pt-0 border-t md:border-t-0 border-white/10">
                <div className="text-left sm:text-right">
                  <div className="text-xs text-slate-400 flex items-center sm:justify-end gap-1.5 flex-wrap">
                    <span>Calificación</span>
                    {!isRevealing && (() => {
                      const moodInfo = getShowCelebrationMood(outcome.overallRating);
                      const tone =
                        moodInfo.mood === 'legendary' || moodInfo.mood === 'great'
                          ? 'gold'
                          : moodInfo.mood === 'solid'
                          ? 'sky'
                          : 'red';
                      return <Badge tone={tone}>{moodInfo.label}</Badge>;
                    })()}
                  </div>
                  <div
                    data-testid="show-overall-rating"
                    className="font-mono-tabular text-3xl font-bold text-[#E5A93C] flex items-center sm:justify-end gap-1.5 whitespace-nowrap"
                  >
                    <Star className="w-6 h-6 fill-[#E5A93C] text-[#E5A93C] shrink-0" />
                    {(isRevealing && !reduceAnim ? '--' : displayRating.toFixed(2))}
                  </div>
                </div>
                <div className="text-right pl-4 sm:pl-6 border-l border-white/10 shrink-0">
                  <div className="text-xs text-slate-400 whitespace-nowrap">Puesto Nacional</div>
                  <div className="font-mono-tabular text-3xl font-bold text-white whitespace-nowrap">
                    #{outcome.weeklyRank} / {1 + outcome.rivalResults.length}
                  </div>
                </div>
              </div>
            </div>

            {/* Key Deltas Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-white/10">
              <div>
                <div className="text-xs text-slate-400">Asistencia en Arena</div>
                <div className="font-mono-tabular text-lg font-bold text-white mt-0.5">
                  {outcome.financials.attendance.toLocaleString('es-ES')} /{' '}
                  {outcome.financials.capacity.toLocaleString('es-ES')}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Balance Neto Semanal</div>
                <div
                  className={`font-mono-tabular text-lg font-bold mt-0.5 ${
                    outcome.financials.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {outcome.financials.netProfit >= 0 ? '+' : '-'}$
                  {Math.abs(outcome.financials.netProfit).toLocaleString('es-ES')}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Cambio de Fans</div>
                <div
                  className={`font-mono-tabular text-lg font-bold mt-0.5 ${
                    outcome.fansDelta >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {outcome.fansDelta >= 0 ? '+' : ''}
                  {formatGroupedInt(outcome.fansDelta)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Prestigio de Marca</div>
                <div
                  className={`font-mono-tabular text-lg font-bold mt-0.5 ${
                    outcome.prestigeDelta >= 0 ? 'text-[#E5A93C]' : 'text-red-400'
                  }`}
                >
                  {outcome.prestigeDelta >= 0 ? '+' : ''}
                  {outcome.prestigeDelta} pts ({state.prestige}/100)
                </div>
              </div>
            </div>

            {outcome.ratingBreakdown && outcome.ratingBreakdown.length > 0 && (
              <div
                data-testid="show-rating-breakdown"
                className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center gap-2"
              >
                <span className="text-xs font-semibold text-slate-300 mr-1">
                  Desglose del Rating:
                </span>
                {outcome.ratingBreakdown.map((item, idx) => (
                  <span
                    key={`${item.label}_${idx}`}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-mono-tabular ${
                      item.kind === 'bonus'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : item.kind === 'penalty'
                        ? 'bg-red-500/10 border-red-500/30 text-red-300'
                        : 'bg-[#0B0E14]/80 border-white/10 text-slate-200'
                    }`}
                  >
                    {item.label}:{' '}
                    <strong>
                      {item.kind === 'base'
                        ? `${item.delta.toFixed(2)}★`
                        : `${item.delta > 0 ? '+' : ''}${item.delta.toFixed(2)}★`}
                    </strong>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Championship Change Celebration Banner (Bug #7 deduplicated) */}
        <AnimatePresence>
          {revealedTitleChanges.length > 0 && (
            <ChampionCelebrationBanner
              titleChanges={revealedTitleChanges}
              championships={state.championships}
              reduceAnim={reduceAnim}
              onOpenChampionship={onOpenChampionship}
            />
          )}
        </AnimatePresence>

        {/* Phase 3: 2.5D Broadcast Arena Stage (always skippable, zero SVG) */}
        <MatchArenaStage
          key={`stage_${replayNonce}`}
          segments={outcome.segments}
          roster={state.roster}
          showSeed={`w${outcome.week}_${outcome.showTitle}`}
          accentColor={state.brand.primaryColor}
          reduceAnim={reduceAnim}
          reduceFlashes={reduceFlashes}
          activeSlotIndex={activeStageSlot}
          onSelectSlot={setActiveStageSlot}
        />

        {/* Complete Show Segment Star Ratings Summary */}
        {outcome.segments.length > 0 && (
          <section
            aria-label={t('results.summaryStarsTitle')}
            className="rounded-2xl bg-[#141923] border border-white/10 p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Star className="w-4 h-4 fill-[#E5A93C] text-[#E5A93C]" />
                {t('results.summaryStarsTitle')}
              </h2>
              <MagneticButton
                type="button"
                strength={4}
                data-testid="show-results-replay-btn"
                aria-label={t('results.replayShowAria')}
                onClick={handleReplayShowPresentation}
                innerClassName="gap-1.5"
                className="min-h-[44px] px-3.5 rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-[#E5A93C]/45 text-xs font-semibold text-[#E5A93C] inline-flex items-center cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t('results.replayShow')}
              </MagneticButton>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {outcome.segments.map((seg, idx) => (
                <button
                  key={`sum_${seg.slotIndex}`}
                  type="button"
                  onClick={() => setActiveStageSlot(seg.slotIndex)}
                  className={`min-h-[44px] p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    activeStageSlot === seg.slotIndex
                      ? 'bg-[#E5A93C]/15 border-[#E5A93C]'
                      : 'bg-[#0B0E14] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="text-xs text-slate-400 truncate">
                    #{idx + 1} · {seg.slotLabel}
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-white truncate">
                      {seg.matchOrPromoName}
                    </span>
                    <span className="font-mono-tabular text-xs font-bold text-[#E5A93C] shrink-0">
                      {seg.starRating.toFixed(1)}★
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Two Column Breakdown: Animated Segment Chronicles + Standings & Collapsed Financials */}
        <div className="grid lg:grid-cols-12 gap-6 min-w-0">
          {/* Segment Chronicles with Sequential Animation */}
          <div className="lg:col-span-7 min-w-0 rounded-2xl bg-[#141923] border border-white/10 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Crónica Segmento por Segmento
                </h2>
                <div className="text-xs text-slate-400 font-mono-tabular">
                  {isRevealing
                    ? `En emisión · Segmento ${visibleSegments.length} de ${totalSegments}`
                    : `Emisión completa · ${totalSegments} segmentos`}
                </div>
              </div>

              {isRevealing && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="show-toggle-pause"
                    onClick={() => {
                      soundEngine.playClick();
                      setIsPaused((prev) => !prev);
                    }}
                    className="px-3 min-h-[44px] rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {isPaused ? <Play className="w-3.5 h-3.5 text-[#E5A93C]" /> : <Pause className="w-3.5 h-3.5" />}
                    {isPaused ? 'Reanudar' : 'Pausar'}
                  </button>
                  <button
                    type="button"
                    data-testid="show-step-next"
                    onClick={() => {
                      setIsPaused(true);
                      setRevealedCount((prev) => Math.min(totalSegments, prev + 1));
                    }}
                    className="px-3 min-h-[44px] rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <StepForward className="w-3.5 h-3.5" />
                    Siguiente
                  </button>
                  <button
                    type="button"
                    data-testid="show-skip-animation"
                    onClick={() => {
                      soundEngine.playClick();
                      setIsPaused(false);
                      setRevealedCount(totalSegments);
                    }}
                    className="px-3.5 min-h-[44px] rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-[#E5A93C]/45 text-xs font-semibold text-[#E5A93C] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FastForward className="w-3.5 h-3.5" />
                    Saltar animación
                  </button>
                </div>
              )}
            </div>

            <div
              data-testid="show-reveal-progress"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={totalSegments}
              aria-valuenow={visibleSegments.length}
              aria-label="Progreso de emisión del show"
              className="h-1.5 rounded-full bg-white/10 overflow-hidden mb-4"
            >
              <div
                className="h-full rounded-full bg-[#E5A93C] transition-all duration-300"
                style={{
                  width: `${totalSegments > 0 ? Math.round((visibleSegments.length / totalSegments) * 100) : 100}%`,
                }}
              />
            </div>

            <div className="divide-y divide-white/10">
              <AnimatePresence initial={!reduceAnim}>
                {visibleSegments.map((seg, segIdx) => {
                  const isFinalSeg = segIdx === totalSegments - 1;
                  const segBadges = getSegmentBadges(seg, isFinalSeg);
                  const isTwoSided = seg.category === 'combate' && seg.participants.length >= 2;
                  const leftName = seg.participants[0];
                  const rightName = seg.participants[1];
                  const leftW = findWrestlerByName(leftName);
                  const rightW = findWrestlerByName(rightName);
                  const leftWon = Boolean(seg.winnerName && leftName && seg.winnerName.toLowerCase().includes(leftName.toLowerCase()));
                  const rightWon = Boolean(seg.winnerName && rightName && seg.winnerName.toLowerCase().includes(rightName.toLowerCase()));

                  return (
                  <motion.div
                    key={`${seg.slotIndex}_${replayNonce}`}
                    initial={reduceAnim ? false : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className={`py-4 first:pt-0 last:pb-0 space-y-2.5 min-w-0 ${
                      seg.titleChanged ? 'rounded-xl bg-[#E5A93C]/5 p-3 -mx-3 border border-[#E5A93C]/30' : ''
                    }`}
                  >
                    {segBadges.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {segBadges.map((b) => (
                          <Badge key={b.id} tone={b.tone}>
                            {t(b.labelKey)}
                          </Badge>
                        ))}
                        {seg.injuryReport && (
                          <Badge tone="red">{t('results.injuryTag')}</Badge>
                        )}
                      </div>
                    )}

                    {isTwoSided && leftName && rightName && (
                      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 p-2.5 rounded-xl bg-[#0B0E14]/90 border border-white/10">
                        <div className={`flex items-center gap-2 min-w-0 ${leftWon ? 'text-white' : 'text-slate-400'}`}>
                          <WrestlerAvatar
                            wrestler={
                              leftW ?? {
                                id: `vs_l_${seg.slotIndex}`,
                                name: leftName,
                                portraitUrl: '',
                                accentColor: '#38BDF8',
                              }
                            }
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate flex items-center gap-1">
                              {leftWon && <Trophy className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />}
                              <span className="truncate">{leftName}</span>
                            </div>
                            {leftWon && (
                              <div className="text-xs text-emerald-400 font-semibold">{t('results.winnerBadge')}</div>
                            )}
                          </div>
                        </div>
                        <span className="font-display font-extrabold text-sm text-[#E5A93C] px-1.5">
                          {t('results.vsLabel')}
                        </span>
                        <div className={`flex items-center justify-end gap-2 min-w-0 text-right ${rightWon ? 'text-white' : 'text-slate-400'}`}>
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate flex items-center justify-end gap-1">
                              <span className="truncate">{rightName}</span>
                              {rightWon && <Trophy className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />}
                            </div>
                            {rightWon && (
                              <div className="text-xs text-emerald-400 font-semibold">{t('results.winnerBadge')}</div>
                            )}
                          </div>
                          <WrestlerAvatar
                            wrestler={
                              rightW ?? {
                                id: `vs_r_${seg.slotIndex}`,
                                name: rightName,
                                portraitUrl: '',
                                accentColor: '#DC2626',
                              }
                            }
                            size="sm"
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-4 min-w-0">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span>
                            {seg.slotLabel} ·{' '}
                            {seg.category === 'combate' ? 'Combate' : 'Segmento Especial'}
                          </span>
                          {seg.titleChanged && (
                            <Badge tone="gold">
                              <Trophy className="w-3 h-3" />
                              ¡Nuevo Campeón!
                            </Badge>
                          )}
                        </div>
                        <div className="text-base font-semibold text-white mt-0.5 break-words">
                          {seg.matchOrPromoName}
                        </div>
                        {seg.winnerName && (
                          <div className="text-xs text-emerald-400 font-medium mt-0.5 flex flex-wrap items-center gap-1">
                            <span>Ganador:</span>
                            {onOpenWrestlerByRef ? (
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.playClick();
                                  onOpenWrestlerByRef(undefined, seg.winnerName);
                                }}
                                className="font-bold hover:text-[#E5A93C] hover:underline cursor-pointer"
                              >
                                {seg.winnerName}
                              </button>
                            ) : (
                              <span>{seg.winnerName}</span>
                            )}
                          </div>
                        )}
                        {(!seg.participantProgress || seg.participantProgress.length === 0) &&
                          seg.participants.length > 0 &&
                          onOpenWrestlerByRef && (
                            <div className="text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-1.5">
                              <span className="text-slate-400">Participantes:</span>
                              {seg.participants.map((pName, pIdx) => (
                                <React.Fragment key={`${pName}_${pIdx}`}>
                                  {pIdx > 0 && <span className="text-slate-500">·</span>}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      soundEngine.playClick();
                                      onOpenWrestlerByRef(undefined, pName);
                                    }}
                                    className="text-white hover:text-[#E5A93C] hover:underline font-medium cursor-pointer"
                                  >
                                    {pName}
                                  </button>
                                </React.Fragment>
                              ))}
                            </div>
                          )}
                        {seg.activationRevenue && seg.activationRevenue > 0 && (
                          <div className="text-xs text-emerald-400 font-medium mt-0.5 font-mono-tabular">
                            Recaudación del segmento: +${seg.activationRevenue.toLocaleString('es-ES')}
                          </div>
                        )}
                      </div>

                      {/* Animated Star Rating Pill */}
                      <motion.div
                        initial={reduceAnim ? false : { scale: 0.7 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.1, duration: 0.25 }}
                        className="px-2.5 py-1 rounded-xl bg-[#0B0E14] border border-[#E5A93C]/45 font-mono-tabular text-base font-bold text-[#E5A93C] shrink-0 flex items-center gap-1"
                      >
                        <Star className="w-4 h-4 fill-[#E5A93C]" />
                        {seg.starRating.toFixed(2)}
                      </motion.div>
                    </div>

                    {/* Contextual non-repeating Story Narrative */}
                    <p className="text-xs text-slate-200 leading-relaxed bg-[#0B0E14]/70 p-3 rounded-lg border border-white/5 break-words">
                      {narrativeBySlot[seg.slotIndex] ?? seg.storyNarrative}
                    </p>

                    <div className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#0B0E14]/50 border border-white/5 text-xs text-slate-300 break-words">
                      {seg.crowdReaction}
                    </div>

                    {seg.factionNote && (
                      <div className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 font-medium">
                        {seg.factionNote}
                      </div>
                    )}

                    {(() => {
                      const breakdown =
                        seg.ratingBreakdown && seg.ratingBreakdown.length > 0
                          ? seg.ratingBreakdown
                          : extractSegmentRatingBreakdown(seg.highlights, seg.starRating);
                      if (breakdown.length <= 1) return null;
                      return (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {breakdown.map((item, idx) => (
                            <span
                              key={`${item.label}_${idx}`}
                              className={`px-2 py-0.5 rounded border text-xs font-mono-tabular ${
                                item.kind === 'bonus'
                                  ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                                  : item.kind === 'penalty'
                                  ? 'bg-red-500/10 border-red-500/25 text-red-300'
                                  : 'bg-[#0B0E14]/80 border-white/10 text-slate-300'
                              }`}
                            >
                              {item.kind === 'base'
                                ? `Base ${item.delta.toFixed(2)}★`
                                : `${item.label} ${item.delta > 0 ? '+' : ''}${item.delta.toFixed(2)}★`}
                            </span>
                          ))}
                        </div>
                      );
                    })()}

                    {seg.highlights.length > 0 && (
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#E5A93C]">
                        {seg.highlights.map((h, i) => {
                          const matchedBelt = onOpenChampionship
                            ? state.championships.find((c) => h.includes(c.name))
                            : undefined;
                          return matchedBelt && onOpenChampionship ? (
                            <button
                              key={i}
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                onOpenChampionship(matchedBelt.id);
                              }}
                              className="hover:underline cursor-pointer text-left"
                            >
                              · {h}
                            </button>
                          ) : (
                            <span key={i}>· {h}</span>
                          );
                        })}
                      </div>
                    )}

                    {/* Post-Match Wrestler Growth & OVR Threshold Progress */}
                    {seg.participantProgress && seg.participantProgress.length > 0 && (
                      <div className="pt-2 space-y-2">
                        <div className="text-xs font-semibold text-slate-300">
                          Evolución Post-Lucha y Progreso de Global (OVR)
                        </div>
                        <div className="grid sm:grid-cols-2 gap-2.5">
                          {seg.participantProgress.map((p) => {
                            const ovrDelta = p.ovrAfter - p.ovrBefore;
                            const statItems = [
                              { label: 'Lucha', val: p.skillDelta },
                              { label: 'Mic', val: p.micDelta },
                              { label: 'Pop', val: p.popDelta },
                              { label: 'Mom', val: p.momentumDelta },
                            ].filter((st) => st.val !== 0);

                            return (
                              <div
                                key={p.wrestlerId}
                                className="p-2.5 rounded-xl bg-[#0B0E14]/85 border border-white/10 space-y-1.5 min-w-0"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="min-w-0 flex items-center gap-1.5">
                                    <span
                                      className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                                        p.won
                                          ? 'bg-emerald-500/15 text-emerald-300'
                                          : 'bg-slate-700/60 text-slate-300'
                                      }`}
                                    >
                                      {p.won ? 'Ganó' : 'Cayó'}
                                    </span>
                                    {onOpenWrestlerByRef ? (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          soundEngine.playClick();
                                          onOpenWrestlerByRef(p.wrestlerId, p.name);
                                        }}
                                        className="text-xs font-semibold text-white hover:text-[#E5A93C] hover:underline truncate text-left cursor-pointer"
                                      >
                                        {p.name}
                                      </button>
                                    ) : (
                                      <span className="text-xs font-semibold text-white truncate">
                                        {p.name}
                                      </span>
                                    )}
                                  </div>
                                  <div className="font-mono-tabular text-xs font-bold shrink-0">
                                    <span className="text-slate-400">{p.ovrBefore}</span>
                                    <span className="text-slate-500 mx-1">→</span>
                                    <span className="text-[#E5A93C]">{p.ovrAfter}</span>
                                    {ovrDelta !== 0 && (
                                      <span
                                        className={`ml-1 ${
                                          ovrDelta > 0 ? 'text-emerald-400' : 'text-red-400'
                                        }`}
                                      >
                                        ({ovrDelta > 0 ? `+${ovrDelta}` : ovrDelta})
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {statItems.length > 0 && (
                                  <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs font-mono-tabular">
                                    {statItems.map((st) => (
                                      <span
                                        key={st.label}
                                        className={st.val > 0 ? 'text-emerald-400' : 'text-red-400'}
                                      >
                                        {st.label} {st.val > 0 ? `+${st.val}` : st.val}
                                      </span>
                                    ))}
                                  </div>
                                )}

                                <div className="space-y-1">
                                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-gradient-to-r from-sky-400 via-[#E5A93C] to-emerald-400"
                                      style={{
                                        width: `${Math.max(
                                          4,
                                          Math.min(100, p.levelProgressPct ?? 100 - p.pctToRiseOvr)
                                        )}%`,
                                      }}
                                    />
                                  </div>
                                  <div className="flex items-center justify-between gap-2 text-xs font-mono-tabular text-slate-400">
                                    <span>
                                      Subir a {p.ovrAfter + 1}:{' '}
                                      <strong className="text-emerald-300">
                                        falta {p.pctToRiseOvr}%
                                      </strong>
                                    </span>
                                    <span>
                                      Margen caída:{' '}
                                      <strong className="text-amber-300">{p.pctToDropOvr}%</strong>
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </motion.div>
                  );
                })}
              </AnimatePresence>

              {isRevealing && (
                <div className="pt-4 text-center text-xs text-slate-400 animate-pulse">
                  Transmitiendo siguiente segmento en vivo...
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Standings + Collapsible Financials + Critic Review */}
          <div className="lg:col-span-5 min-w-0 space-y-6">
            <div className="rounded-2xl bg-[#141923] border border-white/10 p-5 sm:p-6 min-w-0">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-2xl font-bold text-white">
                  Audiencia en {outcome.countryLabel}
                </h2>
                <TrendingUp className="w-4 h-4 text-[#E5A93C]" />
              </div>

              <div className="space-y-3">
                {standings.map((row, idx) => (
                  <div
                    key={row.name}
                    className={`p-3 rounded-xl border min-w-0 overflow-hidden ${
                      row.isPlayer
                        ? 'bg-[#1B2230] border-[#E5A93C]/50'
                        : 'bg-[#0B0E14] border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono-tabular text-xs font-bold text-slate-400">
                          #{idx + 1}
                        </span>
                        {row.leagueId && onOpenLeague ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              onOpenLeague(row.leagueId!);
                            }}
                            className={`text-sm font-semibold truncate hover:underline text-left cursor-pointer ${
                              row.isPlayer ? 'text-[#E5A93C]' : 'text-white hover:text-[#E5A93C]'
                            }`}
                          >
                            {row.name}
                          </button>
                        ) : (
                          <span
                            className={`text-sm font-semibold truncate ${
                              row.isPlayer ? 'text-[#E5A93C]' : 'text-white'
                            }`}
                          >
                            {row.name}
                          </span>
                        )}
                      </div>
                      <div className="font-mono-tabular text-xs text-slate-300 shrink-0">
                        {row.rating.toFixed(2)}★ · {row.tvPoints.toFixed(2)}M pts
                      </div>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 truncate">{row.headline}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Collapsed Financial Breakdown Accordion */}
            <div className="rounded-2xl bg-[#141923] border border-white/10 overflow-hidden min-w-0">
              <button
                type="button"
                aria-expanded={showFinancials}
                onClick={() => {
                  soundEngine.playClick();
                  setShowFinancials((v) => !v);
                }}
                className="w-full p-5 flex items-center justify-between gap-3 text-left hover:bg-white/5 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-[#E5A93C] shrink-0" />
                    <h3 className="font-display text-xl font-bold text-white">
                      Desglose Financiero
                    </h3>
                  </div>
                  <div className="text-xs font-mono-tabular text-slate-400 mt-1">
                    Ingresos +${totalIncome.toLocaleString('es-ES')} · Gastos -$
                    {totalExpenses.toLocaleString('es-ES')}
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`font-mono-tabular text-base font-extrabold ${
                      outcome.financials.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {outcome.financials.netProfit >= 0 ? '+' : '-'}$
                    {Math.abs(outcome.financials.netProfit).toLocaleString('es-ES')}
                  </span>
                  {showFinancials ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </div>
              </button>

              {showFinancials && (
                <div className="px-5 pb-5 pt-3 border-t border-white/10 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-300">
                    <span>
                      Taquilla ({outcome.financials.attendance.toLocaleString('es-ES')} entradas)
                    </span>
                    <span className="font-mono-tabular text-emerald-400">
                      +${outcome.financials.ticketRevenue.toLocaleString('es-ES')}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Derechos de TV</span>
                    <span className="font-mono-tabular text-emerald-400">
                      +${outcome.financials.tvRevenue.toLocaleString('es-ES')}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Merchandising</span>
                    <span className="font-mono-tabular text-emerald-400">
                      +${outcome.financials.merchRevenue.toLocaleString('es-ES')}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Patrocinios y Activaciones</span>
                    <span className="font-mono-tabular text-emerald-400">
                      +${outcome.financials.sponsorRevenue.toLocaleString('es-ES')}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-white/10 flex justify-between text-slate-300">
                    <span>Salarios del Roster</span>
                    <span className="font-mono-tabular text-red-400">
                      -${outcome.financials.payrollExpense.toLocaleString('es-ES')}
                    </span>
                  </div>
                  {Boolean(
                    outcome.financials.loanPayrollExpense &&
                      outcome.financials.loanPayrollExpense > 0
                  ) && (
                    <div className="flex justify-between text-slate-300">
                      <span>Cobertura Salarial de Préstamos</span>
                      <span className="font-mono-tabular text-red-400">
                        -${(outcome.financials.loanPayrollExpense ?? 0).toLocaleString('es-ES')}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-300">
                    <span>Alquiler de Arena y Producción</span>
                    <span className="font-mono-tabular text-red-400">
                      -$
                      {(
                        outcome.financials.arenaRent + outcome.financials.productionExpense
                      ).toLocaleString('es-ES')}
                    </span>
                  </div>
                  {Boolean(
                    outcome.financials.medicalAndCrewExpense &&
                      outcome.financials.medicalAndCrewExpense > 0
                  ) && (
                    <div className="flex justify-between text-slate-300">
                      <span>Cuerpo Médico y Staff Técnico</span>
                      <span className="font-mono-tabular text-red-400">
                        -$
                        {(outcome.financials.medicalAndCrewExpense ?? 0).toLocaleString('es-ES')}
                      </span>
                    </div>
                  )}
                  {Boolean(outcome.financials.visaExpense && outcome.financials.visaExpense > 0) && (
                    <div className="flex justify-between text-slate-300">
                      <span>Visados y Logística Extranjera</span>
                      <span className="font-mono-tabular text-red-400">
                        -${(outcome.financials.visaExpense ?? 0).toLocaleString('es-ES')}
                      </span>
                    </div>
                  )}
                  {Boolean(
                    outcome.financials.winBonusExpense && outcome.financials.winBonusExpense > 0
                  ) && (
                    <div className="flex justify-between text-slate-300">
                      <span>Bonos por Victoria Pagados</span>
                      <span className="font-mono-tabular text-red-400">
                        -${(outcome.financials.winBonusExpense ?? 0).toLocaleString('es-ES')}
                      </span>
                    </div>
                  )}
                  {Boolean(
                    outcome.financials.facilityUpkeepExpense &&
                      outcome.financials.facilityUpkeepExpense > 0
                  ) && (
                    <div className="flex justify-between text-slate-300">
                      <span>Mantenimiento de Instalaciones</span>
                      <span className="font-mono-tabular text-red-400">
                        -$
                        {(outcome.financials.facilityUpkeepExpense ?? 0).toLocaleString('es-ES')}
                      </span>
                    </div>
                  )}
                  {Boolean(
                    outcome.financials.bankLoanPaymentExpense &&
                      outcome.financials.bankLoanPaymentExpense > 0
                  ) && (
                    <div className="flex justify-between text-amber-300">
                      <span>Amortización Crédito Bancario</span>
                      <span className="font-mono-tabular text-red-400">
                        -$
                        {(outcome.financials.bankLoanPaymentExpense ?? 0).toLocaleString('es-ES')}
                      </span>
                    </div>
                  )}
                  {Boolean(
                    outcome.financials.debtInterestExpense &&
                      outcome.financials.debtInterestExpense > 0
                  ) && (
                    <div className="flex justify-between text-amber-300">
                      <span>
                        Intereses por Deuda ({Number((eco.debtInterestRate * 100).toFixed(1))}%)
                      </span>
                      <span className="font-mono-tabular text-red-400">
                        -${(outcome.financials.debtInterestExpense ?? 0).toLocaleString('es-ES')}
                      </span>
                    </div>
                  )}
                  {outcome.financials.merchTopSellers &&
                    outcome.financials.merchTopSellers.length > 0 && (
                      <div className="pt-2 border-t border-white/10 space-y-1">
                        <div className="text-xs font-semibold text-emerald-300">
                          Líderes en Venta de Merchandising
                        </div>
                        {outcome.financials.merchTopSellers.slice(0, 3).map((item, idx) => (
                          <div
                            key={`${item.name}_${idx}`}
                            className="flex justify-between text-xs text-slate-300"
                          >
                            <span className="truncate">
                              {item.name} ({item.source === 'faccion' ? 'Facción' : 'Estrella'})
                            </span>
                            <span className="font-mono-tabular text-emerald-400 shrink-0">
                              +${item.revenue.toLocaleString('es-ES')}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  <div className="pt-2 border-t border-white/10 flex justify-between font-semibold text-sm text-white">
                    <span>Saldo Disponible</span>
                    <span className="font-mono-tabular">
                      ${state.budget.toLocaleString('es-ES')}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {outcome.criticReview && (
              <div className="rounded-2xl bg-[#141923] border border-[#E5A93C]/35 p-5 sm:p-6 space-y-3 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#E5A93C] flex items-center gap-1.5">
                      <Newspaper className="w-3.5 h-3.5" />
                      {outcome.criticReview.outlet} · {outcome.criticReview.criticName}
                    </div>
                    <h3 className="font-display text-lg font-bold text-white mt-0.5 leading-snug">
                      {outcome.criticReview.headline}
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#E5A93C]/15 border border-[#E5A93C]/40 font-mono-tabular text-xs font-extrabold text-[#E5A93C] shrink-0">
                    {outcome.criticReview.scoreLabel}
                  </span>
                </div>

                <p className="text-xs text-slate-200 leading-relaxed">
                  {outcome.criticReview.verdict}
                </p>

                <div className="text-xs text-sky-300 font-medium">
                  Lucha de la noche:{' '}
                  <strong className="text-white">{outcome.criticReview.matchOfTheNight}</strong>
                </div>

                <div className="grid sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/10 text-xs">
                  <div className="space-y-1">
                    <div className="font-semibold text-emerald-400">Aciertos</div>
                    {outcome.criticReview.pros.map((p, idx) => (
                      <div key={idx} className="text-slate-300">
                        + {p}
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1">
                    <div className="font-semibold text-red-400">Puntos a Mejorar</div>
                    {outcome.criticReview.cons.map((c, idx) => (
                      <div key={idx} className="text-slate-400">
                        - {c}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Game Over Summary or Continue Action */}
        {isGameOver ? (
          <div className="rounded-2xl bg-[#141923] border border-[#E5A93C]/50 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-[#E5A93C]/15 flex items-center justify-center shrink-0">
                {isBankrupt ? (
                  <Users className="w-6 h-6 text-red-400" />
                ) : (
                  <Trophy className="w-6 h-6 text-[#E5A93C]" />
                )}
              </div>
              <div>
                <h3 className="font-display text-2xl font-bold text-white">
                  {isBankrupt ? 'Promoción en Bancarrota' : '¡Temporada Completada!'}
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {isBankrupt
                    ? `La deuda superó el límite operativo de -$${Math.abs(eco.bankruptcyLimit).toLocaleString('es-ES')} (${eco.label}). Reestructura tu estrategia y vuelve a intentarlo.`
                    : `Cerraste con ${state.fans.toLocaleString('es-ES')} fans, prestigio ${state.prestige}/100 y saldo de $${state.budget.toLocaleString('es-ES')}.`}
                </p>
              </div>
            </div>
            <MagneticButton
              type="button"
              strength={5}
              onClick={() => {
                soundEngine.playClick();
                onRestart();
              }}
              innerClassName="gap-2"
              className="px-6 min-h-[44px] py-3 rounded-xl bg-gradient-to-b from-[#EF4444] to-[#C81E1E] hover:from-[#F87171] hover:to-[#DC2626] text-white text-sm font-semibold inline-flex items-center transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_10px_24px_-10px_rgba(220,38,38,0.65)]"
            >
              <RotateCcw className="w-4 h-4" />
              Jugar de Nuevo
            </MagneticButton>
          </div>
        ) : (
          <div className="flex justify-end">
            <MagneticButton
              type="button"
              strength={5}
              onClick={() => {
                soundEngine.playClick();
                onContinue();
              }}
              innerClassName="gap-2"
              className="px-6 min-h-[44px] py-3 rounded-xl bg-gradient-to-b from-[#F0BA54] to-[#DCA034] hover:from-[#F6C86C] hover:to-[#E5A93C] text-[#0B0E14] text-sm font-bold inline-flex items-center transition-colors whitespace-nowrap cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_10px_24px_-10px_rgba(229,169,60,0.5)]"
            >
              Continuar a Semana {state.week + 1}
              <ArrowRight className="w-4 h-4" />
            </MagneticButton>
          </div>
        )}
      </div>
    </div>
  );
};
