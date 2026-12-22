import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'gold' | 'emerald' | 'amber' | 'red' | 'sky';

export interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  icon?: ReactNode;
  className?: string;
}

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-white/[0.06] text-slate-200 border-white/10',
  gold: 'bg-[#E5A93C]/12 text-[#F5C663] border-[#E5A93C]/35',
  emerald: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30',
  amber: 'bg-amber-500/12 text-amber-300 border-amber-500/35',
  red: 'bg-red-500/12 text-red-300 border-red-500/35',
  sky: 'bg-sky-500/12 text-sky-300 border-sky-500/30',
};

export function Badge({ children, tone = 'neutral', icon, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-xs font-semibold leading-tight whitespace-nowrap ${TONES[tone]} ${className}`}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
