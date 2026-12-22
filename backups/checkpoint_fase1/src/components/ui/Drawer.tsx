import { useEffect, useRef, type ReactNode } from 'react';
import { ArrowLeft, ChevronRight, X } from './icons';
import { motion, useReducedMotion } from 'motion/react';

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
  children,
}: DrawerProps) {
  const prefersReducedMotion = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    prevFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusTimer = window.setTimeout(() => {
      if (dialogRef.current && !dialogRef.current.contains(document.activeElement)) {
        dialogRef.current.focus();
      }
    }, 10);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKey);
      if (prevFocusRef.current && document.body.contains(prevFocusRef.current)) {
        prevFocusRef.current.focus();
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-end md:items-stretch md:justify-end bg-black/75 backdrop-blur-sm`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <motion.div
        ref={dialogRef}
        tabIndex={-1}
        initial={prefersReducedMotion ? false : { opacity: 0.7, y: 24 }}
        animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${DESKTOP_WIDTH[size]} max-h-[92dvh] md:max-h-screen md:h-full bg-[#141923] border-t md:border-t-0 md:border-l border-white/15 rounded-t-2xl md:rounded-none shadow-2xl flex flex-col overflow-hidden focus:outline-none`}
      >
        {/* Mobile grabber indicator */}
        <div className="md:hidden flex justify-center pt-2 pb-1 shrink-0">
          <span className="w-10 h-1 rounded-full bg-white/20" aria-hidden="true" />
        </div>

        {/* Header with Back + Breadcrumbs + Close */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-white/10 bg-[#0B0E14]/90 shrink-0 space-y-2">
          {(onBack || (breadcrumbs && breadcrumbs.length > 0)) && (
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="flex items-center gap-2 min-w-0 overflow-x-auto">
                {onBack && (
                  <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-1.5 px-2.5 min-h-[36px] rounded-lg bg-[#1B2230] hover:bg-[#242D40] border border-white/10 text-xs font-semibold text-slate-100 shrink-0 cursor-pointer"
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

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="font-display font-bold text-xl sm:text-2xl text-white leading-tight truncate">
                {title}
              </div>
              {subtitle && <div className="text-xs text-slate-400 mt-0.5 truncate">{subtitle}</div>}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {headerExtra}
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar panel"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg bg-[#1B2230] hover:bg-[#252E42] border border-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4">
          {children}
        </div>

        {footer && (
          <div className="px-4 sm:px-6 py-3 border-t border-white/10 bg-[#0B0E14]/95 shrink-0">
            {footer}
          </div>
        )}
      </motion.div>
    </div>
  );
}
