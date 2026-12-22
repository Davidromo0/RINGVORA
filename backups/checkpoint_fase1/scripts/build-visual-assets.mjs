#!/usr/bin/env node
/**
 * Build-time raster visual asset processor for Phase 1:
 *  - Keys out chroma-green (#00FF00) backgrounds from AI-generated company emblem JPGs
 *    using edge flood-fill + despill, saving crisp 512x512 transparent WebPs.
 *  - Rasterizes remaining 5 official company emblem definitions (SVG build-time input ONLY)
 *    to crisp 512x512 transparent WebPs.
 *  - Generates tileable 128x128 PNG noise grain texture (replaces SVG feTurbulence).
 *  - Generates 96x96 brand ring mark PNG (replaces MainMenuHub inline logo).
 *  - Generates temporary neutral PNG silhouettes by gender (deleted in Phase 2).
 *  - Generates public/favicon.png and removes public/favicon.svg + public/icon.svg.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const IMG_DIR = path.join(ROOT, 'src', 'assets', 'images');
const LOGOS_DIR = path.join(IMG_DIR, 'logos');
const TEXTURES_DIR = path.join(IMG_DIR, 'textures');
const PLACEHOLDERS_DIR = path.join(IMG_DIR, 'placeholders');
const PUBLIC_DIR = path.join(ROOT, 'public');

const AI_LOGO_IDS = [
  'us_apex',
  'us_pacific',
  'us_ironclad',
  'us_lonestar',
  'mx_consejo',
  'mx_vertigo',
  'mx_furia',
  'jp_nippon',
  'jp_osaka',
  'uk_britannia',
  'ca_maple',
];

function findGeneratedLogo(companyId) {
  const files = fs.readdirSync(IMG_DIR);
  const match = files
    .filter((f) => f.startsWith(`logo_${companyId}_`) && /\.(jpg|jpeg|png)$/i.test(f))
    .sort()
    .pop();
  return match ? path.join(IMG_DIR, match) : null;
}

/**
 * Edge flood-fill chroma key with green despill so interior emerald tones
 * (e.g. Consejo Azteca's green mask) are fully preserved.
 */
async function chromaKeyAndSaveWebp(inputPath, outputPath, size = 512) {
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const buf = Buffer.from(data);

  const isChromaGreen = (idx) => {
    const r = buf[idx];
    const g = buf[idx + 1];
    const b = buf[idx + 2];
    const maxRB = Math.max(r, b);
    return g > 115 && g - maxRB > 55;
  };

  const isSoftGreen = (idx) => {
    const r = buf[idx];
    const g = buf[idx + 1];
    const b = buf[idx + 2];
    const maxRB = Math.max(r, b);
    return g > 85 && g - maxRB > 28;
  };

  // Flood fill from all 4 borders
  const visited = new Uint8Array(width * height);
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const p = y * width + x;
    if (visited[p]) return;
    const idx = p * channels;
    if (!isChromaGreen(idx)) return;
    visited[p] = 1;
    stack.push(p);
  };

  for (let x = 0; x < width; x++) {
    push(x, 0);
    push(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    push(0, y);
    push(width - 1, y);
  }

  while (stack.length > 0) {
    const p = stack.pop();
    const x = p % width;
    const y = (p - x) / width;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }

  // Also clear small enclosed green pockets only if pure neon chroma (#00FF00-like)
  for (let p = 0; p < width * height; p++) {
    if (visited[p]) continue;
    const idx = p * channels;
    const r = buf[idx];
    const g = buf[idx + 1];
    const b = buf[idx + 2];
    if (g > 205 && r < 95 && b < 95) {
      visited[p] = 1;
    }
  }

  // Zero alpha on keyed pixels + feather & despill 2px edge ring
  for (let p = 0; p < width * height; p++) {
    const idx = p * channels;
    if (visited[p]) {
      buf[idx + 3] = 0;
      buf[idx] = 0;
      buf[idx + 1] = 0;
      buf[idx + 2] = 0;
      continue;
    }
    const x = p % width;
    const y = (p - x) / width;
    let touchesBg = false;
    for (let dy = -2; dy <= 2 && !touchesBg; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < width && ny < height && visited[ny * width + nx]) {
          touchesBg = true;
          break;
        }
      }
    }
    if (touchesBg) {
      const r = buf[idx];
      const g = buf[idx + 1];
      const b = buf[idx + 2];
      const maxRB = Math.max(r, b);
      if (isSoftGreen(idx)) {
        const spill = Math.min(1, (g - maxRB) / 110);
        buf[idx + 1] = Math.round(maxRB + (g - maxRB) * 0.25);
        buf[idx + 3] = Math.round(255 * Math.max(0.15, 1 - spill * 0.85));
      } else if (g > maxRB) {
        buf[idx + 1] = Math.round((g + maxRB) * 0.5);
      }
    }
  }

  // Trim excess transparent padding, then fit cleanly inside 512x512 with 6% margin
  const trimmed = await sharp(buf, { raw: { width, height, channels } })
    .trim({ threshold: 10 })
    .png()
    .toBuffer();

  const inner = Math.round(size * 0.9);
  const resized = await sharp(trimmed)
    .resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: resized, gravity: 'center' }])
    .webp({ quality: 88, alphaQuality: 92 })
    .toFile(outputPath);
}

// Build-time-only vector sources for the remaining 5 official company logos
// (queued for AI upgrade in Phase 2 once per-request image quota resets).
const FALLBACK_LOGO_BUILD_SOURCES = {
  us_pacific: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0EA5E9"/><stop offset="55%" stop-color="#0B1220"/><stop offset="100%" stop-color="#082F49"/>
      </linearGradient>
      <linearGradient id="m" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#E0F2FE"/><stop offset="50%" stop-color="#38BDF8"/><stop offset="100%" stop-color="#0284C7"/>
      </linearGradient>
    </defs>
    <polygon points="128,14 226,68 226,188 128,242 30,188 30,68" fill="url(#bg)" stroke="url(#m)" stroke-width="10"/>
    <polygon points="128,34 206,78 206,178 128,222 50,178 50,78" fill="none" stroke="#E0F2FE" stroke-opacity="0.35" stroke-width="3"/>
    <path d="M52 146 Q88 108 124 134 T204 122 L204 166 Q164 190 124 164 T52 174 Z" fill="#38BDF8" opacity="0.92"/>
    <path d="M56 172 Q98 144 138 166 T200 154" fill="none" stroke="#F0F9FF" stroke-width="6" stroke-linecap="round"/>
    <polygon points="128,48 138,74 166,74 143,90 152,116 128,100 104,116 113,90 90,74 118,74" fill="#F8FAFC" stroke="#0EA5E9" stroke-width="3"/>
    <text x="128" y="206" text-anchor="middle" fill="#F8FAFC" font-size="28" font-weight="900" font-family="sans-serif" letter-spacing="4">PEW</text>
  </svg>`,
  us_ironclad: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#475569"/><stop offset="55%" stop-color="#111827"/><stop offset="100%" stop-color="#090D16"/>
      </linearGradient>
    </defs>
    <path d="M36 32 H220 L210 168 L128 240 L46 168 Z" fill="url(#bg)" stroke="#CBD5E1" stroke-width="10"/>
    <circle cx="58" cy="54" r="7" fill="#E2E8F0"/><circle cx="198" cy="54" r="7" fill="#E2E8F0"/>
    <circle cx="68" cy="156" r="6" fill="#E2E8F0"/><circle cx="188" cy="156" r="6" fill="#E2E8F0"/>
    <line x1="80" y1="160" x2="172" y2="68" stroke="#E2E8F0" stroke-width="12" stroke-linecap="round"/>
    <line x1="176" y1="160" x2="84" y2="68" stroke="#E2E8F0" stroke-width="12" stroke-linecap="round"/>
    <rect x="156" y="48" width="36" height="22" rx="4" transform="rotate(45 174 59)" fill="#DC2626" stroke="#F8FAFC" stroke-width="3"/>
    <rect x="64" y="48" width="36" height="22" rx="4" transform="rotate(-45 82 59)" fill="#DC2626" stroke="#F8FAFC" stroke-width="3"/>
    <path d="M94 104 H162 L152 138 H104 Z" fill="#0B0E14" stroke="#DC2626" stroke-width="5"/>
    <text x="128" y="202" text-anchor="middle" fill="#FCA5A5" font-size="28" font-weight="900" font-family="sans-serif" letter-spacing="4">ICS</text>
  </svg>`,
  us_lonestar: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#92400E"/><stop offset="55%" stop-color="#1C1917"/><stop offset="100%" stop-color="#0C0A09"/>
      </linearGradient>
      <linearGradient id="m" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FEF3C7"/><stop offset="50%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#B45309"/>
      </linearGradient>
    </defs>
    <circle cx="128" cy="128" r="108" fill="url(#bg)" stroke="url(#m)" stroke-width="10"/>
    <circle cx="128" cy="128" r="90" fill="none" stroke="#FDE68A" stroke-width="3" stroke-dasharray="8 8" opacity="0.65"/>
    <path d="M72 168 C54 114 76 58 128 58 C180 58 202 114 184 168" fill="none" stroke="#F59E0B" stroke-width="13" stroke-linecap="round"/>
    <polygon points="128,70 142,108 182,108 150,130 162,168 128,145 94,168 106,130 74,108 114,108" fill="#FEF3C7" stroke="#0B0E14" stroke-width="4"/>
    <rect x="76" y="176" width="104" height="34" rx="8" fill="#0B0E14" stroke="#F59E0B" stroke-width="4"/>
    <text x="128" y="203" text-anchor="middle" fill="#FDE68A" font-size="25" font-weight="900" font-family="sans-serif" letter-spacing="3">LSP</text>
  </svg>`,
  mx_furia: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#9A3412"/><stop offset="55%" stop-color="#1C0F0A"/><stop offset="100%" stop-color="#0A0605"/>
      </linearGradient>
      <linearGradient id="m" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FED7AA"/><stop offset="50%" stop-color="#F97316"/><stop offset="100%" stop-color="#C2410C"/>
      </linearGradient>
    </defs>
    <path d="M50 44 L128 24 L206 44 L218 148 L128 240 L38 148 Z" fill="url(#bg)" stroke="url(#m)" stroke-width="10"/>
    <path d="M80 160 C64 114 86 80 100 54 C106 86 122 88 128 46 C140 86 156 78 160 52 C176 88 190 118 176 160 Z" fill="#EA580C"/>
    <path d="M100 156 C94 126 110 102 128 78 C146 102 162 126 156 156 Z" fill="#FDE047"/>
    <polygon points="90,130 120,142 110,152" fill="#0B0E14"/><polygon points="166,130 136,142 146,152" fill="#0B0E14"/>
    <rect x="82" y="174" width="92" height="34" rx="8" fill="#0B0E14" stroke="#F97316" stroke-width="4"/>
    <text x="128" y="200" text-anchor="middle" fill="#FED7AA" font-size="25" font-weight="900" font-family="sans-serif" letter-spacing="4">FFR</text>
  </svg>`,
  jp_osaka: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0E7490"/><stop offset="55%" stop-color="#0B1622"/><stop offset="100%" stop-color="#082F49"/>
      </linearGradient>
      <linearGradient id="m" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#CFFAFE"/><stop offset="50%" stop-color="#06B6D4"/><stop offset="100%" stop-color="#0891B2"/>
      </linearGradient>
    </defs>
    <path d="M128 18 L226 66 L226 164 L128 238 L30 164 L30 66 Z" fill="url(#bg)" stroke="url(#m)" stroke-width="10"/>
    <path d="M60 72 Q128 56 196 72 L190 88 Q128 74 66 88 Z" fill="#06B6D4"/>
    <rect x="78" y="88" width="14" height="82" rx="3" fill="#06B6D4"/>
    <rect x="164" y="88" width="14" height="82" rx="3" fill="#06B6D4"/>
    <rect x="68" y="102" width="120" height="12" rx="3" fill="#E0F2FE" opacity="0.88"/>
    <path d="M108 150 C100 124 124 110 144 120 C162 132 152 160 126 162 C104 164 98 144 114 134" fill="none" stroke="#A7F3D0" stroke-width="9" stroke-linecap="round"/>
    <circle cx="130" cy="140" r="8" fill="#FDE047"/>
    <text x="128" y="208" text-anchor="middle" fill="#CFFAFE" font-size="27" font-weight="900" font-family="sans-serif" letter-spacing="4">ODG</text>
  </svg>`,
};

async function generateNoiseTexture() {
  const size = 128;
  const buf = Buffer.alloc(size * size * 4);
  // Deterministic pseudo-random grain
  let seed = 13379;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < size * size; i++) {
    const v = rand() > 0.5 ? 255 : 0;
    const a = Math.floor(rand() * 24);
    buf[i * 4] = v;
    buf[i * 4 + 1] = v;
    buf[i * 4 + 2] = v;
    buf[i * 4 + 3] = a;
  }
  await sharp(buf, { raw: { width: size, height: size, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(TEXTURES_DIR, 'grain.png'));
}

async function generateBrandMarkAndFavicon() {
  const markSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <polygon points="64,14 114,43 114,85 64,114 14,85 14,43" fill="none" stroke="#E5A93C" stroke-width="9" stroke-linejoin="round"/>
    <path d="M40 53H88M40 75H88M64 14V114" stroke="#E5A93C" stroke-width="5.5" stroke-opacity="0.5" stroke-linecap="round"/>
    <circle cx="64" cy="64" r="9" fill="#E5A93C"/>
  </svg>`;
  await sharp(Buffer.from(markSvg))
    .resize(96, 96)
    .png({ compressionLevel: 9 })
    .toFile(path.join(IMG_DIR, 'brand_mark.png'));

  const favSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <rect width="128" height="128" rx="28" fill="#0B0E14"/>
    <polygon points="64,18 110,44 110,84 64,110 18,84 18,44" fill="#141923" stroke="#E5A93C" stroke-width="8" stroke-linejoin="round"/>
    <path d="M42 54H86M42 74H86" stroke="#E5A93C" stroke-width="5" stroke-opacity="0.65" stroke-linecap="round"/>
    <circle cx="64" cy="64" r="9" fill="#E5A93C"/>
  </svg>`;
  await sharp(Buffer.from(favSvg))
    .resize(64, 64)
    .png({ compressionLevel: 9 })
    .toFile(path.join(PUBLIC_DIR, 'favicon.png'));
}

async function generateTemporarySilhouettes() {
  // Temporary neutral PNG silhouettes by gender for Phase 1 ONLY (removed in Phase 2).
  const maleSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 768">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#0F172A"/></linearGradient></defs>
    <circle cx="256" cy="112" r="56" fill="url(#g)"/>
    <path d="M168 206 C198 182 314 182 344 206 L388 396 L342 406 L316 290 L306 446 L338 712 L274 712 L256 508 L238 712 L174 712 L206 446 L196 290 L170 406 L124 396 Z" fill="url(#g)"/>
  </svg>`;
  const femaleSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 768">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#0F172A"/></linearGradient></defs>
    <circle cx="256" cy="118" r="52" fill="url(#g)"/>
    <path d="M196 212 C218 190 294 190 316 212 L352 384 L314 394 L294 294 L298 408 L330 482 L314 712 L268 712 L256 512 L244 712 L198 712 L182 482 L214 408 L218 294 L198 394 L160 384 Z" fill="url(#g)"/>
  </svg>`;
  await sharp(Buffer.from(maleSvg)).resize(384, 576).png({ compressionLevel: 9 }).toFile(path.join(PLACEHOLDERS_DIR, 'silhouette_m.png'));
  await sharp(Buffer.from(femaleSvg)).resize(384, 576).png({ compressionLevel: 9 }).toFile(path.join(PLACEHOLDERS_DIR, 'silhouette_f.png'));
}

async function main() {
  fs.mkdirSync(LOGOS_DIR, { recursive: true });
  fs.mkdirSync(TEXTURES_DIR, { recursive: true });
  fs.mkdirSync(PLACEHOLDERS_DIR, { recursive: true });

  let aiProcessed = 0;
  for (const id of AI_LOGO_IDS) {
    const out = path.join(LOGOS_DIR, `${id}.webp`);
    const src = findGeneratedLogo(id);
    if (src) {
      await chromaKeyAndSaveWebp(src, out, 512);
      fs.unlinkSync(src);
      aiProcessed++;
      const kb = (fs.statSync(out).size / 1024).toFixed(1);
      console.log(`  AI logo keyed: logos/${id}.webp (${kb} KB)`);
    } else if (fs.existsSync(out)) {
      console.log(`  AI logo already present: logos/${id}.webp`);
    } else {
      throw new Error(`Missing AI logo source for ${id}`);
    }
  }

  for (const [id, svg] of Object.entries(FALLBACK_LOGO_BUILD_SOURCES)) {
    const out = path.join(LOGOS_DIR, `${id}.webp`);
    if (fs.existsSync(out)) {
      console.log(`  Preserved AI logo: logos/${id}.webp`);
      continue;
    }
    await sharp(Buffer.from(svg))
      .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 90, alphaQuality: 92 })
      .toFile(out);
    const kb = (fs.statSync(out).size / 1024).toFixed(1);
    console.log(`  Rasterized emblem: logos/${id}.webp (${kb} KB)`);
  }

  await generateNoiseTexture();
  await generateBrandMarkAndFavicon();
  await generateTemporarySilhouettes();

  // Remove SVG files from public/
  for (const svgFile of ['favicon.svg', 'icon.svg']) {
    const full = path.join(PUBLIC_DIR, svgFile);
    if (fs.existsSync(full)) {
      fs.unlinkSync(full);
      console.log(`  Removed legacy ${svgFile}`);
    }
  }

  console.log(`OK: Visual assets built (${aiProcessed} AI logos keyed, 11/11 official logos preserved, grain/brand mark/placeholders/favicon ready).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
