import { Gender, Wrestler, WrestlerAvatarSpec } from '../types/game';
import { CANONICAL_RENDER_PORTRAITS } from './canonicalRenderPortraits';
import { PORTRAIT_LIBRARY, getPortraitEntry, pickBestPortraitForWrestler } from './portraits';

// Signature portrait locks for non-render iconic free agents whose names/personas explicitly match their original art.
// Never overrides CANONICAL_RENDER_PORTRAITS (approved full-body renders are locked first in Pass 0).
const ICONIC_FREE_AGENT_PORTRAITS: Readonly<Record<string, string>> = {
  fa_1: '/src/assets/images/portraits/lucha_tiger_gold.webp', // Rey Jaguar
  fa_3: '/src/assets/images/portraits/british.webp', // Lord Alistair
  fa_12: '/src/assets/images/portraits/lucha_cyber_cyan.webp', // Espectro Cibernético
  fa_16: '/src/assets/images/roster_portraits/mt_30.webp', // Noriaki Morita (unmasked JP brawler)
};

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

  // Pass 0: Strictly lock approved full-body render owners to their canonical matched portrait first
  // so no unapproved/random wrestler can ever steal or cascade-shift an approved identity.
  const lockedWrestlers = new Set<Wrestler>();
  for (const group of allGroups) {
    for (const w of group) {
      const canonicalUrl = CANONICAL_RENDER_PORTRAITS[w.id];
      if (!canonicalUrl || usedPhotosGlobally.has(canonicalUrl)) continue;
      const targetGender: Gender = w.gender === 'F' ? 'F' : 'M';
      const meta = getPortraitEntry(canonicalUrl);
      if (meta && meta.gender === targetGender) {
        w.portraitUrl = canonicalUrl;
        usedPhotosGlobally.add(canonicalUrl);
        globalPhotoCounts.set(canonicalUrl, (globalPhotoCounts.get(canonicalUrl) ?? 0) + 1);
        lockedWrestlers.add(w);
      }
    }
  }

  // Pass 0.5: Preserve signature free-agent portraits when unused and strictly gender/region matched
  for (const group of allGroups) {
    for (const w of group) {
      if (lockedWrestlers.has(w)) continue;
      const sigUrl = ICONIC_FREE_AGENT_PORTRAITS[w.id];
      if (!sigUrl || usedPhotosGlobally.has(sigUrl)) continue;
      const targetGender: Gender = w.gender === 'F' ? 'F' : 'M';
      const meta = getPortraitEntry(sigUrl);
      const regionOk =
        Boolean(meta) && (meta!.regions.length === 0 || meta!.regions.includes(w.nationality));
      if (meta && meta.gender === targetGender && regionOk) {
        w.portraitUrl = sigUrl;
        usedPhotosGlobally.add(sigUrl);
        globalPhotoCounts.set(sigUrl, (globalPhotoCounts.get(sigUrl) ?? 0) + 1);
        lockedWrestlers.add(w);
      }
    }
  }

  // Pass 1: Keep first valid, gender-, region- & reservation-matched portrait occurrence and clear collisions/mismatches
  for (const group of allGroups) {
    for (const w of group) {
      if (lockedWrestlers.has(w)) continue;
      const targetGender: Gender = w.gender === 'F' ? 'F' : 'M';
      const existingMeta = w.portraitUrl ? getPortraitEntry(w.portraitUrl) : undefined;
      const regionOk =
        Boolean(existingMeta) &&
        (existingMeta!.regions.length === 0 || existingMeta!.regions.includes(w.nationality));
      const reservedOk =
        !existingMeta?.reservedForIds?.length || existingMeta.reservedForIds.includes(w.id);
      const canKeepExisting =
        Boolean(existingMeta) &&
        existingMeta!.gender === targetGender &&
        regionOk &&
        reservedOk &&
        !usedPhotosGlobally.has(w.portraitUrl);

      if (canKeepExisting) {
        usedPhotosGlobally.add(w.portraitUrl);
        globalPhotoCounts.set(w.portraitUrl, (globalPhotoCounts.get(w.portraitUrl) ?? 0) + 1);
      } else {
        w.portraitUrl = '';
      }
    }
  }

  // Pass 2: Prioritize canonical reserved-portrait owners first, then masked wrestlers, then scarce nationalities (JP -> UK -> CA -> MX -> US), then tier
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
      w.portraitUrl = '';
    }
  }

  // Pass 2b: Region-preserving 1-hop & 2-hop swap on non-locked wrestlers so scarce UK/CA/US slots
  // are freed using unused same-gender regional portraits (eliminates empty silhouettes cleanly).
  const stillMissing = needPortrait.filter((w) => !w.portraitUrl);
  if (stillMissing.length > 0) {
    const allMutable = allGroups.flat().filter((w) => !lockedWrestlers.has(w));
    const canHold = (
      w: Wrestler,
      url: string,
      opts?: { strictRegion?: boolean; allowUnmaskedSwap?: boolean }
    ): boolean => {
      const meta = getPortraitEntry(url);
      if (!meta) return false;
      const targetGender: Gender = w.gender === 'F' ? 'F' : 'M';
      if (meta.gender !== targetGender) return false;
      if (meta.reservedForIds?.length && !meta.reservedForIds.includes(w.id)) return false;
      if (opts?.strictRegion !== false && meta.regions.length > 0 && !meta.regions.includes(w.nationality)) {
        return false;
      }
      if (opts?.allowUnmaskedSwap === false && Boolean(meta.masked)) return false;
      return true;
    };

    const getUnusedForGender = (gender: Gender) =>
      PORTRAIT_LIBRARY.filter((p) => p.gender === gender && !usedPhotosGlobally.has(p.url));

    for (const target of stillMissing) {
      if (target.portraitUrl) continue;
      const targetGender: Gender = target.gender === 'F' ? 'F' : 'M';
      const unusedSameGender = getUnusedForGender(targetGender).filter(
        (p) => !p.reservedForIds?.length || p.reservedForIds.includes(target.id)
      );
      if (unusedSameGender.length === 0) continue;

      let resolved = false;

      // 1-hop swap: target <- h1.portraitUrl, h1 <- unused
      const tryOneHop = (requireSameMask: boolean): boolean => {
        for (const h1 of allMutable) {
          if (h1 === target || !h1.portraitUrl) continue;
          if ((h1.gender === 'F' ? 'F' : 'M') !== targetGender) continue;
          const p1 = h1.portraitUrl;
          if (!canHold(target, p1, { strictRegion: true })) continue;
          const p1Meta = getPortraitEntry(p1);
          const u = unusedSameGender.find(
            (cand) =>
              canHold(h1, cand.url, { strictRegion: true }) &&
              (!requireSameMask || Boolean(cand.masked) === Boolean(p1Meta?.masked))
          );
          if (u) {
            target.portraitUrl = p1;
            h1.portraitUrl = u.url;
            usedPhotosGlobally.add(u.url);
            globalPhotoCounts.set(u.url, (globalPhotoCounts.get(u.url) ?? 0) + 1);
            return true;
          }
        }
        return false;
      };

      if (tryOneHop(true) || tryOneHop(false)) {
        resolved = true;
      }

      // 2-hop swap: target <- h1.portraitUrl (e.g. UK/CA), h1 <- h2.portraitUrl (e.g. US <- MX unmasked), h2 <- unused (e.g. MX masked)
      if (!resolved) {
        const tryTwoHop = (keepH1Unmasked: boolean): boolean => {
          for (const h1 of allMutable) {
            if (h1 === target || !h1.portraitUrl) continue;
            if ((h1.gender === 'F' ? 'F' : 'M') !== targetGender) continue;
            const p1 = h1.portraitUrl;
            const p1Meta = getPortraitEntry(p1);
            if (!canHold(target, p1, { strictRegion: true, allowUnmaskedSwap: keepH1Unmasked ? false : undefined })) continue;
            if (keepH1Unmasked && p1Meta?.masked) continue;

            for (const h2 of allMutable) {
              if (h2 === target || h2 === h1 || !h2.portraitUrl) continue;
              if ((h2.gender === 'F' ? 'F' : 'M') !== targetGender) continue;
              const p2 = h2.portraitUrl;
              if (!canHold(h1, p2, { strictRegion: true, allowUnmaskedSwap: keepH1Unmasked ? false : undefined })) continue;

              const u = unusedSameGender.find((cand) =>
                canHold(h2, cand.url, { strictRegion: true })
              );
              if (u) {
                target.portraitUrl = p1;
                h1.portraitUrl = p2;
                h2.portraitUrl = u.url;
                usedPhotosGlobally.add(u.url);
                globalPhotoCounts.set(u.url, (globalPhotoCounts.get(u.url) ?? 0) + 1);
                return true;
              }
            }
          }
          return false;
        };

        if (tryTwoHop(true) || tryTwoHop(false)) {
          resolved = true;
        }
      }

      // Pass 2c: Last-resort unique same-gender portrait (never leave an empty silhouette when pool has unused portraits)
      if (!resolved) {
        const fallback = pickBestPortraitForWrestler(
          target,
          usedPhotosGlobally,
          globalPhotoCounts,
          { strictUnused: true, strictRegion: false }
        );
        if (fallback && !usedPhotosGlobally.has(fallback)) {
          target.portraitUrl = fallback;
          usedPhotosGlobally.add(fallback);
          globalPhotoCounts.set(fallback, (globalPhotoCounts.get(fallback) ?? 0) + 1);
        }
      }
    }
  }

  // Pass 2d: Age-stage swap — strictly pull retired legend_* (55-60yo) portraits and veteran portraits
  // off young active wrestlers (< 38) whenever an unused or older/retired donor exists.
  const allMutableAgeCheck = allGroups.flat().filter((w) => !lockedWrestlers.has(w));
  const isLegendPortrait = (url: string) => /\/legend_[^/]+\.webp$/i.test(url);
  const youngWithVet = allMutableAgeCheck
    .filter((w) => {
      if (w.retired || (w.age ?? 28) >= 38) return false;
      const meta = getPortraitEntry(w.portraitUrl);
      return Boolean(meta?.veteran || isLegendPortrait(w.portraitUrl));
    })
    .sort((a, b) => {
      const aLeg = isLegendPortrait(a.portraitUrl) ? 0 : 1;
      const bLeg = isLegendPortrait(b.portraitUrl) ? 0 : 1;
      if (aLeg !== bLeg) return aLeg - bLeg;
      return (a.age ?? 28) - (b.age ?? 28);
    });

  for (const young of youngWithVet) {
    const youngGender: Gender = young.gender === 'F' ? 'F' : 'M';
    const youngMeta = getPortraitEntry(young.portraitUrl);
    const vetUrl = young.portraitUrl;
    const youngHoldsLegend = isLegendPortrait(vetUrl);

    const regionOkFor = (nationality: string, meta: ReturnType<typeof getPortraitEntry>) =>
      !meta || meta.regions.length === 0 || meta.regions.includes(nationality as typeof meta.regions[number]);

    // 1. Prefer an unused non-veteran, non-legend portrait of same gender, mask & region
    const unusedNonVet =
      PORTRAIT_LIBRARY.find(
        (p) =>
          p.gender === youngGender &&
          !p.veteran &&
          !isLegendPortrait(p.url) &&
          !usedPhotosGlobally.has(p.url) &&
          (!p.reservedForIds?.length || p.reservedForIds.includes(young.id)) &&
          Boolean(p.masked) === Boolean(youngMeta?.masked) &&
          regionOkFor(young.nationality, p)
      ) ??
      (youngHoldsLegend
        ? PORTRAIT_LIBRARY.find(
            (p) =>
              p.gender === youngGender &&
              !isLegendPortrait(p.url) &&
              !usedPhotosGlobally.has(p.url) &&
              (!p.reservedForIds?.length || p.reservedForIds.includes(young.id)) &&
              Boolean(p.masked) === Boolean(youngMeta?.masked) &&
              regionOkFor(young.nationality, p)
          )
        : undefined);
    if (unusedNonVet) {
      usedPhotosGlobally.delete(vetUrl);
      young.portraitUrl = unusedNonVet.url;
      usedPhotosGlobally.add(unusedNonVet.url);
      globalPhotoCounts.set(unusedNonVet.url, (globalPhotoCounts.get(unusedNonVet.url) ?? 0) + 1);
      continue;
    }

    // 2. Otherwise swap with an older/retired non-locked wrestler holding a younger portrait (bilateral region check)
    const olderCandidates = allMutableAgeCheck
      .filter((other) => {
        if (other === young || !other.portraitUrl) return false;
        if ((other.gender === 'F' ? 'F' : 'M') !== youngGender) return false;
        if (!other.retired && (other.age ?? 28) < 38) return false;
        const om = getPortraitEntry(other.portraitUrl);
        if (!om || isLegendPortrait(other.portraitUrl)) return false;
        if (!youngHoldsLegend && om.veteran) return false;
        if (om.reservedForIds?.length && !om.reservedForIds.includes(young.id)) return false;
        if (youngMeta?.reservedForIds?.length && !youngMeta.reservedForIds.includes(other.id)) return false;
        if (Boolean(om.masked) !== Boolean(youngMeta?.masked)) return false;
        if (!regionOkFor(young.nationality, om)) return false;
        if (!regionOkFor(other.nationality, youngMeta)) return false;
        return true;
      })
      .sort((a, b) => {
        const vetA = getPortraitEntry(a.portraitUrl)?.veteran ? 1 : 0;
        const vetB = getPortraitEntry(b.portraitUrl)?.veteran ? 1 : 0;
        if (vetA !== vetB) return vetA - vetB;
        if (Boolean(a.retired) !== Boolean(b.retired)) return a.retired ? -1 : 1;
        return (b.age ?? 38) - (a.age ?? 38);
      });

    if (olderCandidates.length > 0) {
      const donor = olderCandidates[0];
      const donorUrl = donor.portraitUrl;
      donor.portraitUrl = vetUrl;
      young.portraitUrl = donorUrl;
    } else if (youngHoldsLegend) {
      // Fallback for retired legend portraits: swap with oldest compatible non-locked wrestler aged >= 35
      const fallbackOlder = allMutableAgeCheck
        .filter((other) => {
          if (other === young || !other.portraitUrl) return false;
          if ((other.gender === 'F' ? 'F' : 'M') !== youngGender) return false;
          if (!other.retired && (other.age ?? 28) < 35) return false;
          const om = getPortraitEntry(other.portraitUrl);
          if (!om || isLegendPortrait(other.portraitUrl)) return false;
          if (om.reservedForIds?.length && !om.reservedForIds.includes(young.id)) return false;
          if (youngMeta?.reservedForIds?.length && !youngMeta.reservedForIds.includes(other.id)) return false;
          if (Boolean(om.masked) !== Boolean(youngMeta?.masked)) return false;
          if (!regionOkFor(young.nationality, om)) return false;
          if (!regionOkFor(other.nationality, youngMeta)) return false;
          return true;
        })
        .sort((a, b) => (b.age ?? 35) - (a.age ?? 35));
      if (fallbackOlder.length > 0) {
        const donor = fallbackOlder[0];
        const donorUrl = donor.portraitUrl;
        donor.portraitUrl = vetUrl;
        young.portraitUrl = donorUrl;
      }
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

