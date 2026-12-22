import React, { useState } from 'react';

export interface TiltCardProps {
  enabled?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Subtle desktop-only 3D tilt wrapper for featured wrestler cards.
 * Disabled on coarse pointers (touch) and reduced-motion / low-quality tiers.
 */
export const TiltCard: React.FC<TiltCardProps> = ({
  enabled = true,
  className = '',
  children,
}) => {
  const [transform, setTransform] = useState<string>('perspective(900px) rotateX(0deg) rotateY(0deg)');

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enabled) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) return;
    if (
      typeof document !== 'undefined' &&
      (document.documentElement.classList.contains('reduce-motion') ||
        document.documentElement.classList.contains('quality-medium') ||
        document.documentElement.classList.contains('quality-low') ||
        document.documentElement.classList.contains('quality-minimal'))
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const py = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    const rotX = (-py * 6).toFixed(2);
    const rotY = (px * 6).toFixed(2);
    setTransform(`perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(0)`);
  };

  const handleLeave = () => {
    setTransform('perspective(900px) rotateX(0deg) rotateY(0deg)');
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={enabled ? { transform, transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)' } : undefined}
      className={className}
    >
      {children}
    </div>
  );
};
