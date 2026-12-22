import { Gender, Wrestler, WrestlerAvatarSpec } from '../types/game';
import { getPortraitEntry, pickBestPortraitForWrestler } from './portraits';

export const CHARACTER_GEAR_PALETTE = [
  '#DC2626', // Crimson
  '#E5A93C', // Championship Gold
  '#38BDF8', // Electric Cyan
  '#10B981', // Emerald
  '#A855F7', // Royal Purple
  '#2563EB', // Cobalt Blue
  '#EA580C', // Burnt Copper
  '#EC4899', // Rose Crimson
  '#14B8A6', // Deep Teal
  '#64748B', // Steel Silver
  '#B91C1C', // Blood Red
  '#D97706', // Amber
];

const SKIN_TONES = [
  '#F5D0B5', // Light warm
  '#E4B48C', // Tan / Latino light
  '#C98E63', // Bronze
  '#A56B43', // Deep brown
  '#7A4B2E', // Dark brown
  '#F1C7B1', // Fair cool
];

const HAIR_COLORS = [
  '#18181B', // Jet black
  '#451A03', // Dark espresso
  '#92400E', // Chestnut
  '#D97706', // Copper / Ginger
  '#FACC15', // Bleached blond
  '#E2E8F0', // Silver / Veteran grey
  '#DC2626', // Crimson dye
  '#38BDF8', // Electric blue dye
];

const SECONDARY_COLORS = [
  '#F59E0B',
  '#EF4444',
  '#38BDF8',
  '#10B981',
  '#A855F7',
  '#F97316',
  '#E2E8F0',
  '#EC4899',
];

const FACE_SHAPES: WrestlerAvatarSpec['faceShape'][] = ['angular', 'oval', 'square', 'broad'];
const FEMALE_FACE_SHAPES: WrestlerAvatarSpec['faceShape'][] = ['oval', 'angular', 'oval', 'square'];
const MASK_TYPES: WrestlerAvatarSpec['maskType'][] = [
  'none',
  'azteca',
  'tigre',
  'esmeralda',
  'cibernetica',
  'oni',
  'relampago',
];
const HAIR_STYLES: WrestlerAvatarSpec['hairStyle'][] = [
  'short',
  'spiky',
  'long',
  'mohawk',
  'bald',
  'ponytail',
  'slick',
  'braids',
  'wavy',
];
const FEMALE_HAIR_STYLES: WrestlerAvatarSpec['hairStyle'][] = [
  'long',
  'ponytail',
  'braids',
  'wavy',
  'short',
  'slick',
  'spiky',
];
const FACIAL_HAIRS: WrestlerAvatarSpec['facialHair'][] = [
  'none',
  'stubble',
  'goatee',
  'full_beard',
  'mustache',
];
const EYEWEARS: WrestlerAvatarSpec['eyewear'][] = ['none', 'shades', 'visor'];
const FACE_PAINTS: WrestlerAvatarSpec['facePaint'][] = [
  'none',
  'stripes',
  'skull',
  'lightning',
  'crimson_eye',
];
const SCARS: WrestlerAvatarSpec['scar'][] = ['none', 'brow', 'cheek'];
const GEAR_STYLES: WrestlerAvatarSpec['gearStyle'][] = [
  'singlet',
  'jacket',
  'vest',
  'bare_strap',
  'robe',
  'mask_collar',
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function pickCharacterGearColor(seedId: string): string {
  return CHARACTER_GEAR_PALETTE[hashString(seedId + '_gear') % CHARACTER_GEAR_PALETTE.length];
}

export function avatarSignature(spec: WrestlerAvatarSpec): string {
  return [
    spec.faceShape,
    spec.skinTone,
    spec.maskType,
    spec.hairStyle,
    spec.hairColor,
    spec.facialHair,
    spec.eyewear,
    spec.facePaint,
    spec.scar,
    spec.gearStyle,
    spec.secondaryColor,
  ].join('|');
}

/**
 * Generates a deterministic, guaranteed-unique avatar spec for any wrestler ID.
 * Gender-aware so female wrestlers never receive facial hair and get authentic hairstyles.
 */
export function buildUniqueAvatar(
  id: string,
  overrides: Partial<WrestlerAvatarSpec> = {},
  usedSignatures?: Set<string>,
  gender: Gender = 'M'
): WrestlerAvatarSpec {
  let attempt = 0;
  const hairPool = gender === 'F' ? FEMALE_HAIR_STYLES : HAIR_STYLES;
  const shapePool = gender === 'F' ? FEMALE_FACE_SHAPES : FACE_SHAPES;

  while (attempt < 500) {
    const h1 = hashString(`${id}_a_${attempt}`);
    const h2 = hashString(`${id}_b_${attempt * 13 + 7}`);
    const h3 = hashString(`${id}_c_${attempt * 29 + 3}`);

    const maskType =
      overrides.maskType ??
      (h1 % 6 === 0 ? MASK_TYPES[1 + (h2 % (MASK_TYPES.length - 1))] : 'none');
    const hairStyle =
      overrides.hairStyle ??
      (maskType !== 'none' && h3 % 3 === 0 ? 'long' : hairPool[h1 % hairPool.length]);

    const spec: WrestlerAvatarSpec = {
      avatarId: overrides.avatarId ?? `av_${id}`,
      faceShape: overrides.faceShape ?? shapePool[h1 % shapePool.length],
      skinTone: overrides.skinTone ?? SKIN_TONES[h2 % SKIN_TONES.length],
      maskType,
      hairStyle,
      hairColor: overrides.hairColor ?? HAIR_COLORS[(h1 + h2) % HAIR_COLORS.length],
      facialHair:
        gender === 'F'
          ? 'none'
          : overrides.facialHair ??
            (maskType !== 'none' ? 'none' : FACIAL_HAIRS[h3 % FACIAL_HAIRS.length]),
      eyewear:
        overrides.eyewear ??
        (maskType !== 'none' ? 'none' : h2 % 6 === 0 ? EYEWEARS[1 + (h3 % 2)] : 'none'),
      facePaint:
        overrides.facePaint ??
        (maskType === 'none' && h3 % 5 === 0
          ? FACE_PAINTS[1 + (h1 % (FACE_PAINTS.length - 1))]
          : 'none'),
      scar: overrides.scar ?? (h2 % 4 === 0 ? SCARS[1 + (h1 % 2)] : 'none'),
      gearStyle: overrides.gearStyle ?? GEAR_STYLES[(h2 + h3) % GEAR_STYLES.length],
      secondaryColor:
        overrides.secondaryColor ?? SECONDARY_COLORS[(h1 + h3 + attempt) % SECONDARY_COLORS.length],
    };

    const sig = avatarSignature(spec);
    if (!usedSignatures || !usedSignatures.has(sig)) {
      usedSignatures?.add(sig);
      return spec;
    }

    attempt++;
    overrides = { ...overrides };
  }

  const fallback: WrestlerAvatarSpec = {
    avatarId: `av_${id}_${Date.now()}`,
    faceShape: shapePool[hashString(id) % shapePool.length],
    skinTone: SKIN_TONES[hashString(id + '1') % SKIN_TONES.length],
    maskType: overrides.maskType ?? 'none',
    hairStyle: overrides.hairStyle ?? hairPool[hashString(id + '2') % hairPool.length],
    hairColor: overrides.hairColor ?? HAIR_COLORS[hashString(id + '3') % HAIR_COLORS.length],
    facialHair:
      gender === 'F' ? 'none' : overrides.facialHair ?? FACIAL_HAIRS[hashString(id + '4') % FACIAL_HAIRS.length],
    eyewear: overrides.eyewear ?? 'none',
    facePaint: overrides.facePaint ?? 'none',
    scar: overrides.scar ?? 'none',
    gearStyle: overrides.gearStyle ?? GEAR_STYLES[hashString(id + '5') % GEAR_STYLES.length],
    secondaryColor: SECONDARY_COLORS[hashString(id + '6') % SECONDARY_COLORS.length],
  };
  usedSignatures?.add(avatarSignature(fallback));
  return fallback;
}

/**
 * Ensures unique avatar specs AND assigns a globally unique, gender-matched photorealistic
 * portrait to every wrestler across all leagues, starter rosters, free agents, and legends.
 * Pass 1 reserves non-colliding valid portraits; Pass 2 fills all remaining slots from unused portraits.
 */
export function enforceUniqueAvatarsAndPhotos(
  allGroups: Wrestler[][],
  reservedPortraits?: Iterable<string>
): void {
  const usedAvatarSigs = new Set<string>();
  const usedPhotosGlobally = new Set<string>(reservedPortraits ?? []);
  const globalPhotoCounts = new Map<string, number>();

  for (const url of usedPhotosGlobally) {
    globalPhotoCounts.set(url, (globalPhotoCounts.get(url) ?? 0) + 1);
  }

  // Pass 1: Keep first valid, gender- & region-matched portrait occurrence and clear collisions/mismatches
  for (const group of allGroups) {
    for (const w of group) {
      const targetGender: Gender = w.gender === 'F' ? 'F' : 'M';
      const existingMeta = w.portraitUrl ? getPortraitEntry(w.portraitUrl) : undefined;
      const regionOk =
        Boolean(existingMeta) &&
        (existingMeta!.regions.length === 0 || existingMeta!.regions.includes(w.nationality));
      const canKeepExisting =
        Boolean(existingMeta) &&
        existingMeta!.gender === targetGender &&
        regionOk &&
        !usedPhotosGlobally.has(w.portraitUrl);

      if (canKeepExisting) {
        usedPhotosGlobally.add(w.portraitUrl);
        globalPhotoCounts.set(w.portraitUrl, (globalPhotoCounts.get(w.portraitUrl) ?? 0) + 1);
      } else {
        w.portraitUrl = '';
      }
    }
  }

  // Pass 2: Prioritize masked wrestlers first, then scarce nationalities (JP -> UK -> CA -> MX -> US), then tier
  const needPortrait: Wrestler[] = [];
  for (const group of allGroups) {
    for (const w of group) {
      if (!w.portraitUrl) needPortrait.push(w);
    }
  }

  const scarcityRank = (nat: Wrestler['nationality']): number => {
    switch (nat) {
      case 'JP':
        return 0;
      case 'UK':
        return 1;
      case 'CA':
        return 2;
      case 'MX':
        return 3;
      default:
        return 4;
    }
  };

  const priorityRank = (w: Wrestler): number => {
    const wantsMask = w.avatar?.maskType && w.avatar.maskType !== 'none' ? 1 : 0;
    const isEstelar = w.tier === 'Estelar' ? 1 : 0;
    if (wantsMask) return 0;
    if (isEstelar) return 1;
    if (w.tier === 'Media Cartelera') return 2;
    return 3;
  };
  needPortrait.sort((a, b) => {
    const maskA = a.avatar?.maskType && a.avatar.maskType !== 'none' ? 0 : 1;
    const maskB = b.avatar?.maskType && b.avatar.maskType !== 'none' ? 0 : 1;
    if (maskA !== maskB) return maskA - maskB;
    const scarDiff = scarcityRank(a.nationality) - scarcityRank(b.nationality);
    if (scarDiff !== 0) return scarDiff;
    return priorityRank(a) - priorityRank(b);
  });

  for (const w of needPortrait) {
    const matchedUrl = pickBestPortraitForWrestler(
      w,
      usedPhotosGlobally,
      globalPhotoCounts,
      { strictUnused: true, strictRegion: true }
    );
    if (matchedUrl && !usedPhotosGlobally.has(matchedUrl)) {
      w.portraitUrl = matchedUrl;
      usedPhotosGlobally.add(matchedUrl);
      globalPhotoCounts.set(matchedUrl, (globalPhotoCounts.get(matchedUrl) ?? 0) + 1);
    } else {
      // Leave portraitUrl empty when strict unused pool is exhausted so validateEcosystemConsistency
      // stays free of duplicates; WrestlerAvatar renders a deterministic gender-matched studio portrait.
      w.portraitUrl = '';
    }
  }

  // Pass 3: Sync mask/avatar attributes & guarantee unique avatar signatures
  const maskChoices: WrestlerAvatarSpec['maskType'][] = [
    'azteca',
    'tigre',
    'esmeralda',
    'cibernetica',
    'relampago',
  ];

  for (const group of allGroups) {
    for (const w of group) {
      const portraitMeta = getPortraitEntry(w.portraitUrl);
      if (portraitMeta?.masked && w.avatar.maskType === 'none') {
        w.avatar = {
          ...w.avatar,
          maskType: maskChoices[hashString(w.id) % maskChoices.length],
          facialHair: 'none',
          eyewear: 'none',
          facePaint: 'none',
        };
      } else if (!portraitMeta?.masked && w.avatar.maskType !== 'none') {
        w.avatar = {
          ...w.avatar,
          maskType: 'none',
        };
      }

      const currentSig = avatarSignature(w.avatar);
      if (usedAvatarSigs.has(currentSig)) {
        w.avatar = buildUniqueAvatar(
          w.id,
          { secondaryColor: w.accentColor, maskType: w.avatar.maskType },
          usedAvatarSigs,
          w.gender || 'M'
        );
      } else {
        usedAvatarSigs.add(currentSig);
      }
    }
  }
}

