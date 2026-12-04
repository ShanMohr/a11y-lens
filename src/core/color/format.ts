import { rgbToHsl } from './convert';
import type { Rgb, Rgba } from './types';

const byte = (n: number) => Math.round(Math.min(255, Math.max(0, n)));
const trim = (n: number, digits: number) => Number(n.toFixed(digits)).toString();

/** #rrggbb, or #rrggbbaa when translucent. Lowercase. */
export function formatHex(c: Rgb | Rgba): string {
  const hex = [c.r, c.g, c.b].map((v) => byte(v).toString(16).padStart(2, '0')).join('');
  const a =
    'a' in c && c.a < 1
      ? byte(c.a * 255)
          .toString(16)
          .padStart(2, '0')
      : '';
  return `#${hex}${a}`;
}

/** rgb(r g b) or rgb(r g b / a), modern CSS syntax. */
export function formatRgb(c: Rgb | Rgba): string {
  const body = `${byte(c.r)} ${byte(c.g)} ${byte(c.b)}`;
  return 'a' in c && c.a < 1 ? `rgb(${body} / ${trim(c.a, 3)})` : `rgb(${body})`;
}

/** hsl(h s% l%) or hsl(h s% l% / a), rounded to one decimal place. */
export function formatHsl(c: Rgb | Rgba): string {
  const { h, s, l } = rgbToHsl({ r: byte(c.r), g: byte(c.g), b: byte(c.b) });
  const body = `${trim(h, 1)} ${trim(s, 1)}% ${trim(l, 1)}%`;
  return 'a' in c && c.a < 1 ? `hsl(${body} / ${trim(c.a, 3)})` : `hsl(${body})`;
}

export type ColorFormat = 'hex' | 'rgb' | 'hsl';

export function formatColor(c: Rgb | Rgba, format: ColorFormat): string {
  switch (format) {
    case 'hex':
      return formatHex(c);
    case 'rgb':
      return formatRgb(c);
    case 'hsl':
      return formatHsl(c);
  }
}
