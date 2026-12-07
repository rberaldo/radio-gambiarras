import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { appIcons, buildManifest, iconHref, shortcutIcons } from '../src/lib/pwa/manifest';
import { encodePng, iconBounds, renderIcon } from '../src/lib/pwa/png';
import { isMapIndex, pageKey, precacheEntries, urlForPath } from '../src/lib/pwa/precache';
import { site } from '../src/site';
import { tools, type Tool } from '../src/tools';

const BG = '#008080';

function pixel(rgba: Uint8Array, size: number, x: number, y: number): number[] {
  return [...rgba.subarray((y * size + x) * 4, (y * size + x) * 4 + 4)];
}

describe('png', () => {
  it('encodes a valid PNG whose pixels decode back', () => {
    const rgba = new Uint8Array([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 1, 2, 3, 4]);
    const png = encodePng(2, 2, rgba);
    expect([...png.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(png.readUInt32BE(16)).toBe(2); // IHDR width
    expect(png.readUInt32BE(20)).toBe(2); // IHDR height
    const idatLength = png.readUInt32BE(33);
    expect(png.subarray(37, 41).toString('latin1')).toBe('IDAT');
    const raw = inflateSync(png.subarray(41, 41 + idatLength));
    expect([...raw]).toEqual([0, 255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 0, 255, 255, 1, 2, 3, 4]);
    expect(png.subarray(-8, -4).toString('latin1')).toBe('IEND');
  });

  it('centers the icon on the background in whole pixel blocks', () => {
    const size = 192;
    const rgba = renderIcon({ icon: 'site', size, scale: 9, background: BG });
    expect(pixel(rgba, size, 0, 0)).toEqual([0, 128, 128, 255]);
    const box = iconBounds('site');
    const left = Math.floor((size - box.width * 9) / 2);
    const top = Math.floor((size - box.height * 9) / 2);
    // The site icon's top-left opaque pixel is black (the antenna).
    expect(pixel(rgba, size, left, top)).toEqual([0, 0, 0, 255]);
    expect(pixel(rgba, size, left + 8, top + 8)).toEqual([0, 0, 0, 255]);
  });

  it('refuses a scale that does not fit', () => {
    expect(() => renderIcon({ icon: 'site', size: 64, scale: 9, background: BG })).toThrow();
  });
});

describe('app icons', () => {
  it.each(appIcons.filter((i) => i.purpose === 'maskable'))(
    '$file keeps every pixel inside the maskable safe circle',
    ({ icon, size, scale }) => {
      const box = iconBounds(icon);
      const halfW = (box.width * scale) / 2 + 1; // +1 for centering rounding
      const halfH = (box.height * scale) / 2 + 1;
      expect(Math.hypot(halfW, halfH)).toBeLessThanOrEqual(0.4 * size);
    },
  );

  it.each([...appIcons, ...shortcutIcons(tools)])('$file renders', (icon) => {
    expect(renderIcon({ ...icon, background: BG })).toHaveLength(icon.size * icon.size * 4);
  });
});

describe('manifest', () => {
  const manifest = buildManifest(site, tools);

  it('has what browsers need to install the site', () => {
    expect(manifest.name).toBe(site.name);
    expect(manifest.short_name.length).toBeLessThanOrEqual(12);
    expect(manifest.start_url).toBe('/');
    expect(manifest.display).toBe('standalone');
    const sizes = manifest.icons.filter((i) => i.purpose === 'any').map((i) => i.sizes);
    expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
    expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true);
  });

  it('points only to icons that are built', () => {
    const built = new Set([...appIcons, ...shortcutIcons(tools)].map((i) => iconHref(i.file)));
    for (const src of [...manifest.icons, ...manifest.shortcuts.flatMap((s) => s.icons)].map((i) => i.src)) {
      expect(built.has(src)).toBe(true);
    }
  });

  it('has a shortcut for each available tool and none for the others', () => {
    const registry: Tool[] = [
      { slug: 'a', title: 'A', description: 'a', icon: 'aprs', status: 'available' },
      { slug: 'b', title: 'B', description: 'b', icon: 'aprs', status: 'soon' },
      { slug: 'c', title: 'C', description: 'c', icon: 'aprs', status: 'external', externalUrl: 'https://x.y' },
    ];
    expect(buildManifest(site, registry).shortcuts.map((s) => s.url)).toEqual(['/a']);
    expect(shortcutIcons(registry)).toHaveLength(1);
  });
});

describe('precache', () => {
  it('maps built files to the URLs they are served at', () => {
    expect(urlForPath('index.html')).toBe('/');
    expect(urlForPath('aprs/index.html')).toBe('/aprs/');
    expect(urlForPath('repetidoras/conferir/plano/index.html')).toBe('/repetidoras/conferir/plano/');
    expect(urlForPath('_astro/app.abc123.js')).toBe('/_astro/app.abc123.js');
  });

  it('keeps what a visitor can reach and skips the rest', () => {
    const urls = precacheEntries(
      [
        'index.html',
        'aprs/index.html',
        'aprs/CREDITS.txt',
        'componentes/index.html',
        '404.html',
        'sw.js',
        'manifest.webmanifest',
        'icons/app-192.png',
        '_astro/anatel.x1.json',
      ].map((path) => ({ path, hash: 'h' })),
    ).map(([url]) => url);
    expect(urls).toEqual(['/', '/_astro/anatel.x1.json', '/aprs/', '/icons/app-192.png', '/manifest.webmanifest']);
  });

  it('looks pages up with or without the trailing slash', () => {
    expect(pageKey('/')).toBe('/');
    expect(pageKey('/aprs')).toBe('/aprs/');
    expect(pageKey('/aprs/')).toBe('/aprs/');
    expect(pageKey('/repetidoras/conferir')).toBe('/repetidoras/conferir/');
    expect(pageKey('/favicon.svg')).toBe('/favicon.svg');
  });

  it('tells changing map indexes from fixed tiles', () => {
    expect(isMapIndex('/styles/liberty')).toBe(true);
    expect(isMapIndex('/planet')).toBe(true);
    expect(isMapIndex('/planet/20261122_124456_pt/8/94/144.pbf')).toBe(false);
    expect(isMapIndex('/fonts/Noto Sans Regular/0-255.pbf')).toBe(false);
    expect(isMapIndex('/sprites/ofm_f384/ofm.json')).toBe(false);
    expect(isMapIndex('/8/94/144.webp')).toBe(false);
  });
});
