import React, { useEffect, useState } from 'react';
import { Gender, Wrestler } from '../../types/game';
import { assetUrl } from '../../utils/assets';
import {
  getWrestlerVisuals,
  resolveVisualFallbackStep,
} from '../../data/renderLibrary';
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
 * Unified zero-SVG wrestler renderer driven by src/data/renderLibrary.ts.
 * Strict identity precedence:
 *  1) Approved AI full-body render (identityStatus === 'approved' ONLY)
 *  2) Same-identity photorealistic bust WebP portrait
 *  3) Neutral PNG gender silhouette fallback (zero SVG)
 * Never substitutes another character's image. Includes retry + controlled error state.
 */
export const WrestlerFigure: React.FC<WrestlerFigureProps> = React.memo(({
  wrestler,
  mode = 'full',
  className = 'w-full h-full',
  alt,
  showGroundGlow = true,
  priority = false,
}) => {
  const [activeStage, setActiveStage] = useState<'full' | 'portrait' | 'silhouette' | 'error'>('full');
  const [retryCount, setRetryCount] = useState(0);

  const visuals = getWrestlerVisuals(wrestler, wrestler.gender === 'F' ? 'F' : 'M');
  const sizeKey = mode === 'full' ? 'full' : 'thumb';
  const preferredFullUrl = sizeKey === 'full' ? visuals.fullBody : visuals.thumb || visuals.fullBody;

  useEffect(() => {
    setRetryCount(0);
    if (preferredFullUrl) setActiveStage('full');
    else if (visuals.portrait) setActiveStage('portrait');
    else setActiveStage('silhouette');
  }, [wrestler.id, wrestler.portraitUrl, preferredFullUrl, visuals.portrait]);

  const label = alt || wrestler.name;
  const gender: Gender = wrestler.gender === 'F' ? 'F' : 'M';

  const handleImageError = (failedSource: 'full' | 'thumb' | 'portrait' | 'silhouette') => {
    const next = resolveVisualFallbackStep({
      visuals,
      failedSource,
      retryCount,
      maxRetries: 1,
    });
    if (next.action === 'retry') {
      setRetryCount((c) => c + 1);
      return;
    }
    setRetryCount(0);
    if (next.action === 'fallback-portrait') setActiveStage('portrait');
    else if (next.action === 'fallback-silhouette') setActiveStage('silhouette');
    else setActiveStage('error');
  };

  if (activeStage === 'full' && preferredFullUrl) {
    return (
      <div
        data-render-source="ai-full-body"
        data-identity-status={visuals.identityStatus}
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
          key={`full-${retryCount}`}
          src={assetUrl(preferredFullUrl)}
          alt={label}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => handleImageError(sizeKey)}
          style={{
            filter: `drop-shadow(0 10px 22px rgba(0,0,0,0.58)) drop-shadow(0 0 12px ${wrestler.accentColor}26)`,
          }}
          className="relative z-10 h-full w-auto max-w-full object-contain object-bottom pointer-events-none"
        />
      </div>
    );
  }

  if (activeStage === 'portrait' && visuals.portrait) {
    const studio = getPortraitStudioVariant({
      id: wrestler.id ?? wrestler.name,
      portraitUrl: visuals.portrait,
      accentColor: wrestler.accentColor,
    });
    return (
      <div
        data-render-source="legacy-bust"
        data-identity-status={visuals.identityStatus}
        className={`relative overflow-hidden select-none bg-[#141923] ${className}`}
      >
        <img
          key={`portrait-${retryCount}`}
          src={assetUrl(visuals.portrait)}
          alt={label}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => handleImageError('portrait')}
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

  if (activeStage === 'error') {
    return (
      <div
        data-render-source="error-fallback"
        data-identity-status={visuals.identityStatus}
        role="img"
        aria-label={label}
        className={`flex items-center justify-center bg-[#141923] text-slate-400 text-xs font-bold uppercase tracking-wider p-2 text-center select-none ${className}`}
      >
        <span>{wrestler.name.slice(0, 2)}</span>
      </div>
    );
  }

  return (
    <div
      data-render-source="silhouette-fallback"
      data-identity-status={visuals.identityStatus}
      className={`w-full h-full ${className}`}
    >
      <WrestlerFigurePlaceholder
        gender={gender}
        alt={label}
        accentColor={wrestler.accentColor}
        className="w-full h-full"
      />
    </div>
  );
});
