import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ChevronRight, X } from './icons';
import { motion, useReducedMotion } from 'motion/react';
import { useLayoutClass } from '../../utils/useLayoutClass';
import { useOverlay } from './useOverlay';

export interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

export interface DrawerProps {
  open?: boolean;
  onClose: () => void;
  onBack?: () => void;
  backLabel?: string;
  breadcrumbs?: BreadcrumbItem[];
  title: ReactNode;
  subtitle?: ReactNode;
  headerExtra?: ReactNode;
  footer?: ReactNode;
  size?: 'md' | 'lg' | 'xl';
  zIndexClass?: string;
  /** Disables inner padding and scrolling when child provides its own horizontal split layout. */
  flushBody?: boolean;
  children: ReactNode;
}

const DESKTOP_WIDTH: Record<NonNullable<DrawerProps['size']>, string> = {
  md: 'md:w-[500px]',
  lg: 'md:w-[660px]',
  xl: 'md:w-[820px]',
};

export function Drawer({
  open = true,
  onClose,
  onBack,
  backLabel = 'Atrás',
  breadcrumbs,
  title,
  subtitle,
  headerExtra,
  footer,
  size = 'lg',
  zIndexClass = 'z-50',
  flushBody = false,
  children,
}: DrawerProps) {
  const prefersReducedMotion = useReducedMotion();
  const isPhoneLandscape = useLayoutClass() === 'phone-landscape';
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const backdropPointerDownRef = useRef(false);

  const { isPrimaryBackdrop } = useOverlay(open, onClose, {
    lockScroll: true,
    dimBackdrop: true,
    closeOnEscape: true,
  });

  useEffect(() => {
    if (!open) return;
    prevFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusTimer = window.setTimeout(() => {
      if (dialogRef.current && !dialogRef.current.contains(document.activeElement)) {
        dialogRef.current.focus({ preventScroll: true });
      }
    }, 10);

    return () => {
      window.clearTimeout(focusTimer);
      if (prevFocusRef.current && document.body.contains(prevFocusRef.current)) {
        prevFocusRef.current.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!open) return null;

  const content = (
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-end md:items-stretch md:justify-end overscroll-contain ${
        isPrimaryBackdrop ? 'bg-black/75 backdrop-blur-sm' : 'bg-black/45'
      } ${isPhoneLandscape ? '' : 'pt-[env(safe-area-inset-top)] md:pt-0'}`}
      onPointerDown={(e) => {
        backdropPointerDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropPointerDownRef.current && e.target === e.currentTarget) {
          onClose();
        }
        backdropPointerDownRef.current = false;
      }}
      role="dialog"
      aria-modal="true"
    >
      <motion.div
        ref={dialogRef}
        tabIndex={-1}
        initial={prefersReducedMotion ? false : { opacity: 0.7, y: isPhoneLandscape ? 0 : 24, x: isPhoneLandscape ? 24 : 0 }}
        animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0, x: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${
          isPhoneLandscape
            ? 'h-dvh max-h-dvh w-[min(94vw,920px)] max-w-[94vw] rounded-none border-l pl-0 pr-[env(safe-area-inset-right)]'
            : `${DESKTOP_WIDTH[size]} max-h-[calc(92dvh-env(safe-area-inset-top))] md:max-h-dvh md:h-full rounded-t-2xl md:rounded-none border-t md:border-t-0 md:border-l`
        } bg-[#141923] border-white/15 shadow-2xl flex flex-col overflow-hidden focus:outline-none`}
      >
        {/* Mobile grabber indicator (hidden on landscape) */}
        {!isPhoneLandscape && (
          <div className="md:hidden flex justify-center pt-2 pb-1 shrink-0">
            <span className="w-10 h-1 rounded-full bg-white/20" aria-hidden="true" />
          </div>
        )}

        {/* Header with Back + Breadcrumbs + Close */}
        <div
          className={`${
            isPhoneLandscape
              ? 'px-3 py-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] space-y-1'
              : 'px-4 sm:px-6 py-3 sm:py-4 space-y-2'
          } border-b border-white/10 bg-[#0B0E14]/90 shrink-0`}
        >
          {(onBack || (breadcrumbs && breadcrumbs.length > 0)) && (
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="flex items-center gap-2 min-w-0 overflow-x-auto rs-no-scrollbar">
                {onBack && (
                  <button
                    type="button"
                    onClick={onBack}
                    className={`inline-flex items-center gap-1.5 px-2.5 ${
                      isPhoneLandscape ? 'min-h-[30px]' : 'min-h-[36px]'
                    } rounded-lg bg-[#1B2230] hover:bg-[#242D40] border border-white/10 text-xs font-semibold text-slate-100 shrink-0 cursor-pointer`}
                  >
                    <ArrowLeft className="w-3.5 h-3.5 text-[#E5A93C]" />
                    <span>{backLabel}</span>
                  </button>
                )}
                {breadcrumbs && breadcrumbs.length > 0 && (
                  <nav aria-label="Migas de pan" className="flex items-center gap-1 text-xs text-slate-400 min-w-0">
                    {breadcrumbs.map((crumb, idx) => {
                      const isLast = idx === breadcrumbs.length - 1;
                      return (
                        <span key={`${crumb.label}-${idx}`} className="flex items-center gap-1 min-w-0">
                          {idx > 0 && <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />}
                          {crumb.onClick && !isLast ? (
                            <button
                              type="button"
                              onClick={crumb.onClick}
                              className="hover:text-[#E5A93C] truncate max-w-[130px] cursor-pointer"
                            >
                              {crumb.label}
                            </button>
                          ) : (
                            <span
                              className={`truncate max-w-[150px] ${
                                isLast ? 'text-slate-200 font-semibold' : ''
                              }`}
                            >
                              {crumb.label}
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </nav>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <div
                className={`font-display font-bold ${
                  isPhoneLandscape ? 'text-lg' : 'text-xl sm:text-2xl'
                } text-white leading-tight truncate`}
              >
                {title}
              </div>
              {subtitle && (
                <div className={`text-xs text-slate-400 truncate ${isPhoneLandscape ? 'leading-tight' : 'mt-0.5'}`}>
                  {subtitle}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {headerExtra}
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar panel"
                className={`${
                  isPhoneLandscape ? 'min-w-[36px] min-h-[36px]' : 'min-w-[44px] min-h-[44px]'
                } inline-flex items-center justify-center rounded-lg bg-[#1B2230] hover:bg-[#252E42] border border-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable body (or flush split container) */}
        {flushBody ? (
          <div className="flex-1 min-h-0 flex overflow-hidden">{children}</div>
        ) : (
          <div
            className={`flex-1 overflow-y-auto overscroll-contain ${
              isPhoneLandscape
                ? 'p-3 space-y-2.5'
                : footer
                ? 'p-4 sm:p-6 space-y-4'
                : 'p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-6 space-y-4'
            }`}
          >
            {children}
          </div>
        )}

        {footer && (
          <div
            className={`${
              isPhoneLandscape
                ? 'px-3 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]'
                : 'px-4 sm:px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-3'
            } border-t border-white/10 bg-[#0B0E14]/95 shrink-0`}
          >
            {footer}
          </div>
        )}
      </motion.div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(content, document.body);
}
