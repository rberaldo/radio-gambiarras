// The app and shortcut icons, rasterized from the pixel-art grids at build time.
import type { APIRoute, GetStaticPaths } from 'astro';
import { appIcons, shortcutIcons, type AppIcon } from '../../lib/pwa/manifest';
import { encodePng, renderIcon } from '../../lib/pwa/png';
import { site } from '../../site';
import { tools } from '../../tools';

export const getStaticPaths = (() =>
  [...appIcons, ...shortcutIcons(tools)].map((icon) => ({ params: { file: icon.file }, props: { icon } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ icon: AppIcon }> = ({ props: { icon } }) => {
  const png = encodePng(icon.size, icon.size, renderIcon({ ...icon, background: site.color }));
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
