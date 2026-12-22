import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Search, X } from './icons';
import { MOTION_EASE } from '../../visual/motionPresets';

export interface SearchExpandProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  /** Compact width label when collapsed (sm+ viewports). */
  collapsedLabel?: string;
  /** Expanded desktop width CSS class (default 'sm:w-64'). */
  expandedWidthClass?: string;
  className?: string;
  inputClassName?: string;
}

/**
 * Expanding search control: stays sleek and compact at rest, smoothly opens
 * on focus/click (transform + opacity cues), clears on button or Escape,
 * and collapses back gracefully when empty.
 */
export const SearchExpand: React.FC<SearchExpandProps> = ({
  value,
  onChange,
  placeholder = 'Buscar...',
  ariaLabel,
  expandedWidthClass = 'sm:w-64',
  className = '',
  inputClassName = '',
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [focused, setFocused] = useState(false);
  const prefersReduced = useReducedMotion();
  const reduceAnim =
    Boolean(prefersReduced) ||
    (typeof document !== 'undefined' &&
      document.documentElement.classList.contains('reduce-motion'));

  const expanded = focused || value.trim().length > 0;

  useEffect(() => {
    if (focused && inputRef.current) {
      inputRef.current.focus();
    }
  }, [focused]);

  return (
    <motion.div
      animate={reduceAnim ? undefined : { scale: expanded ? 1.01 : 1 }}
      transition={{ duration: 0.16, ease: MOTION_EASE.settle }}
      className={`relative flex items-center w-full transition-[width] duration-200 ease-out ${
        expanded ? expandedWidthClass : 'sm:w-44'
      } ${className}`}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => inputRef.current?.focus()}
        className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors pointer-events-none ${
          expanded ? 'text-[#E5A93C]' : 'text-slate-400'
        }`}
      >
        <Search className="w-4 h-4" />
      </button>

      <input
        ref={inputRef}
        type="text"
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            if (value) {
              onChange('');
            } else {
              inputRef.current?.blur();
            }
          }
        }}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        className={`w-full min-h-[40px] pl-9 ${
          value ? 'pr-9' : 'pr-3'
        } rounded-xl border text-xs text-white placeholder-slate-500 focus:outline-none transition-colors ${
          expanded
            ? 'bg-[#171E2B] border-[#E5A93C]/70 shadow-[0_0_0_3px_rgba(229,169,60,0.12)]'
            : 'bg-[#141923] border-white/15 hover:border-white/25'
        } ${inputClassName}`}
      />

      {value && (
        <button
          type="button"
          aria-label="Limpiar búsqueda"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white inline-flex items-center justify-center cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </motion.div>
  );
};
