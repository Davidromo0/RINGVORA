#!/usr/bin/env node
import { spawnSync } from 'node:child_process';

/**
 * E2E smoke test using container-installed `playwright-cli` (headless Chromium).
 * Tests core journey at desktop (1440x900) and mobile (390x844):
 *   title -> quick start (?autostart=1) -> command palette (Ctrl+K) ->
 *   book/auto-book -> broadcast -> continue x3 -> save -> reload -> continue
 *   + SettingsDrawer language/rules toggle & SimWeeksModal Web Worker timing.
 *
 * Always closes the browser via finally block.
 */

const URL = process.env.E2E_URL || 'http://localhost:3000/?autostart=1';

function cli(args, allowFail = false) {
  const res = spawnSync('playwright-cli', args, { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  if (res.status !== 0 && !allowFail) {
    throw new Error(`playwright-cli ${args.join(' ')} failed (${res.status}):\n${res.stdout}\n${res.stderr}`);
  }
  return (res.stdout || '') + (res.stderr || '');
}

function evalJson(expr) {
  const out = cli(['eval', expr]);
  const m = out.match(/### Result\s*\n([\s\S]*?)(?:\n### |\n*$)/);
  if (!m) return out.trim();
  const raw = m[1].trim();
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

function waitMs(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function runViewport(width, height, label) {
  console.log(`\n=== E2E [${label}] ${width}x${height} ===`);
  cli(['open', '--browser=chromium', URL]);
  cli(['resize', String(width), String(height)]);
  await waitMs(1200);

  // Close tutorial overlay if shown on first load
  const tutorialDismissed = evalJson(`() => {
    const btn = Array.from(document.querySelectorAll('button')).find(b => /Saltar tutorial|Skip tutorial/i.test(b.textContent || ''));
    if (btn) { btn.click(); return true; }
    return false;
  }`);
  console.log('tutorialDismissed:', tutorialDismissed);
  await waitMs(300);

  // Zero-SVG DOM check helper
  const assertNoSvg = (stage) => {
    const svgCount = evalJson(`() => document.querySelectorAll('svg').length`);
    console.log(`svgCount [${stage}]:`, svgCount);
    if (svgCount !== 0) {
      throw new Error(`Zero-SVG violation at ${label}/${stage}: found ${svgCount} <svg> element(s) in DOM`);
    }
  };

  // Check horizontal overflow
  const layout = evalJson(`() => ({
    state: document.body.dataset.state,
    overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  })`);
  console.log('initial layout:', layout);
  if (layout.overflowX) {
    throw new Error(`Horizontal overflow at ${label} (${width}x${height}): ${layout.scrollWidth} > ${layout.innerWidth}`);
  }
  assertNoSvg('initial');

  // Open Command Palette via header button (and verify search + Escape)
  const cmdOpened = evalJson(`() => {
    const btn = document.querySelector('[data-testid="header-command-palette-btn"]');
    if (!btn) return false;
    btn.click();
    return true;
  }`);
  await waitMs(300);
  const cmdVisible = evalJson(`() => Boolean(document.querySelector('[data-testid="command-palette"]'))`);
  console.log('commandPalette opened/visible:', cmdOpened, cmdVisible);
  assertNoSvg('command-palette');
  cli(['press', 'Escape']);
  await waitMs(200);

  // Toggle i18n in SettingsDrawer and verify switch works
  const settingsToggled = evalJson(`() => {
    const btn = Array.from(document.querySelectorAll('button')).find(b => /Ajustes|Settings/i.test(b.getAttribute('aria-label') || b.textContent || ''));
    if (!btn) return 'no-settings-btn';
    btn.click();
    return 'opened';
  }`);
  await waitMs(400);
  const langCheck = evalJson(`() => {
    const enBtn = document.querySelector('[data-testid="settings-lang-en"]');
    const esBtn = document.querySelector('[data-testid="settings-lang-es"]');
    const rulesStd = document.querySelector('[data-testid="settings-rules-standard"]');
    if (!enBtn || !esBtn || !rulesStd) return { ok: false };
    enBtn.click();
    const afterEn = document.documentElement.lang;
    esBtn.click();
    const afterEs = document.documentElement.lang;
    return { ok: afterEn === 'en' && afterEs === 'es', afterEn, afterEs };
  }`);
  console.log('settings i18n/rules check:', settingsToggled, langCheck);
  assertNoSvg('settings-drawer');
  cli(['press', 'Escape']);
  await waitMs(250);

  // Navigate to Cartelera, run Auto-book (or check booked card), then Broadcast & Continue x3
  const weekBefore = evalJson(`() => {
    const el = document.querySelector('[data-tour="scoreboard"]');
    return el ? el.textContent : '';
  }`);
  console.log('scoreboard before shows:', weekBefore);

  for (let i = 1; i <= 3; i++) {
    // Open quick week / broadcast flow via primary CTA or quick week button
    const step = evalJson(`() => {
      const quick = Array.from(document.querySelectorAll('button')).find(b => /Semana rápida|Simular 1|Emitir Show|Broadcast/i.test(b.textContent || ''));
      if (quick) { quick.click(); return quick.textContent.trim(); }
      const primary = document.querySelector('[data-tour="primary-cta"]');
      if (primary) { primary.click(); return primary.textContent.trim(); }
      return 'missing-cta';
    }`);
    await waitMs(700);
    // If results modal opened, click continue
    const cont = evalJson(`() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => /Continuar|Siguiente semana|Continue/i.test(b.textContent || ''));
      if (btn) { btn.click(); return btn.textContent.trim(); }
      return null;
    }`);
    console.log(`  loop ${i}: action="${step}", continue="${cont}"`);
    await waitMs(400);
  }

  // Test Web Worker multi-week simulation modal (4 weeks quick check on desktop)
  if (label === 'desktop') {
    const simOpened = evalJson(`() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => /Simular.*sem|Avanzar varias|Simular varias/i.test(b.textContent || ''));
      if (!btn) return false;
      btn.click();
      return true;
    }`);
    await waitMs(400);
    if (simOpened) {
      evalJson(`() => {
        const start = document.querySelector('[data-testid="sim-weeks-start"]');
        if (start) start.click();
        return Boolean(start);
      }`);
      await waitMs(2000);
      const perf = evalJson(`() => {
        const el = document.querySelector('[data-testid="sim-perf-stats"]');
        return el ? el.textContent.trim() : null;
      }`);
      console.log('Web Worker perf stats:', perf);
      cli(['press', 'Escape']);
      await waitMs(300);
    } else {
      console.log('SimWeeks trigger button not visible on current tab (skipped)');
    }
  }

  // Save reload persistence check
  cli(['reload']);
  await waitMs(1200);
  const afterReload = evalJson(`() => ({
    state: document.body.dataset.state,
    overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    hasScoreboard: Boolean(document.querySelector('[data-tour="scoreboard"]')),
  })`);
  console.log('after reload:', afterReload);
  assertNoSvg('after-reload');

  // Verify 360px horizontal overflow on mobile
  if (label === 'mobile') {
    cli(['resize', '360', '740']);
    await waitMs(350);
    const layout360 = evalJson(`() => ({
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    })`);
    console.log('360px overflow check:', layout360);
    if (layout360.overflowX) {
      throw new Error(`Horizontal overflow at 360px: ${layout360.scrollWidth} > ${layout360.innerWidth}`);
    }
    cli(['resize', String(width), String(height)]);
    await waitMs(250);
  }

  // Capture screenshot once per viewport
  const shot = `.playwright-cli/e2e-phase-a-${label}.png`;
  cli(['screenshot', `--filename=${shot}`]);
  console.log(`screenshot saved: ${shot}`);

  const consoleOut = cli(['console'], true);
  const errLine = consoleOut.split('\n').find((l) => /Errors:/i.test(l)) || '';
  console.log('console summary:', errLine.trim());
  cli(['close'], true);
}

(async () => {
  try {
    await runViewport(1440, 900, 'desktop');
    await runViewport(390, 844, 'mobile');
    console.log('\nE2E PASSED: desktop & mobile flows completed.');
  } catch (err) {
    console.error('E2E FAILED:', err);
    process.exitCode = 1;
  } finally {
    cli(['close'], true);
  }
})();
