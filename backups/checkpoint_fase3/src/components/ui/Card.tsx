import type { ReactNode } from 'react';

export interface CardProps {
  children: ReactNode;
  className?: string;
  accent?: 'none' | 'gold' | 'red' | 'emerald' | 'sky';
  elevated?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const ACCENT_TOP: Record<NonNullable<CardProps['accent']>, string> = {
  none: '',
  gold: 'border-t-2 border-t-[#E5A93C]',
  red: 'border-t-2 border-t-[#DC2626]',
  emerald: 'border-t-2 border-t-emerald-500',
  sky: 'border-t-2 border-t-sky-400',
};

const PADDING: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-3.5',
  md: 'p-4 sm:p-5',
  lg: 'p-5 sm:p-6',
};

export function Card({
  children,
  className = '',
  accent = 'none',
  elevated = false,
  padding = 'md',
}: CardProps) {
  return (
    <section
      className={`min-w-0 rounded-xl border border-white/10 ${
        elevated ? 'bg-[#1B2230]' : 'bg-[#141923]'
      } ${ACCENT_TOP[accent]} ${PADDING[padding]} ${className}`}
    >
      {children}
    </section>
  );
}

export interface CardHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function CardHeader({ title, subtitle, icon, action, className = '' }: CardHeaderProps) {
  return (
    <div className={`flex items-start justify-between gap-3 ${className}`}>
      <div className="flex items-start gap-2.5 min-w-0">
        {icon && <div className="shrink-0 mt-0.5 text-[#E5A93C]">{icon}</div>}
        <div className="min-w-0">
          <h3 className="font-display font-bold text-lg sm:text-xl tracking-tight text-white leading-tight truncate">
            {title}
          </h3>
          {subtitle && <p className="text-xs text-slate-400 mt-0.5 leading-snug">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardBody({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mt-4 ${className}`}>{children}</div>;
}
