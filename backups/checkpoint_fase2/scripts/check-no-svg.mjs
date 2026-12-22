#!/usr/bin/env node
/**
 * Strict Zero-SVG gate (Rule 5).
 * Fails if any shipped source file, CSS, HTML, config, or public/dist output contains:
 *   <svg, .svg, image/svg+xml, createElementNS, lucide-react, <filter, or url(#
 * Build-time input scripts (scripts/build-icons.mjs, scripts/build-visual-assets.mjs)
 * are allowed to read/generate SVG solely as sharp rasterization inputs.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const FORBIDDEN_PATTERNS = [
  { label: '<svg', re: /<svg\b/i },
  { label: '.svg', re: /\.svg\b/i },
  { label: 'image/svg+xml', re: /image\/svg\+xml/i },
  { label: 'createElementNS', re: /\bcreateElementNS\b/ },
  { label: 'lucide-react', re: /\blucide-react\b/ },
  { label: '<filter', re: /<filter\b/i },
  { label: 'url(#...)', re: /url\(#/i },
];

function walk(dir, filterFn = () => true) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, filterFn));
    else if (filterFn(full)) out.push(full);
  }
  return out;
}

const hits = [];

function checkTextFile(filePath, skipPatterns = []) {
  const rel = path.relative(ROOT, filePath).split(path.sep).join('/');
  const text = fs.readFileSync(filePath, 'utf8');
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const pat of FORBIDDEN_PATTERNS) {
      if (skipPatterns.includes(pat.label)) continue;
      if (pat.re.test(line)) {
        hits.push(`${rel}:${i + 1} [${pat.label}] ${line.trim().slice(0, 120)}`);
      }
    }
  }
}

// 1. Check src/ (skip *.test.ts which may mention SVG strings in assertions)
for (const file of walk(path.join(ROOT, 'src'), (f) => /\.(ts|tsx|css|js|mjs)$/.test(f))) {
  if (file.endsWith('.test.ts')) continue;
  checkTextFile(file);
}

// 2. Check index.html, vite.config.ts, package.json
for (const rel of ['index.html', 'vite.config.ts', 'package.json']) {
  const full = path.join(ROOT, rel);
  if (fs.existsSync(full)) checkTextFile(full);
}

// 3. Check public/ and src/assets/ for any .svg files
for (const dir of ['public', 'src/assets']) {
  const fullDir = path.join(ROOT, dir);
  for (const file of walk(fullDir, (f) => f.toLowerCase().endsWith('.svg'))) {
    const rel = path.relative(ROOT, file).split(path.sep).join('/');
    hits.push(`${rel} [forbidden .svg asset file]`);
  }
}

// 4. If dist/ exists, ensure no .svg files were emitted
const distDir = path.join(ROOT, 'dist');
if (fs.existsSync(distDir)) {
  for (const file of walk(distDir, (f) => f.toLowerCase().endsWith('.svg'))) {
    const rel = path.relative(ROOT, file).split(path.sep).join('/');
    hits.push(`${rel} [forbidden .svg file in dist]`);
  }
}

if (hits.length > 0) {
  console.error(`ERROR: Zero-SVG check failed with ${hits.length} violation(s):`);
  for (const h of hits.slice(0, 50)) console.error(`  ${h}`);
  if (hits.length > 50) console.error(`  ... and ${hits.length - 50} more`);
  process.exit(1);
}

console.log('OK: Zero-SVG check passed (no <svg, .svg, image/svg+xml, createElementNS, lucide-react, <filter, or url(#) found).');
