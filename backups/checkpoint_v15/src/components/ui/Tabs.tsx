import type { ReactNode } from 'react';
import { ToggleSquash } from './ToggleSquash';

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

export function Tabs<T extends string = string>({
  items,
  value,
  onChange,
  variant = 'segmented',
  className = '',
}: TabsProps<T>) {
  return (
    <ToggleSquash
      items={items.map((item) => ({
        id: item.id,
        label: (
          <>
            {item.icon && <span className="shrink-0">{item.icon}</span>}
            <span>{item.label}</span>
          </>
        ),
        badge: item.badge,
        badgeTone: item.badgeTone,
      }))}
      value={value}
      onChange={onChange}
      variant={variant}
      tone="gold"
      className={className}
    />
  );
}
