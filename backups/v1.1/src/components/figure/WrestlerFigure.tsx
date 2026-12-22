import React, { useEffect, useState } from 'react';
import { Gender, Wrestler } from '../../types/game';
import { assetUrl } from '../../utils/assets';
import { getFullBodyRender } from '../../visual/assetManifest';
import { getPortraitStudioVariant } from '../../data/portraits';
import { WrestlerFigurePlaceholder } from './WrestlerFigurePlaceholder';

export type WrestlerFigureMode = 'full' | 'card' | 'bust';

interface WrestlerFigureProps {
  wrestler: Pick<Wrestler, 'name' | 'accentColor' | 'portraitUrl'> &
    Partial<Pick<Wrestler, 'id' | 'gender' | 'titleHeld'>>;
  mode?: WrestlerFigureMode;
  className?: string;
  alt?: string;
  showGroundGlow?: boolean;
  priority?: boolean;
}

/**
 * Unified zero-SVG wrestler renderer for Phase 2+.
 * Precedence:
 *  1) Real 2:3 transparent AI full-body render (full or thumb by mode)
 *  2) Existing photorealistic bust WebP portrait (with studio lighting)
 *  3) Neutral PNG gender silhouette fallback (zero SVG)
 */
export const WrestlerFigure: React.FC<WrestlerFigureProps> = React.memo(({
  wrestler,
  mode = 'full',
  className = 'w-full h-full',
  alt,
  showGroundGlow = true,
  priority = false,
}) => {
  const [fullFailed, setFullFailed] = useState(false);
  const [bustFailed, setBustFailed] = useState(false);

  useEffect(() => {
    setFullFailed(false);
    setBustFailed(false);
  }, [wrestler.id, wrestler.portraitUrl]);

  const sizeKey = mode === 'full' ? 'full' : 'thumb';
  const fullRenderPath = !fullFailed ? getFullBodyRender(wrestler.id, sizeKey) : null;
  const bustPath = !bustFailed && wrestler.portraitUrl ? wrestler.portraitUrl : null;
  const label = alt || wrestler.name;
  const gender: Gender = wrestler.gender === 'F' ? 'F' : 'M';

  if (fullRenderPath) {
    return (
      <div
        data-render-source="ai-full-body"
        className={`relative flex items-end justify-center overflow-hidden select-none ${className}`}
      >
        {showGroundGlow && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3"
            style={{
              background: `radial-gradient(ellipse 65% 42% at 50% 96%, ${wrestler.accentColor}45 0%, rgba(11,14,20,0.0) 75%)`,
            }}
          />
        )}
        <img
          src={assetUrl(fullRenderPath)}
          alt={label}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFullFailed(true)}
          style={{
            filter: `drop-shadow(0 10px 22px rgba(0,0,0,0.58)) drop-shadow(0 0 12px ${wrestler.accentColor}26)`,
          }}
          className="relative z-10 h-full w-auto max-w-full object-contain object-bottom pointer-events-none"
        />
      </div>
    );
  }

  if (bustPath) {
    const studio = getPortraitStudioVariant({
      id: wrestler.id ?? wrestler.name,
      portraitUrl: bustPath,
      accentColor: wrestler.accentColor,
    });
    return (
      <div
        data-render-source="legacy-bust"
        className={`relative overflow-hidden select-none bg-[#141923] ${className}`}
      >
        <img
          src={assetUrl(bustPath)}
          alt={label}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setBustFailed(true)}
          style={{ filter: studio.filterCss }}
          className={`w-full h-full object-cover object-top ${studio.mirror ? '-scale-x-100' : ''}`}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at 86% 14%, ${wrestler.accentColor}30 0%, transparent 48%), linear-gradient(180deg, transparent 62%, rgba(8,11,16,0.56) 100%)`,
          }}
        />
      </div>
    );
  }

  return (
    <div data-render-source="silhouette-fallback" className={`w-full h-full ${className}`}>
      <WrestlerFigurePlaceholder
        gender={gender}
        alt={label}
        accentColor={wrestler.accentColor}
        className="w-full h-full"
      />
    </div>
  );
});
