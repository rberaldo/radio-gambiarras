// Which built files the service worker keeps for offline use, and under what
// URL. The whole site is small (a few MB), so it keeps everything a visitor
// can reach; see src/pwa/sw.js for how the cache is used.

export interface BuiltFile {
  /** Path relative to the build directory, with forward slashes. */
  path: string;
  /** Content hash; a file is downloaded again only when it changes. */
  hash: string;
}

/** [url, revision] pairs, in the order the service worker stores them. */
export type PrecacheEntry = [url: string, revision: string];

// Not worth keeping offline: the internal component showcase, license and
// credit texts, the 404 page, and the service worker itself.
const SKIP: readonly RegExp[] = [/^componentes\//, /\.txt$/, /^404\.html$/, /^sw\.js$/, /^_(headers|redirects)$/];

/**
 * The URL a built file is served at. Pages are stored under their address
 * with a trailing slash, because Netlify redirects `/aprs` to `/aprs/` and a
 * service worker must not answer a page request with a redirect.
 */
export function urlForPath(path: string): string {
  if (path === 'index.html') return '/';
  if (path.endsWith('/index.html')) return `/${path.slice(0, -'index.html'.length)}`;
  return `/${path}`;
}

export function precacheEntries(files: readonly BuiltFile[]): PrecacheEntry[] {
  return files
    .filter((f) => !SKIP.some((re) => re.test(f.path)))
    .map((f): PrecacheEntry => [urlForPath(f.path), f.hash])
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

/**
 * The cache key a page request is looked up under: `/aprs` and `/aprs/`
 * are the same page; query strings never matter for pages.
 */
export function pageKey(pathname: string): string {
  const last = pathname.slice(pathname.lastIndexOf('/') + 1);
  return pathname.endsWith('/') || last.includes('.') ? pathname : `${pathname}/`;
}

/** Map files whose URL has no extension (the style, the tile index) change; tiles, fonts and sprites do not. */
export function isMapIndex(pathname: string): boolean {
  return !pathname.slice(pathname.lastIndexOf('/') + 1).includes('.');
}
