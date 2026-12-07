// The service worker: makes the site work offline and keeps the map areas a
// visitor has seen. Bundled into dist/sw.js after each build by
// src/pwa/integration.ts, which fills in the two constants below.
//
// - Install keeps every page and file of the build (a few MB). Files whose
//   content did not change since the last version are copied over, not
//   downloaded again, so the daily data refresh costs only what changed.
// - Pages: network first, so a new deploy shows up at once; the kept copy
//   when offline or when the network takes too long.
// - The site's other files: the kept copy (they belong to this build).
// - Map tiles, fonts and sprites from the map services: kept as they are
//   seen, oldest dropped past a cap. Their style and tile index change, so
//   those go to the network first.
import { isMapIndex, pageKey, type PrecacheEntry } from '../lib/pwa/precache.ts';

declare const __PRECACHE__: PrecacheEntry[];
declare const __VERSION__: string;

// Service worker types (lib.webworker clashes with the DOM types the rest
// of the project uses, so the few we need are declared here).
interface ExtendableEvent extends Event {
  waitUntil(promise: Promise<unknown>): void;
}
interface FetchEvent extends ExtendableEvent {
  readonly request: Request;
  respondWith(response: Promise<Response>): void;
}
interface ServiceWorkerScope {
  readonly location: Location;
  skipWaiting(): Promise<void>;
  readonly clients: { claim(): Promise<void> };
  addEventListener(type: 'install' | 'activate', listener: (event: ExtendableEvent) => void): void;
  addEventListener(type: 'fetch', listener: (event: FetchEvent) => void): void;
}
const sw = self as unknown as ServiceWorkerScope;

const SITE_PREFIX = 'site-';
const SITE_CACHE = `${SITE_PREFIX}${__VERSION__}`;
const MAP_CACHE = 'map';
const MAP_HOSTS = new Set(['tiles.openfreemap.org', 'tiles.mapterhorn.com']);
/** Tiles kept for offline use: roughly 100 MB at worst (relief tiles are the large ones). */
const MAP_MAX_ENTRIES = 1000;
/** How long a page waits for the network before the kept copy is shown. */
const PAGE_TIMEOUT_MS = 4000;
const REVISION_HEADER = 'x-revision';

const precached = new Set(__PRECACHE__.map(([url]) => url));

sw.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => sw.skipWaiting()));
});

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith(SITE_PREFIX) && name !== SITE_CACHE) await caches.delete(name);
      }
      await sw.clients.claim();
    })(),
  );
});

sw.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === sw.location.origin) {
    if (request.mode === 'navigate') {
      const key = pageKey(url.pathname);
      if (precached.has(key)) event.respondWith(page(request, key));
    } else if (precached.has(url.pathname) && !url.search) {
      event.respondWith(kept(request, url.pathname));
    }
  } else if (MAP_HOSTS.has(url.hostname)) {
    event.respondWith(isMapIndex(url.pathname) ? mapIndex(request) : mapFile(request));
  }
});

async function precache(): Promise<void> {
  const cache = await caches.open(SITE_CACHE);
  const older = (await caches.keys()).filter((n) => n.startsWith(SITE_PREFIX) && n !== SITE_CACHE);
  await Promise.all(
    __PRECACHE__.map(async ([url, revision]) => {
      for (const name of older) {
        const hit = await (await caches.open(name)).match(url);
        if (hit?.headers.get(REVISION_HEADER) === revision) return cache.put(url, hit);
      }
      const response = await fetch(url, { cache: 'no-cache' });
      if (!response.ok) throw new Error(`${url}: ${response.status}`);
      // A fresh Response also drops the "redirected" flag, which browsers
      // refuse in a service worker's answer to a page request.
      const headers = new Headers(response.headers);
      headers.set(REVISION_HEADER, revision);
      return cache.put(url, new Response(await response.blob(), { status: response.status, headers }));
    }),
  );
}

async function page(request: Request, key: string): Promise<Response> {
  const keptCopy = () => caches.match(key, { cacheName: SITE_CACHE });
  const network = fetch(request);
  const slow = new Promise<void>((resolve) => setTimeout(resolve, PAGE_TIMEOUT_MS))
    .then(keptCopy)
    .then((copy) => copy ?? network);
  slow.catch(() => {}); // the race below handles a failed network
  try {
    return await Promise.race([network, slow]);
  } catch {
    return (await keptCopy()) ?? Response.error();
  }
}

async function kept(request: Request, key: string): Promise<Response> {
  return (await caches.match(key, { cacheName: SITE_CACHE })) ?? fetch(request);
}

async function mapIndex(request: Request): Promise<Response> {
  try {
    const response = await fetch(request);
    if (response.ok) await (await caches.open(MAP_CACHE)).put(request, response.clone());
    return response;
  } catch (err) {
    const copy = await caches.match(request, { cacheName: MAP_CACHE });
    if (copy) return copy;
    throw err;
  }
}

let putsSinceTrim = 0;

async function mapFile(request: Request): Promise<Response> {
  const cache = await caches.open(MAP_CACHE);
  const copy = await cache.match(request);
  if (copy) return copy;
  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
    if (++putsSinceTrim >= 50) {
      putsSinceTrim = 0;
      void trimMap(cache);
    }
  }
  return response;
}

/** Drops the oldest entries (keys come back in insertion order). */
async function trimMap(cache: Cache): Promise<void> {
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - MAP_MAX_ENTRIES))) await cache.delete(key);
}
