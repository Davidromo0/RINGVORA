import React, { useMemo, useState } from 'react';
import { BrandFocus } from '../types/game';
import { assetUrl } from '../utils/assets';
import { getCompanyLogoAsset } from '../visual/assetManifest';

interface CompanyLogoProps {
  companyId?: string;
  shortCode: string;
  accentColor: string;
  name?: string;
  focus?: BrandFocus;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP: Record<NonNullable<CompanyLogoProps['size']>, string> = {
  sm: 'w-9 h-9',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
  xl: 'w-24 h-24',
};

function darkenHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#0F172A';
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) - amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) - amount));
  const b = Math.max(0, Math.min(255, (num & 0xff) - amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function lightenHex(hex: string, amount: number): string {
  return darkenHex(hex, -amount);
}

const customLogoCache = new Map<string, string>();

/**
 * Rasterizes a custom player-created company emblem onto an offscreen 256x256
 * Canvas 2D and caches the PNG data URL by parameters (zero SVG).
 */
function renderCustomLogoRaster(shortCode: string, accentColor: string, focus: BrandFocus): string {
  const code = (shortCode || 'GM').slice(0, 3).toUpperCase();
  const key = `${code}|${accentColor}|${focus}`;
  const cached = customLogoCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const darkTone = darkenHex(accentColor, 95);
  const midTone = darkenHex(accentColor, 42);
  const lightTone = lightenHex(accentColor, 55);

  const bgGrad = ctx.createLinearGradient(0, 0, 256, 256);
  bgGrad.addColorStop(0, midTone);
  bgGrad.addColorStop(0.55, '#121824');
  bgGrad.addColorStop(1, darkTone);

  const metalGrad = ctx.createLinearGradient(0, 0, 256, 256);
  metalGrad.addColorStop(0, lightTone);
  metalGrad.addColorStop(0.5, accentColor);
  metalGrad.addColorStop(1, midTone);

  // Shield path
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(128, 20);
  ctx.lineTo(222, 62);
  ctx.lineTo(212, 160);
  ctx.quadraticCurveTo(206, 200, 128, 240);
  ctx.quadraticCurveTo(50, 200, 44, 160);
  ctx.lineTo(34, 62);
  ctx.closePath();
  ctx.fillStyle = bgGrad;
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = metalGrad;
  ctx.stroke();

  // Inner highlight border
  ctx.beginPath();
  ctx.moveTo(128, 36);
  ctx.lineTo(204, 70);
  ctx.lineTo(196, 156);
  ctx.quadraticCurveTo(190, 188, 128, 222);
  ctx.quadraticCurveTo(66, 188, 60, 156);
  ctx.lineTo(52, 70);
  ctx.closePath();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.stroke();

  // Center motif by brand focus
  ctx.save();
  if (focus === 'caos') {
    ctx.beginPath();
    ctx.moveTo(142, 48);
    ctx.lineTo(96, 122);
    ctx.lineTo(126, 122);
    ctx.lineTo(110, 178);
    ctx.lineTo(166, 104);
    ctx.lineTo(136, 104);
    ctx.closePath();
    ctx.fillStyle = accentColor;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#F8FAFC';
    ctx.stroke();
  } else if (focus === 'espectaculo') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 52 : 22;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const x = 128 + Math.cos(a) * r;
      const y = 112 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = accentColor;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#F8FAFC';
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(128, 112, 42, 0, Math.PI * 2);
    ctx.fillStyle = '#0B0E14';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = accentColor;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(128, 78);
    ctx.lineTo(156, 112);
    ctx.lineTo(128, 146);
    ctx.lineTo(100, 112);
    ctx.closePath();
    ctx.fillStyle = accentColor;
    ctx.fill();
  }
  ctx.restore();

  // Monogram ribbon
  ctx.fillStyle = '#0B0E14';
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(72, 174, 112, 36, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '900 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 128, 193);
  ctx.restore();

  const url = canvas.toDataURL('image/png');
  customLogoCache.set(key, url);
  return url;
}

export const CompanyLogo: React.FC<CompanyLogoProps> = ({
  companyId,
  shortCode,
  accentColor,
  name,
  focus = 'tecnica',
  size = 'md',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const officialAsset = !imgFailed ? getCompanyLogoAsset(companyId) : null;

  const customSrc = useMemo(() => {
    if (officialAsset) return '';
    return renderCustomLogoRaster(shortCode, accentColor, focus);
  }, [officialAsset, shortCode, accentColor, focus]);

  const src = officialAsset ? assetUrl(officialAsset) : customSrc;
  const glowShadow =
    size === 'lg' || size === 'xl'
      ? `drop-shadow(0 6px 14px rgba(0,0,0,0.5)) drop-shadow(0 0 10px ${accentColor}44)`
      : 'drop-shadow(0 4px 10px rgba(0,0,0,0.45))';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${SIZE_MAP[size]} ${className}`}
    >
      {src ? (
        <img
          src={src}
          alt={`Logo oficial de ${name || shortCode}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => {
            if (officialAsset) setImgFailed(true);
          }}
          style={{ filter: glowShadow }}
          className="w-full h-full object-contain select-none"
        />
      ) : (
        <div
          role="img"
          aria-label={`Logo oficial de ${name || shortCode}`}
          className="w-full h-full rounded-xl border-2 flex items-center justify-center font-display font-extrabold text-white tracking-wider"
          style={{
            borderColor: accentColor,
            background: `linear-gradient(135deg, ${darkenHex(accentColor, 40)}, #0B0E14)`,
          }}
        >
          {(shortCode || 'GM').slice(0, 3).toUpperCase()}
        </div>
      )}
    </div>
  );
};
