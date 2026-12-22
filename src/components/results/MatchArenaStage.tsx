import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, RotateCcw, Sparkles, Trophy } from '../ui/icons';
import { SegmentOutcome, Wrestler } from '../../types/game';
import { assetUrl } from '../../utils/assets';
import { findMainEventSegment } from '../../engine/showPresentation';
import { buildMatchChoreography, getBeatAtTime } from '../../visual/choreography';
import { emitVisualEvent } from '../../visual/visualEvents';
import { WrestlerFigure } from '../figure';
import { hasFullBodyRender } from '../../visual/assetManifest';
import { Badge } from '../ui';

interface MatchArenaStageProps {
  segments: SegmentOutcome[];
  roster: Wrestler[];
  showSeed: string | number;
  accentColor: string;
  reduceAnim: boolean;
  reduceFlashes: boolean;
  forceSettled?: boolean;
  activeSlotIndex?: number;
  onSelectSlot?: (slotIndex: number) => void;
}

function findWrestlerByName(roster: Wrestler[], name?: string): Wrestler | undefined {
  if (!name) return undefined;
  const low = name.trim().toLowerCase();
  return roster.find((w) => w.name.toLowerCase() === low);
}

/**
 * 2.5D broadcast arena stage (pure CSS transforms + raster WebP + WrestlerFigure, zero SVG).
 * Choreographs already-decided match results using deterministic visualRng.
 * Always skippable via button or Escape; degrades cleanly for reduceMotion / reduceFlashes.
 */
export const MatchArenaStage: React.FC<MatchArenaStageProps> = ({
  segments,
  roster,
  showSeed,
  accentColor,
  reduceAnim,
  reduceFlashes,
  forceSettled = false,
  activeSlotIndex,
  onSelectSlot,
}) => {
  const combatSegments = useMemo(() => {
    const onlyCombats = segments.filter((s) => s.category === 'combate' && s.participants.length > 0);
    if (onlyCombats.length > 0) return onlyCombats;
    return segments.filter((s) => s.participants.length > 0);
  }, [segments]);

  const selectedSegment = useMemo(() => {
    if (combatSegments.length === 0) return null;
    if (activeSlotIndex !== undefined) {
      const hit = segments.find((s) => s.slotIndex === activeSlotIndex && s.participants.length > 0);
      if (hit) return hit;
    }
    return findMainEventSegment(combatSegments) ?? combatSegments[combatSegments.length - 1];
  }, [segments, combatSegments, activeSlotIndex]);

  const choreography = useMemo(() => {
    if (!selectedSegment) return null;
    return buildMatchChoreography(selectedSegment, showSeed);
  }, [selectedSegment, showSeed]);

  const [localReplayActive, setLocalReplayActive] = useState(false);

  useEffect(() => {
    if (forceSettled) {
      setLocalReplayActive(false);
    }
  }, [forceSettled]);

  const shouldSettleImmediately = reduceAnim || (forceSettled && !localReplayActive);

  const [elapsedMs, setElapsedMs] = useState<number>(() =>
    shouldSettleImmediately && choreography ? choreography.totalDurationMs : 0
  );
  const [replayNonce, setReplayNonce] = useState(0);
  const lastEmittedBeatRef = useRef<string>('');

  const skipToEnd = useCallback(() => {
    if (!choreography) return;
    setElapsedMs(choreography.totalDurationMs);
  }, [choreography]);

  const replay = useCallback(() => {
    lastEmittedBeatRef.current = '';
    setLocalReplayActive(!reduceAnim);
    setElapsedMs(reduceAnim && choreography ? choreography.totalDurationMs : 0);
    setReplayNonce((n) => n + 1);
  }, [reduceAnim, choreography]);

  // Reset timeline when segment, reduceAnim, or forceSettled changes
  useEffect(() => {
    lastEmittedBeatRef.current = '';
    if (!choreography) return;
    if (shouldSettleImmediately) {
      setElapsedMs(choreography.totalDurationMs);
      return;
    }
    setElapsedMs(0);
    const startTs = performance.now();
    let rafId = 0;
    const step = (now: number) => {
      const dt = now - startTs;
      setElapsedMs(dt);
      if (dt < choreography.totalDurationMs) {
        rafId = window.requestAnimationFrame(step);
      }
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [choreography, shouldSettleImmediately, replayNonce]);

  // Allow Escape key to skip active stage animation without blocking modal controls
  useEffect(() => {
    if (!choreography || shouldSettleImmediately) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && elapsedMs < choreography.totalDurationMs) {
        ev.stopPropagation();
        skipToEnd();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choreography, shouldSettleImmediately, elapsedMs, skipToEnd]);

  const current = choreography ? getBeatAtTime(choreography, elapsedMs) : null;

  // Emit visual FX events once per beat transition
  useEffect(() => {
    if (!current || !choreography || shouldSettleImmediately) return;
    const beatKey = `${choreography.seed}_${replayNonce}_${current.beat.id}`;
    if (lastEmittedBeatRef.current === beatKey) return;
    lastEmittedBeatRef.current = beatKey;

    const { beat } = current;
    if (beat.phase === 'entrance') {
      emitVisualEvent({ type: 'show:entrance', intensity: beat.intensity, x: 0.5, y: 0.45, color: accentColor });
    } else if (beat.phase === 'clash') {
      emitVisualEvent({
        type: 'show:impact',
        intensity: beat.intensity,
        x: beat.actor === -1 ? 0.58 : 0.42,
        y: 0.42,
        color: '#E5A93C',
      });
    } else if (beat.phase === 'finisher') {
      emitVisualEvent({
        type: 'show:finisher',
        intensity: reduceFlashes ? 0.35 : 0.95,
        x: 0.5,
        y: 0.42,
        color: '#E5A93C',
      });
    } else if (beat.phase === 'count' && beat.countNumber) {
      emitVisualEvent({
        type: 'show:count',
        intensity: beat.intensity,
        x: 0.5,
        y: 0.42,
        color: beat.countNumber === 3 ? '#E5A93C' : '#F8FAFC',
        label: String(beat.countNumber),
      });
    } else if (beat.phase === 'celebration' && (choreography.isTitleChange || choreography.isClassic)) {
      emitVisualEvent({ type: 'title:celebration', intensity: 0.9, x: 0.5, y: 0.3, color: '#E5A93C' });
    }
  }, [current, choreography, shouldSettleImmediately, reduceFlashes, accentColor, replayNonce]);

  if (!selectedSegment || !choreography || !current) return null;

  const { beat, finished } = current;
  const leftW = findWrestlerByName(roster, choreography.leftName);
  const rightW = findWrestlerByName(roster, choreography.rightName);

  const leftFighter = leftW ?? {
    id: `stage_l_${selectedSegment.slotIndex}`,
    name: choreography.leftName,
    accentColor: accentColor || '#38BDF8',
    portraitUrl: '',
    gender: 'M' as const,
  };
  const rightFighter = rightW ?? {
    id: `stage_r_${selectedSegment.slotIndex}`,
    name: choreography.rightName,
    accentColor: '#DC2626',
    portraitUrl: '',
    gender: 'M' as const,
  };

  // Transform computation (transform + opacity ONLY, GPU-composited)
  let leftX = 0;
  let rightX = 0;
  let leftScale = 1;
  let rightScale = 1;
  let leftOpacity = 1;
  let rightOpacity = 1;
  let stageShakeX = 0;
  let stageFlash = false;

  if (!shouldSettleImmediately) {
    if (beat.phase === 'entrance') {
      leftX = -28 * (1 - current.progress);
      rightX = 28 * (1 - current.progress);
      leftOpacity = 0.25 + 0.75 * current.progress;
      rightOpacity = 0.25 + 0.75 * current.progress;
    } else if (beat.phase === 'faceoff') {
      leftX = 8 * Math.sin(current.progress * Math.PI);
      rightX = -8 * Math.sin(current.progress * Math.PI);
    } else if (beat.phase === 'clash') {
      const lunge = Math.sin(current.progress * Math.PI);
      if (beat.actor === -1) {
        leftX = 26 * lunge;
        rightX = 8 * lunge;
        leftScale = 1 + 0.05 * lunge;
      } else {
        rightX = -26 * lunge;
        leftX = -8 * lunge;
        rightScale = 1 + 0.05 * lunge;
      }
      stageShakeX = (beat.shakePx ?? 3) * (Math.sin(current.progress * Math.PI * 5) * (1 - current.progress));
    } else if (beat.phase === 'finisher') {
      const hit = Math.sin(current.progress * Math.PI);
      if (beat.actor === -1) {
        leftX = 30 * hit;
        leftScale = 1.07;
        rightX = 14 * hit;
        rightScale = 0.94;
      } else {
        rightX = -30 * hit;
        rightScale = 1.07;
        leftX = -14 * hit;
        leftScale = 0.94;
      }
      stageShakeX = (beat.shakePx ?? 6) * Math.sin(current.progress * Math.PI * 6) * (1 - current.progress);
      stageFlash = !reduceFlashes && current.progress > 0.22 && current.progress < 0.42;
    } else if (beat.phase === 'count') {
      if (choreography.winnerSide === -1) {
        rightOpacity = 0.52;
        rightScale = 0.94;
      } else if (choreography.winnerSide === 1) {
        leftOpacity = 0.52;
        leftScale = 0.94;
      }
      stageShakeX = (beat.shakePx ?? 2) * (1 - current.progress);
    } else if (beat.phase === 'celebration') {
      if (choreography.winnerSide === -1) {
        leftScale = 1.06;
        rightOpacity = 0.45;
        rightScale = 0.92;
      } else if (choreography.winnerSide === 1) {
        rightScale = 1.06;
        leftOpacity = 0.45;
        leftScale = 0.92;
      }
    }
  }

  return (
    <section
      data-testid="match-arena-stage"
      aria-label="Escenario 2.5D de retransmisión"
      className="relative rounded-2xl overflow-hidden border border-white/15 bg-[#090C12] shadow-2xl"
    >
      {/* Arena backdrop & 2.5D perspective lighting */}
      <img
        src={assetUrl('/src/assets/images/arena_hero_banner_1797350210202.webp')}
        alt=""
        aria-hidden="true"
        decoding="async"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-30"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            `radial-gradient(ellipse 55% 65% at 18% 20%, ${leftFighter.accentColor}30 0%, transparent 65%), ` +
            `radial-gradient(ellipse 55% 65% at 82% 20%, ${rightFighter.accentColor}2E 0%, transparent 65%), ` +
            'linear-gradient(180deg, rgba(9,12,18,0.55) 0%, rgba(9,12,18,0.22) 50%, rgba(9,12,18,0.92) 100%)',
        }}
      />
      {stageFlash && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#FFF8E0]/20 transition-opacity duration-75"
        />
      )}

      {/* Top broadcast bar */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-white/10 bg-[#0B0E14]/75 backdrop-blur">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <Badge tone={choreography.isTitleChange ? 'gold' : 'sky'}>
            <Sparkles className="w-3 h-3" />
            {selectedSegment.slotLabel}
          </Badge>
          <span className="text-xs sm:text-sm font-semibold text-white truncate">
            {selectedSegment.matchOrPromoName}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {!finished ? (
            <button
              type="button"
              data-testid="arena-stage-skip"
              onClick={skipToEnd}
              className="px-3 min-h-[36px] rounded-lg bg-[#141923] hover:bg-[#1B2230] border border-[#E5A93C]/45 text-xs font-semibold text-[#E5A93C] inline-flex items-center gap-1 cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" />
              Saltar
            </button>
          ) : (
            <button
              type="button"
              data-testid="arena-stage-replay"
              onClick={replay}
              className="px-3 min-h-[36px] rounded-lg bg-[#141923] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Repetir
            </button>
          )}
        </div>
      </div>

      {/* Main 2.5D ring floor & fighters */}
      {(() => {
        const format = choreography.matchFormat;
        const makeFighter = (name: string, fallbackColor: string, keySuffix: string) =>
          findWrestlerByName(roster, name) ?? {
            id: `stage_${keySuffix}_${selectedSegment.slotIndex}`,
            name,
            accentColor: fallbackColor,
            portraitUrl: '',
            gender: 'M' as const,
          };
        const isWinnerName = (name: string) => {
          if (!selectedSegment.winnerName) return false;
          const winLow = selectedSegment.winnerName.trim().toLowerCase();
          const nLow = name.trim().toLowerCase();
          if (format === 'tag' && choreography.participants.length >= 4) {
            const winIdx = choreography.participants.findIndex((p) => p.toLowerCase() === winLow);
            const myIdx = choreography.participants.findIndex((p) => p.toLowerCase() === nLow);
            if (winIdx >= 0 && myIdx >= 0) {
              return (winIdx === 0 || winIdx === 2) === (myIdx === 0 || myIdx === 2);
            }
          }
          return nLow === winLow;
        };

        const renderCompactFighter = (name: string, fallbackColor: string, idx: number) => {
          const fighter = makeFighter(name, fallbackColor, `m_${idx}`);
          const won = finished && isWinnerName(name);
          const dimmed = finished && selectedSegment.winnerName && !won;
          return (
            <div
              key={`${name}_${idx}`}
              data-testid={`arena-stage-fighter-${idx}`}
              className="relative h-full min-w-0 flex-1 flex flex-col items-center justify-end transition-transform duration-150 ease-out"
              style={{
                opacity: dimmed ? 0.48 : 1,
                transform: won ? 'scale(1.04)' : dimmed ? 'scale(0.95)' : 'scale(1)',
              }}
            >
              <div
                className={`h-[80%] w-full max-w-[130px] overflow-hidden ${
                  hasFullBodyRender(fighter.id)
                    ? 'bg-transparent'
                    : 'rounded-xl border border-white/15 bg-[#0F141F]/60'
                }`}
              >
                <WrestlerFigure
                  wrestler={fighter}
                  mode={hasFullBodyRender(fighter.id) ? 'full' : 'card'}
                  showGroundGlow
                  priority
                  className="w-full h-full"
                />
              </div>
              <div className="mt-1 text-xs font-bold text-white truncate max-w-full flex items-center gap-1 px-0.5">
                {won && <Trophy className="w-3 h-3 text-[#E5A93C] shrink-0" />}
                <span className="truncate">{name}</span>
              </div>
            </div>
          );
        };

        if (format === 'tag' && choreography.participants.length >= 4) {
          const team1 = [choreography.participants[0], choreography.participants[2]];
          const team2 = [choreography.participants[1], choreography.participants[3]];
          return (
            <div
              className="relative z-10 h-[230px] sm:h-[270px] flex items-end justify-between gap-1.5 sm:gap-4 px-2 sm:px-6 pt-4 pb-3 overflow-hidden"
              style={{
                transform: stageShakeX ? `translate3d(${stageShakeX.toFixed(1)}px, 0, 0)` : undefined,
              }}
            >
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[66px] h-[2px] bg-gradient-to-r from-transparent via-white/25 to-transparent" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[46px] h-[2px] bg-gradient-to-r from-transparent via-[#E5A93C]/35 to-transparent" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[26px] h-[2px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />

              <div className="flex-1 h-full flex items-end justify-center gap-1 sm:gap-2 min-w-0">
                {renderCompactFighter(team1[0], accentColor || '#38BDF8', 0)}
                {renderCompactFighter(team1[1], accentColor || '#0EA5E9', 2)}
              </div>

              <div className="relative z-20 flex flex-col items-center justify-center self-center text-center px-1 shrink-0 min-w-[36px] sm:min-w-[110px]">
                {beat.countNumber ? (
                  <div
                    data-testid="arena-stage-count"
                    className={`font-display font-extrabold text-3xl sm:text-5xl leading-none drop-shadow-xl ${
                      beat.countNumber === 3 ? 'text-[#E5A93C]' : 'text-white'
                    }`}
                  >
                    {beat.label}
                  </div>
                ) : (
                  <div className="font-display font-extrabold text-lg sm:text-2xl tracking-wider text-[#E5A93C] drop-shadow">
                    2v2
                  </div>
                )}
                <div className="hidden sm:block mt-1 px-2 py-0.5 rounded-lg bg-[#0B0E14]/90 border border-white/15 text-xs font-semibold text-slate-200 max-w-[170px] leading-snug">
                  {beat.countNumber ? (beat.sublabel ?? '¡Cuenta oficial!') : beat.label}
                </div>
              </div>

              <div className="flex-1 h-full flex items-end justify-center gap-1 sm:gap-2 min-w-0">
                {renderCompactFighter(team2[0], '#DC2626', 1)}
                {renderCompactFighter(team2[1], '#EA580C', 3)}
              </div>
            </div>
          );
        }

        if ((format === 'triple' || format === 'fatal4') && choreography.participants.length >= 3) {
          const colors = [accentColor || '#38BDF8', '#DC2626', '#10B981', '#A855F7'];
          return (
            <div
              className="relative z-10 h-[230px] sm:h-[270px] flex flex-col justify-end px-2 sm:px-6 pt-3 pb-3 overflow-hidden"
              style={{
                transform: stageShakeX ? `translate3d(${stageShakeX.toFixed(1)}px, 0, 0)` : undefined,
              }}
            >
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[66px] h-[2px] bg-gradient-to-r from-transparent via-white/25 to-transparent" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[46px] h-[2px] bg-gradient-to-r from-transparent via-[#E5A93C]/35 to-transparent" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[26px] h-[2px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />

              {beat.countNumber ? (
                <div
                  data-testid="arena-stage-count"
                  className={`absolute top-2 left-1/2 -translate-x-1/2 z-20 font-display font-extrabold text-3xl sm:text-4xl leading-none drop-shadow-xl px-3 py-1 rounded-lg bg-[#0B0E14]/80 border border-white/15 ${
                    beat.countNumber === 3 ? 'text-[#E5A93C]' : 'text-white'
                  }`}
                >
                  {beat.label}
                </div>
              ) : (
                <div className="hidden sm:block absolute top-2 left-1/2 -translate-x-1/2 z-20 px-2.5 py-0.5 rounded-lg bg-[#0B0E14]/85 border border-white/15 text-xs font-semibold text-slate-200 max-w-[320px] truncate">
                  {beat.label}
                </div>
              )}

              <div className="relative z-10 h-[88%] w-full flex items-end justify-between gap-1.5 sm:gap-3">
                {choreography.participants.map((name, idx) =>
                  renderCompactFighter(name, colors[idx % colors.length], idx)
                )}
              </div>
            </div>
          );
        }

        return (
          <div
            className="relative z-10 h-[230px] sm:h-[270px] flex items-end justify-between px-4 sm:px-10 pt-4 pb-3 overflow-hidden"
            style={{
              transform: stageShakeX ? `translate3d(${stageShakeX.toFixed(1)}px, 0, 0)` : undefined,
            }}
          >
            {/* Glowing CSS ring ropes (zero SVG) */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[66px] h-[2px] bg-gradient-to-r from-transparent via-white/25 to-transparent" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[46px] h-[2px] bg-gradient-to-r from-transparent via-[#E5A93C]/35 to-transparent" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[26px] h-[2px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />

            {/* Left corner fighter */}
            <div
              className="relative h-full w-[44%] sm:w-[40%] max-w-[210px] flex flex-col items-center justify-end transition-transform duration-150 ease-out"
              style={{
                transform: `translate3d(${leftX.toFixed(1)}px, 0, 0) scale(${leftScale.toFixed(3)})`,
                opacity: leftOpacity,
              }}
            >
              <div
                className={`h-[86%] w-full max-w-[175px] overflow-hidden ${
                  hasFullBodyRender(leftFighter.id)
                    ? 'bg-transparent'
                    : 'rounded-xl border border-white/15 bg-[#0F141F]/60'
                }`}
              >
                <WrestlerFigure
                  wrestler={leftFighter}
                  mode={hasFullBodyRender(leftFighter.id) ? 'full' : 'card'}
                  showGroundGlow
                  priority
                  className="w-full h-full"
                />
              </div>
              <div className="mt-1 text-xs font-bold text-white truncate max-w-full flex items-center gap-1">
                {finished && choreography.winnerSide === -1 && (
                  <Trophy className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />
                )}
                <span className="truncate">{choreography.leftName}</span>
              </div>
            </div>

            {/* Center broadcast beat readout / VS / 1-2-3 count (compact on mobile, full on sm+) */}
            <div className="relative z-20 flex flex-col items-center justify-center self-center text-center px-1 shrink-0 min-w-[44px] sm:min-w-[140px]">
              {beat.countNumber ? (
                <div
                  data-testid="arena-stage-count"
                  className={`font-display font-extrabold text-4xl sm:text-6xl leading-none drop-shadow-xl ${
                    beat.countNumber === 3 ? 'text-[#E5A93C]' : 'text-white'
                  }`}
                >
                  {beat.label}
                </div>
              ) : (
                <div className="font-display font-extrabold text-xl sm:text-3xl tracking-wider text-[#E5A93C] drop-shadow">
                  {choreography.isPromo ? 'PROMO' : 'VS'}
                </div>
              )}
              <div className="hidden sm:block mt-1.5 px-2.5 py-1 rounded-lg bg-[#0B0E14]/90 border border-white/15 text-xs font-semibold text-slate-200 max-w-[200px] leading-snug">
                {beat.countNumber ? (beat.sublabel ?? '¡Cuenta oficial!') : beat.label}
              </div>
              {!beat.countNumber && beat.sublabel && (
                <div className="hidden sm:block mt-1 text-xs font-mono-tabular text-[#E5A93C] max-w-[210px] truncate">
                  {beat.sublabel}
                </div>
              )}
            </div>

            {/* Right corner fighter */}
            {!choreography.isPromo ? (
              <div
                className="relative h-full w-[44%] sm:w-[40%] max-w-[210px] flex flex-col items-center justify-end transition-transform duration-150 ease-out"
                style={{
                  transform: `translate3d(${rightX.toFixed(1)}px, 0, 0) scale(${rightScale.toFixed(3)})`,
                  opacity: rightOpacity,
                }}
              >
                <div
                  className={`h-[86%] w-full max-w-[175px] overflow-hidden ${
                    hasFullBodyRender(rightFighter.id)
                      ? 'bg-transparent'
                      : 'rounded-xl border border-white/15 bg-[#0F141F]/60'
                  }`}
                >
                  <WrestlerFigure
                    wrestler={rightFighter}
                    mode={hasFullBodyRender(rightFighter.id) ? 'full' : 'card'}
                    showGroundGlow
                    priority
                    className="w-full h-full"
                  />
                </div>
                <div className="mt-1 text-xs font-bold text-white truncate max-w-full flex items-center gap-1">
                  {finished && choreography.winnerSide === 1 && (
                    <Trophy className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />
                  )}
                  <span className="truncate">{choreography.rightName}</span>
                </div>
              </div>
            ) : (
              <div className="w-[44%] sm:w-[40%] max-w-[210px]" aria-hidden="true" />
            )}
          </div>
        );
      })()}

      {/* Dedicated mobile status caption strip (zero overlap with fighters) */}
      <div className="sm:hidden relative z-20 px-4 py-2 border-t border-white/10 bg-[#0B0E14]/90 text-center">
        <div className="text-xs font-semibold text-white">
          {beat.countNumber ? (beat.sublabel ?? '¡Cuenta oficial!') : beat.label}
        </div>
        {!beat.countNumber && beat.sublabel && (
          <div className="text-xs font-mono-tabular text-[#E5A93C] truncate mt-0.5">
            {beat.sublabel}
          </div>
        )}
      </div>

      {/* Match selector strip */}
      {combatSegments.length > 1 && onSelectSlot && (
        <div className="relative z-20 flex flex-wrap items-center gap-1.5 px-3 sm:px-4 py-2 border-t border-white/10 bg-[#0B0E14]/80">
          {combatSegments.map((seg) => {
            const active = seg.slotIndex === selectedSegment.slotIndex;
            return (
              <button
                key={seg.slotIndex}
                type="button"
                onClick={() => onSelectSlot(seg.slotIndex)}
                className={`px-2 min-h-[34px] rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#E5A93C] border-[#E5A93C] text-[#0B0E14]'
                    : 'bg-[#141923] border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                {seg.slotLabel} · {seg.starRating.toFixed(1)}★
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
