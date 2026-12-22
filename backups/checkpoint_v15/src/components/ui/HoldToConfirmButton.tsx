import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MOTION_EASE } from '../../visual/motionPresets';

export interface HoldToConfirmButtonProps {
  onConfirm: () => void;
  /** Duration to hold before confirming, in ms (default 680). */
  holdMs?: number;
  /** Visual style: compact icon square with CSS conic ring, or pill/button with fill sweep. */
  variant?: 'icon' | 'button' | 'text';
  tone?: 'danger' | 'gold';
  disabled?: boolean;
  title?: string;
  ariaLabel: string;
  holdLabel?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Press-and-hold confirmation button for irreversible actions (zero SVG).
 * Supports both pointer press-and-hold and Space/Enter keyboard hold.
 * Quick taps never trigger the destructive callback; instead they display a brief hint.
 */
export const HoldToConfirmButton: React.FC<HoldToConfirmButtonProps> = ({
  onConfirm,
  holdMs = 680,
  variant = 'button',
  tone = 'danger',
  disabled = false,
  title,
  ariaLabel,
  holdLabel = 'Mantén...',
  className = '',
  children,
}) => {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showTapHint, setShowTapHint] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const firedRef = useRef(false);
  const hintTimerRef = useRef<number | null>(null);

  const stopHold = useCallback((showHintOnEarlyRelease = false) => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const elapsed = performance.now() - startTimeRef.current;
    const wasHolding = startTimeRef.current > 0;
    startTimeRef.current = 0;
    setHolding(false);
    setProgress(0);
    if (showHintOnEarlyRelease && wasHolding && !firedRef.current && elapsed < holdMs) {
      setShowTapHint(true);
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = window.setTimeout(() => setShowTapHint(false), 1400);
    }
    firedRef.current = false;
  }, [holdMs]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    };
  }, []);

  const beginHold = useCallback(() => {
    if (disabled || holding) return;
    setShowTapHint(false);
    firedRef.current = false;
    startTimeRef.current = performance.now();
    setHolding(true);

    const tick = (now: number) => {
      const pct = Math.min(1, (now - startTimeRef.current) / holdMs);
      setProgress(pct);
      if (pct >= 1) {
        firedRef.current = true;
        rafRef.current = null;
        startTimeRef.current = 0;
        setHolding(false);
        setProgress(0);
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          try {
            navigator.vibrate(18);
          } catch {
            // ignore unsupported vibration errors
          }
        }
        onConfirm();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [disabled, holding, holdMs, onConfirm]);

  const accentHex = tone === 'gold' ? '#E5A93C' : '#EF4444';
  const fillBgCls = tone === 'gold' ? 'bg-[#E5A93C]/30' : 'bg-red-500/35';
  const hintText = `${ariaLabel}. Mantén pulsado para confirmar.`;
  const baseTitle = title ? `${title} · Mantén pulsado` : hintText;

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        disabled={disabled}
        title={baseTitle}
        aria-label={hintText}
        onPointerDown={(e) => {
          if (e.button !== 0 && e.pointerType === 'mouse') return;
          beginHold();
        }}
        onPointerUp={() => stopHold(true)}
        onPointerLeave={() => stopHold(false)}
        onPointerCancel={() => stopHold(false)}
        onKeyDown={(e) => {
          if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
            e.preventDefault();
            beginHold();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            stopHold(true);
          }
        }}
        onBlur={() => stopHold(false)}
        onContextMenu={(e) => {
          if (holding) e.preventDefault();
        }}
        style={{
          transform: holding ? 'scale(0.95)' : 'scale(1)',
          transition: `transform 150ms cubic-bezier(${MOTION_EASE.settle.join(',')})`,
        }}
        className={`relative overflow-hidden select-none touch-none ${className}`}
      >
        {variant === 'icon' ? (
          <>
            {progress > 0 && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[inherit]"
                style={{
                  background: `conic-gradient(${accentHex} ${Math.round(progress * 360)}deg, rgba(255,255,255,0.06) 0deg)`,
                  opacity: 0.9,
                }}
              />
            )}
            <span
              aria-hidden="true"
              className={`relative z-10 inline-flex items-center justify-center w-[calc(100%-4px)] h-[calc(100%-4px)] rounded-[inherit] transition-colors ${
                progress > 0 ? 'bg-[#171217]' : 'bg-transparent'
              }`}
            >
              {children}
            </span>
          </>
        ) : (
          <>
            <span
              aria-hidden="true"
              style={{
                transform: `scaleX(${progress})`,
                transformOrigin: 'left center',
              }}
              className={`pointer-events-none absolute inset-0 ${fillBgCls}`}
            />
            <span className="relative z-10 inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
              {holding ? holdLabel : children}
            </span>
          </>
        )}
      </button>

      {showTapHint && (
        <span
          role="status"
          className={`pointer-events-none absolute -top-9 z-40 px-2.5 py-1 rounded-lg bg-[#0E131D] border border-white/15 shadow-xl text-xs font-medium text-slate-100 whitespace-nowrap ${
            variant === 'icon' ? 'right-0' : 'left-1/2 -translate-x-1/2'
          }`}
        >
          Mantén pulsado
        </span>
      )}
    </span>
  );
};
