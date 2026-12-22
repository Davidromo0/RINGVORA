import React from 'react';
import { Gender } from '../../types/game';
import { assetUrl } from '../../utils/assets';
import { getPlaceholderSilhouette } from '../../visual/assetManifest';

interface WrestlerFigurePlaceholderProps {
  gender?: Gender;
  alt: string;
  accentColor?: string;
  className?: string;
}

/**
 * Temporary Phase 1 neutral PNG silhouette by gender (zero SVG).
 * Scheduled for removal once Phase 2 AI full-body renders reach 100% coverage.
 */
export const WrestlerFigurePlaceholder: React.FC<WrestlerFigurePlaceholderProps> = ({
  gender = 'M',
  alt,
  accentColor = '#E5A93C',
  className = 'w-full h-full',
}) => {
  const src = getPlaceholderSilhouette(gender);
  return (
    <div
      className={`relative flex items-end justify-center overflow-hidden ${className}`}
      style={{
        background: `radial-gradient(circle at 50% 24%, ${accentColor}26 0%, #141923 56%, #0B0E14 100%)`,
      }}
    >
      {src && (
        <img
          src={assetUrl(src)}
          alt={alt}
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-[92%] w-auto object-contain object-bottom opacity-80 select-none pointer-events-none"
        />
      )}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4"
        style={{
          background: 'linear-gradient(180deg, transparent 0%, rgba(11,14,20,0.8) 100%)',
        }}
      />
    </div>
  );
};
