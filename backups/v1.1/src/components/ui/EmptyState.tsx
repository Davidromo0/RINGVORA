import type { ReactNode } from 'react';

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  compact?: boolean;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  compact = false,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`rounded-xl border border-dashed border-white/15 bg-[#0B0E14]/70 text-center flex flex-col items-center justify-center ${
        compact ? 'p-5' : 'p-8 sm:p-10'
      } ${className}`}
    >
      <div className="w-11 h-11 rounded-xl bg-[#1B2230] border border-white/10 flex items-center justify-center text-[#E5A93C] mb-3">
        {icon}
      </div>
      <h4 className="font-display font-bold text-lg text-white">{title}</h4>
      <p className="text-xs text-slate-400 max-w-md mt-1 leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
