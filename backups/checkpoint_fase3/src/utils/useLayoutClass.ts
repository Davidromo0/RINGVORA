import { useEffect, useState } from 'react';

export type LayoutClass =
  | 'phone-portrait'
  | 'phone-landscape'
  | 'tablet-portrait'
  | 'desktop';

export function computeLayoutClass(width: number, height: number): LayoutClass {
  if (height <= 500) return 'phone-landscape';
  if (width < 768) return 'phone-portrait';
  if (width < 1024) return 'tablet-portrait';
  return 'desktop';
}

export function useLayoutClass(): LayoutClass {
  const [layout, setLayout] = useState<LayoutClass>(() => {
    if (typeof window === 'undefined') return 'desktop';
    return computeLayoutClass(window.innerWidth, window.innerHeight);
  });

  useEffect(() => {
    const update = () => {
      const next = computeLayoutClass(window.innerWidth, window.innerHeight);
      setLayout((prev) => (prev === next ? prev : next));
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
