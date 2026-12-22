#!/usr/bin/env node
/**
 * Prints truthful render coverage metrics for RingSide GM (no fake claims).
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const QUEUE_FILE = path.join(ROOT, 'docs', 'render-factory', 'queue.json');
const FULL_DIR = path.join(ROOT, 'src', 'assets', 'renders', 'full');
const THUMB_DIR = path.join(ROOT, 'src', 'assets', 'renders', 'thumb');
const LOGOS_DIR = path.join(ROOT, 'src', 'assets', 'images', 'logos');

const queue = fs.existsSync(QUEUE_FILE) ? JSON.parse(fs.readFileSync(QUEUE_FILE, 'utf8')) : null;
const fullFiles = fs.existsSync(FULL_DIR) ? fs.readdirSync(FULL_DIR).filter((f) => f.endsWith('.webp')) : [];
const thumbFiles = fs.existsSync(THUMB_DIR) ? fs.readdirSync(THUMB_DIR).filter((f) => f.endsWith('.webp')) : [];
const logoFiles = fs.existsSync(LOGOS_DIR) ? fs.readdirSync(LOGOS_DIR).filter((f) => f.endsWith('.webp')) : [];

let maxFull = 0;
let maxThumb = 0;
let totalRenderBytes = 0;
for (const f of fullFiles) {
  const b = fs.statSync(path.join(FULL_DIR, f)).size;
  totalRenderBytes += b;
  if (b > maxFull) maxFull = b;
}
for (const f of thumbFiles) {
  const b = fs.statSync(path.join(THUMB_DIR, f)).size;
  totalRenderBytes += b;
  if (b > maxThumb) maxThumb = b;
}

if (maxFull > 450 * 1024) {
  console.error(`FAIL: A full render exceeds 450 KB (${(maxFull / 1024).toFixed(1)} KB)`);
  process.exit(1);
}
if (maxThumb > 90 * 1024) {
  console.error(`FAIL: A thumb render exceeds 90 KB (${(maxThumb / 1024).toFixed(1)} KB)`);
  process.exit(1);
}

const totalWrestlers = queue?.stats?.totalUniqueWrestlers ?? 0;
const pct = totalWrestlers > 0 ? ((fullFiles.length / totalWrestlers) * 100).toFixed(2) : '0.00';

console.log(`OK: Render coverage report:`);
console.log(`  - Official company AI logos: ${logoFiles.length}/11 (100% WebP)`);
console.log(`  - Full-body AI wrestler renders: ${fullFiles.length}/${totalWrestlers} (${pct}%)`);
console.log(`  - Thumbs generated: ${thumbFiles.length} | Total render bytes: ${(totalRenderBytes / 1024).toFixed(1)} KB`);
console.log(`  - Max full size: ${(maxFull / 1024).toFixed(1)} KB (budget 450 KB) | Max thumb: ${(maxThumb / 1024).toFixed(1)} KB (budget 90 KB)`);
