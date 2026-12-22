#!/usr/bin/env node
/**
 * Phase 1.3 & 1.5 — Identity Audit & Catalog JSON Generator
 * Generates:
 *  - docs/render-factory/identity/<id>.json for ALL wrestlers in the catalog
 *  - docs/visual/renders/audit_13_existing.png contact sheet (portrait | render)
 *  - docs/render-factory/review.md (duplicates, missing paths, mismatches)
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const ROOT = process.cwd();
const IDENTITY_DIR = path.join(ROOT, 'docs', 'render-factory', 'identity');
const RENDERS_FULL_DIR = path.join(ROOT, 'src', 'assets', 'renders', 'full');
const VISUAL_RENDERS_DIR = path.join(ROOT, 'docs', 'visual', 'renders');
const REVIEW_FILE = path.join(ROOT, 'docs', 'render-factory', 'review.md');
const APPROVED_FILE = path.join(ROOT, 'docs', 'render-factory', 'identity-decisions.json');

fs.mkdirSync(IDENTITY_DIR, { recursive: true });
fs.mkdirSync(VISUAL_RENDERS_DIR, { recursive: true });

// Authoritative dump from real ecosystem
const dumpScript = `
import { buildOfficialCompaniesEcosystem, buildExtendedFreeAgentPool } from './src/data/ecosystemGenerator';
import { INITIAL_RETIRED_LEGENDS, STARTER_ROSTER, FREE_AGENT_POOL } from './src/data/wrestlers';
import { PORTRAIT_LIBRARY } from './src/data/portraits';

const leagues = buildOfficialCompaniesEcosystem(1);
const leagueWrestlers = leagues.flatMap(l => (l.roster || []).map(w => ({
  ...w,
  __source: 'league:' + l.id,
  __companyName: l.name,
  __isChamp: (l.championships || []).some(c => c.championId === w.id || c.holderId === w.id || c.holderPartnerId === w.id),
})));
const usedNames = new Set(leagueWrestlers.map(w => w.name.toLowerCase()));
const extFree = buildExtendedFreeAgentPool(usedNames, 1).map(w => ({ ...w, __source: 'free_agent_ext', __companyName: 'Agentes Libres', __isChamp: false }));
const baseFree = FREE_AGENT_POOL.map(w => ({ ...w, __source: 'free_agent_base', __companyName: 'Agentes Libres', __isChamp: false }));
const starter = STARTER_ROSTER.map(w => ({ ...w, __source: 'starter_custom', __companyName: 'Plantilla Base Custom', __isChamp: false }));
const legends = INITIAL_RETIRED_LEGENDS.map(w => ({ ...w, __source: 'legend', __companyName: 'Salón de Leyendas', __isChamp: false }));

const portraitMap = new Map();
for (const p of PORTRAIT_LIBRARY) {
  portraitMap.set(p.url, p);
}

const out = [];
const seen = new Set();
for (const w of [...leagueWrestlers, ...extFree, ...baseFree, ...starter, ...legends]) {
  if (seen.has(w.id)) continue;
  seen.add(w.id);
  const pMeta = portraitMap.get(w.portraitUrl) || null;
  out.push({
    id: w.id,
    name: w.name,
    nickname: w.nickname || w.alias || '',
    source: w.__source,
    companyName: w.__companyName,
    isChampion: Boolean(w.__isChamp),
    popularity: w.popularity || 50,
    gender: w.gender,
    age: w.age,
    nationality: w.nationality,
    style: w.style,
    alignment: w.alignment,
    tier: w.tier,
    accentColor: w.accentColor,
    portraitUrl: w.portraitUrl || '',
    avatar: w.avatar || {},
    portraitMeta: pMeta ? {
      gender: pMeta.gender,
      masked: Boolean(pMeta.masked),
      regions: pMeta.regions || [],
      archetypes: pMeta.archetypes || pMeta.styles || [],
      label: pMeta.label || pMeta.id || '',
    } : null,
  });
}
console.log(JSON.stringify({ totalLeagues: leagues.length, portraitLibraryCount: PORTRAIT_LIBRARY.length, wrestlers: out }));
`;

const raw = execFileSync('npx', ['tsx', '-e', dumpScript], {
  cwd: ROOT,
  encoding: 'utf8',
  maxBuffer: 24 * 1024 * 1024,
});
const data = JSON.parse(raw);

// Load explicit identity decisions (approved / mismatch)
const decisions = fs.existsSync(APPROVED_FILE)
  ? JSON.parse(fs.readFileSync(APPROVED_FILE, 'utf8'))
  : {};

function ageBracket(age) {
  if (age <= 22) return '18-22';
  if (age <= 27) return '23-27';
  if (age <= 34) return '28-34';
  if (age <= 42) return '35-42';
  return '43+';
}

const existingRenderFiles = fs.existsSync(RENDERS_FULL_DIR)
  ? fs.readdirSync(RENDERS_FULL_DIR).filter((f) => f.endsWith('.webp')).map((f) => f.replace(/\.webp$/, ''))
  : [];
const existingRenderSet = new Set(existingRenderFiles);

const portraitUsage = new Map();
const missingPortraits = [];
const genderMismatches = [];
const maskMismatches = [];
const emptyPortraits = [];
const identitySummary = [];

for (const w of data.wrestlers) {
  const av = w.avatar || {};
  const pm = w.portraitMeta;
  const pUrl = w.portraitUrl || '';
  const pAbs = pUrl ? path.join(ROOT, pUrl.replace(/^\//, '')) : '';
  const pExists = Boolean(pUrl && fs.existsSync(pAbs));

  if (!pUrl) emptyPortraits.push({ id: w.id, name: w.name });
  else if (!pExists) missingPortraits.push({ id: w.id, name: w.name, portraitUrl: pUrl });

  if (pUrl) {
    const arr = portraitUsage.get(pUrl) || [];
    arr.push(`${w.id} (${w.name})`);
    portraitUsage.set(pUrl, arr);
  }

  const discrepancies = [];
  if (pm) {
    if (pm.gender && pm.gender !== w.gender) {
      discrepancies.push(`gender: wrestler=${w.gender} vs portrait=${pm.gender}`);
      genderMismatches.push({ id: w.id, name: w.name, wrestlerGender: w.gender, portraitGender: pm.gender, portraitUrl: pUrl });
    }
    const avatarMasked = Boolean(av.maskType && av.maskType !== 'none');
    if (pm.masked !== avatarMasked) {
      discrepancies.push(`mask: avatar=${av.maskType || 'none'} vs portraitMasked=${pm.masked}`);
      maskMismatches.push({ id: w.id, name: w.name, maskType: av.maskType || 'none', portraitMasked: pm.masked, portraitUrl: pUrl });
    }
  }

  const dec = decisions[w.id];
  let identityStatus = 'pending';
  let identityReason = '';
  if (dec && dec.status) {
    identityStatus = dec.status;
    identityReason = dec.reason || '';
  } else if (existingRenderSet.has(w.id)) {
    identityStatus = 'pending';
    identityReason = 'Existing render awaiting visual identity sign-off';
  }

  const identityDoc = {
    id: w.id,
    name: w.name,
    source: w.source,
    companyName: w.companyName,
    portraitUrl: pUrl,
    portraitExists: pExists,
    hasFullBodyRender: existingRenderSet.has(w.id),
    identityStatus,
    identityReason,
    attributes: {
      gender: w.gender,
      age: w.age,
      ageBracket: ageBracket(w.age),
      nationality: w.nationality,
      skinTone: av.skinTone || 'unspecified',
      hairColor: av.hairColor || 'unspecified',
      hairStyle: av.hairStyle || 'unspecified',
      hairLength: av.hairStyle === 'bald' ? 'none' : av.hairStyle === 'long' || av.hairStyle === 'ponytail' || av.hairStyle === 'braids' ? 'long' : 'short-medium',
      facialHair: av.facialHair || 'none',
      eyewear: av.eyewear || 'none',
      mask: {
        masked: Boolean(av.maskType && av.maskType !== 'none'),
        maskType: av.maskType || 'none',
        primaryColor: w.accentColor || '#E5A93C',
        secondaryColor: av.secondaryColor || '#1E293B',
      },
      facePaint: av.facePaint || 'none',
      scar: av.scar || 'none',
      attireHints: {
        style: w.style,
        alignment: w.alignment,
        gearStyle: av.gearStyle || 'classic',
        accentColor: w.accentColor || '#E5A93C',
        secondaryColor: av.secondaryColor || '#1E293B',
      },
    },
    avatarValidation: {
      valid: discrepancies.length === 0,
      discrepancies,
    },
  };

  fs.writeFileSync(path.join(IDENTITY_DIR, `${w.id}.json`), JSON.stringify(identityDoc, null, 2), 'utf8');
  identitySummary.push({ id: w.id, name: w.name, status: identityStatus, discrepancies: discrepancies.length });
}

// Duplicates check
const duplicates = [...portraitUsage.entries()]
  .filter(([, users]) => users.length > 1)
  .sort((a, b) => b[1].length - a[1].length);

// Build side-by-side contact sheet for existing renders (or rejected renders if already moved)
const REJECTED_DIR = path.join(ROOT, 'src', 'assets', 'renders', '_rejected', 'full');
const knownAuditIds = new Set(existingRenderFiles);
if (fs.existsSync(REJECTED_DIR)) {
  for (const f of fs.readdirSync(REJECTED_DIR)) {
    if (f.endsWith('.webp')) knownAuditIds.add(f.replace(/\.webp$/, ''));
  }
}

const auditIds = [...knownAuditIds].sort();
if (auditIds.length > 0) {
  const cellW = 420;
  const cellH = 260;
  const cols = 2;
  const rows = Math.ceil(auditIds.length / cols);
  const composites = [];

  for (let i = 0; i < auditIds.length; i++) {
    const id = auditIds[i];
    const w = data.wrestlers.find((x) => x.id === id);
    const col = i % cols;
    const row = Math.floor(i / cols);
    const left = col * cellW;
    const top = row * cellH;

    const pPath = w?.portraitUrl ? path.join(ROOT, w.portraitUrl.replace(/^\//, '')) : '';
    const rPath = fs.existsSync(path.join(RENDERS_FULL_DIR, `${id}.webp`))
      ? path.join(RENDERS_FULL_DIR, `${id}.webp`)
      : path.join(REJECTED_DIR, `${id}.webp`);

    if (pPath && fs.existsSync(pPath)) {
      const pBuf = await sharp(pPath).resize(190, 220, { fit: 'cover', position: 'top' }).png().toBuffer();
      composites.push({ input: pBuf, left: left + 10, top: top + 28 });
    }
    if (fs.existsSync(rPath)) {
      const rBuf = await sharp(rPath).resize(190, 220, { fit: 'contain', background: { r: 14, g: 19, b: 29, alpha: 1 } }).png().toBuffer();
      composites.push({ input: rBuf, left: left + 210, top: top + 28 });
    }
    const labelText = `${id} · ${w?.name || 'unknown'} (${decisions[id]?.status || 'pending'})`;
    const svgLabel = Buffer.from(
      `<svg width="${cellW}" height="26"><rect width="${cellW}" height="26" fill="#141923"/><text x="10" y="18" font-family="sans-serif" font-size="13" font-weight="bold" fill="#E5A93C">${labelText.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></svg>`
    );
    const labelPng = await sharp(svgLabel).png().toBuffer();
    composites.push({ input: labelPng, left, top });
  }

  await sharp({
    create: {
      width: cols * cellW,
      height: rows * cellH,
      channels: 4,
      background: { r: 11, g: 14, b: 20, alpha: 1 },
    },
  })
    .composite(composites)
    .png()
    .toFile(path.join(VISUAL_RENDERS_DIR, 'audit_13_existing.png'));
}

// Write review.md
const approvedCount = identitySummary.filter((x) => x.status === 'approved').length;
const mismatchCount = identitySummary.filter((x) => x.status === 'mismatch').length;
const pendingCount = identitySummary.filter((x) => x.status === 'pending').length;

const md = [
  '# Auditoría de Identidades Visuales — RingSide GM',
  '',
  `- Generado: \`${new Date().toISOString()}\``,
  `- Total luchadores únicos en catálogo: **${data.wrestlers.length}**`,
  `- Retratos en biblioteca: **${data.portraitLibraryCount}**`,
  `- Estado de identidad (renders cuerpo completo): **${approvedCount} approved**, **${mismatchCount} mismatch**, **${pendingCount} pending**`,
  `- Rutas de retrato vacías: **${emptyPortraits.length}**`,
  `- Rutas de retrato inexistentes: **${missingPortraits.length}**`,
  `- Retratos reutilizados (duplicados): **${duplicates.length}**`,
  `- Discrepancias de género (avatar vs metadatos de retrato): **${genderMismatches.length}**`,
  `- Discrepancias de máscara (avatar vs metadatos de retrato): **${maskMismatches.length}**`,
  '',
  '## 1. Decisiones sobre los renders existentes',
  '',
  '| ID | Nombre | Estado | Motivo |',
  '| :--- | :--- | :---: | :--- |',
  ...auditIds.map((id) => {
    const w = data.wrestlers.find((x) => x.id === id);
    const d = decisions[id] || { status: 'pending', reason: 'Pendiente de revisión visual' };
    return `| \`${id}\` | ${w?.name || '?'} | \`${d.status}\` | ${d.reason || '-'} |`;
  }),
  '',
  '## 2. Rutas de retrato inexistentes o vacías',
  '',
  ...(missingPortraits.length === 0 && emptyPortraits.length === 0
    ? ['Sin incidencias detectadas.']
    : [
        ...emptyPortraits.map((x) => `- VACÍA: \`${x.id}\` (${x.name})`),
        ...missingPortraits.map((x) => `- INEXISTENTE: \`${x.id}\` (${x.name}) → \`${x.portraitUrl}\``),
      ]),
  '',
  '## 3. Discrepancias de género (NO modificadas automáticamente)',
  '',
  ...(genderMismatches.length === 0
    ? ['Sin incidencias detectadas.']
    : genderMismatches.map((x) => `- \`${x.id}\` (${x.name}): luchador=\`${x.wrestlerGender}\` vs retrato=\`${x.portraitGender}\` (\`${x.portraitUrl}\`)`)),
  '',
  '## 4. Discrepancias de máscara (NO modificadas automáticamente)',
  '',
  ...(maskMismatches.length === 0
    ? ['Sin incidencias detectadas.']
    : maskMismatches.map((x) => `- \`${x.id}\` (${x.name}): avatar=\`${x.maskType}\` vs retratoMasked=\`${x.portraitMasked}\` (\`${x.portraitUrl}\`)`)),
  '',
  '## 5. Retratos duplicados (reutilizados por más de un luchador)',
  '',
  ...(duplicates.length === 0
    ? ['Sin duplicados detectados.']
    : duplicates.slice(0, 50).map(([url, users]) => `- \`${url}\` (${users.length}×): ${users.join(', ')}`)),
  '',
];

fs.writeFileSync(REVIEW_FILE, md.join('\n'), 'utf8');
console.log(
  `OK: Audited ${data.wrestlers.length} identities (approved=${approvedCount}, mismatch=${mismatchCount}, pending=${pendingCount}, dupes=${duplicates.length}, missing=${missingPortraits.length}, genderDiff=${genderMismatches.length}, maskDiff=${maskMismatches.length}).`
);
