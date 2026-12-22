/**
 * Resolves static asset URLs safely against Vite's `BASE_URL` so both root (`/`)
 * and subpath deployments (`./` or `/ringside-gm/`) load local images cleanly.
 */
export function assetUrl(path: string): string {
  if (!path) return path;
  if (/^(?:https?:|data:|blob:)/i.test(path)) return path;

  const base =
    (typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL) ||
    './';

  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;

  if (normalizedBase === './' && cleanPath.startsWith('./')) {
    return cleanPath;
  }

  return `${normalizedBase}${cleanPath}`;
}
