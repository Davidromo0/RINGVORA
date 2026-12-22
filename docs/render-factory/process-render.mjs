#!/usr/bin/env node
/**
 * Reusable chroma-key processor for Phase 2 AI renders & logos.
 *
 * Usage:
 *   node docs/render-factory/process-render.mjs <inputPath> <id> [--logo]
 *
 * Produces:
 *   - Default (full-body wrestler 2:3):
 *       src/assets/renders/full/<id>.webp   (max 768x1152, <= 450 KB)
 *       src/assets/renders/thumb/<id>.webp  (256x384, <= 90 KB)
 *   - With --logo (1:1 company crest):
 *       src/assets/images/logos/<id>.webp   (512x512 transparent)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = process.cwd();
const FULL_DIR = path.join(ROOT, 'src', 'assets', 'renders', 'full');
const THUMB_DIR = path.join(ROOT, 'src', 'assets', 'renders', 'thumb');
const LOGOS_DIR = path.join(ROOT, 'src', 'assets', 'images', 'logos');

export async function chromaKeyBuffer(inputPath, { knockoutInteriorNeon = true } = {}) {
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
    return g > 70 && g - maxRB > 36 && g > b * 1.35 && g > r * 1.35;
  };

  const isSoftGreen = (idx) => {
    const r = buf[idx];
    const g = buf[idx + 1];
    const b = buf[idx + 2];
    const maxRB = Math.max(r, b);
    return g > 55 && g - maxRB > 20 && g > b * 1.22 && g > r * 1.22;
  };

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

  if (knockoutInteriorNeon) {
    for (let p = 0; p < width * height; p++) {
      if (visited[p]) continue;
      const idx = p * channels;
      const r = buf[idx];
      const g = buf[idx + 1];
      const b = buf[idx + 2];
      const maxRB = Math.max(r, b);
      // Clear enclosed pure/studio chroma green pockets (arm/hip/leg gaps) without touching teal gear (b ~= g)
      if (g > 85 && g - maxRB > 42 && g > r * 1.45 && g > b * 1.45) {
        visited[p] = 1;
      }
    }
  }

  // Zero keyed background
  for (let p = 0; p < width * height; p++) {
    const idx = p * channels;
    if (visited[p]) {
      buf[idx] = 0;
      buf[idx + 1] = 0;
      buf[idx + 2] = 0;
      buf[idx + 3] = 0;
    }
  }

  // 2px edge feather + green despill
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = y * width + x;
      if (visited[p]) continue;
      const touchesBg =
        visited[p - 1] ||
        visited[p + 1] ||
        visited[p - width] ||
        visited[p + width] ||
        visited[p - width - 1] ||
        visited[p - width + 1] ||
        visited[p + width - 1] ||
        visited[p + width + 1];

      if (!touchesBg) continue;
      const idx = p * channels;
      const r = buf[idx];
      const g = buf[idx + 1];
      const b = buf[idx + 2];
      const maxRB = Math.max(r, b);

      if (isSoftGreen(idx)) {
        // Despill excess green and soften alpha
        const excess = Math.min(255, g - maxRB);
        buf[idx + 1] = Math.round(maxRB + excess * 0.12);
        buf[idx + 3] = Math.round(Math.max(0, Math.min(255, 255 - excess * 2.1)));
      } else if (g > maxRB + 12) {
        buf[idx + 1] = Math.round((g + maxRB) / 2);
      }
    }
  }

  return sharp(buf, { raw: { width, height, channels } })
    .trim({ threshold: 10 })
    .png()
    .toBuffer();
}

export async function processWrestlerRender(inputPath, id) {
  fs.mkdirSync(FULL_DIR, { recursive: true });
  fs.mkdirSync(THUMB_DIR, { recursive: true });

  const trimmedPng = await chromaKeyBuffer(inputPath, { knockoutInteriorNeon: true });

  const fullPath = path.join(FULL_DIR, `${id}.webp`);
  const thumbPath = path.join(THUMB_DIR, `${id}.webp`);

  // Fit inside 768x1152 transparent canvas aligned to bottom center for consistent ring grounding
  const fullInner = await sharp(trimmedPng)
    .resize(720, 1080, { fit: 'inside', withoutEnlargement: true })
    .png()
    .toBuffer();
  const fullMeta = await sharp(fullInner).metadata();
  const fullTop = Math.max(0, 1152 - (fullMeta.height || 1080) - 20);
  const fullLeft = Math.max(0, Math.round((768 - (fullMeta.width || 720)) / 2));

  await sharp({
    create: { width: 768, height: 1152, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: fullInner, top: fullTop, left: fullLeft }])
    .webp({ quality: 86, alphaQuality: 90, effort: 5 })
    .toFile(fullPath);

  const thumbInner = await sharp(trimmedPng)
    .resize(240, 360, { fit: 'inside', withoutEnlargement: true })
    .png()
    .toBuffer();
  const thumbMeta = await sharp(thumbInner).metadata();
  const thumbTop = Math.max(0, 384 - (thumbMeta.height || 360) - 8);
  const thumbLeft = Math.max(0, Math.round((256 - (thumbMeta.width || 240)) / 2));

  await sharp({
    create: { width: 256, height: 384, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: thumbInner, top: thumbTop, left: thumbLeft }])
    .webp({ quality: 82, alphaQuality: 85, effort: 5 })
    .toFile(thumbPath);

  const fullBytes = fs.statSync(fullPath).size;
  const thumbBytes = fs.statSync(thumbPath).size;
  if (fullBytes > 450 * 1024) {
    throw new Error(`Full render ${id}.webp exceeds 450 KB budget (${(fullBytes / 1024).toFixed(1)} KB)`);
  }
  if (thumbBytes > 90 * 1024) {
    throw new Error(`Thumb render ${id}.webp exceeds 90 KB budget (${(thumbBytes / 1024).toFixed(1)} KB)`);
  }

  return { id, fullPath, thumbPath, fullBytes, thumbBytes };
}

export async function processLogo(inputPath, id) {
  fs.mkdirSync(LOGOS_DIR, { recursive: true });
  const trimmedPng = await chromaKeyBuffer(inputPath, { knockoutInteriorNeon: true });
  const outPath = path.join(LOGOS_DIR, `${id}.webp`);

  await sharp(trimmedPng)
    .resize(480, 480, { fit: 'inside', withoutEnlargement: false })
    .extend({ top: 16, bottom: 16, left: 16, right: 16, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 88, alphaQuality: 92, effort: 5 })
    .toFile(outPath);

  return { id, outPath, bytes: fs.statSync(outPath).size };
}

// CLI execution
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  const isLogo = args.includes('--logo');
  const clean = args.filter((a) => a !== '--logo');
  if (clean.length < 2) {
    console.error('Usage: node docs/render-factory/process-render.mjs <inputPath> <id> [--logo]');
    process.exit(1);
  }
  const [inputPath, id] = clean;
  if (isLogo) {
    const res = await processLogo(inputPath, id);
    console.log(`OK logo ${res.id}: ${(res.bytes / 1024).toFixed(1)} KB -> ${res.outPath}`);
  } else {
    const res = await processWrestlerRender(inputPath, id);
    console.log(
      `OK render ${res.id}: full=${(res.fullBytes / 1024).toFixed(1)} KB, thumb=${(res.thumbBytes / 1024).toFixed(1)} KB`
    );
  }
}
