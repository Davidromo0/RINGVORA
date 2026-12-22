import React, { useEffect, useState } from 'react';
import { Award } from './ui/icons';
import { getPortraitStudioVariant } from '../data/portraits';
import { getWrestlerVisuals, resolveVisualFallbackStep } from '../data/renderLibrary';
import { assetUrl } from '../utils/assets';
import {
  Alignment,
  Gender,
  Wrestler,
  WrestlerAvatarSpec,
  WrestlerPersonality,
  WrestlingStyle,
} from '../types/game';
import { WrestlerFigurePlaceholder } from './figure/WrestlerFigurePlaceholder';

interface UniqueAvatarArtProps {
  avatar: WrestlerAvatarSpec;
  accentColor: string;
  name: string;
  age?: number;
  gender?: Gender;
  alignment?: Alignment;
  personality?: WrestlerPersonality;
  style?: WrestlingStyle;
  className?: string;
}

/**
 * Zero-SVG compatibility replacement for legacy UniqueAvatarArt.
 * Displays the temporary neutral PNG silhouette by gender with accent lighting.
 */
export const UniqueAvatarArt: React.FC<UniqueAvatarArtProps> = ({
  accentColor,
  name,
  gender = 'M',
  className = 'w-full h-full',
}) => {
  return (
    <WrestlerFigurePlaceholder
      gender={gender}
      alt={`Silueta de ${name}`}
      accentColor={accentColor}
      className={className}
    />
  );
};

interface WrestlerAvatarProps {
  wrestler: Pick<
    Wrestler,
    'name' | 'portraitUrl' | 'accentColor' | 'titleHeld' | 'avatar'
  > &
    Partial<Pick<Wrestler, 'id' | 'age' | 'alignment' | 'personality' | 'style' | 'gender'>>;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'card';
  forceAvatarOnly?: boolean;
}

export const WrestlerAvatar: React.FC<WrestlerAvatarProps> = React.memo(({
  wrestler,
  size = 'md',
  forceAvatarOnly = false,
}) => {
  const [imgError, setImgError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    setImgError(false);
    setRetryCount(0);
  }, [wrestler.portraitUrl, wrestler.id]);

  const sizeClass =
    size === 'sm'
      ? 'w-12 h-12'
      : size === 'md'
      ? 'w-16 h-16'
      : size === 'lg'
      ? 'w-20 h-24'
      : size === 'xl'
      ? 'w-28 h-32'
      : 'w-full h-48';

  const visuals = getWrestlerVisuals(wrestler, wrestler.gender === 'F' ? 'F' : 'M');
  const resolvedPortraitUrl = !imgError && visuals.portrait ? visuals.portrait : '';
  const showPhoto = !forceAvatarOnly && Boolean(resolvedPortraitUrl);
  const studioVariant = showPhoto
    ? getPortraitStudioVariant({
        id: wrestler.id ?? wrestler.name,
        portraitUrl: resolvedPortraitUrl,
        accentColor: wrestler.accentColor,
      })
    : null;

  return (
    <div
      data-identity-status={visuals.identityStatus}
      className={`relative shrink-0 ${sizeClass} rounded-xl overflow-hidden border bg-[#141923]`}
      style={{ borderColor: `${wrestler.accentColor}88` }}
    >
      {showPhoto && studioVariant ? (
        <>
          <img
            key={`av-${retryCount}`}
            src={assetUrl(resolvedPortraitUrl)}
            alt={wrestler.name}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => {
              const next = resolveVisualFallbackStep({
                visuals,
                failedSource: 'portrait',
                retryCount,
                maxRetries: 1,
              });
              if (next.action === 'retry') setRetryCount((c) => c + 1);
              else setImgError(true);
            }}
            style={{ filter: studioVariant.filterCss }}
            className={`w-full h-full object-cover object-top ${
              studioVariant.mirror ? '-scale-x-100' : ''
            }`}
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 86% 14%, ${wrestler.accentColor}30 0%, transparent 48%), linear-gradient(180deg, transparent 62%, rgba(8,11,16,0.52) 100%)`,
            }}
          />
        </>
      ) : (
        <WrestlerFigurePlaceholder
          gender={wrestler.gender}
          alt={wrestler.name}
          accentColor={wrestler.accentColor}
          className="w-full h-full"
        />
      )}
      {wrestler.titleHeld && !forceAvatarOnly && (
        <div
          title="Campeón Actual"
          className="absolute bottom-1.5 right-1.5 w-5 h-5 rounded-md bg-[#E5A93C] text-[#0B0E14] flex items-center justify-center shadow-md"
        >
          <Award className="w-3.5 h-3.5" />
        </div>
      )}
    </div>
  );
});
