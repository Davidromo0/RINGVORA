import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const MIN_TESTS = 229;
const testDirs = ['src/audio', 'src/data', 'src/engine', 'src/i18n', 'src/utils', 'src/visual'];

const testFiles = testDirs.flatMap((relDir) => {
  const absDir = path.resolve(process.cwd(), relDir);
  if (!fs.existsSync(absDir)) return [];
  return fs
    .readdirSync(absDir)
    .filter((name) => name.endsWith('.test.ts'))
    .sort()
    .map((name) => path.join(relDir, name));
});

if (testFiles.length === 0) {
  console.error('ERROR: No test files found in src/engine, src/i18n, or src/utils');
  process.exit(1);
}

const result = spawnSync('npx', ['tsx', '--test', ...testFiles], {
  encoding: 'utf8',
  shell: process.platform === 'win32',
});

const combined = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
const testsMatch = combined.match(/^[#ℹ]\s*tests\s+(\d+)$/m);
const passMatch = combined.match(/^[#ℹ]\s*pass\s+(\d+)$/m);
const failMatch = combined.match(/^[#ℹ]\s*fail\s+(\d+)$/m);

const totalTests = testsMatch ? Number(testsMatch[1]) : 0;
const passedTests = passMatch ? Number(passMatch[1]) : 0;
const failedTests = failMatch ? Number(failMatch[1]) : 0;

if (result.status !== 0 || failedTests > 0) {
  console.error(combined);
  console.error(`ERROR: Test run failed (exit=${result.status}, pass=${passedTests}, fail=${failedTests})`);
  process.exit(1);
}

if (totalTests < MIN_TESTS) {
  console.error(`ERROR: Expected at least ${MIN_TESTS} tests in src/engine/*.test.ts, got ${totalTests}.`);
  process.exit(1);
}

console.log(`OK: ${passedTests}/${totalTests} tests passed (minimum required: ${MIN_TESTS}).`);
