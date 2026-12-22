import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MOTION_EASE, MOTION_SPRING } from '../../visual/motionPresets';
import { useOverlay } from './useOverlay';

export interface OriginAwareMenuItem {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  shortcut?: string;
  tone?: 'default' | 'gold' | 'danger';
  disabled?: boolean;
  onSelect: () => void;
}

export interface OriginAwareMenuProps {
  items: OriginAwareMenuItem[];
  trigger: (props: {
    open: boolean;
    toggle: () => void;
    ariaProps: React.ButtonHTMLAttributes<HTMLButtonElement>;
  }) => React.ReactNode;
  /** Where the menu expands from relative to the trigger (sets CSS transform-origin). */
  origin?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
  menuWidthClass?: string;
  header?: React.ReactNode;
  className?: string;
  onOpenChange?: (open: boolean) => void;
}

const ORIGIN_MAP: Record<
  NonNullable<OriginAwareMenuProps['origin']>,
  { position: string; transformOrigin: string; yOffset: number }
> = {
  'top-right': { position: 'top-full right-0 mt-2', transformOrigin: 'top right', yOffset: -6 },
  'top-left': { position: 'top-full left-0 mt-2', transformOrigin: 'top left', yOffset: -6 },
  'bottom-right': {
    position: 'bottom-full right-0 mb-2',
    transformOrigin: 'bottom right',
    yOffset: 6,
  },
  'bottom-left': {
    position: 'bottom-full left-0 mb-2',
    transformOrigin: 'bottom left',
    yOffset: 6,
  },
};

/**
 * Floating dropdown menu whose scale/opacity entrance originates directly from its trigger corner.
 * Supports Escape close, outside click close, and ArrowUp/ArrowDown keyboard focus movement.
 */
export const OriginAwareMenu: React.FC<OriginAwareMenuProps> = ({
  items,
  trigger,
  origin = 'top-right',
  menuWidthClass = 'w-60',
  header,
  className = '',
  onOpenChange,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();
  const prefersReduced = useReducedMotion();
  const reduceAnim =
    Boolean(prefersReduced) ||
    (typeof document !== 'undefined' &&
      document.documentElement.classList.contains('reduce-motion'));

  const setOpenState = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  };

  useOverlay(open, () => setOpenState(false), {
    lockScroll: false,
    dimBackdrop: false,
    closeOnEscape: true,
  });

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpenState(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const focusables = menuRef.current?.querySelectorAll<HTMLButtonElement>(
          '[role="menuitem"]:not(:disabled)'
        );
        if (!focusables || focusables.length === 0) return;
        e.preventDefault();
        const list = Array.from(focusables);
        const idx = list.indexOf(document.activeElement as HTMLButtonElement);
        const nextIdx =
          e.key === 'ArrowDown'
            ? (idx + 1) % list.length
            : (idx - 1 + list.length) % list.length;
        list[nextIdx]?.focus();
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const placement = ORIGIN_MAP[origin];

  return (
    <div ref={containerRef} className={`relative inline-flex ${className}`}>
      {trigger({
        open,
        toggle: () => setOpenState(!open),
        ariaProps: {
          'aria-haspopup': 'menu',
          'aria-expanded': open,
          'aria-controls': open ? menuId : undefined,
        },
      })}

      <AnimatePresence>
        {open && (
          <motion.div
            ref={menuRef}
            id={menuId}
            role="menu"
            style={{ transformOrigin: placement.transformOrigin }}
            initial={
              reduceAnim
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.92, y: placement.yOffset }
            }
            animate={
              reduceAnim
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              reduceAnim
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.94, y: placement.yOffset * 0.6 }
            }
            transition={
              reduceAnim
                ? { duration: 0.08 }
                : {
                    scale: MOTION_SPRING.pop,
                    y: MOTION_SPRING.pop,
                    opacity: { duration: 0.14, ease: MOTION_EASE.settle },
                  }
            }
            className={`absolute z-[65] ${placement.position} ${menuWidthClass} max-w-[calc(100vw-24px)] rounded-2xl bg-[#10151F]/95 backdrop-blur-xl border border-white/[0.12] shadow-[0_20px_50px_-14px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.06)] p-1.5 overflow-hidden`}
          >
            {header && (
              <div className="px-2.5 py-2 mb-1 border-b border-white/[0.08]">
                {header}
              </div>
            )}
            <div className="flex flex-col gap-0.5">
              {items.map((item) => {
                const toneCls =
                  item.tone === 'danger'
                    ? 'text-red-300 hover:bg-red-500/15 hover:text-red-200'
                    : item.tone === 'gold'
                    ? 'text-[#F5C663] hover:bg-[#E5A93C]/15'
                    : 'text-slate-200 hover:bg-white/[0.07] hover:text-white';
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    onClick={() => {
                      setOpenState(false);
                      item.onSelect();
                    }}
                    className={`w-full min-h-[40px] px-2.5 py-2 rounded-xl text-left flex items-center justify-between gap-2.5 transition-colors disabled:opacity-40 cursor-pointer ${toneCls}`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {item.icon && <span className="shrink-0 opacity-90">{item.icon}</span>}
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold truncate">{item.label}</span>
                        {item.description && (
                          <span className="block text-xs text-slate-400 truncate">
                            {item.description}
                          </span>
                        )}
                      </span>
                    </span>
                    {item.shortcut && (
                      <span className="font-mono-tabular text-xs text-slate-500 shrink-0">
                        {item.shortcut}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
