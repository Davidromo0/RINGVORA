import React, { useEffect, useState } from 'react';
import { Gender, WrestlerAvatarSpec } from '../types/game';
import { UniqueAvatarArt } from './WrestlerAvatar';
import { assetUrl } from '../utils/assets';

interface GmPortraitProps {
  portraitUrl?: string;
  avatar: WrestlerAvatarSpec;
  accentColor: string;
  name: string;
  age?: number;
  gender?: Gender;
  forceSvg?: boolean;
  className?: string;
}

export const GmPortrait: React.FC<GmPortraitProps> = ({
  portraitUrl,
  avatar,
  accentColor,
  name,
  age = 40,
  gender = 'M',
  forceSvg = false,
  className = 'w-full h-full',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [portraitUrl]);

  if (portraitUrl && !forceSvg && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#0B0E14] ${className}`}>
        <img
          src={assetUrl(portraitUrl)}
          alt={`Retrato ejecutivo de ${name}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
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
  }

  return (
    <UniqueAvatarArt
      avatar={avatar}
      accentColor={accentColor}
      name={name}
      age={age}
      gender={gender}
      className={className}
    />
  );
};
