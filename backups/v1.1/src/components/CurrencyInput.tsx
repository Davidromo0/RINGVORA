import React, { useEffect, useState } from 'react';

interface CurrencyInputProps {
  value: number;
  onChange: (nextValue: number) => void;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  ariaLabel?: string;
  id?: string;
  className?: string;
  disabled?: boolean;
  showStepButtons?: boolean;
}

export const CurrencyInput: React.FC<CurrencyInputProps> = ({
  value,
  onChange,
  min = 0,
  max,
  step = 500,
  placeholder = '0',
  ariaLabel,
  id,
  className = '',
  disabled = false,
  showStepButtons = false,
}) => {
  const [draft, setDraft] = useState<string>(() => String(value));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      setDraft(String(value));
    }
  }, [value, isFocused]);

  const clampVal = (num: number): number => {
    let clamped = Math.max(min, num);
    if (max !== undefined) {
      clamped = Math.min(max, clamped);
    }
    return Math.round(clamped);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/[^\d]/g, '');
    setDraft(cleaned);
    if (cleaned !== '') {
      const parsed = Number(cleaned);
      if (Number.isFinite(parsed)) {
        const capped = max !== undefined ? Math.min(max, parsed) : parsed;
        onChange(capped);
      }
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    const parsed = draft === '' ? min : Number(draft);
    const next = clampVal(Number.isFinite(parsed) ? parsed : min);
    setDraft(String(next));
    if (next !== value) {
      onChange(next);
    }
  };

  const handleStep = (delta: number) => {
    const base = draft === '' ? value : Number(draft);
    const next = clampVal((Number.isFinite(base) ? base : value) + delta);
    setDraft(String(next));
    onChange(next);
  };

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <div className="relative flex-1 min-w-0">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-mono-tabular text-xs"
        >
          $
        </span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          aria-label={ariaLabel}
          disabled={disabled}
          value={draft}
          placeholder={placeholder}
          onFocus={() => {
            setIsFocused(true);
            setDraft(String(value));
          }}
          onChange={handleChange}
          onBlur={handleBlur}
          className="w-full pl-6 pr-2.5 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-white font-mono-tabular text-xs focus:outline-none focus:border-[#E5A93C] disabled:opacity-50"
        />
      </div>
      {showStepButtons && (
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={disabled || value <= min}
            onClick={() => handleStep(-step)}
            aria-label="Reducir monto"
            className="px-2 py-2 rounded-lg bg-[#0B0E14] border border-white/15 hover:border-white/30 text-slate-300 hover:text-white font-mono-tabular text-xs disabled:opacity-40 cursor-pointer"
          >
            -
          </button>
          <button
            type="button"
            disabled={disabled || (max !== undefined && value >= max)}
            onClick={() => handleStep(step)}
            aria-label="Aumentar monto"
            className="px-2 py-2 rounded-lg bg-[#0B0E14] border border-white/15 hover:border-white/30 text-slate-300 hover:text-white font-mono-tabular text-xs disabled:opacity-40 cursor-pointer"
          >
            +
          </button>
        </div>
      )}
    </div>
  );
};
