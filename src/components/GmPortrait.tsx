import React, { useEffect, useState } from 'react';
import { CountryCode, Gender, WrestlerAvatarSpec } from '../types/game';
import { resolveGmPortraitUrl, resolveGmRenderUrl } from '../data/gms';
import { assetUrl } from '../utils/assets';

interface GmPortraitProps {
  portraitUrl?: string;
  avatar: WrestlerAvatarSpec;
  accentColor: string;
  name: string;
  age?: number;
  gender?: Gender;
  nationality?: CountryCode;
  className?: string;
}

/**
 * Exclusive General Manager portrait component (100% Zero-SVG, never renders wrestler silhouettes).
 * Falls back cleanly to a matching entry in GM_PORTRAIT_LIBRARY if portraitUrl is missing or fails.
 */
export const GmPortrait: React.FC<GmPortraitProps> = ({
  portraitUrl,
  avatar,
  accentColor,
  name,
  gender = 'M',
  nationality = 'US',
  className = 'w-full h-full',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const fallbackUrl = resolveGmPortraitUrl({
    id: name,
    gender,
    nationality,
    avatar,
  });

  const resolvedSrc = !imgFailed && portraitUrl ? portraitUrl : fallbackUrl;

  useEffect(() => {
    setImgFailed(false);
  }, [portraitUrl]);

  return (
    <div
      className={`relative overflow-hidden bg-[#0B0E14] ${className}`}
      style={{
        background: `radial-gradient(circle at 50% 24%, ${accentColor}22 0%, #141923 60%, #0B0E14 100%)`,
      }}
    >
      <img
        src={assetUrl(resolvedSrc)}
        alt={`Retrato ejecutivo de ${name}`}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => {
          if (!imgFailed) setImgFailed(true);
        }}
        className="w-full h-full object-cover object-top select-none"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `linear-gradient(180deg, transparent 58%, rgba(11,14,20,0.45) 100%)`,
        }}
      />
    </div>
  );
};

interface GmFullBodyRenderProps {
  renderUrl?: string;
  portraitUrl?: string;
  avatar: WrestlerAvatarSpec;
  accentColor: string;
  name: string;
  gender?: Gender;
  nationality?: CountryCode;
  size?: 'full' | 'thumb';
  backdrop?: 'studio' | 'gold' | 'midnight' | 'crimson';
  className?: string;
}

const BACKDROP_STYLES: Record<NonNullable<GmFullBodyRenderProps['backdrop']>, (accent: string) => string> = {
  studio: (accent) =>
    `radial-gradient(circle at 50% 26%, ${accent}30 0%, #171E2C 52%, #090C12 100%)`,
  gold: () =>
    'radial-gradient(circle at 50% 24%, rgba(229,169,60,0.34) 0%, #1C1A16 54%, #0B0B0D 100%)',
  midnight: () =>
    'radial-gradient(circle at 50% 24%, rgba(56,189,248,0.28) 0%, #0F172A 54%, #070A12 100%)',
  crimson: () =>
    'radial-gradient(circle at 50% 24%, rgba(220,38,38,0.3) 0%, #1F1316 54%, #0B080A 100%)',
};

/**
 * Full-body transparent executive render for General Managers (100% Zero-SVG).
 */
export const GmFullBodyRender: React.FC<GmFullBodyRenderProps> = ({
  renderUrl,
  portraitUrl,
  avatar,
  accentColor,
  name,
  gender = 'M',
  nationality = 'US',
  size = 'full',
  backdrop = 'studio',
  className = 'w-full h-full',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const fallbackRender = resolveGmRenderUrl(
    {
      id: name,
      gender,
      nationality,
      portraitUrl,
      avatar,
    },
    size
  );

  const resolvedSrc = !imgFailed && renderUrl ? renderUrl : fallbackRender;

  useEffect(() => {
    setImgFailed(false);
  }, [renderUrl]);

  return (
    <div
      className={`relative flex items-end justify-center overflow-hidden ${className}`}
      style={{
        background: (BACKDROP_STYLES[backdrop] ?? BACKDROP_STYLES.studio)(accentColor),
      }}
    >
      {/* Subtle executive floor glow */}
      <div
        className="pointer-events-none absolute bottom-0 inset-x-0 h-1/4"
        style={{
          background: `radial-gradient(ellipse at 50% 100%, ${accentColor}35 0%, rgba(11,14,20,0.88) 72%)`,
        }}
      />
      <img
        src={assetUrl(resolvedSrc)}
        alt={`Render completo de ${name}`}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => {
          if (!imgFailed) setImgFailed(true);
        }}
        className="relative z-10 h-[96%] w-auto max-w-[94%] object-contain object-bottom select-none pointer-events-none drop-shadow-[0_12px_24px_rgba(0,0,0,0.65)]"
      />
    </div>
  );
};
