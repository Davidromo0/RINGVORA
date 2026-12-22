import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from './icons';

export interface StatProps {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  delta?: string | number;
  deltaTone?: 'positive' | 'negative' | 'neutral';
  tone?: 'default' | 'gold' | 'emerald' | 'red' | 'amber' | 'sky';
  compact?: boolean;
  onClick?: () => void;
  className?: string;
}

const VALUE_TONE: Record<NonNullable<StatProps['tone']>, string> = {
  default: 'text-white',
  gold: 'text-[#E5A93C]',
  emerald: 'text-emerald-400',
  red: 'text-red-400',
  amber: 'text-amber-400',
  sky: 'text-sky-400',
};

export function Stat({
  label,
  value,
  icon,
  delta,
  deltaTone = 'neutral',
  tone = 'default',
  compact = false,
  onClick,
  className = '',
}: StatProps) {
  const interactive = Boolean(onClick);
  const Wrapper = interactive ? 'button' : 'div';
  return (
    <Wrapper
      type={interactive ? 'button' : undefined}
      onClick={onClick}
      className={`text-left rounded-xl bg-[#141923] border border-white/10 min-w-0 overflow-hidden ${
        compact ? 'px-3 py-2.5' : 'px-4 py-3.5'
      } ${
        interactive
          ? 'hover:border-[#E5A93C]/50 hover:bg-[#1B2230] transition-colors cursor-pointer w-full min-h-[44px]'
          : ''
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-2 text-xs uppercase tracking-wider font-semibold text-slate-400">
        <span className="truncate">{label}</span>
        {icon && <span className="shrink-0 text-slate-400">{icon}</span>}
      </div>
      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <span
          className={`font-mono-tabular font-bold ${
            compact ? 'text-base sm:text-lg' : 'text-lg sm:text-2xl'
          } leading-tight ${VALUE_TONE[tone]}`}
        >
          {value}
        </span>
        {delta !== undefined && delta !== '' && (
          <span
            className={`inline-flex items-center gap-0.5 text-xs font-mono-tabular font-semibold max-w-full ${
              deltaTone === 'positive'
                ? 'text-emerald-400'
                : deltaTone === 'negative'
                ? 'text-red-400'
                : 'text-slate-400'
            }`}
          >
            {deltaTone === 'positive' && <ArrowUpRight className="w-3 h-3 shrink-0" />}
            {deltaTone === 'negative' && <ArrowDownRight className="w-3 h-3 shrink-0" />}
            {deltaTone === 'neutral' && <Minus className="w-3 h-3 shrink-0" />}
            <span className="truncate">{delta}</span>
          </span>
        )}
      </div>
    </Wrapper>
  );
}
