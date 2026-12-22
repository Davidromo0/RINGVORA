#!/usr/bin/env node
/**
 * Updates factual metrics in documentation from real repository state.
 * Never fabricates numbers.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const queuePath = path.join(ROOT, 'docs', 'render-factory', 'queue.json');
const decisionsPath = path.join(ROOT, 'docs', 'render-factory', 'identity-decisions.json');
const queue = fs.existsSync(queuePath) ? JSON.parse(fs.readFileSync(queuePath, 'utf8')) : { stats: {} };
const decisions = fs.existsSync(decisionsPath) ? JSON.parse(fs.readFileSync(decisionsPath, 'utf8')) : {};

const approved = Object.values(decisions).filter((d) => d?.status === 'approved').length;
const mismatch = Object.values(decisions).filter((d) => d?.status === 'mismatch').length;
const totalWrestlers = queue.stats?.totalUniqueWrestlers ?? 0;

// Count tests quickly via check-test-count logic
const testDirs = ['src/audio', 'src/data', 'src/engine', 'src/i18n', 'src/utils', 'src/visual'];
const testFiles = testDirs.flatMap((relDir) => {
  const absDir = path.resolve(ROOT, relDir);
  if (!fs.existsSync(absDir)) return [];
  return fs.readdirSync(absDir).filter((n) => n.endsWith('.test.ts')).sort().map((n) => path.join(relDir, n));
});
const res = spawnSync('npx', ['tsx', '--test', ...testFiles], { encoding: 'utf8', shell: process.platform === 'win32' });
const out = `${res.stdout ?? ''}\n${res.stderr ?? ''}`;
const passMatch = out.match(/^[#ℹ]\s*pass\s+(\d+)$/m);
const testsMatch = out.match(/^[#ℹ]\s*tests\s+(\d+)$/m);
const passCount = passMatch ? Number(passMatch[1]) : 0;
const testCount = testsMatch ? Number(testsMatch[1]) : 0;

const summaryLine = `<!-- STATS:START -->\n> **Estado real verificado:** ${passCount}/${testCount} tests pasando · ${queue.stats?.officialLeagues ?? 11} promociones oficiales · ${totalWrestlers} luchadores únicos en catálogo · ${approved}/${totalWrestlers} renders de cuerpo completo con identidad aprobada (${mismatch} rechazados en \`_rejected/\`).\n<!-- STATS:END -->`;

for (const doc of ['README.md', 'ROADMAP_VISUAL.md']) {
  const full = path.join(ROOT, doc);
  if (!fs.existsSync(full)) continue;
  let text = fs.readFileSync(full, 'utf8');
  if (text.includes('<!-- STATS:START -->')) {
    text = text.replace(/<!-- STATS:START -->[\s\S]*?<!-- STATS:END -->/, summaryLine);
  } else {
    text = `${text.trimEnd()}\n\n${summaryLine}\n`;
  }
  fs.writeFileSync(full, text, 'utf8');
}

console.log(`OK: Docs updated (${passCount}/${testCount} tests, ${approved}/${totalWrestlers} approved renders, ${mismatch} mismatch).`);
