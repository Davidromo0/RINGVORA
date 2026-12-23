#!/usr/bin/env node
/**
 * Generates mathematically 1:1 matching bust portraits directly from each approved
 * full-body render in src/assets/renders/full/<id>.webp into src/assets/portraits_canonical/<id>.webp.
 *
 * Also supports --sheets to output compact labeled contact sheets into .tmp_audit/ for visual QA.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const FULL_DIR = path.join(ROOT, 'src', 'assets', 'renders', 'full');
const OUT_DIR = path.join(ROOT, 'src', 'assets', 'portraits_canonical');
const MAKE_SHEETS = process.argv.includes('--sheets');
const AUDIT_DIR = path.join(ROOT, '.tmp_audit');

fs.mkdirSync(OUT_DIR, { recursive: true });
if (MAKE_SHEETS) fs.mkdirSync(AUDIT_DIR, { recursive: true });

const BG_SVG = Buffer.from(
  `<svg width="256" height="256" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="g" cx="50%" cy="32%" r="72%">
        <stop offset="0%" stop-color="#222B3B"/>
        <stop offset="65%" stop-color="#111620"/>
        <stop offset="100%" stop-color="#070A0F"/>
      </radialGradient>
    </defs>
    <rect width="256" height="256" fill="url(#g)"/>
  </svg>`
);
const BG_RAW = await sharp(BG_SVG).png().toBuffer();

function findHeadCropBox(data, width, height, channels) {
  let minY = height;
  let maxY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = data[(y * width + x) * channels + 3];
      if (a > 24) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxY <= minY) {
    return { left: 0, top: 0, width, height: Math.min(width, height) };
  }

  const figH = maxY - minY;
  // Upper torso/head region: top of figure down to ~28% of figure height
  const headBandEnd = Math.min(height, minY + Math.max(80, Math.round(figH * 0.25)));
  const headTopBandEnd = Math.min(height, minY + Math.max(40, Math.round(figH * 0.14)));

  // Horizontal center from the head band itself (resists raised arms/props on sides)
  let sumX = 0;
  let countX = 0;
  for (let y = minY; y < headTopBandEnd; y++) {
    for (let x = 0; x < width; x++) {
      const a = data[(y * width + x) * channels + 3];
      if (a > 64) {
        sumX += x;
        countX++;
      }
    }
  }
  const centerX = countX > 0 ? Math.round(sumX / countX) : Math.round(width / 2);

  // Square crop size proportional to figure height (~30% catches full head, mask, hair, & shoulders)
  const desiredSize = Math.round(figH * 0.30);
  const size = Math.max(120, Math.min(width, height, desiredSize));

  // Small headroom above crown pixel (~5% of crop size)
  const headroom = Math.round(size * 0.08);
  let top = Math.max(0, minY - headroom);
  if (top + size > height) top = Math.max(0, height - size);

  let left = Math.round(centerX - size / 2);
  left = Math.max(0, Math.min(width - size, left));

  return { left, top, width: size, height: size };
}

function escapeXml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
}

const files = fs
  .readdirSync(FULL_DIR)
  .filter((f) => f.endsWith('.webp'))
  .sort();

console.log(`Generating ${files.length} canonical bust portraits from full-body renders...`);

const generated = [];
for (const file of files) {
  const id = file.replace(/\.webp$/, '');
  const srcPath = path.join(FULL_DIR, file);
  const outPath = path.join(OUT_DIR, `${id}.webp`);

  const { data, info } = await sharp(srcPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const crop = findHeadCropBox(data, info.width, info.height, info.channels);

  const cropped = await sharp(srcPath)
    .ensureAlpha()
    .extract(crop)
    .resize(256, 256, { fit: 'cover' })
    .png()
    .toBuffer();

  const finalBuf = await sharp(BG_RAW)
    .composite([{ input: cropped, left: 0, top: 0 }])
    .webp({ quality: 88, effort: 5 })
    .toBuffer();

  fs.writeFileSync(outPath, finalBuf);
  generated.push({ id, outPath, sizeBytes: finalBuf.length });
}

const totalKB = (generated.reduce((s, g) => s + g.sizeBytes, 0) / 1024).toFixed(1);
console.log(`OK: Generated ${generated.length} canonical portraits (${totalKB} KB total).`);

if (MAKE_SHEETS) {
  const COLS = 7;
  const ROWS = 7;
  const PER_SHEET = COLS * ROWS; // 49 per sheet -> 4 sheets for 183
  const TILE_W = 148;
  const TILE_H = 172;
  const IMG_SZ = 136;

  for (let si = 0; si * PER_SHEET < generated.length; si++) {
    const chunk = generated.slice(si * PER_SHEET, (si + 1) * PER_SHEET);
    const sheetW = COLS * TILE_W;
    const sheetH = ROWS * TILE_H;
    const composites = [];

    for (let idx = 0; idx < chunk.length; idx++) {
      const item = chunk[idx];
      const col = idx % COLS;
      const row = Math.floor(idx / COLS);
      const x = col * TILE_W + 6;
      const y = row * TILE_H + 4;

      const thumb = await sharp(item.outPath).resize(IMG_SZ, IMG_SZ).png().toBuffer();
      const labelSvg = Buffer.from(
        `<svg width="${TILE_W}" height="28" xmlns="http://www.w3.org/2000/svg">
          <rect width="${TILE_W}" height="28" fill="#0B0E14"/>
          <text x="${TILE_W / 2}" y="18" text-anchor="middle" fill="#F8FAFC" font-family="DejaVu Sans, Arial, sans-serif" font-size="11" font-weight="bold">${escapeXml(item.id)}</text>
        </svg>`
      );
      const labelBuf = await sharp(labelSvg).png().toBuffer();
      composites.push({ input: thumb, left: x, top: y });
      composites.push({ input: labelBuf, left: col * TILE_W, top: y + IMG_SZ + 2 });
    }

    const sheetPath = path.join(AUDIT_DIR, `sheet_${si + 1}.jpg`);
    await sharp({
      create: {
        width: sheetW,
        height: sheetH,
        channels: 3,
        background: { r: 7, g: 10, b: 15 },
      },
    })
      .composite(composites)
      .jpeg({ quality: 86 })
      .toFile(sheetPath);
    console.log(`Sheet written: ${sheetPath} (${chunk.length} portraits)`);
  }
}
