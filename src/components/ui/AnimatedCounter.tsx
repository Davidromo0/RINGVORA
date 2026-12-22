import React, { useEffect, useRef, useState } from 'react';
import { MOTION_PRESETS } from '../../visual/motionPresets';

export interface AnimatedCounterProps {
  value: number;
  formatter?: (val: number) => string;
  durationMs?: number;
  enabled?: boolean;
  className?: string;
}

function readReducedMotion(): boolean {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('reduce-motion')) {
    return true;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  formatter = (v) => Math.round(v).toLocaleString('es-ES'),
  durationMs = MOTION_PRESETS.tick.durationMs,
  enabled = true,
  className = '',
}) => {
  const [display, setDisplay] = useState(value);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => readReducedMotion());
  const fromRef = useRef(value);

  useEffect(() => {
    if (typeof window === 'undefined' && typeof document === 'undefined') return;
    const sync = () => setReducedMotion(readReducedMotion());
    sync();

    const mq =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (mq) {
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', sync);
      } else if (typeof mq.addListener === 'function') {
        mq.addListener(sync);
      }
    }

    const observer =
      typeof MutationObserver !== 'undefined' && typeof document !== 'undefined'
        ? new MutationObserver(sync)
        : null;
    if (observer && typeof document !== 'undefined') {
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    }

    return () => {
      if (mq) {
        if (typeof mq.removeEventListener === 'function') {
          mq.removeEventListener('change', sync);
        } else if (typeof mq.removeListener === 'function') {
          mq.removeListener(sync);
        }
      }
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!enabled || reducedMotion || readReducedMotion() || fromRef.current === value) {
      fromRef.current = value;
      setDisplay(value);
      return;
    }

    const startVal = fromRef.current;
    const diff = value - startVal;
    const startTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      if (readReducedMotion()) {
        fromRef.current = value;
        setDisplay(value);
        return;
      }
      const progress = Math.min(1, (now - startTs) / Math.max(80, durationMs));
      const eased = MOTION_PRESETS.tick.ease(progress);
      const next = startVal + diff * eased;
      setDisplay(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        fromRef.current = value;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      fromRef.current = value;
    };
  }, [value, durationMs, enabled, reducedMotion]);

  return <span className={`tabular-nums ${className}`.trim()}>{formatter(display)}</span>;
};
