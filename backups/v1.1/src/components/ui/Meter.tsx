import type { ReactNode } from 'react';

export interface MeterProps {
  label?: ReactNode;
  value: number;
  max?: number;
  tone?: 'auto' | 'gold' | 'emerald' | 'amber' | 'red' | 'sky';
  showValue?: boolean;
  suffix?: string;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

function resolveTone(value: number, max: number, tone: NonNullable<MeterProps['tone']>): string {
  if (tone === 'gold') return 'bg-[#E5A93C]';
  if (tone === 'emerald') return 'bg-emerald-400';
  if (tone === 'amber') return 'bg-amber-400';
  if (tone === 'red') return 'bg-red-500';
  if (tone === 'sky') return 'bg-sky-400';
  const pct = max > 0 ? (value / max) * 100 : 0;
  if (pct >= 70) return 'bg-emerald-400';
  if (pct >= 40) return 'bg-amber-400';
  return 'bg-red-500';
}

export function Meter({
  label,
  value,
  max = 100,
  tone = 'auto',
  showValue = true,
  suffix = '',
  size = 'sm',
  className = '',
}: MeterProps) {
  const clamped = Math.max(0, Math.min(max, value));
  const pct = max > 0 ? (clamped / max) * 100 : 0;
  const barHeight = size === 'xs' ? 'h-1.5' : size === 'sm' ? 'h-2' : 'h-2.5';
  const fillClass = resolveTone(clamped, max, tone);

  return (
    <div className={`w-full ${className}`}>
      {(label !== undefined || showValue) && (
        <div className="flex items-center justify-between gap-2 text-xs mb-1">
          {label !== undefined && <span className="text-slate-400 truncate">{label}</span>}
          {showValue && (
            <span className="font-mono-tabular font-semibold text-slate-200 shrink-0">
              {Math.round(clamped)}
              {suffix}
            </span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={max}
        className={`w-full ${barHeight} rounded-full bg-white/10 overflow-hidden`}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${fillClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
