#!/usr/bin/env node
/**
 * Official Brand Suite Generator — RINGVORA GM by ROMVORA STUDIOS
 * Tagline: "Build your wrestling empire."
 *
 * Uses sharp to rasterize clean, commercial-grade PNG brand assets (Zero-SVG in app/public/dist).
 * Outputs:
 *   - docs/brand/*.png (full official brand kit)
 *   - public/{favicon,pwa-192x192,pwa-512x512,pwa-maskable-512x512,apple-touch-icon,og-image}.png
 *   - src/assets/images/brand_mark.png
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const BRAND_DIR = path.join(ROOT, 'docs', 'brand');
const PUBLIC_DIR = path.join(ROOT, 'public');
const BRAND_MARK_OUT = path.join(ROOT, 'src', 'assets', 'images', 'brand_mark.png');
const ARENA_BG = path.join(ROOT, 'src', 'assets', 'images', 'arena_main_stage_gold_1797625557016.webp');

fs.mkdirSync(BRAND_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_DIR, { recursive: true });

// Core emblem artwork rendered at build time purely as a rasterization input for sharp.
function emblemSvg({ size = 512, bg = 'none', accent = '#E5A93C', accentAlt = '#DC2626', roundedBg = false } = {}) {
  const bgLayer =
    bg === 'none'
      ? ''
      : roundedBg
      ? `<rect width="512" height="512" rx="96" fill="${bg}"/>`
      : `<rect width="512" height="512" fill="${bg}"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="rvGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFF0A8"/>
      <stop offset="45%" stop-color="${accent}"/>
      <stop offset="100%" stop-color="#9A6414"/>
    </linearGradient>
    <linearGradient id="rvMetal" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#1E2738"/>
      <stop offset="55%" stop-color="#0E131D"/>
      <stop offset="100%" stop-color="#07090E"/>
    </linearGradient>
    <radialGradient id="rvGlow" cx="50%" cy="42%" r="55%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.32"/>
      <stop offset="65%" stop-color="${accentAlt}" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#0B0E14" stop-opacity="0"/>
    </radialGradient>
  </defs>
  ${bgLayer}
  ${bg !== 'none' ? `<rect width="512" height="512" fill="url(#rvGlow)"/>` : ''}
  <!-- Outer hexagonal championship shield -->
  <polygon points="256,56 424,132 406,336 256,456 106,336 88,132" fill="url(#rvMetal)" stroke="url(#rvGold)" stroke-width="18" stroke-linejoin="round"/>
  <!-- Inner championship bevel -->
  <polygon points="256,84 396,148 381,322 256,422 131,322 116,148" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="4" stroke-linejoin="round"/>
  <!-- Stylized wrestling ring ropes frame -->
  <line x1="128" y1="202" x2="384" y2="202" stroke="${accentAlt}" stroke-width="6" stroke-linecap="round" stroke-opacity="0.85"/>
  <line x1="132" y1="226" x2="380" y2="226" stroke="#F8FAFC" stroke-width="4" stroke-linecap="round" stroke-opacity="0.38"/>
  <line x1="136" y1="248" x2="376" y2="248" stroke="${accent}" stroke-width="5" stroke-linecap="round" stroke-opacity="0.65"/>
  <!-- Crown apex -->
  <polygon points="196,148 214,108 256,134 298,108 316,148" fill="url(#rvGold)" stroke="#0B0E14" stroke-width="4" stroke-linejoin="round"/>
  <circle cx="256" cy="100" r="9" fill="#FFF0A8"/>
  <!-- Bold sculpted R-V monogram -->
  <path d="M174 348 L174 176 L278 176 C322 176 346 198 346 232 C346 260 328 280 298 286 L348 348 L292 348 L248 290 L220 290 L220 348 Z M220 250 L272 250 C292 250 301 242 301 232 C301 221 292 214 272 214 L220 214 Z" fill="url(#rvGold)" stroke="#07090E" stroke-width="5" stroke-linejoin="round"/>
  <!-- Bottom crimson diamond accent -->
  <polygon points="256,374 282,398 256,416 230,398" fill="${accentAlt}" stroke="#FFF0A8" stroke-width="3"/>
</svg>`;
}

function lockupHorizontalSvg({ alt = false } = {}) {
  const accent = alt ? '#EF4444' : '#E5A93C';
  const secondary = alt ? '#E5A93C' : '#F8FAFC';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="320" viewBox="0 0 1200 320">
  <defs>
    <linearGradient id="txtGold" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFF2B2"/>
      <stop offset="52%" stop-color="${accent}"/>
      <stop offset="100%" stop-color="${alt ? '#991B1B' : '#A16207'}"/>
    </linearGradient>
    <linearGradient id="bgBar" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0B0E14" stop-opacity="0.96"/>
      <stop offset="100%" stop-color="#141923" stop-opacity="0.92"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="1200" height="320" rx="28" fill="url(#bgBar)"/>
  <rect x="6" y="6" width="1188" height="308" rx="24" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="3"/>
  <rect x="316" y="216" width="820" height="3" fill="${accent}" fill-opacity="0.65"/>
  <text x="316" y="156" font-family="Arial Black, Impact, sans-serif" font-size="86" font-weight="900" letter-spacing="4" fill="#F8FAFC">RINGVORA <tspan fill="url(#txtGold)">GM</tspan></text>
  <text x="320" y="198" font-family="Arial, sans-serif" font-size="24" font-weight="700" letter-spacing="7" fill="${secondary}" fill-opacity="0.92">WRESTLING PROMOTION SIMULATOR</text>
  <text x="320" y="258" font-family="Arial, sans-serif" font-size="22" font-weight="700" letter-spacing="5" fill="${accent}">ROMVORA STUDIOS</text>
  <text x="1136" y="258" text-anchor="end" font-family="Arial, sans-serif" font-size="20" font-style="italic" fill="#94A3B8">Build your wrestling empire.</text>
</svg>`;
}

function lockupVerticalSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
  <defs>
    <linearGradient id="vg" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFF2B2"/>
      <stop offset="50%" stop-color="#E5A93C"/>
      <stop offset="100%" stop-color="#9A6414"/>
    </linearGradient>
    <radialGradient id="vbg" cx="50%" cy="38%" r="62%">
      <stop offset="0%" stop-color="#1D2638"/>
      <stop offset="100%" stop-color="#07090D"/>
    </radialGradient>
  </defs>
  <rect width="800" height="800" rx="40" fill="url(#vbg)"/>
  <rect x="20" y="20" width="760" height="760" rx="30" fill="none" stroke="#E5A93C" stroke-opacity="0.35" stroke-width="3"/>
  <text x="400" y="540" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-size="76" font-weight="900" letter-spacing="3" fill="#F8FAFC">RINGVORA <tspan fill="url(#vg)">GM</tspan></text>
  <text x="400" y="592" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" font-weight="700" letter-spacing="7" fill="#CBD5E1">WRESTLING PROMOTION SIMULATOR</text>
  <line x1="180" y1="628" x2="620" y2="628" stroke="#E5A93C" stroke-width="3" stroke-opacity="0.7"/>
  <text x="400" y="676" text-anchor="middle" font-family="Arial, sans-serif" font-size="26" font-weight="700" letter-spacing="6" fill="#E5A93C">ROMVORA STUDIOS</text>
  <text x="400" y="720" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-style="italic" fill="#94A3B8">Build your wrestling empire.</text>
</svg>`;
}

function romvoraStudioSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="240" viewBox="0 0 900 240">
  <defs>
    <linearGradient id="rsg" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FFF0A8"/>
      <stop offset="50%" stop-color="#E5A93C"/>
      <stop offset="100%" stop-color="#DC2626"/>
    </linearGradient>
  </defs>
  <rect width="900" height="240" rx="22" fill="#0B0E14"/>
  <rect x="6" y="6" width="888" height="228" rx="18" fill="none" stroke="url(#rsg)" stroke-width="3" stroke-opacity="0.65"/>
  <polygon points="450,34 470,56 450,78 430,56" fill="#E5A93C"/>
  <polygon points="450,42 462,56 450,70 438,56" fill="#0B0E14"/>
  <text x="450" y="142" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-size="68" font-weight="900" letter-spacing="8" fill="#F8FAFC">ROMVORA <tspan fill="#E5A93C">STUDIOS</tspan></text>
  <text x="450" y="186" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" letter-spacing="6" fill="#94A3B8">BUILD YOUR WRESTLING EMPIRE</text>
</svg>`;
}

function ogTextOverlaySvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="ogDim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#07090D" stop-opacity="0.88"/>
      <stop offset="55%" stop-color="#0B0E14" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#07090D" stop-opacity="0.92"/>
    </linearGradient>
    <linearGradient id="ogGold" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFF2B2"/>
      <stop offset="50%" stop-color="#E5A93C"/>
      <stop offset="100%" stop-color="#A16207"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#ogDim)"/>
  <rect x="24" y="24" width="1152" height="582" rx="28" fill="none" stroke="#E5A93C" stroke-opacity="0.35" stroke-width="3"/>
  <text x="600" y="392" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-size="112" font-weight="900" letter-spacing="6" fill="#F8FAFC">RINGVORA <tspan fill="url(#ogGold)">GM</tspan></text>
  <text x="600" y="446" text-anchor="middle" font-family="Arial, sans-serif" font-size="28" font-weight="700" letter-spacing="9" fill="#E2E8F0">WRESTLING PROMOTION SIMULATOR</text>
  <line x1="330" y1="478" x2="870" y2="478" stroke="#E5A93C" stroke-width="3" stroke-opacity="0.8"/>
  <text x="600" y="522" text-anchor="middle" font-family="Arial, sans-serif" font-size="26" font-weight="700" letter-spacing="6" fill="#E5A93C">ROMVORA STUDIOS</text>
  <text x="600" y="562" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-style="italic" fill="#94A3B8">Build your wrestling empire.</text>
</svg>`;
}

async function generateSplash(emblemBuf, outPath, width, height) {
  const markSize = Math.round(Math.min(width, height) * 0.34);
  const mark = await sharp(emblemBuf).resize(markSize, markSize).toBuffer();
  await sharp({
    create: { width, height, channels: 4, background: { r: 11, g: 14, b: 20, alpha: 1 } },
  })
    .composite([{ input: mark, gravity: 'center' }])
    .flatten({ background: { r: 11, g: 14, b: 20 } })
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toFile(outPath);
}

async function main() {
  // 1. Emblem (transparent)
  const emblemBuf = await sharp(Buffer.from(emblemSvg({ size: 512, bg: 'none' })))
    .png({ compressionLevel: 9 })
    .toBuffer();
  fs.writeFileSync(path.join(BRAND_DIR, 'emblem.png'), emblemBuf);
  fs.mkdirSync(path.dirname(BRAND_MARK_OUT), { recursive: true });
  await sharp(emblemBuf).resize(256, 256).png({ compressionLevel: 9 }).toFile(BRAND_MARK_OUT);

  // 2. App Icon 1024x1024 (OPAQUE RGB for iOS & Google Play)
  const appIcon1024Buf = await sharp(Buffer.from(emblemSvg({ size: 1024, bg: '#0B0E14' })))
    .flatten({ background: { r: 11, g: 14, b: 20 } })
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toBuffer();
  fs.writeFileSync(path.join(BRAND_DIR, 'app-icon-1024.png'), appIcon1024Buf);

  // 3. App Icon 512 / 192 / 180 / 64 + Maskable 512
  await sharp(appIcon1024Buf).resize(512, 512).png({ compressionLevel: 9 }).toFile(path.join(BRAND_DIR, 'app-icon-512.png'));
  await sharp(appIcon1024Buf).resize(512, 512).png({ compressionLevel: 9 }).toFile(path.join(PUBLIC_DIR, 'pwa-512x512.png'));
  await sharp(appIcon1024Buf).resize(192, 192).png({ compressionLevel: 9 }).toFile(path.join(PUBLIC_DIR, 'pwa-192x192.png'));
  await sharp(appIcon1024Buf).resize(180, 180).flatten({ background: { r: 11, g: 14, b: 20 } }).removeAlpha().png({ compressionLevel: 9 }).toFile(path.join(PUBLIC_DIR, 'apple-touch-icon.png'));
  await sharp(emblemBuf).resize(64, 64).png({ compressionLevel: 9 }).toFile(path.join(PUBLIC_DIR, 'favicon.png'));

  // Maskable 512 (extra safe padding for Android circular/squircle masks)
  const maskInner = await sharp(emblemBuf).resize(344, 344).toBuffer();
  await sharp({
    create: { width: 512, height: 512, channels: 4, background: { r: 11, g: 14, b: 20, alpha: 1 } },
  })
    .composite([{ input: maskInner, gravity: 'center' }])
    .flatten({ background: { r: 11, g: 14, b: 20 } })
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toFile(path.join(PUBLIC_DIR, 'pwa-maskable-512x512.png'));

  // 4. Horizontal logo (primary & crimson alternate)
  const hIcon = await sharp(emblemBuf).resize(244, 244).toBuffer();
  await sharp(Buffer.from(lockupHorizontalSvg({ alt: false })))
    .composite([{ input: hIcon, left: 48, top: 38 }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(BRAND_DIR, 'logo-horizontal.png'));

  await sharp(Buffer.from(lockupHorizontalSvg({ alt: true })))
    .composite([{ input: hIcon, left: 48, top: 38 }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(BRAND_DIR, 'logo-alternate.png'));

  // 5. Vertical logo
  const vIcon = await sharp(emblemBuf).resize(350, 350).toBuffer();
  await sharp(Buffer.from(lockupVerticalSvg()))
    .composite([{ input: vIcon, left: 225, top: 72 }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(BRAND_DIR, 'logo-vertical.png'));

  // 6. ROMVORA STUDIOS badge
  await sharp(Buffer.from(romvoraStudioSvg()))
    .png({ compressionLevel: 9 })
    .toFile(path.join(BRAND_DIR, 'romvora-studios-logo.png'));

  // 7. Splash screens (portrait & landscape)
  await generateSplash(emblemBuf, path.join(BRAND_DIR, 'splash-portrait-1280x1920.png'), 1280, 1920);
  await generateSplash(emblemBuf, path.join(BRAND_DIR, 'splash-landscape-1920x1280.png'), 1920, 1280);

  // 8. OpenGraph Banner (1200x630)
  const ogEmblem = await sharp(emblemBuf).resize(210, 210).toBuffer();
  const baseBg = fs.existsSync(ARENA_BG)
    ? await sharp(ARENA_BG).resize(1200, 630, { fit: 'cover', position: 'center' }).png().toBuffer()
    : await sharp({ create: { width: 1200, height: 630, channels: 4, background: { r: 7, g: 9, b: 13, alpha: 1 } } }).png().toBuffer();

  const ogBuf = await sharp(baseBg)
    .composite([
      { input: Buffer.from(ogTextOverlaySvg()), top: 0, left: 0 },
      { input: ogEmblem, top: 68, left: 495 },
    ])
    .flatten({ background: { r: 7, g: 9, b: 13 } })
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toBuffer();
  fs.writeFileSync(path.join(BRAND_DIR, 'og-image.png'), ogBuf);
  fs.writeFileSync(path.join(PUBLIC_DIR, 'og-image.png'), ogBuf);

  console.log('OK: RINGVORA GM brand kit generated in docs/brand/, public/, and src/assets/images/brand_mark.png');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
