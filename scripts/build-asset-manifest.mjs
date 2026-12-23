#!/usr/bin/env node
/**
 * Scans src/assets/ and generates src/visual/assetManifest.ts
 * with ONLY files that actually exist on disk and verified identity status.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, 'src', 'assets', 'images');
const ICONS_DIR = path.join(ROOT, 'src', 'assets', 'icons');
const DECISIONS_FILE = path.join(ROOT, 'docs', 'render-factory', 'identity-decisions.json');
const OUT_FILE = path.join(ROOT, 'src', 'visual', 'assetManifest.ts');

const decisions = fs.existsSync(DECISIONS_FILE)
  ? JSON.parse(fs.readFileSync(DECISIONS_FILE, 'utf8'))
  : {};

function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out.sort();
}

function relFromRoot(absPath) {
  return '/' + path.relative(ROOT, absPath).split(path.sep).join('/');
}

const imageFiles = walk(ASSETS_DIR).filter((f) => /\.(webp|png|jpg|jpeg)$/i.test(f));
const iconFiles = walk(ICONS_DIR).filter((f) => /\.png$/i.test(f));

const logos = {};
const arenas = [];
const belts = [];
const gms = [];
const portraits = [];
const rosterPortraits = [];
const textures = {};
const placeholders = {};
const others = [];
let totalBytes = 0;

for (const file of imageFiles) {
  const size = fs.statSync(file).size;
  totalBytes += size;
  const rel = relFromRoot(file);
  const name = path.basename(file);
  const stem = path.basename(file, path.extname(file));

  if (rel.includes('/logos/')) {
    logos[stem] = rel;
  } else if (rel.includes('/textures/')) {
    textures[stem] = rel;
  } else if (rel.includes('/placeholders/')) {
    placeholders[stem] = rel;
  } else if (rel.includes('/roster_portraits/')) {
    rosterPortraits.push(rel);
  } else if (rel.includes('/portraits/')) {
    portraits.push(rel);
  } else if (name.startsWith('arena_')) {
    arenas.push(rel);
  } else if (name.startsWith('belt_')) {
    belts.push(rel);
  } else if (name.startsWith('gm_')) {
    gms.push(rel);
  } else {
    others.push(rel);
  }
}

// Canonical 1:1 bust portraits generated directly from approved full-body renders
const CANONICAL_PORTRAITS_DIR = path.join(ROOT, 'src', 'assets', 'portraits_canonical');
const canonicalPortraitFiles = walk(CANONICAL_PORTRAITS_DIR).filter((f) => /\.webp$/i.test(f));
const canonicalPortraits = [];
for (const file of canonicalPortraitFiles) {
  totalBytes += fs.statSync(file).size;
  canonicalPortraits.push(relFromRoot(file));
}

// ONLY index real files present in renders/full and renders/thumb (never _rejected)
const RENDERS_FULL_DIR = path.join(ROOT, 'src', 'assets', 'renders', 'full');
const RENDERS_THUMB_DIR = path.join(ROOT, 'src', 'assets', 'renders', 'thumb');
const renderFullFiles = walk(RENDERS_FULL_DIR).filter((f) => /\.webp$/i.test(f));
const renderThumbFiles = walk(RENDERS_THUMB_DIR).filter((f) => /\.webp$/i.test(f));

const fullBodyRenders = {};
for (const file of renderFullFiles) {
  totalBytes += fs.statSync(file).size;
  const stem = path.basename(file, '.webp');
  const dec = decisions[stem];
  const identityStatus =
    dec?.status === 'approved' || dec?.status === 'mismatch' ? dec.status : 'pending';
  fullBodyRenders[stem] = { full: relFromRoot(file), thumb: '', identityStatus };
}
for (const file of renderThumbFiles) {
  totalBytes += fs.statSync(file).size;
  const stem = path.basename(file, '.webp');
  const dec = decisions[stem];
  const identityStatus =
    dec?.status === 'approved' || dec?.status === 'mismatch' ? dec.status : 'pending';
  if (!fullBodyRenders[stem]) {
    fullBodyRenders[stem] = { full: '', thumb: relFromRoot(file), identityStatus };
  } else {
    fullBodyRenders[stem].thumb = relFromRoot(file);
  }
}

const rejectedIds = Object.entries(decisions)
  .filter(([, d]) => d?.status === 'mismatch')
  .map(([id]) => id)
  .sort();

const iconNames = [];
for (const file of iconFiles) {
  totalBytes += fs.statSync(file).size;
  iconNames.push(path.basename(file, '.png'));
}

// Exclusive General Manager full-body transparent renders (strictly separate from wrestlers)
const GM_RENDERS_FULL_DIR = path.join(ROOT, 'src', 'assets', 'gm_renders', 'full');
const GM_RENDERS_THUMB_DIR = path.join(ROOT, 'src', 'assets', 'gm_renders', 'thumb');
const gmRenderFullFiles = walk(GM_RENDERS_FULL_DIR).filter((f) => /\.webp$/i.test(f));
const gmRenderThumbFiles = walk(GM_RENDERS_THUMB_DIR).filter((f) => /\.webp$/i.test(f));
const gmFullBodyRenders = {};
for (const file of gmRenderFullFiles) {
  totalBytes += fs.statSync(file).size;
  const stem = path.basename(file, '.webp');
  gmFullBodyRenders[stem] = { full: relFromRoot(file), thumb: '' };
}
for (const file of gmRenderThumbFiles) {
  totalBytes += fs.statSync(file).size;
  const stem = path.basename(file, '.webp');
  if (!gmFullBodyRenders[stem]) {
    gmFullBodyRenders[stem] = { full: '', thumb: relFromRoot(file) };
  } else {
    gmFullBodyRenders[stem].thumb = relFromRoot(file);
  }
}

const code = `// AUTO-GENERATED by scripts/build-asset-manifest.mjs — DO NOT EDIT BY HAND.
export type IdentityStatus = 'approved' | 'pending' | 'mismatch';

export interface FullBodyRenderEntry {
  readonly full: string;
  readonly thumb: string;
  readonly identityStatus: IdentityStatus;
}

export interface GmFullBodyRenderEntry {
  readonly full: string;
  readonly thumb: string;
}

export const ASSET_MANIFEST = {
  generatedFilesCount: ${imageFiles.length + canonicalPortraitFiles.length + iconFiles.length + renderFullFiles.length + renderThumbFiles.length + gmRenderFullFiles.length + gmRenderThumbFiles.length},
  totalAssetBytes: ${totalBytes},
  logos: ${JSON.stringify(logos, null, 2)} as Record<string, string>,
  textures: ${JSON.stringify(textures, null, 2)} as Record<string, string>,
  placeholders: ${JSON.stringify(placeholders, null, 2)} as Record<string, string>,
  fullBodyRenders: ${JSON.stringify(fullBodyRenders, null, 2)} as Record<string, FullBodyRenderEntry>,
  gmFullBodyRenders: ${JSON.stringify(gmFullBodyRenders, null, 2)} as Record<string, GmFullBodyRenderEntry>,
  canonicalPortraits: ${JSON.stringify(canonicalPortraitFiles.map(relFromRoot), null, 2)} as readonly string[],
  rejectedRenderIds: ${JSON.stringify(rejectedIds)} as readonly string[],
  arenas: ${JSON.stringify(arenas, null, 2)} as readonly string[],
  belts: ${JSON.stringify(belts, null, 2)} as readonly string[],
  gms: ${JSON.stringify(gms, null, 2)} as readonly string[],
  portraits: ${JSON.stringify(portraits, null, 2)} as readonly string[],
  rosterPortraits: ${JSON.stringify(rosterPortraits, null, 2)} as readonly string[],
  icons: ${JSON.stringify(iconNames)} as readonly string[],
  others: ${JSON.stringify(others, null, 2)} as readonly string[],
} as const;

export function getCompanyLogoAsset(companyId?: string): string | null {
  if (!companyId) return null;
  return ASSET_MANIFEST.logos[companyId] ?? null;
}

export function getRenderIdentityStatus(wrestlerId?: string): IdentityStatus {
  if (!wrestlerId) return 'pending';
  const entry = ASSET_MANIFEST.fullBodyRenders[wrestlerId];
  if (entry) return entry.identityStatus;
  if (ASSET_MANIFEST.rejectedRenderIds.includes(wrestlerId)) return 'mismatch';
  return 'pending';
}

/**
 * Returns a full-body render URL ONLY if its identity status is strictly 'approved'.
 * Never returns a mismatch or unverified render.
 */
export function getFullBodyRender(
  wrestlerId?: string,
  size: 'full' | 'thumb' = 'full',
  options?: { allowUnapproved?: boolean }
): string | null {
  if (!wrestlerId) return null;
  const entry = ASSET_MANIFEST.fullBodyRenders[wrestlerId];
  if (!entry) return null;
  if (!options?.allowUnapproved && entry.identityStatus !== 'approved') return null;
  return (size === 'thumb' ? entry.thumb || entry.full : entry.full || entry.thumb) || null;
}

export function hasFullBodyRender(wrestlerId?: string): boolean {
  return Boolean(getFullBodyRender(wrestlerId, 'full'));
}

export function getPlaceholderSilhouette(gender?: 'M' | 'F'): string {
  return gender === 'F'
    ? ASSET_MANIFEST.placeholders.silhouette_f ?? ''
    : ASSET_MANIFEST.placeholders.silhouette_m ?? '';
}
`;

fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, code, 'utf8');
console.log(
  `OK: Asset manifest written (${imageFiles.length} images, ${renderFullFiles.length} active full-body renders, ${rejectedIds.length} rejected, ${iconFiles.length} icons, ${(totalBytes / 1024 / 1024).toFixed(2)} MB).`
);
