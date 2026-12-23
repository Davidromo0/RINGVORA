/**
 * Single source of truth for wrestler visual resolution (Phase 1.4).
 * Strict identity rule:
 *  - Full-body AI render is ONLY returned when identityStatus === 'approved'.
 *  - Otherwise, fall back to the wrestler's OWN photorealistic bust portrait.
 *  - Only as a last resort return the neutral gender PNG silhouette.
 *  - NEVER substitute another wrestler's image.
 */
import { Gender, Wrestler } from '../types/game';
import {
  ASSET_MANIFEST,
  IdentityStatus,
  getFullBodyRender,
  getPlaceholderSilhouette,
  getRenderIdentityStatus,
} from '../visual/assetManifest';

export type { IdentityStatus };

export interface WrestlerVisuals {
  readonly portrait: string | null;
  readonly fullBody: string | null;
  readonly thumb: string | null;
  readonly silhouette: string;
  readonly identityStatus: IdentityStatus;
  readonly hasApprovedFullBody: boolean;
}

export type WrestlerVisualInput = Pick<Wrestler, 'name' | 'accentColor' | 'portraitUrl'> &
  Partial<Pick<Wrestler, 'id' | 'gender'>>;

/**
 * Resolves the authoritative visual assets for a wrestler.
 * Guarantees a non-approved or mismatch full-body render is never surfaced.
 */
export function getWrestlerVisuals(
  input: string | WrestlerVisualInput | undefined | null,
  fallbackGender: Gender = 'M'
): WrestlerVisuals {
  if (!input) {
    return {
      portrait: null,
      fullBody: null,
      thumb: null,
      silhouette: getPlaceholderSilhouette(fallbackGender),
      identityStatus: 'pending',
      hasApprovedFullBody: false,
    };
  }

  const id = typeof input === 'string' ? input : input.id;
  const gender: Gender =
    typeof input === 'string' ? fallbackGender : input.gender === 'F' ? 'F' : 'M';
  const portrait =
    typeof input === 'string' ? null : input.portraitUrl ? input.portraitUrl : null;

  const identityStatus = getRenderIdentityStatus(id);
  const fullBody = identityStatus === 'approved' ? getFullBodyRender(id, 'full') : null;
  const thumb = identityStatus === 'approved' ? getFullBodyRender(id, 'thumb') : null;

  return {
    portrait,
    fullBody,
    thumb,
    silhouette: getPlaceholderSilhouette(gender),
    identityStatus,
    hasApprovedFullBody: Boolean(fullBody),
  };
}

/**
 * Verifies whether a manifest path is known on disk (useful for controlled image error recovery).
 */
export function isKnownManifestAsset(assetPath: string | null | undefined): boolean {
  if (!assetPath) return false;
  if (Object.values(ASSET_MANIFEST.logos).includes(assetPath)) return true;
  if (Object.values(ASSET_MANIFEST.placeholders).includes(assetPath)) return true;
  if (ASSET_MANIFEST.canonicalPortraits.includes(assetPath)) return true;
  if (ASSET_MANIFEST.portraits.includes(assetPath)) return true;
  if (ASSET_MANIFEST.rosterPortraits.includes(assetPath)) return true;
  if (ASSET_MANIFEST.belts.includes(assetPath)) return true;
  if (ASSET_MANIFEST.arenas.includes(assetPath)) return true;
  if (ASSET_MANIFEST.gms.includes(assetPath)) return true;
  if (ASSET_MANIFEST.others.includes(assetPath)) return true;
  for (const entry of Object.values(ASSET_MANIFEST.fullBodyRenders)) {
    if (entry.full === assetPath || entry.thumb === assetPath) return true;
  }
  return false;
}

/**
 * Computes the next safe fallback step when an image fails to load, strictly preserving identity.
 */
export function resolveVisualFallbackStep(params: {
  visuals: WrestlerVisuals;
  failedSource: 'full' | 'thumb' | 'portrait' | 'silhouette';
  retryCount: number;
  maxRetries?: number;
}): {
  action: 'retry' | 'fallback-portrait' | 'fallback-silhouette' | 'error';
  nextUrl: string | null;
} {
  const maxRetries = params.maxRetries ?? 1;
  if (params.retryCount < maxRetries && params.failedSource !== 'silhouette') {
    const retryUrl =
      params.failedSource === 'full'
        ? params.visuals.fullBody
        : params.failedSource === 'thumb'
        ? params.visuals.thumb
        : params.visuals.portrait;
    if (retryUrl && isKnownManifestAsset(retryUrl)) {
      return { action: 'retry', nextUrl: retryUrl };
    }
  }
  if (
    (params.failedSource === 'full' || params.failedSource === 'thumb') &&
    params.visuals.portrait
  ) {
    return { action: 'fallback-portrait', nextUrl: params.visuals.portrait };
  }
  if (params.failedSource !== 'silhouette' && params.visuals.silhouette) {
    return { action: 'fallback-silhouette', nextUrl: params.visuals.silhouette };
  }
  return { action: 'error', nextUrl: null };
}
