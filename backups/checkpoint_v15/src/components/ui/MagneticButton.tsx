import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { MOTION_EASE } from '../../visual/motionPresets';

export interface MagneticButtonProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'
> {
  /** Max magnetic pull distance in pixels (default 5). */
  strength?: number;
  /** Subtle diagonal sheen sweep on hover (default true). */
  sheen?: boolean;
  /** Optional class applied to the inner parallax wrapper. */
  innerClassName?: string;
}

function canUseMagnet(hookReduced: boolean | null): boolean {
  if (hookReduced) return false;
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('reduce-motion')) {
    return false;
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
    return false;
  }
  return true;
}

/**
 * Tactile cursor-magnetic button driven exclusively by MotionValues (transform only,
 * zero re-renders during pointer movement) with graceful fallback on touch/reduced motion.
 */
export const MagneticButton: React.FC<MagneticButtonProps> = ({
  strength = 5,
  sheen = true,
  innerClassName = '',
  className = '',
  children,
  disabled,
  onMouseMove,
  onMouseLeave,
  ...rest
}) => {
  const ref = useRef<HTMLButtonElement | null>(null);
  const prefersReduced = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 320, damping: 22, mass: 0.45 });
  const y = useSpring(rawY, { stiffness: 320, damping: 22, mass: 0.45 });
  const labelX = useSpring(0, { stiffness: 340, damping: 24, mass: 0.4 });
  const labelY = useSpring(0, { stiffness: 340, damping: 24, mass: 0.4 });

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    onMouseMove?.(e);
    if (disabled || !ref.current || !canUseMagnet(prefersReduced)) return;
    const rect = ref.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    const clampedX = Math.max(-1, Math.min(1, relX));
    const clampedY = Math.max(-1, Math.min(1, relY));
    rawX.set(clampedX * strength);
    rawY.set(clampedY * strength);
    labelX.set(clampedX * strength * 0.35);
    labelY.set(clampedY * strength * 0.35);
    if (!hovered) setHovered(true);
  };

  const handleLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    onMouseLeave?.(e);
    rawX.set(0);
    rawY.set(0);
    labelX.set(0);
    labelY.set(0);
    setHovered(false);
  };

  const reduceMotion =
    Boolean(prefersReduced) ||
    (typeof document !== 'undefined' &&
      document.documentElement.classList.contains('reduce-motion'));

  return (
    <motion.button
      ref={ref}
      style={disabled || reduceMotion ? undefined : { x, y }}
      whileTap={disabled || reduceMotion ? undefined : { scale: 0.96 }}
      transition={{ duration: 0.14, ease: MOTION_EASE.settle }}
      disabled={disabled}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`relative overflow-hidden ${className}`}
      {...rest}
    >
      {sheen && !disabled && !reduceMotion && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/22 to-transparent -skew-x-12 transition-transform duration-500 ease-out ${
            hovered ? 'translate-x-[135%]' : '-translate-x-[135%]'
          }`}
        />
      )}
      <motion.span
        style={disabled || reduceMotion ? undefined : { x: labelX, y: labelY }}
        className={`relative z-10 inline-flex items-center justify-center gap-inherit ${innerClassName}`}
      >
        {children}
      </motion.span>
    </motion.button>
  );
};
