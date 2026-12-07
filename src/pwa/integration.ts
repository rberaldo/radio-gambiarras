// Writes dist/sw.js after each build: lists every built file with a hash of
// its content and bundles src/pwa/sw.ts with that list. A deploy that changes
// any file changes sw.js, which is how browsers learn there is a new version.
import type { AstroIntegration } from 'astro';
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { precacheEntries, type BuiltFile } from '../lib/pwa/precache.ts';

function shortHash(data: string | Buffer): string {
  return createHash('sha256').update(data).digest('hex').slice(0, 12);
}

async function builtFiles(dir: string): Promise<BuiltFile[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return Promise.all(
    entries
      .filter((e) => e.isFile())
      .map(async (e) => {
        const full = join(e.parentPath, e.name);
        return { path: relative(dir, full).split(sep).join('/'), hash: shortHash(await readFile(full)) };
      }),
  );
}

export default function serviceWorker(): AstroIntegration {
  let root: URL;
  return {
    name: 'service-worker',
    hooks: {
      'astro:config:done': ({ config }) => {
        root = config.root;
      },
      'astro:build:done': async ({ dir, logger }) => {
        const outDir = fileURLToPath(dir);
        const entries = precacheEntries(await builtFiles(outDir));
        const version = shortHash(JSON.stringify(entries));
        await build({
          configFile: false,
          root: fileURLToPath(root),
          logLevel: 'warn',
          publicDir: false,
          define: {
            __PRECACHE__: JSON.stringify(entries),
            __VERSION__: JSON.stringify(version),
          },
          build: {
            outDir,
            emptyOutDir: false,
            copyPublicDir: false,
            minify: true,
            lib: {
              entry: fileURLToPath(new URL('src/pwa/sw.ts', root)),
              formats: ['iife'],
              name: 'sw',
              fileName: () => 'sw.js',
            },
          },
        });
        logger.info(`sw.js: ${entries.length} files kept offline, version ${version}`);
      },
    },
  };
}
