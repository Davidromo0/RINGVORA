#!/usr/bin/env node
/**
 * Truthful render coverage gate driven by docs/render-factory/coverage.config.json.
 * Default mode (`npm run check:renders`): enforces current approved floor + byte budgets.
 * Release mode (`node scripts/check-render-coverage.mjs --release`): requires 100% approved identity renders.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const isRelease = process.argv.includes('--release');
const QUEUE_FILE = path.join(ROOT, 'docs', 'render-factory', 'queue.json');
const CONFIG_FILE = path.join(ROOT, 'docs', 'render-factory', 'coverage.config.json');
const DECISIONS_FILE = path.join(ROOT, 'docs', 'render-factory', 'identity-decisions.json');
const FULL_DIR = path.join(ROOT, 'src', 'assets', 'renders', 'full');
const THUMB_DIR = path.join(ROOT, 'src', 'assets', 'renders', 'thumb');
const REJECTED_FULL_DIR = path.join(ROOT, 'src', 'assets', 'renders', '_rejected', 'full');
const LOGOS_DIR = path.join(ROOT, 'src', 'assets', 'images', 'logos');

const queue = fs.existsSync(QUEUE_FILE) ? JSON.parse(fs.readFileSync(QUEUE_FILE, 'utf8')) : null;
const config = fs.existsSync(CONFIG_FILE)
  ? JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'))
  : { minApprovedRenders: 0, minApprovedPercent: 0, releaseRequiredPercent: 100, maxFullBytes: 460800, maxThumbBytes: 92160 };
const decisions = fs.existsSync(DECISIONS_FILE)
  ? JSON.parse(fs.readFileSync(DECISIONS_FILE, 'utf8'))
  : {};

const fullFiles = fs.existsSync(FULL_DIR) ? fs.readdirSync(FULL_DIR).filter((f) => f.endsWith('.webp')) : [];
const thumbFiles = fs.existsSync(THUMB_DIR) ? fs.readdirSync(THUMB_DIR).filter((f) => f.endsWith('.webp')) : [];
const rejectedFiles = fs.existsSync(REJECTED_FULL_DIR) ? fs.readdirSync(REJECTED_FULL_DIR).filter((f) => f.endsWith('.webp')) : [];
const logoFiles = fs.existsSync(LOGOS_DIR) ? fs.readdirSync(LOGOS_DIR).filter((f) => f.endsWith('.webp')) : [];

let maxFull = 0;
let maxThumb = 0;
let totalRenderBytes = 0;
let approvedCount = 0;
let pendingOnDisk = 0;
let mismatchOnDisk = 0;

for (const f of fullFiles) {
  const b = fs.statSync(path.join(FULL_DIR, f)).size;
  totalRenderBytes += b;
  if (b > maxFull) maxFull = b;
  const id = f.replace(/\.webp$/, '');
  const status = decisions[id]?.status;
  if (status === 'approved') approvedCount++;
  else if (status === 'mismatch') mismatchOnDisk++;
  else pendingOnDisk++;
}
for (const f of thumbFiles) {
  const b = fs.statSync(path.join(THUMB_DIR, f)).size;
  totalRenderBytes += b;
  if (b > maxThumb) maxThumb = b;
}

if (maxFull > config.maxFullBytes) {
  console.error(`FAIL: A full render exceeds ${(config.maxFullBytes / 1024).toFixed(0)} KB (${(maxFull / 1024).toFixed(1)} KB)`);
  process.exit(1);
}
if (maxThumb > config.maxThumbBytes) {
  console.error(`FAIL: A thumb render exceeds ${(config.maxThumbBytes / 1024).toFixed(0)} KB (${(maxThumb / 1024).toFixed(1)} KB)`);
  process.exit(1);
}
if (mismatchOnDisk > 0) {
  console.error(`FAIL: ${mismatchOnDisk} render(s) marked 'mismatch' are still inside active src/assets/renders/full/`);
  process.exit(1);
}

const totalWrestlers = queue?.stats?.totalUniqueWrestlers ?? 0;
const approvedPct = totalWrestlers > 0 ? (approvedCount / totalWrestlers) * 100 : 0;

console.log(`Render coverage report (${isRelease ? 'RELEASE GATE' : 'DEV GATE'}):`);
console.log(`  - Official company AI logos: ${logoFiles.length}/11 (100% WebP)`);
console.log(`  - Approved full-body AI renders: ${approvedCount}/${totalWrestlers} (${approvedPct.toFixed(2)}%)`);
console.log(`  - Active pending on disk: ${pendingOnDisk} | Rejected in _rejected/: ${rejectedFiles.length}`);
console.log(`  - Thumbs on disk: ${thumbFiles.length} | Total active render bytes: ${(totalRenderBytes / 1024).toFixed(1)} KB`);
console.log(`  - Max full size: ${(maxFull / 1024).toFixed(1)} KB (budget ${(config.maxFullBytes / 1024).toFixed(0)} KB) | Max thumb: ${(maxThumb / 1024).toFixed(1)} KB (budget ${(config.maxThumbBytes / 1024).toFixed(0)} KB)`);

if (isRelease) {
  const reqPct = config.releaseRequiredPercent ?? 100;
  if (approvedPct < reqPct || totalWrestlers === 0) {
    console.error(`FAIL [RELEASE]: Approved identity coverage ${approvedPct.toFixed(2)}% is below required ${reqPct}% (${totalWrestlers - approvedCount} wrestlers pending).`);
    process.exit(1);
  }
} else {
  if (approvedCount < (config.minApprovedRenders ?? 0)) {
    console.error(`FAIL: Approved renders ${approvedCount} below configured floor ${config.minApprovedRenders}.`);
    process.exit(1);
  }
  if (approvedPct < (config.minApprovedPercent ?? 0)) {
    console.error(`FAIL: Approved % ${approvedPct.toFixed(2)}% below configured floor ${config.minApprovedPercent}%.`);
    process.exit(1);
  }
}
console.log(`OK: Render coverage check passed (${isRelease ? 'release' : 'dev'}).`);
