import fs from 'node:fs';
import path from 'node:path';

const SRC_DIR = path.resolve(process.cwd(), 'src');
const FORBIDDEN_TINY_TEXT = /text-\[(?:\d|1[01])(?:\.\d+)?px\]/g;
const MAX_VIEW_LINES = 600;

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx|css)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) out.push(full);
  }
  return out;
}

const files = walk(SRC_DIR);
const tinyHits = [];

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const matches = lines[i].match(FORBIDDEN_TINY_TEXT);
    if (matches) {
      tinyHits.push(`${path.relative(process.cwd(), file)}:${i + 1} (${matches.join(', ')})`);
    }
  }
}

const viewWarnings = [];
const primaryViews = [
  'src/App.tsx',
  'src/components/TitleScreen.tsx',
  'src/components/CarteleraView.tsx',
  'src/components/RivalesView.tsx',
  'src/components/HubView.tsx',
  'src/components/FinanzasView.tsx',
];
for (const rel of primaryViews) {
  const full = path.resolve(process.cwd(), rel);
  if (!fs.existsSync(full)) continue;
  const lineCount = fs.readFileSync(full, 'utf8').split(/\r?\n/).length;
  if (lineCount > MAX_VIEW_LINES) {
    viewWarnings.push(`${rel}: ${lineCount} lines (limit: ${MAX_VIEW_LINES})`);
  }
}

if (tinyHits.length > 0) {
  console.error(`ERROR: Found ${tinyHits.length} forbidden tiny text token(s) (< 12px):`);
  for (const h of tinyHits.slice(0, 40)) console.error(`  ${h}`);
  if (tinyHits.length > 40) console.error(`  ... and ${tinyHits.length - 40} more`);
  process.exit(1);
}

if (viewWarnings.length > 0) {
  console.error('ERROR: View file(s) exceed maximum line budget:');
  for (const w of viewWarnings) console.error(`  ${w}`);
  process.exit(1);
}

console.log(`OK: 0 forbidden tiny text tokens across ${files.length} files, and all primary views <= ${MAX_VIEW_LINES} lines.`);
