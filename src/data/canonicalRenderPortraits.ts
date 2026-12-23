/**
 * Canonical portrait lock map derived strictly from the closed 183-character catalog.
 * Single source of truth — zero manual drift possible.
 */
import { CANONICAL_CHARACTERS } from './characterCatalogData';

export const CANONICAL_RENDER_PORTRAITS: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(CANONICAL_CHARACTERS.map((c) => [c.id, c.portraitUrl]))
);
