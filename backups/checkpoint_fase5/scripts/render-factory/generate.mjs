#!/usr/bin/env node
/**
 * Standalone Render Factory Generator — Remix RingSide GM
 *
 * Reads docs/render-factory/queue.json and docs/render-factory/identity/<id>.json,
 * calls the Gemini image generation endpoint using YOUR own GEMINI_API_KEY env var
 * (NEVER hardcoded or committed), uses each wrestler's portrait as reference image,
 * performs chroma-key background removal, validates output sizes, and saves:
 *   - src/assets/renders/full/<id>.webp   (>= 768x1152, <= 450 KB)
 *   - src/assets/renders/thumb/<id>.webp  (<= 90 KB)
 *
 * Every generated render is marked `pending_review` until manually approved in
 * docs/render-factory/identity-decisions.json (never auto-approved).
 *
 * Usage:
 *   GEMINI_API_KEY="your-key" node scripts/render-factory/generate.mjs --batch 6
 *   GEMINI_API_KEY="your-key" node scripts/render-factory/generate.mjs --id aww_1
 *   node scripts/render-factory/generate.mjs --dry-run --batch 6
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const QUEUE_PATH = path.join(ROOT, 'docs/render-factory/queue.json');
const IDENTITY_DIR = path.join(ROOT, 'docs/render-factory/identity');
const FULL_DIR = path.join(ROOT, 'src/assets/renders/full');
const THUMB_DIR = path.join(ROOT, 'src/assets/renders/thumb');
const STATE_PATH = path.join(ROOT, 'docs/render-factory/progress.json');

const FULL_MIN_W = 768;
const FULL_MIN_H = 1152;
const FULL_MAX_BYTES = 450 * 1024;
const THUMB_MAX_BYTES = 90 * 1024;
const MAX_RETRIES = 3;

function parseArgs(argv) {
  const args = { batch: 6, id: null, dryRun: false, force: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--batch' && argv[i + 1]) args.batch = Math.max(1, Number(argv[++i]) || 6);
    else if (a === '--id' && argv[i + 1]) args.id = argv[++i];
    else if (a === '--dry-run') args.dryRun = true;
    else if (a === '--force') args.force = true;
  }
  return args;
}

function loadJson(filePath, fallback = null) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function saveJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function buildPrompt(entry, identity) {
  const attrs = identity?.attributes ?? {};
  const isMasked = Boolean(attrs.mask?.masked ?? identity?.masked);
  const gender = attrs.gender ?? entry.gender;
  const style = attrs.attireHints?.style ?? entry.style ?? 'All-rounder';
  const maskLine = isMasked
    ? `The wrestler wears a distinctive wrestling mask (${attrs.mask?.maskType ?? 'full'}, primary ${attrs.mask?.primaryColor ?? '#E5A93C'}, secondary ${attrs.mask?.secondaryColor ?? '#111827'}) matching the exact reference portrait.`
    : `Unmasked wrestler with exact facial structure, skin tone (${attrs.skinTone ?? 'from reference'}), hair (${attrs.hairStyle ?? 'from reference'}), and facial hair (${attrs.facialHair ?? 'none'}) matching the reference portrait.`;
  return [
    'Full-body stylized semi-realistic wrestling broadcast studio render.',
    `Character: ${entry.name} (${style}, ${gender === 'F' ? 'female' : 'male'} pro wrestler).`,
    maskLine,
    'Standing athletic heroic pose, head to boots fully visible inside the frame with generous top and bottom margins.',
    'Studio rim lighting, crisp ring gear details, no text, no watermark, no belts.',
    'Isolated on a perfectly flat, solid bright chroma-key green background (#00FF00) with zero floor shadow or scenery.',
  ].join(' ');
}

function resolvePortraitPath(entry, identity) {
  const candidate = identity?.portraitUrl ?? identity?.portraitPath ?? entry?.portraitUrl ?? entry?.portraitPath;
  if (!candidate) return null;
  const rel = candidate.replace(/^\//, '');
  const abs = path.join(ROOT, rel);
  return fs.existsSync(abs) ? abs : null;
}

async function callGeminiImageApi({ apiKey, prompt, portraitPath }) {
  const parts = [{ text: prompt }];
  if (portraitPath) {
    const ext = path.extname(portraitPath).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    const b64 = fs.readFileSync(portraitPath).toString('base64');
    parts.unshift({ inlineData: { mimeType: mime, data: b64 } });
  }

  const model = process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            responseModalities: ['IMAGE'],
          },
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        if (res.status >= 500 || res.status === 429) {
          throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
        }
        throw new Error(`Fatal HTTP ${res.status}: ${text.slice(0, 300)}`);
      }
      const data = await res.json();
      const candParts = data?.candidates?.[0]?.content?.parts ?? [];
      const imgPart = candParts.find((p) => p?.inlineData?.data);
      if (!imgPart) throw new Error('No image bytes returned in API response');
      return Buffer.from(imgPart.inlineData.data, 'base64');
    } catch (err) {
      const isFatal = String(err.message).startsWith('Fatal ');
      if (attempt === MAX_RETRIES || isFatal) throw err;
      const delayMs = 1500 * Math.pow(2, attempt - 1);
      console.warn(`Retry ${attempt}/${MAX_RETRIES} after ${delayMs}ms: ${err.message}`);
      await sleep(delayMs);
    }
  }
  throw new Error('Exhausted retries');
}

async function processAndSaveRender(sharp, rawBuffer, id) {
  fs.mkdirSync(FULL_DIR, { recursive: true });
  fs.mkdirSync(THUMB_DIR, { recursive: true });

  const { data, info } = await sharp(rawBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Simple chroma-key green background removal (#00FF00 tolerance)
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (g > 150 && g > r * 1.35 && g > b * 1.35) {
      data[i + 3] = 0;
    }
  }

  const baseImg = sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  });

  // Resize full render to meet minimum 768x1152 portrait canvas
  let fullBuf = await baseImg
    .clone()
    .resize(FULL_MIN_W, FULL_MIN_H, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 84 })
    .toBuffer();

  if (fullBuf.length > FULL_MAX_BYTES) {
    fullBuf = await baseImg
      .clone()
      .resize(FULL_MIN_W, FULL_MIN_H, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 68 })
      .toBuffer();
  }

  const thumbBuf = await baseImg
    .clone()
    .resize(256, 384, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 78 })
    .toBuffer();

  const fullPath = path.join(FULL_DIR, `${id}.webp`);
  const thumbPath = path.join(THUMB_DIR, `${id}.webp`);
  fs.writeFileSync(fullPath, fullBuf);
  fs.writeFileSync(thumbPath, thumbBuf);

  return {
    fullPath,
    thumbPath,
    fullBytes: fullBuf.length,
    thumbBytes: thumbBuf.length,
    fullOk: fullBuf.length <= FULL_MAX_BYTES,
    thumbOk: thumbBuf.length <= THUMB_MAX_BYTES,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const queueData = loadJson(QUEUE_PATH, { items: [] });
  const items = Array.isArray(queueData) ? queueData : queueData.items ?? queueData.queue ?? [];
  const decisions = loadJson(path.join(ROOT, 'docs/render-factory/identity-decisions.json'), {});
  const progress = loadJson(STATE_PATH, { generated: {}, updatedAt: null });

  const targets = args.id
    ? items.filter((it) => it.id === args.id)
    : items
        .filter(
          (it) =>
            args.force ||
            (!progress.generated[it.id] &&
              it.status !== 'done' &&
              decisions[it.id]?.status !== 'approved')
        )
        .slice(0, args.batch);

  if (targets.length === 0) {
    console.log('No matching pending renders in queue.');
    return;
  }

  if (args.dryRun) {
    console.log(`DRY RUN: would process ${targets.length} item(s):`);
    for (const entry of targets) {
      const identity = loadJson(path.join(IDENTITY_DIR, `${entry.id}.json`), {});
      console.log(`- ${entry.id} (${entry.name}) portrait=${resolvePortraitPath(entry, identity) ?? 'NONE'}`);
    }
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('ERROR: Set GEMINI_API_KEY in your environment before running without --dry-run.');
    console.error('Example: GEMINI_API_KEY="your-key" node scripts/render-factory/generate.mjs --batch 6');
    process.exit(1);
  }

  let sharp;
  try {
    ({ default: sharp } = await import('sharp'));
  } catch {
    console.error('ERROR: Package "sharp" is required to chroma-key and convert renders to WebP.');
    process.exit(1);
  }

  for (const entry of targets) {
    const idPath = path.join(IDENTITY_DIR, `${entry.id}.json`);
    const identity = loadJson(idPath, {});
    const portraitPath = resolvePortraitPath(entry, identity);
    const prompt = buildPrompt(entry, identity);

    console.log(`Generating ${entry.id} (${entry.name})...`);
    const raw = await callGeminiImageApi({ apiKey, prompt, portraitPath });
    const stats = await processAndSaveRender(sharp, raw, entry.id);

    console.log(
      `  Saved ${entry.id}: full=${Math.round(stats.fullBytes / 1024)}KB (ok=${stats.fullOk}), thumb=${Math.round(stats.thumbBytes / 1024)}KB (ok=${stats.thumbOk})`
    );

    if (fs.existsSync(idPath)) {
      identity.identityStatus = 'pending_review';
      identity.generatedAt = new Date().toISOString();
      identity.fullBytes = stats.fullBytes;
      identity.thumbBytes = stats.thumbBytes;
      saveJson(idPath, identity);
    }

    progress.generated[entry.id] = {
      status: 'pending_review',
      at: new Date().toISOString(),
      fullBytes: stats.fullBytes,
      thumbBytes: stats.thumbBytes,
    };
    progress.updatedAt = new Date().toISOString();
    saveJson(STATE_PATH, progress);
  }

  console.log('Done. Review generated renders side-by-side before approving in docs/render-factory/identity-decisions.json.');
}

main().catch((err) => {
  console.error('Render generator failed:', err.message);
  process.exit(1);
});
