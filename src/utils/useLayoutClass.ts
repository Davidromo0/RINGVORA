import { useEffect, useState } from 'react';

export type LayoutClass =
  | 'phone-portrait'
  | 'phone-landscape'
  | 'tablet-portrait'
  | 'desktop';

export interface LayoutClassOptions {
  keyboardOpen?: boolean;
  prevLayout?: LayoutClass;
}

export function computeLayoutClass(
  width: number,
  height: number,
  options?: LayoutClassOptions
): LayoutClass {
  // On Android portrait phones, opening the soft keyboard shrinks window.innerHeight
  // below 500px (e.g. 390x450 or 390x300). Never flip portrait into landscape mode.
  if (options?.keyboardOpen && options.prevLayout === 'phone-portrait' && width < 768) {
    return 'phone-portrait';
  }
  if (width > height && width >= 520 && height <= 500) return 'phone-landscape';
  if (width < 768) return 'phone-portrait';
  if (width < 1024) return 'tablet-portrait';
  return 'desktop';
}

function isEditableFocused(): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.activeElement;
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

export function useLayoutClass(): LayoutClass {
  const [layout, setLayout] = useState<LayoutClass>(() => {
    if (typeof window === 'undefined') return 'desktop';
    return computeLayoutClass(window.innerWidth, window.innerHeight);
  });

  useEffect(() => {
    const update = () => {
      setLayout((prev) => {
        const next = computeLayoutClass(window.innerWidth, window.innerHeight, {
          keyboardOpen: isEditableFocused(),
          prevLayout: prev,
        });
        return prev === next ? prev : next;
      });
    };
    update();
    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('orientationchange', update, { passive: true });
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return layout;
}
