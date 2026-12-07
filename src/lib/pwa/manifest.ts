// The web app manifest, built from the site config and the tool registry so a
// new tool shows up as an app shortcut with no other change.
import { isIconName, type IconName } from '../icons.ts';
import { toolHref, type Tool } from '../../tools.ts';

export interface AppIcon {
  /** File name under /icons/, without `.png`. */
  file: string;
  icon: IconName;
  size: number;
  scale: number;
  purpose: 'any' | 'maskable';
}

/** Width over which shortcut icons are drawn. */
export const SHORTCUT_ICON_SIZE = 96;

// Scales are integers so the pixel art stays crisp. "any" icons fill about
// three quarters of the square; maskable ones keep every pixel inside the
// central circle (80% of the width) that launchers never crop. The 180 px
// icon is the apple-touch-icon.
export const appIcons: readonly AppIcon[] = [
  { file: 'app-192', icon: 'site', size: 192, scale: 9, purpose: 'any' },
  { file: 'app-512', icon: 'site', size: 512, scale: 24, purpose: 'any' },
  { file: 'app-maskable-192', icon: 'site', size: 192, scale: 8, purpose: 'maskable' },
  { file: 'app-maskable-512', icon: 'site', size: 512, scale: 22, purpose: 'maskable' },
  { file: 'app-180', icon: 'site', size: 180, scale: 8, purpose: 'any' },
];

export const APPLE_TOUCH_ICON = '/icons/app-180.png';

export function iconHref(file: string): string {
  return `/icons/${file}.png`;
}

/** Shortcut icons: one per icon of an available tool. */
export function shortcutIcons(tools: readonly Tool[]): AppIcon[] {
  const names = new Set(tools.filter((t) => t.status === 'available').map((t) => t.icon));
  return [...names].filter(isIconName).map((icon) => ({
    file: `${icon}-${SHORTCUT_ICON_SIZE}`,
    icon,
    size: SHORTCUT_ICON_SIZE,
    scale: 5,
    purpose: 'any' as const,
  }));
}

interface ManifestSite {
  name: string;
  shortName: string;
  description: string;
  lang: string;
  color: string;
}

export function buildManifest(site: ManifestSite, tools: readonly Tool[]) {
  return {
    id: '/',
    name: site.name,
    short_name: site.shortName,
    description: site.description,
    lang: site.lang,
    dir: 'ltr',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: site.color,
    theme_color: site.color,
    categories: ['utilities'],
    icons: appIcons
      .filter((i) => i.file !== 'app-180')
      .map((i) => ({ src: iconHref(i.file), sizes: `${i.size}x${i.size}`, type: 'image/png', purpose: i.purpose })),
    shortcuts: tools.flatMap((tool) => {
      const url = tool.status === 'available' ? toolHref(tool) : undefined;
      if (!url) return [];
      return [
        {
          name: tool.title,
          description: tool.description,
          url,
          icons: [
            {
              src: iconHref(`${tool.icon}-${SHORTCUT_ICON_SIZE}`),
              sizes: `${SHORTCUT_ICON_SIZE}x${SHORTCUT_ICON_SIZE}`,
              type: 'image/png',
            },
          ],
        },
      ];
    }),
  };
}
