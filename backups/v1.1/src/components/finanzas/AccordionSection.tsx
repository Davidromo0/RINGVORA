import React from 'react';
import { ChevronDown, ChevronRight } from '../ui/icons';
import { soundEngine } from '../../utils/audio';
import { Card } from '../ui';

interface AccordionSectionProps {
  id: string;
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  badge?: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

export const AccordionSection: React.FC<AccordionSectionProps> = ({
  title,
  subtitle,
  icon,
  badge,
  isOpen,
  onToggle,
  children,
}) => {
  return (
    <Card>
      <button
        type="button"
        onClick={() => {
          soundEngine.playClick();
          onToggle();
        }}
        aria-expanded={isOpen}
        className="w-full min-h-[60px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="shrink-0 text-[#E5A93C]">{icon}</span>
          <div className="min-w-0">
            <div className="font-display text-lg sm:text-xl font-bold text-white leading-tight truncate">
              {title}
            </div>
            {subtitle && (
              <div className="text-xs text-slate-400 truncate mt-0.5">{subtitle}</div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {badge}
          <span className="w-8 h-8 rounded-lg bg-[#0B0E14] border border-white/10 inline-flex items-center justify-center text-slate-300">
            {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </span>
        </div>
      </button>
      {isOpen && (
        <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-white/10 space-y-4">
          {children}
        </div>
      )}
    </Card>
  );
};
