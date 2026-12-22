import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Compass, Lightbulb, Sparkles, X } from './ui/icons';
import { useI18n, type TranslationKey } from '../i18n';
import { WorkspaceTab } from '../types/game';
import { soundEngine } from '../utils/audio';
import { useOverlay } from './ui/useOverlay';

export interface TutorialStep {
  id: string;
  selector: string;
  tab?: WorkspaceTab;
  titleKey: TranslationKey;
  descKey: TranslationKey;
  tipKey: TranslationKey;
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'scoreboard',
    selector: '[data-tour="scoreboard"]',
    tab: 'hub',
    titleKey: 'tutorial.step1.title',
    descKey: 'tutorial.step1.desc',
    tipKey: 'tutorial.step1.tip',
  },
  {
    id: 'next-step',
    selector: '[data-tour="next-step"]',
    tab: 'hub',
    titleKey: 'tutorial.step2.title',
    descKey: 'tutorial.step2.desc',
    tipKey: 'tutorial.step2.tip',
  },
  {
    id: 'nav-cartelera',
    selector: '[data-tour="nav-cartelera"]',
    tab: 'hub',
    titleKey: 'tutorial.step3.title',
    descKey: 'tutorial.step3.desc',
    tipKey: 'tutorial.step3.tip',
  },
  {
    id: 'auto-book',
    selector: '[data-tour="auto-book"]',
    tab: 'cartelera',
    titleKey: 'tutorial.step4.title',
    descKey: 'tutorial.step4.desc',
    tipKey: 'tutorial.step4.tip',
  },
  {
    id: 'primary-cta',
    selector: '[data-tour="primary-cta"]',
    titleKey: 'tutorial.step5.title',
    descKey: 'tutorial.step5.desc',
    tipKey: 'tutorial.step5.tip',
  },
];

interface TutorialOverlayProps {
  open: boolean;
  onClose: (completed: boolean) => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  open,
  onClose,
  onNavigateTab,
}) => {
  const { t } = useI18n();
  const [stepIdx, setStepIdx] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const onNavigateTabRef = useRef(onNavigateTab);

  useEffect(() => {
    onNavigateTabRef.current = onNavigateTab;
  }, [onNavigateTab]);

  useOverlay(open, () => onClose(true), {
    lockScroll: true,
    dimBackdrop: true,
    closeOnEscape: true,
  });

  const step = TUTORIAL_STEPS[stepIdx] ?? TUTORIAL_STEPS[0];

  useEffect(() => {
    if (!open) {
      setStepIdx(0);
      return;
    }
    if (step.tab) {
      onNavigateTabRef.current(step.tab);
    }
  }, [open, step.tab]);

  useEffect(() => {
    if (!open) return;

    const updateRect = () => {
      const candidates = Array.from(document.querySelectorAll(step.selector));
      const visible = candidates.find((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      });
      if (visible) {
        const rect = visible.getBoundingClientRect();
        setTargetRect(rect);
        if (rect.top < 72 || rect.bottom > window.innerHeight - 80) {
          visible.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      } else {
        setTargetRect(null);
      }
    };

    const timer = window.setTimeout(updateRect, 120);
    window.addEventListener('resize', updateRect);
    window.addEventListener('scroll', updateRect, true);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('scroll', updateRect, true);
    };
  }, [open, step.selector, stepIdx]);

  if (!open) return null;

  const isFirst = stepIdx === 0;
  const isLast = stepIdx === TUTORIAL_STEPS.length - 1;
  const progressPct = Math.round(((stepIdx + 1) / TUTORIAL_STEPS.length) * 100);

  const overlayContent = (
    <div
      className={`fixed inset-0 z-50 ${
        targetRect ? 'bg-transparent' : 'bg-black/70'
      } flex items-end sm:items-center justify-center p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]`}
      role="dialog"
      aria-modal="true"
      aria-label={t('tutorial.ariaLabel')}
    >
      {/* Spotlight highlight ring over the live target (provides single clean cutout scrim) */}
      {targetRect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-xl border-2 border-[#E5A93C] shadow-[0_0_0_9999px_rgba(0,0,0,0.68),0_0_24px_rgba(229,169,60,0.55)] transition-all duration-200"
          style={{
            top: Math.max(4, targetRect.top - 4),
            left: Math.max(4, targetRect.left - 4),
            width: Math.min(window.innerWidth - 8, targetRect.width + 8),
            height: Math.min(window.innerHeight - 8, targetRect.height + 8),
          }}
        />
      )}

      {/* Tutorial Card */}
      <div className="relative z-10 w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-2xl bg-[#141923] border border-[#E5A93C]/50 shadow-2xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E5A93C]">
            <Compass className="w-4 h-4 shrink-0" />
            <span>
              {t('tutorial.badge', { current: stepIdx + 1, total: TUTORIAL_STEPS.length })}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose(true);
            }}
            aria-label={t('tutorial.skip')}
            className="min-w-[44px] min-h-[44px] rounded-lg bg-[#0B0E14] border border-white/10 text-slate-400 hover:text-white inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-[#E5A93C] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="space-y-2">
          <h3 className="font-display text-2xl font-bold text-white leading-tight">
            {t(step.titleKey)}
          </h3>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            {t(step.descKey)}
          </p>
          <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/10 flex items-start gap-2 text-xs text-slate-300">
            <Lightbulb className="w-4 h-4 text-[#E5A93C] shrink-0 mt-0.5" />
            <span>{t(step.tipKey)}</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose(true);
            }}
            className="min-h-[44px] px-3 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
          >
            {t('tutorial.skip')}
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setStepIdx((i) => Math.max(0, i - 1));
                }}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#0B0E14] border border-white/15 hover:border-white/30 text-xs font-semibold text-slate-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {t('tutorial.prev')}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                if (isLast) {
                  onClose(true);
                } else {
                  setStepIdx((i) => Math.min(TUTORIAL_STEPS.length - 1, i + 1));
                }
              }}
              className="min-h-[44px] px-4 rounded-xl bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isLast ? (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  {t('tutorial.finish')}
                </>
              ) : (
                <>
                  {t('tutorial.next')}
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(overlayContent, document.body);
};

interface ContextualHintProps {
  title: string;
  text: string;
  onDisableHints: () => void;
  onOpenTutorial?: () => void;
}

export const ContextualHint: React.FC<ContextualHintProps> = ({
  title,
  text,
  onDisableHints,
  onOpenTutorial,
}) => {
  const { t } = useI18n();
  return (
    <div className="rounded-xl bg-[#141923] border border-[#E5A93C]/30 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
      <div className="flex items-start gap-2.5 min-w-0">
        <Lightbulb className="w-4 h-4 text-[#E5A93C] shrink-0 mt-0.5" />
        <div className="min-w-0">
          <span className="font-bold text-[#E5A93C] mr-1.5">{title}:</span>
          <span className="text-slate-300">{text}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {onOpenTutorial && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenTutorial();
            }}
            className="min-h-[44px] px-3 rounded-lg bg-[#0B0E14] border border-white/15 text-xs font-semibold text-slate-200 hover:border-[#E5A93C]/50 cursor-pointer"
          >
            {t('tutorial.seeGuide')}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onDisableHints();
          }}
          className="min-h-[44px] px-3 rounded-lg text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
        >
          {t('tutorial.hideHints')}
        </button>
      </div>
    </div>
  );
};
