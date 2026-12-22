import React, { useId, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { MOTION_EASE } from '../../visual/motionPresets';

export interface ToggleSquashOption<T extends string = string> {
  id: T;
  label: React.ReactNode;
  ariaLabel?: string;
  title?: string;
  badge?: string | number;
  badgeTone?: 'neutral' | 'gold' | 'red' | 'amber' | 'emerald';
}

export interface ToggleSquashProps<T extends string = string> {
  items: ToggleSquashOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId?: string;
  variant?: 'segmented' | 'underline';
  size?: 'sm' | 'md';
  tone?: 'gold' | 'neutral';
  className?: string;
  ariaLabel?: string;
}

const BADGE_CLASS: Record<NonNullable<ToggleSquashOption['badgeTone']>, string> = {
  neutral: 'bg-white/10 text-slate-200',
  gold: 'bg-[#E5A93C]/20 text-[#F5C663]',
  red: 'bg-red-500/25 text-red-200',
  amber: 'bg-amber-500/25 text-amber-200',
  emerald: 'bg-emerald-500/25 text-emerald-200',
};

function isReducedMotionActive(hookValue: boolean | null): boolean {
  return (
    Boolean(hookValue) ||
    (typeof document !== 'undefined' &&
      document.documentElement.classList.contains('reduce-motion'))
  );
}

/**
 * Segmented control or underline tabs with a spring-driven sliding indicator
 * that squashes and stretches on selection changes (transform + opacity only).
 */
export function ToggleSquash<T extends string = string>({
  items,
  value,
  onChange,
  layoutId,
  variant = 'segmented',
  size = 'md',
  tone = 'gold',
  className = '',
  ariaLabel,
}: ToggleSquashProps<T>) {
  const autoId = useId();
  const indicatorId = layoutId ?? `toggle-squash-${autoId}`;
  const prefersReduced = useReducedMotion();
  const reduceAnim = isReducedMotionActive(prefersReduced);
  const [squashKey, setSquashKey] = useState(0);

  const selectItem = (id: T) => {
    if (id === value) return;
    setSquashKey((k) => k + 1);
    onChange(id);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (items.length <= 1) return;
    const currentIndex = items.findIndex((i) => i.id === value);
    let nextIndex = -1;
    if (e.key === 'ArrowRight') nextIndex = (currentIndex + 1) % items.length;
    else if (e.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + items.length) % items.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = items.length - 1;
    if (nextIndex >= 0) {
      e.preventDefault();
      selectItem(items[nextIndex].id);
      const tabButtons = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]');
      tabButtons[nextIndex]?.focus();
    }
  };

  const minHeightCls = size === 'sm' ? 'min-h-[38px] px-2.5 py-1' : 'min-h-[42px] px-3 py-1.5';

  if (variant === 'underline') {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        onKeyDown={handleKeyDown}
        className={`flex items-center gap-1 sm:gap-2 border-b border-white/10 overflow-x-auto ${className}`}
      >
        {items.map((item) => {
          const active = item.id === value;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={item.ariaLabel}
              title={item.title}
              tabIndex={active ? 0 : -1}
              onClick={() => selectItem(item.id)}
              className={`relative min-h-[44px] px-3 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                active ? 'text-[#E5A93C]' : 'text-slate-400 hover:text-white'
              }`}
            >
              <span className="relative z-10 inline-flex items-center gap-1.5">
                {item.label}
                {item.badge !== undefined && item.badge !== 0 && item.badge !== '' && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-xs font-mono-tabular font-bold ${
                      BADGE_CLASS[item.badgeTone ?? 'neutral']
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </span>
              {active && (
                <motion.span
                  layoutId={indicatorId}
                  aria-hidden="true"
                  initial={false}
                  animate={
                    reduceAnim
                      ? undefined
                      : { scaleX: [1.12, 0.96, 1], opacity: 1 }
                  }
                  transition={
                    reduceAnim
                      ? { duration: 0 }
                      : {
                          layout: { type: 'spring', stiffness: 460, damping: 32, mass: 0.72 },
                          scaleX: { duration: 0.24, ease: MOTION_EASE.settle },
                        }
                  }
                  key={reduceAnim ? 'static' : `ul-${squashKey}`}
                  className="pointer-events-none absolute left-1 right-1 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-[#E5A93C]/85 via-[#F5C663] to-[#E5A93C]/85 shadow-[0_0_10px_rgba(229,169,60,0.45)]"
                />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  const activePillCls =
    tone === 'gold'
      ? 'bg-gradient-to-b from-[#232C3F] to-[#1A2130] border border-[#E5A93C]/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_4px_14px_-6px_rgba(0,0,0,0.8)]'
      : 'bg-gradient-to-b from-[#232C3F] to-[#1B2230] border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_3px_10px_-6px_rgba(0,0,0,0.75)]';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={`inline-flex max-w-full items-center gap-0.5 p-1 rounded-xl bg-[#0B0E14]/95 border border-white/[0.1] shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)] overflow-x-auto ${className}`}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <motion.button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={item.ariaLabel}
            title={item.title}
            tabIndex={active ? 0 : -1}
            whileTap={reduceAnim ? undefined : { scaleX: 0.96, scaleY: 0.92 }}
            transition={{ duration: 0.12, ease: MOTION_EASE.settle }}
            onClick={() => selectItem(item.id)}
            className={`relative ${minHeightCls} rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              active
                ? tone === 'gold'
                  ? 'text-white'
                  : 'text-[#F8FAFC]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {active && (
              <motion.span
                layoutId={indicatorId}
                aria-hidden="true"
                key={reduceAnim ? 'static' : `seg-${squashKey}`}
                initial={false}
                animate={
                  reduceAnim
                    ? undefined
                    : { scaleX: [1.08, 0.98, 1], scaleY: [0.89, 1.03, 1] }
                }
                transition={
                  reduceAnim
                    ? { duration: 0 }
                    : {
                        layout: { type: 'spring', stiffness: 460, damping: 30, mass: 0.7 },
                        scaleX: { duration: 0.24, ease: MOTION_EASE.settle },
                        scaleY: { duration: 0.24, ease: MOTION_EASE.settle },
                      }
                }
                className={`pointer-events-none absolute inset-0 rounded-lg ${activePillCls}`}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {item.label}
              {item.badge !== undefined && item.badge !== 0 && item.badge !== '' && (
                <span
                  className={`px-1.5 py-0.5 rounded text-xs font-mono-tabular font-bold ${
                    BADGE_CLASS[item.badgeTone ?? 'neutral']
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
