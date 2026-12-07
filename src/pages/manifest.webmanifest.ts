import type { APIRoute } from 'astro';
import { buildManifest } from '../lib/pwa/manifest';
import { site } from '../site';
import { tools } from '../tools';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildManifest(site, tools), null, 2), {
    headers: { 'Content-Type': 'application/manifest+json' },
  });
