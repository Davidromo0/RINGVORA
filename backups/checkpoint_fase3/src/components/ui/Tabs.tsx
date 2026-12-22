import type { ReactNode } from 'react';

export interface TabOption<T extends string = string> {
  id: T;
  label: string;
  icon?: ReactNode;
  badge?: string | number;
  badgeTone?: 'neutral' | 'gold' | 'red' | 'amber' | 'emerald';
}

export interface TabsProps<T extends string = string> {
  items: TabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: 'underline' | 'segmented';
  className?: string;
}

const BADGE_CLASS: Record<NonNullable<TabOption['badgeTone']>, string> = {
  neutral: 'bg-white/10 text-slate-200',
  gold: 'bg-[#E5A93C]/20 text-[#F5C663]',
  red: 'bg-red-500/25 text-red-200',
  amber: 'bg-amber-500/25 text-amber-200',
  emerald: 'bg-emerald-500/25 text-emerald-200',
};

export function Tabs<T extends string = string>({
  items,
  value,
  onChange,
  variant = 'segmented',
  className = '',
}: TabsProps<T>) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (items.length <= 1) return;
    const currentIndex = items.findIndex((i) => i.id === value);
    let nextIndex = -1;
    if (e.key === 'ArrowRight') nextIndex = (currentIndex + 1) % items.length;
    else if (e.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + items.length) % items.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = items.length - 1;
    if (nextIndex >= 0) {
      e.preventDefault();
      onChange(items[nextIndex].id);
      const tabButtons = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]');
      tabButtons[nextIndex]?.focus();
    }
  };

  if (variant === 'underline') {
    return (
      <div
        role="tablist"
        onKeyDown={handleKeyDown}
        className={`flex items-center gap-1 sm:gap-2 border-b border-white/10 overflow-x-auto ${className}`}
      >
        {items.map((item) => {
          const active = item.id === value;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(item.id)}
              className={`min-h-[44px] px-3 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                active
                  ? 'text-[#E5A93C] border-[#E5A93C]'
                  : 'text-slate-400 border-transparent hover:text-white'
              }`}
            >
              {item.icon && <span className="shrink-0">{item.icon}</span>}
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge !== 0 && item.badge !== '' && (
                <span
                  className={`px-1.5 py-0.5 rounded text-xs font-mono-tabular font-bold ${
                    BADGE_CLASS[item.badgeTone ?? 'neutral']
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      onKeyDown={handleKeyDown}
      className={`inline-flex max-w-full items-center gap-1 p-1 rounded-xl bg-[#0B0E14] border border-white/10 overflow-x-auto ${className}`}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.id)}
            className={`min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              active
                ? 'bg-[#1B2230] text-white border border-[#E5A93C]/40'
                : 'text-slate-400 border border-transparent hover:text-slate-200'
            }`}
          >
            {item.icon && <span className="shrink-0">{item.icon}</span>}
            <span>{item.label}</span>
            {item.badge !== undefined && item.badge !== 0 && item.badge !== '' && (
              <span
                className={`px-1.5 py-0.5 rounded text-xs font-mono-tabular font-bold ${
                  BADGE_CLASS[item.badgeTone ?? 'neutral']
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
