import React, { useState } from 'react';
import {
  Award,
  Compass,
  Crown,
  Flame,
  Globe,
  PlaneTakeoff,
  Shield,
  Sparkles,
  Star,
  Swords,
  Target,
  Trophy,
  Tv,
  Users,
} from '../ui/icons';
import {
  type EventBrandKey,
  type EventIconName,
  getCountryTourAccent,
  getEventBrand,
} from '../../data/eventBranding';
import type { CountryCode } from '../../types/game';
import { assetUrl } from '../../utils/assets';

export type EventLogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'hero';

export interface EventLogoProps {
  brandKey: EventBrandKey;
  size?: EventLogoSize;
  countryCode?: CountryCode;
  animated?: boolean;
  showAura?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<
  EventLogoSize,
  { box: string; icon: string; imgPad: string; radius: string; badge: string }
> = {
  xs: { box: 'w-8 h-8', icon: 'w-4 h-4', imgPad: 'p-0.5', radius: 'rounded-lg', badge: 'px-1 text-xs' },
  sm: { box: 'w-11 h-11', icon: 'w-5 h-5', imgPad: 'p-0.5', radius: 'rounded-xl', badge: 'px-1 text-xs' },
  md: { box: 'w-14 h-14', icon: 'w-7 h-7', imgPad: 'p-0.5', radius: 'rounded-xl', badge: 'px-1.5 text-xs' },
  lg: { box: 'w-20 h-20', icon: 'w-9 h-9', imgPad: 'p-1', radius: 'rounded-2xl', badge: 'px-1.5 text-xs' },
  xl: { box: 'w-24 h-24 sm:w-28 sm:h-28', icon: 'w-12 h-12', imgPad: 'p-1', radius: 'rounded-2xl', badge: 'px-2 text-xs' },
  hero: { box: 'w-44 h-44 sm:w-56 sm:h-56', icon: 'w-20 h-20', imgPad: 'p-1.5', radius: 'rounded-3xl', badge: 'px-2.5 py-0.5 text-xs' },
};

function renderEventIcon(iconName: EventIconName, className: string) {
  switch (iconName) {
    case 'crown':
      return <Crown className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'plane':
      return <PlaneTakeoff className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'target':
      return <Target className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'swords':
      return <Swords className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    default:
      return <Tv className={className} />;
  }
}

export const EventLogo: React.FC<EventLogoProps> = ({
  brandKey,
  size = 'md',
  countryCode,
  animated = false,
  showAura = false,
  className = '',
}) => {
  const brand = getEventBrand(brandKey);
  const [imgFailed, setImgFailed] = useState(false);
  const sz = SIZE_CLASSES[size];
  const tourAccent = getCountryTourAccent(countryCode);
  const accentHex = tourAccent?.accentHex ?? brand.primaryHex;
  const secondaryHex = tourAccent?.secondaryHex ?? brand.secondaryHex;

  const hasImage = Boolean(brand.logoImagePath) && !imgFailed;
  const isSeamlessHero = size === 'hero' && hasImage;

  const shapeRotate =
    brand.emblemShape === 'diamond'
      ? 'rotate-45'
      : brand.emblemShape === 'octagon'
      ? 'rotate-[22.5deg]'
      : '';

  const outerShapeClass = brand.emblemShape === 'circle' ? 'rounded-full' : sz.radius;

  return (
    <div
      data-event-brand={brand.key}
      className={`relative shrink-0 select-none ${sz.box} ${className}`}
    >
      {showAura && (
        <div
          aria-hidden="true"
          className={`evt-crest-aura pointer-events-none absolute -inset-2 rounded-full blur-md`}
          style={{
            background: `radial-gradient(circle, ${brand.glowRgba} 0%, transparent 72%)`,
          }}
        />
      )}

      <div
        className={`relative w-full h-full overflow-hidden flex items-center justify-center ${
          isSeamlessHero
            ? ''
            : `border bg-[#06080D] ${outerShapeClass} shadow-md`
        } ${animated ? brand.animationClass : ''}`}
        style={
          isSeamlessHero
            ? undefined
            : {
                borderColor: `${accentHex}88`,
                boxShadow: `0 0 18px -6px ${brand.glowRgba}, inset 0 1px 0 rgba(255,255,255,0.12)`,
              }
        }
      >
        {hasImage ? (
          <>
            {!isSeamlessHero && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `radial-gradient(circle at 50% 42%, ${brand.glowRgba} 0%, #05070B 72%)`,
                }}
              />
            )}
            <img
              src={assetUrl(brand.logoImagePath!)}
              alt={`Logo oficial de ${brand.name}`}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className={`relative w-full h-full object-contain mix-blend-lighten ${
                isSeamlessHero ? 'p-0' : sz.imgPad
              }`}
              style={
                isSeamlessHero
                  ? {
                      filter: `drop-shadow(0 0 28px ${brand.glowRgba})`,
                      WebkitMaskImage:
                        'radial-gradient(circle at 50% 50%, #000 58%, rgba(0,0,0,0.85) 74%, transparent 98%)',
                      maskImage:
                        'radial-gradient(circle at 50% 50%, #000 58%, rgba(0,0,0,0.85) 74%, transparent 98%)',
                    }
                  : undefined
              }
            />
          </>
        ) : (
          <div
            className="relative w-full h-full flex items-center justify-center overflow-hidden"
            style={{
              background: `radial-gradient(circle at 30% 24%, ${accentHex}44 0%, #0E131D 58%, #07090F 100%)`,
            }}
          >
            {/* Outer brushed metallic ring */}
            <div
              aria-hidden="true"
              className={`absolute inset-[10%] border ${
                brand.emblemShape === 'circle' ? 'rounded-full' : 'rounded-lg'
              } ${shapeRotate}`}
              style={{
                borderColor: `${accentHex}99`,
                background: `linear-gradient(135deg, ${accentHex}22 0%, transparent 52%, ${secondaryHex}22 100%)`,
              }}
            />
            {/* Inner bevel plate */}
            <div
              aria-hidden="true"
              className={`absolute inset-[18%] border ${
                brand.emblemShape === 'circle' ? 'rounded-full' : 'rounded-md'
              }`}
              style={{
                borderColor: `${secondaryHex}44`,
                background: 'rgba(8,10,15,0.58)',
              }}
            />
            {/* Subtle diagonal sheen line */}
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(125deg, rgba(255,255,255,0.16) 0%, transparent 38%, transparent 65%, rgba(255,255,255,0.08) 100%)',
              }}
            />
            <span
              className="relative drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] flex items-center justify-center"
              style={{ color: accentHex }}
              aria-label={`Emblema de ${brand.name}`}
            >
              {renderEventIcon(brand.iconName, sz.icon)}
            </span>
          </div>
        )}
      </div>

      {tourAccent && (size === 'md' || size === 'lg' || size === 'xl' || size === 'hero') && (
        <span
          className={`absolute -bottom-1 -right-1 rounded-md bg-[#0B0E14] border font-mono-tabular font-bold leading-tight text-white shadow ${sz.badge}`}
          style={{ borderColor: tourAccent.accentHex }}
        >
          {tourAccent.code}
        </span>
      )}
    </div>
  );
};
