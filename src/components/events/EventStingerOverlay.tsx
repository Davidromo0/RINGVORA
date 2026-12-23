import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from '../ui/icons';
import {
  type EventBrandKey,
  type EventParticleTone,
  getEventBrand,
} from '../../data/eventBranding';
import type { CountryCode } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { useOverlay } from '../ui/useOverlay';
import { EventLogo } from './EventLogo';

export interface EventStingerOverlayProps {
  brandKey: EventBrandKey;
  title?: string;
  subtitle?: string;
  editionLabel?: string;
  importanceLabel?: string;
  countryCode?: CountryCode;
  onClose: () => void;
}

const PARTICLE_COLORS: Record<EventParticleTone, string[]> = {
  gold: ['#FEF08A', '#E5A93C', '#F59E0B', '#FDE68A'],
  crimson: ['#FCA5A5', '#EF4444', '#F97316', '#FCD34D'],
  emerald: ['#6EE7B7', '#10B981', '#E5A93C', '#A7F3D0'],
  sky: ['#BAE6FD', '#38BDF8', '#E0F2FE', '#FCD34D'],
  amber: ['#FDE68A', '#F59E0B', '#CBD5E1', '#FBBF24'],
  silver: ['#F1F5F9', '#CBD5E1', '#94A3B8', '#E5A93C'],
};

const PARTICLES = [
  { left: '12%', bottom: '14%', delay: '0s', dur: '2.2s', drift: '18px', size: 'w-1.5 h-1.5' },
  { left: '24%', bottom: '28%', delay: '0.35s', dur: '2.5s', drift: '-20px', size: 'w-2 h-2' },
  { left: '36%', bottom: '10%', delay: '0.15s', dur: '2.1s', drift: '12px', size: 'w-1.5 h-1.5' },
  { left: '48%', bottom: '22%', delay: '0.45s', dur: '2.4s', drift: '-14px', size: 'w-2 h-2' },
  { left: '61%', bottom: '32%', delay: '0.2s', dur: '2.3s', drift: '22px', size: 'w-1.5 h-1.5' },
  { left: '73%', bottom: '16%', delay: '0.4s', dur: '2.6s', drift: '-16px', size: 'w-2 h-2' },
  { left: '84%', bottom: '26%', delay: '0.1s', dur: '2.15s', drift: '16px', size: 'w-1.5 h-1.5' },
  { left: '91%', bottom: '12%', delay: '0.3s', dur: '2.35s', drift: '-22px', size: 'w-1.5 h-1.5' },
];

export const EventStingerOverlay: React.FC<EventStingerOverlayProps> = ({
  brandKey,
  title,
  subtitle,
  editionLabel,
  importanceLabel,
  countryCode,
  onClose,
}) => {
  const brand = getEventBrand(brandKey);
  const colors = PARTICLE_COLORS[brand.particleTone];
  const reduceMotion =
    typeof document !== 'undefined' &&
    (document.documentElement.classList.contains('reduce-motion') ||
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const { isTop } = useOverlay(true, onClose, {
    lockScroll: true,
    dimBackdrop: true,
    closeOnEscape: true,
  });

  useEffect(() => {
    if (brand.soundCue === 'title_change') {
      soundEngine.playTitleChange();
    } else if (brand.soundCue === 'crowd_huge') {
      soundEngine.playCrowdPop('huge');
    } else if (brand.soundCue === 'crowd_big') {
      soundEngine.playCrowdPop('big');
    } else {
      soundEngine.playSegmentReveal(true);
    }
  }, [brand.soundCue]);

  useEffect(() => {
    if (!isTop) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isTop]);

  const content = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Presentación de ${title ?? brand.name}`}
      data-testid="event-stinger-overlay"
      data-brand-key={brand.key}
      onClick={onClose}
      className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-[#05070C]/95 backdrop-blur-md overflow-hidden cursor-pointer"
    >
      {/* Dramatic rotating spotlight starburst */}
      {!reduceMotion && (
        <div
          aria-hidden="true"
          className="evt-ray-spin pointer-events-none absolute w-[150vmax] h-[150vmax] opacity-25"
          style={{
            background: `conic-gradient(from 0deg, transparent 0deg, ${brand.glowRgba} 16deg, transparent 34deg, transparent 90deg, ${brand.glowRgba} 106deg, transparent 124deg, transparent 180deg, ${brand.glowRgba} 196deg, transparent 214deg, transparent 270deg, ${brand.glowRgba} 286deg, transparent 304deg)`,
          }}
        />
      )}

      {/* Radial vignette to maintain broadcast contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 44%, ${brand.glowRgba} 0%, rgba(5,7,12,0.55) 42%, rgba(5,7,12,0.96) 78%)`,
        }}
      />

      {/* Light sweep slash */}
      {!reduceMotion && (
        <div
          aria-hidden="true"
          className="evt-slash-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${brand.primaryHex}55 50%, transparent 100%)`,
          }}
        />
      )}

      {/* Rising atmosphere particles */}
      {!reduceMotion && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className={`evt-particle-rise absolute rounded-full ${p.size}`}
              style={{
                left: p.left,
                bottom: p.bottom,
                backgroundColor: colors[idx % colors.length],
                boxShadow: `0 0 12px ${colors[idx % colors.length]}`,
                animationDelay: p.delay,
                ['--evt-dur' as string]: p.dur,
                ['--evt-drift' as string]: p.drift,
              }}
            />
          ))}
        </div>
      )}

      {/* Close button */}
      <button
        type="button"
        aria-label="Cerrar presentación"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        className="absolute top-5 right-5 z-10 min-h-[44px] min-w-[44px] rounded-full bg-[#141923]/90 border border-white/20 text-slate-200 hover:text-white hover:border-white/40 inline-flex items-center justify-center cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Center Lockup */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 max-w-xl w-full flex flex-col items-center text-center space-y-5 cursor-default"
      >
        <EventLogo
          brandKey={brand.key}
          size="hero"
          countryCode={countryCode}
          animated
          showAura
        />

        <div className="space-y-2 evt-text-reveal">
          <div
            className="text-xs font-mono-tabular font-semibold uppercase tracking-[0.22em]"
            style={{ color: brand.primaryHex }}
          >
            {brand.kicker}
            {editionLabel ? ` · ${editionLabel}` : ''}
          </div>
          {importanceLabel && (
            <div className="text-xs font-bold uppercase tracking-widest text-amber-200/90">
              {importanceLabel}
            </div>
          )}
          <h2 className="font-display text-4xl sm:text-6xl font-extrabold text-white tracking-tight text-balance drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
            {title ?? brand.name}
          </h2>
          {subtitle && (
            <div className="text-xs sm:text-sm font-mono-tabular text-slate-200">
              {subtitle}
            </div>
          )}
          <p className="text-sm sm:text-base text-slate-300 italic max-w-md mx-auto">
            &ldquo;{brand.tagline}&rdquo;
          </p>
        </div>

        {/* Thin cinematic progress bar */}
        <div className="w-48 h-1 rounded-full bg-white/15 overflow-hidden">
          <div
            className="evt-progress-run h-full w-full rounded-full"
            style={{
              backgroundColor: brand.primaryHex,
              ['--evt-stinger-ms' as string]: `${brand.stingerDurationMs}ms`,
            }}
          />
        </div>

        <button
          type="button"
          data-testid="event-stinger-dismiss-btn"
          onClick={onClose}
          className="min-h-[44px] px-6 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-xs font-bold text-white whitespace-nowrap cursor-pointer transition-colors"
        >
          Continuar
        </button>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return content;
  return createPortal(content, document.body);
};
