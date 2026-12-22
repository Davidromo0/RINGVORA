import { AlertTriangle, CheckCircle2, Info, X } from './icons';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MOTION_DURATION, MOTION_EASE } from '../../visual/motionPresets';

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  tone?: ToastTone;
}

export interface ToastViewportProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
  position?: 'top-right' | 'bottom-right';
}

const TONE_STYLE: Record<ToastTone, string> = {
  info: 'bg-[#1B2230] border-[#E5A93C]/45 text-slate-100',
  success: 'bg-[#132520] border-emerald-500/45 text-emerald-100',
  warning: 'bg-[#261E11] border-amber-500/45 text-amber-100',
  error: 'bg-[#2A1418] border-red-500/50 text-red-100',
};

function ToastIcon({ tone }: { tone: ToastTone }) {
  if (tone === 'success') return <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />;
  if (tone === 'warning' || tone === 'error') {
    return (
      <AlertTriangle
        className={`w-4 h-4 shrink-0 ${tone === 'error' ? 'text-red-400' : 'text-amber-400'}`}
      />
    );
  }
  return <Info className="w-4 h-4 text-[#E5A93C] shrink-0" />;
}

export function ToastViewport({
  toasts,
  onDismiss,
  position = 'top-right',
}: ToastViewportProps) {
  const prefersReducedMotion = useReducedMotion();
  const reduceAnim =
    Boolean(prefersReducedMotion) ||
    (typeof document !== 'undefined' &&
      document.documentElement.classList.contains('reduce-motion'));

  if (toasts.length === 0) return null;

  const positionCls =
    position === 'bottom-right'
      ? 'top-[max(0.75rem,env(safe-area-inset-top))] md:top-auto md:bottom-5 right-3 left-3 md:left-auto md:w-[380px]'
      : 'top-[max(0.75rem,env(safe-area-inset-top))] md:top-[76px] right-3 left-3 md:left-auto md:w-[380px]';

  return (
    <div
      aria-live="polite"
      className={`fixed z-[80] ${positionCls} flex flex-col gap-2 pointer-events-none`}
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const tone = toast.tone ?? 'info';
          return (
            <motion.div
              key={toast.id}
              initial={reduceAnim ? false : { opacity: 0, x: 18, scale: 0.96 }}
              animate={reduceAnim ? undefined : { opacity: 1, x: 0, scale: 1 }}
              exit={reduceAnim ? undefined : { opacity: 0, x: 14, scale: 0.98 }}
              transition={{ duration: MOTION_DURATION.micro, ease: MOTION_EASE.settle }}
              className={`pointer-events-auto rounded-xl border px-3.5 py-2.5 shadow-xl backdrop-blur-md flex items-center justify-between gap-3 text-xs ${TONE_STYLE[tone]}`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <ToastIcon tone={tone} />
                <span className="leading-snug">{toast.message}</span>
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Cerrar notificación"
                className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-lg hover:bg-white/10 text-slate-300 hover:text-white shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
