// App icons as PNG files, drawn from the pixel-art grids in icons.ts. Runs at
// build time only (it uses node:zlib); browsers never load this module.
import { crc32, deflateSync } from 'node:zlib';
import { ICON_SIZE, iconGrid, paletteColor, type IconName } from '../icons.ts';

export interface IconRender {
  icon: IconName;
  /** Width and height of the PNG, in pixels. */
  size: number;
  /** Pixels per icon pixel; an integer, so the pixel art stays crisp. */
  scale: number;
  /** Background color (#rrggbb) filling the whole square. */
  background: string;
}

/** The icon's opaque pixels as a bounding box in grid cells. */
export function iconBounds(icon: IconName): { x: number; y: number; width: number; height: number } {
  let minX = ICON_SIZE, minY = ICON_SIZE, maxX = -1, maxY = -1;
  iconGrid(icon).forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (!paletteColor(ch)) return;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    });
  });
  return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

function rgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

/** RGBA pixels of the icon centered on the background. */
export function renderIcon({ icon, size, scale, background }: IconRender): Uint8Array {
  const box = iconBounds(icon);
  if (box.width * scale > size || box.height * scale > size) {
    throw new Error(`${icon} at scale ${scale} does not fit in ${size} px`);
  }
  const left = Math.floor((size - box.width * scale) / 2) - box.x * scale;
  const top = Math.floor((size - box.height * scale) / 2) - box.y * scale;
  const pixels = new Uint8Array(size * size * 4);
  const fill = (x0: number, y0: number, w: number, h: number, [r, g, b]: [number, number, number]) => {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) pixels.set([r, g, b, 255], (y * size + x) * 4);
    }
  };
  fill(0, 0, size, size, rgb(background));
  iconGrid(icon).forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const color = paletteColor(ch);
      if (color) fill(left + x * scale, top + y * scale, scale, scale, rgb(color));
    });
  });
  return pixels;
}

function chunk(type: string, data: Uint8Array): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'latin1');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}

/** A truecolor-with-alpha PNG from RGBA pixels. */
export function encodePng(width: number, height: number, rgba: Uint8Array): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 6, 0, 0, 0], 8); // 8 bits, RGBA, deflate, no filter, no interlace
  // Each scanline starts with its filter type (0, none).
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', new Uint8Array()),
  ]);
}
