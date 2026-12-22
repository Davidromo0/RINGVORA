#!/usr/bin/env node
/**
 * Builds docs/render-factory/ (queue.json, STYLE_GUIDE.md, BATCHES.md)
 * directly from the real Remix RingSide GM ecosystem (zero fake data).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const FACTORY_DIR = path.join(ROOT, 'docs', 'render-factory');
const RENDERS_FULL_DIR = path.join(ROOT, 'src', 'assets', 'renders', 'full');

fs.mkdirSync(FACTORY_DIR, { recursive: true });

// Extract exact universe data using tsx so types/generators stay authoritative
const dumpScript = `
import { buildOfficialCompaniesEcosystem, buildExtendedFreeAgentPool } from './src/data/ecosystemGenerator';
import { INITIAL_RETIRED_LEGENDS, STARTER_ROSTER, FREE_AGENT_POOL } from './src/data/wrestlers';
import { PORTRAIT_LIBRARY } from './src/data/portraits';
import { GM_PORTRAIT_LIBRARY } from './src/data/gms';

const leagues = buildOfficialCompaniesEcosystem(1);
const leagueWrestlers = leagues.flatMap(l => (l.roster || []).map(w => ({ ...w, __source: 'league:' + l.id, __companyName: l.name, __companyShort: l.shortCode, __isChamp: (l.championships || []).some(c => c.championId === w.id) })));
const usedNames = new Set(leagueWrestlers.map(w => w.name.toLowerCase()));
const extFree = buildExtendedFreeAgentPool(usedNames, 1).map(w => ({ ...w, __source: 'free_agent_ext', __companyName: 'Agentes Libres', __companyShort: 'FA', __isChamp: false }));
const baseFree = FREE_AGENT_POOL.map(w => ({ ...w, __source: 'free_agent_base', __companyName: 'Agentes Libres', __companyShort: 'FA', __isChamp: false }));
const starter = STARTER_ROSTER.map(w => ({ ...w, __source: 'starter_custom', __companyName: 'Plantilla Base Custom', __companyShort: 'CST', __isChamp: false }));
const legends = INITIAL_RETIRED_LEGENDS.map(w => ({ ...w, __source: 'legend', __companyName: 'Salón de Leyendas', __companyShort: 'LEG', __isChamp: false }));

const pick = (w) => ({
  id: w.id,
  name: w.name,
  gender: w.gender,
  nationality: w.nationality,
  age: w.age,
  style: w.style,
  alignment: w.alignment,
  tier: w.tier,
  accentColor: w.accentColor,
  maskType: w.avatar?.maskType || 'none',
  hairColor: w.avatar?.hairColor || '',
  skinTone: w.avatar?.skinTone || '',
  portraitUrl: w.portraitUrl || '',
  source: w.__source,
  companyName: w.__companyName,
  companyShort: w.__companyShort,
  isChampion: Boolean(w.__isChamp),
});

console.log(JSON.stringify({
  leagueCount: leagues.length,
  portraitLibraryCount: PORTRAIT_LIBRARY.length,
  gmPortraitCount: GM_PORTRAIT_LIBRARY.length,
  wrestlers: [...leagueWrestlers, ...extFree, ...baseFree, ...starter, ...legends].map(pick),
}));
`;

const raw = execFileSync('npx', ['tsx', '-e', dumpScript], {
  cwd: ROOT,
  encoding: 'utf8',
  maxBuffer: 16 * 1024 * 1024,
});
const data = JSON.parse(raw);

// Deduplicate by ID (keep highest-priority source)
const seen = new Set();
const uniqueWrestlers = [];
for (const w of data.wrestlers) {
  if (seen.has(w.id)) continue;
  seen.add(w.id);
  uniqueWrestlers.push(w);
}

const existingRenders = new Set(
  fs.existsSync(RENDERS_FULL_DIR)
    ? fs.readdirSync(RENDERS_FULL_DIR).filter((f) => f.endsWith('.webp')).map((f) => f.replace(/\.webp$/, ''))
    : []
);

const REGION_DESC = {
  MX: 'Mexican lucha libre',
  US: 'American pro wrestling',
  JP: 'Japanese puroresu',
  UK: 'British catch wrestling',
  CA: 'Canadian athletic pro wrestling',
};

const STYLE_BUILD = {
  Aéreo: 'lean explosive athletic high-flyer build',
  Powerhouse: 'broad muscular powerhouse heavyweight physique',
  Brawler: 'rugged battle-hardened brawler build',
  Técnico: 'toned agile technical grappler physique',
  Showman: 'charismatic sculpted main-event entertainer build',
};

function priorityFor(w) {
  if (w.isChampion) return 'P0_CHAMPION';
  if (w.tier === 'Estelar' || w.tier === 'Co-Estelar') return 'P1_MAIN_EVENT';
  if (w.source.startsWith('league:')) return 'P2_LEAGUE_ROSTER';
  if (w.source === 'legend') return 'P3_LEGEND';
  if (w.source === 'starter_custom') return 'P3_STARTER_CUSTOM';
  return 'P4_FREE_AGENT';
}

function buildPrompt(w) {
  const genderWord = w.gender === 'F' ? 'female' : 'male';
  const region = REGION_DESC[w.nationality] || 'international pro wrestling';
  const build = STYLE_BUILD[w.style] || 'athletic pro wrestler build';
  const maskPart =
    w.maskType && w.maskType !== 'none'
      ? `wearing an ornate ${w.maskType} lucha libre mask matching accent color ${w.accentColor}`
      : 'unmasked intense charismatic face, expressive eyes';
  const stance =
    w.alignment === 'Heel'
      ? 'arrogant intimidating heel stance with confident smirk or glare'
      : 'heroic determined babyface standing pose ready for battle';
  const champNote = w.isChampion ? ', prestigious leather and gold championship belt around waist' : '';

  return [
    `Photorealistic full-body studio portrait of a ${genderWord} ${region} wrestler (${w.name})`,
    build,
    `age ${w.age}`,
    maskPart,
    `custom ring attire with accent color ${w.accentColor} and metallic trim, knee pads, wrist tape, laced wrestling boots${champNote}`,
    stance,
    'facing forward three-quarter angle',
    'entire body strictly visible from top of head down to full soles of both boots with 6% margin',
    'dramatic cool arena rim lighting and crisp studio key light, ultra-detailed skin and fabric texture',
    'completely isolated on a solid pure flat chroma green #00FF00 background with zero floor shadow, zero props, zero text, zero watermarks, avoid neon #00FF00 chroma spillover on gear',
  ].join(', ');
}

const PRIORITY_ORDER = {
  P0_CHAMPION: 0,
  P1_MAIN_EVENT: 1,
  P2_LEAGUE_ROSTER: 2,
  P3_LEGEND: 3,
  P3_STARTER_CUSTOM: 4,
  P4_FREE_AGENT: 5,
};

const queueItems = uniqueWrestlers
  .map((w) => {
    const priority = priorityFor(w);
    const done = existingRenders.has(w.id);
    return {
      id: w.id,
      name: w.name,
      priority,
      source: w.source,
      company: w.companyName,
      gender: w.gender,
      nationality: w.nationality,
      style: w.style,
      tier: w.tier,
      isChampion: w.isChampion,
      accentColor: w.accentColor,
      maskType: w.maskType,
      legacyPortraitUrl: w.portraitUrl,
      outputFull: `src/assets/renders/full/${w.id}.webp`,
      outputThumb: `src/assets/renders/thumb/${w.id}.webp`,
      aspectRatio: '2:3',
      maxFullBytes: 450 * 1024,
      maxThumbBytes: 90 * 1024,
      status: done ? 'done' : 'queued',
      prompt: buildPrompt(w),
    };
  })
  .sort((a, b) => (PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]) || a.id.localeCompare(b.id));

// Add procedural rookie/academy archetype templates for newly generated wrestlers during gameplay
const ARCHETYPE_TEMPLATES = [
  { id: 'archetype_mx_flyer_m', region: 'MX', gender: 'M', style: 'Aéreo', masked: true },
  { id: 'archetype_mx_flyer_f', region: 'MX', gender: 'F', style: 'Aéreo', masked: true },
  { id: 'archetype_us_power_m', region: 'US', gender: 'M', style: 'Powerhouse', masked: false },
  { id: 'archetype_us_brawler_f', region: 'US', gender: 'F', style: 'Brawler', masked: false },
  { id: 'archetype_jp_strong_m', region: 'JP', gender: 'M', style: 'Técnico', masked: false },
  { id: 'archetype_jp_joshi_f', region: 'JP', gender: 'F', style: 'Técnico', masked: false },
  { id: 'archetype_uk_catch_m', region: 'UK', gender: 'M', style: 'Técnico', masked: false },
  { id: 'archetype_uk_heel_f', region: 'UK', gender: 'F', style: 'Showman', masked: false },
  { id: 'archetype_ca_tech_m', region: 'CA', gender: 'M', style: 'Técnico', masked: false },
  { id: 'archetype_ca_show_f', region: 'CA', gender: 'F', style: 'Showman', masked: false },
].map((t) => ({
  ...t,
  status: existingRenders.has(t.id) ? 'done' : 'queued',
  outputFull: `src/assets/renders/full/${t.id}.webp`,
  outputThumb: `src/assets/renders/thumb/${t.id}.webp`,
  prompt: `Photorealistic full-body studio portrait of a young rookie ${t.gender === 'F' ? 'female' : 'male'} ${REGION_DESC[t.region]} wrestler, ${STYLE_BUILD[t.style]}, ${t.masked ? 'wearing a sleek traditional rookie lucha mask' : 'unmasked determined young face'}, clean athletic training ring gear, neutral ready stance, full body head-to-toe with margin, solid pure flat #00FF00 chroma green background, zero text, zero shadow`,
}));

const doneCount = queueItems.filter((x) => x.status === 'done').length;
const queuedCount = queueItems.length - doneCount;

const byPriority = {};
for (const item of queueItems) {
  byPriority[item.priority] = byPriority[item.priority] || { total: 0, done: 0 };
  byPriority[item.priority].total++;
  if (item.status === 'done') byPriority[item.priority].done++;
}

const queuePayload = {
  generatedAt: new Date().toISOString(),
  stats: {
    officialLeagues: data.leagueCount,
    totalUniqueWrestlers: queueItems.length,
    archetypeTemplates: ARCHETYPE_TEMPLATES.length,
    portraitLibraryCount: data.portraitLibraryCount,
    gmPortraitCount: data.gmPortraitCount,
    doneFullBody: doneCount,
    queuedFullBody: queuedCount,
    coveragePercent: Number(((doneCount / queueItems.length) * 100).toFixed(2)),
    byPriority,
  },
  items: queueItems,
  archetypeTemplates: ARCHETYPE_TEMPLATES,
};

fs.writeFileSync(path.join(FACTORY_DIR, 'queue.json'), JSON.stringify(queuePayload, null, 2), 'utf8');

// Style Guide
const styleGuide = `# Guía de Estilo — Fábrica de Renders (RingSide GM)

- **Formato de entrega**: \`2:3\` WebP con canal alfa transparente (cero SVG).
  - **Full**: \`src/assets/renders/full/<id>.webp\` · máx. \`768×1152\` px · \`≤ 450 KB\`
  - **Thumb**: \`src/assets/renders/thumb/<id>.webp\` · \`256×384\` px · \`≤ 90 KB\`
- **Encuadre obligatorio**: cuerpo completo de la punta de la cabeza/máscara a las suelas de ambas botas, margen mínimo \`6%\`, ángulo 3/4 frontal.
- **Fondo de captura**: verde croma plano sólido \`#00FF00\` sin sombras de suelo ni accesorios externos. Evitar verde neón idéntico al croma en el vestuario (usar esmeralda oscuro/teal si el personaje lleva verde).
- **Iluminación**: key light limpia de estudio + rim light fría de arena para unificar todos los luchadores al componerse sobre fondos oscuros (\`#0B0E14\` / \`#141923\`).
- **Negative prompt base**: \`text, logo, watermark, cropped feet, cropped head, floor shadow, crowd, ring ropes, extra limbs, distorted hands, cartoon, anime, 2D flat drawing, green spill\`.
- **Procesamiento automático**:
  \`\`\`bash
  node docs/render-factory/process-render.mjs <input.jpg> <id>
  \`\`\`
  Realiza flood-fill de croma desde los 4 bordes + limpieza de bolsillos \`#00FF00\` puros + despill verde + feather 1px + recorte inteligente + generación de \`full\` y \`thumb\` WebP + verificación de presupuesto de peso.
- **Actualización de manifiesto y cobertura**:
  \`\`\`bash
  node scripts/build-asset-manifest.mjs
  node scripts/check-render-coverage.mjs
  \`\`\`
`;
fs.writeFileSync(path.join(FACTORY_DIR, 'STYLE_GUIDE.md'), styleGuide, 'utf8');

// Batches summary (6 per batch to match generate_image platform limit)
const BATCH_SIZE = 6;
const batchLines = [
  '# Lotes de Producción — Fábrica de Renders',
  '',
  `- Total luchadores únicos en cola: **${queueItems.length}** (+ **${ARCHETYPE_TEMPLATES.length}** arquetipos para novatos/academia)`,
  `- Completados (renders IA cuerpo completo): **${doneCount}** (${queuePayload.stats.coveragePercent}%)`,
  `- Pendientes: **${queuedCount}**`,
  `- Lote estándar: **${BATCH_SIZE}** renders (límite paralelo de \`generate_image\` por turno)`,
  '',
  '## Progreso por prioridad',
  '',
  '| Prioridad | Completados | Total |',
  '| :--- | :---: | :---: |',
  ...Object.entries(byPriority).map(([k, v]) => `| \`${k}\` | ${v.done} | ${v.total} |`),
  '',
  '## Próximos 5 lotes prioritarios',
  '',
];

const remaining = queueItems.filter((x) => x.status === 'queued');
for (let b = 0; b < 5 && b * BATCH_SIZE < remaining.length; b++) {
  const slice = remaining.slice(b * BATCH_SIZE, (b + 1) * BATCH_SIZE);
  batchLines.push(`### Lote ${b + 1} (${slice[0].priority})`);
  for (const item of slice) {
    batchLines.push(`- [ ] \`${item.id}\` — **${item.name}** (${item.company} · ${item.nationality} · ${item.style}${item.isChampion ? ' · Campeón' : ''})`);
  }
  batchLines.push('');
}

fs.writeFileSync(path.join(FACTORY_DIR, 'BATCHES.md'), batchLines.join('\n'), 'utf8');

console.log(
  `OK: Render queue built (${queueItems.length} unique wrestlers, ${ARCHETYPE_TEMPLATES.length} archetypes, ${doneCount} done, ${queuedCount} queued).`
);
