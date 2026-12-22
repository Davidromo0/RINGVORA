import React, { useEffect, useRef, useState } from 'react';
import { MOTION_PRESETS } from '../../visual/motionPresets';

export interface AnimatedCounterProps {
  value: number;
  formatter?: (val: number) => string;
  durationMs?: number;
  enabled?: boolean;
  className?: string;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  formatter = (v) => Math.round(v).toLocaleString('es-ES'),
  durationMs = MOTION_PRESETS.tick.durationMs,
  enabled = true,
  className = '',
}) => {
  const [display, setDisplay] = useState(value);
  const fromRef = useRef(value);

  useEffect(() => {
    const reduceDom =
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('reduce-motion');
    if (!enabled || reduceDom || fromRef.current === value) {
      fromRef.current = value;
      setDisplay(value);
      return;
    }

    const startVal = fromRef.current;
    const diff = value - startVal;
    const startTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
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
  }, [value, durationMs, enabled]);

  return <span className={`tabular-nums ${className}`.trim()}>{formatter(display)}</span>;
};
