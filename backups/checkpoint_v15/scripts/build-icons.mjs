#!/usr/bin/env node
/**
 * Build-time icon rasterizer (zero SVG shipped in app).
 * Reads SVG sources ONLY from node_modules/lucide-static/icons/ (devDependency)
 * and rasterizes each icon used in src/ to a crisp 96x96 white-on-transparent PNG
 * in src/assets/icons/, then generates src/components/ui/icons.tsx.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'src');
const LUCIDE_ICONS_DIR = path.join(ROOT, 'node_modules', 'lucide-static', 'icons');
const OUT_ICONS_DIR = path.join(ROOT, 'src', 'assets', 'icons');
const OUT_MODULE = path.join(ROOT, 'src', 'components', 'ui', 'icons.tsx');

const ICON_SIZE = 96;

// Known Lucide PascalCase -> lucide-static kebab-case aliases
const MANUAL_ALIASES = {
  AlertTriangle: 'triangle-alert',
  BarChart3: 'chart-column',
  CheckCircle2: 'circle-check',
  CheckSquare: 'square-check-big',
  XCircle: 'circle-x',
  ArrowLeftRight: 'arrow-left-right',
  ArrowRightLeft: 'arrow-right-left',
  ArrowUpDown: 'arrow-up-down',
  ArrowUpRight: 'arrow-up-right',
  ArrowDownRight: 'arrow-down-right',
  Building2: 'building-2',
  Table2: 'table-2',
  Trash2: 'trash-2',
  Volume2: 'volume-2',
  VolumeX: 'volume-x',
  PanelLeftClose: 'panel-left-close',
  PanelLeftOpen: 'panel-left-open',
  MessageSquarePlus: 'message-square-plus',
  MessageSquareQuote: 'message-square-quote',
  BriefcaseMedical: 'briefcase-medical',
  CalendarClock: 'calendar-clock',
  CircleDot: 'circle-dot',
  DollarSign: 'dollar-sign',
  FastForward: 'fast-forward',
  FileSearch: 'file-search',
  FileSignature: 'file-signature',
  FileText: 'file-text',
  FileWarning: 'file-warning',
  FolderOpen: 'folder-open',
  GraduationCap: 'graduation-cap',
  GripVertical: 'grip-vertical',
  HeartHandshake: 'heart-handshake',
  HeartPulse: 'heart-pulse',
  LayoutDashboard: 'layout-dashboard',
  LayoutGrid: 'layout-grid',
  LogOut: 'log-out',
  MapPin: 'map-pin',
  PlaneTakeoff: 'plane-takeoff',
  RefreshCw: 'refresh-cw',
  RotateCcw: 'rotate-ccw',
  ShieldAlert: 'shield-alert',
  ShieldCheck: 'shield-check',
  ShieldOff: 'shield-off',
  ShoppingBag: 'shopping-bag',
  StepForward: 'step-forward',
  TrendingUp: 'trending-up',
  UserCheck: 'user-check',
  UserMinus: 'user-minus',
  UserPlus: 'user-plus',
  WifiOff: 'wifi-off',
  BookOpen: 'book-open',
  Dices: 'dices',
};

function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function toKebab(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Za-z])([0-9]+)/g, '$1-$2')
    .toLowerCase();
}

function collectUsedIcons() {
  const used = new Set();
  const importRe = /import\s+(?:type\s+)?\{([^}]+)\}\s+from\s+['"](?:lucide-react|\.\.?\/(?:.*\/)?ui\/icons(?:\.tsx)?)['"]/g;
  for (const file of walk(SRC_DIR)) {
    if (file === OUT_MODULE) continue;
    const text = fs.readFileSync(file, 'utf8');
    let m;
    while ((m = importRe.exec(text)) !== null) {
      for (const raw of m[1].split(',')) {
        const cleaned = raw.trim().replace(/^type\s+/, '');
        if (!cleaned) continue;
        const orig = cleaned.split(/\s+as\s+/)[0].trim();
        if (!orig || orig === 'Icon' || orig === 'IconProps' || orig === 'IconComponent' || orig === 'LucideIcon') {
          continue;
        }
        if (/^[A-Z]/.test(orig)) used.add(orig);
      }
    }
  }
  return [...used].sort();
}

function resolveLucideSvgFile(pascalName) {
  const candidates = [
    toKebab(pascalName),
    MANUAL_ALIASES[pascalName],
    pascalName.toLowerCase(),
  ].filter(Boolean);

  for (const cand of candidates) {
    const full = path.join(LUCIDE_ICONS_DIR, `${cand}.svg`);
    if (fs.existsSync(full)) return { key: cand, file: full };
  }
  return null;
}

async function rasterizeIcon(svgFile, outPngPath) {
  let raw = fs.readFileSync(svgFile, 'utf8');
  // Force white stroke, thicker weight slightly for razor-sharp alpha masks at small sizes
  raw = raw
    .replace(/class="[^"]*"/g, '')
    .replace(/stroke="currentColor"/g, 'stroke="#FFFFFF"')
    .replace(/fill="currentColor"/g, 'fill="#FFFFFF"')
    .replace(/stroke-width="2"/g, 'stroke-width="2.15"')
    .replace(/width="24"/g, `width="${ICON_SIZE}"`)
    .replace(/height="24"/g, `height="${ICON_SIZE}"`);

  // Safety check in case icon had no explicit stroke color
  if (!raw.includes('stroke="#FFFFFF"') && !raw.includes('fill="#FFFFFF"')) {
    raw = raw.replace('<svg ', '<svg stroke="#FFFFFF" ');
  }

  await sharp(Buffer.from(raw))
    .resize(ICON_SIZE, ICON_SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9, palette: false })
    .toFile(outPngPath);
}

async function main() {
  if (!fs.existsSync(LUCIDE_ICONS_DIR)) {
    throw new Error(`lucide-static icons dir missing: ${LUCIDE_ICONS_DIR}`);
  }

  // Also ensure the set of icons always includes previously generated ones if codemod already ran
  const used = collectUsedIcons();
  if (used.length === 0) {
    throw new Error('No icons discovered across src/.');
  }

  fs.mkdirSync(OUT_ICONS_DIR, { recursive: true });
  const missing = [];
  const entries = [];

  for (const pascalName of used) {
    const resolved = resolveLucideSvgFile(pascalName);
    if (!resolved) {
      missing.push(pascalName);
      continue;
    }
    const pngName = `${resolved.key}.png`;
    const outPng = path.join(OUT_ICONS_DIR, pngName);
    await rasterizeIcon(resolved.file, outPng);
    entries.push({ pascalName, key: resolved.key, pngName });
  }

  if (missing.length > 0) {
    console.error('Missing lucide-static SVG entries for:', missing.join(', '));
    process.exit(1);
  }

  const importsBlock = entries
    .map((e, i) => `import icon_${i} from '../../assets/icons/${e.pngName}';`)
    .join('\n');

  const exportsBlock = entries
    .map(
      (e, i) =>
        `export const ${e.pascalName}: IconComponent = createIcon(icon_${i}, '${e.key}');`
    )
    .join('\n');

  const moduleCode = `// AUTO-GENERATED by scripts/build-icons.mjs — DO NOT EDIT BY HAND.
// Renders raster PNG masks via CSS mask-image + currentColor (zero SVG in DOM).
import React from 'react';
${importsBlock}

export interface IconProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  size?: number | string;
  strokeWidth?: number | string;
  absoluteStrokeWidth?: boolean;
}

export type IconComponent = React.FC<IconProps>;
export type LucideIcon = IconComponent;

function resolveDimension(size?: number | string): string | undefined {
  if (size === undefined) return undefined;
  return typeof size === 'number' ? \`\${size}px\` : size;
}

export interface BaseIconProps extends IconProps {
  src: string;
  name?: string;
}

export const Icon: React.FC<BaseIconProps> = ({
  src,
  name,
  size,
  className = '',
  style,
  strokeWidth: _strokeWidth,
  absoluteStrokeWidth: _absoluteStrokeWidth,
  'aria-label': ariaLabel,
  ...rest
}) => {
  const dim = resolveDimension(size);
  const hasLabel = Boolean(ariaLabel);
  return (
    <span
      {...rest}
      role={hasLabel ? 'img' : undefined}
      aria-label={ariaLabel}
      aria-hidden={hasLabel ? undefined : true}
      data-icon={name}
      className={\`rs-icon inline-block shrink-0 align-middle \${className}\`.trim()}
      style={{
        width: dim,
        height: dim,
        WebkitMaskImage: \`url(\${src})\`,
        maskImage: \`url(\${src})\`,
        ...style,
      }}
    />
  );
};

function createIcon(src: string, key: string): IconComponent {
  const Component: IconComponent = (props) => <Icon {...props} src={src} name={key} />;
  Component.displayName = \`Icon(\${key})\`;
  return Component;
}

${exportsBlock}
`;

  fs.mkdirSync(path.dirname(OUT_MODULE), { recursive: true });
  fs.writeFileSync(OUT_MODULE, moduleCode, 'utf8');
  console.log(`OK: Rasterized ${entries.length} icons to src/assets/icons/ and generated src/components/ui/icons.tsx.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
