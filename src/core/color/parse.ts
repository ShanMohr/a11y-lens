import { hslToRgb, labToRgb, oklabToRgb, oklchToRgb, p3ToRgb } from './convert';
import { clamp, type Rgb, type Rgba } from './types';

/**
 * Parses the colour formats Chrome returns from `getComputedStyle` and that people type into
 * the contrast checker:
 *
 * - hex: #rgb, #rgba, #rrggbb, #rrggbbaa
 * - rgb()/rgba(), hsl()/hsla(): legacy comma and modern space syntax, `/ alpha`, percentages
 * - oklch(), oklab(), lab(), lch()
 * - color(srgb | srgb-linear | display-p3 …)
 * - `transparent`
 *
 * Wide-gamut colours are converted to sRGB and clipped, because WCAG 2 contrast is defined in
 * sRGB. Returns `null` for anything else (named colours, `currentcolor`, relative colour
 * syntax); the UI resolves those through the browser first.
 */
export function parseColor(input: string): Rgba | null {
  const s = input.trim().toLowerCase();
  if (s === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  if (s.startsWith('#')) return parseHexa(s);

  const m = /^([a-z-]+)\((.*)\)$/.exec(s);
  if (!m?.[1] || m[2] === undefined) return null;
  const fn = m[1];
  const args = splitArgs(m[2]);
  if (!args) return null;

  switch (fn) {
    case 'rgb':
    case 'rgba':
      return fromRgb(args);
    case 'hsl':
    case 'hsla':
      return fromHsl(args);
    case 'oklch':
      return fromPolar(args, 1, 0.4, (l, c, h) => oklchToRgb({ l, c, h }));
    case 'lch':
      return fromPolar(args, 100, 150, (l, c, h) => {
        const rad = (h * Math.PI) / 180;
        return labToRgb(l, c * Math.cos(rad), c * Math.sin(rad));
      });
    case 'oklab':
      return fromLab(args, 1, 0.4, (l, a, b) => oklabToRgb([l, a, b]));
    case 'lab':
      return fromLab(args, 100, 125, labToRgb);
    case 'color':
      return fromColorFn(args);
    default:
      return null;
  }
}

/** Like `parseColor` but throws, for colours that are known to be valid. */
export function mustParse(input: string): Rgba {
  const c = parseColor(input);
  if (!c) throw new Error(`Unsupported colour: ${input}`);
  return c;
}

/* ------------------------------------------------------------------ helpers */

interface Args {
  values: string[];
  alpha?: string;
}

/** Splits "1, 2, 3, 0.5" or "1 2 3 / 50%" into channel values and an optional alpha. */
function splitArgs(body: string): Args | null {
  const [main = '', alpha, extra] = body.split('/');
  if (extra !== undefined) return null;
  const values = main.includes(',')
    ? main.split(',').map((v) => v.trim())
    : main.trim().split(/\s+/);
  if (values.some((v) => v === '')) return null;
  // Legacy syntax carries alpha as a fourth comma-separated value.
  if (alpha === undefined && main.includes(',') && values.length === 4) {
    const a = values.pop();
    return a === undefined ? null : { values, alpha: a };
  }
  return alpha === undefined ? { values } : { values, alpha: alpha.trim() };
}

const NUM = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/;

/** Parses a number or percentage; `none` counts as 0 (CSS Color 4). */
function num(v: string, percentScale: number): number | null {
  if (v === 'none') return 0;
  if (v.endsWith('%')) {
    const n = v.slice(0, -1);
    return NUM.test(n) ? (Number(n) / 100) * percentScale : null;
  }
  return NUM.test(v) ? Number(v) : null;
}

function hue(v: string): number | null {
  if (v === 'none') return 0;
  const units: [string, number][] = [
    ['deg', 1],
    ['grad', 0.9],
    ['rad', 180 / Math.PI],
    ['turn', 360],
  ];
  for (const [unit, factor] of units) {
    if (v.endsWith(unit)) {
      const n = v.slice(0, -unit.length);
      return NUM.test(n) ? Number(n) * factor : null;
    }
  }
  return NUM.test(v) ? Number(v) : null;
}

function alphaOf(args: Args): number | null {
  if (args.alpha === undefined) return 1;
  const a = num(args.alpha, 1);
  return a === null ? null : clamp(a, 0, 1);
}

function withAlpha(rgb: Rgb, args: Args): Rgba | null {
  const a = alphaOf(args);
  if (a === null) return null;
  return { r: clamp(rgb.r, 0, 255), g: clamp(rgb.g, 0, 255), b: clamp(rgb.b, 0, 255), a };
}

function parseHexa(s: string): Rgba | null {
  const h = s.slice(1);
  if (!/^[0-9a-f]+$/.test(h) || ![3, 4, 6, 8].includes(h.length)) return null;
  const full = h.length <= 4 ? h.replace(/./g, '$&$&') : h;
  const byte = (i: number) => parseInt(full.slice(i, i + 2), 16);
  return { r: byte(0), g: byte(2), b: byte(4), a: full.length === 8 ? byte(6) / 255 : 1 };
}

function fromRgb(args: Args): Rgba | null {
  if (args.values.length !== 3) return null;
  const [r, g, b] = args.values.map((v) => num(v, 255));
  if (r == null || g == null || b == null) return null;
  return withAlpha({ r, g, b }, args);
}

function fromHsl(args: Args): Rgba | null {
  if (args.values.length !== 3) return null;
  const [hv = '', sv = '', lv = ''] = args.values;
  const h = hue(hv);
  const s = num(sv, 100);
  const l = num(lv, 100);
  if (h === null || s === null || l === null) return null;
  return withAlpha(hslToRgb({ h: ((h % 360) + 360) % 360, s, l }), args);
}

function fromPolar(
  args: Args,
  lScale: number,
  cScale: number,
  convert: (l: number, c: number, h: number) => Rgb,
): Rgba | null {
  if (args.values.length !== 3) return null;
  const [lv = '', cv = '', hv = ''] = args.values;
  const l = num(lv, lScale);
  const c = num(cv, cScale);
  const h = hue(hv);
  if (l === null || c === null || h === null) return null;
  return withAlpha(convert(l, Math.max(0, c), h), args);
}

function fromLab(
  args: Args,
  lScale: number,
  abScale: number,
  convert: (l: number, a: number, b: number) => Rgb,
): Rgba | null {
  if (args.values.length !== 3) return null;
  const [lv = '', av = '', bv = ''] = args.values;
  const l = num(lv, lScale);
  const a = num(av, abScale);
  const b = num(bv, abScale);
  if (l === null || a === null || b === null) return null;
  return withAlpha(convert(l, a, b), args);
}

function fromColorFn(args: Args): Rgba | null {
  const [space, ...rest] = args.values;
  if (rest.length !== 3) return null;
  const [x, y, z] = rest.map((v) => num(v, 1));
  if (x == null || y == null || z == null) return null;
  switch (space) {
    case 'srgb':
      return withAlpha({ r: x * 255, g: y * 255, b: z * 255 }, args);
    case 'srgb-linear': {
      const enc = (c: number) => {
        const s = c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
        return s * 255;
      };
      return withAlpha({ r: enc(x), g: enc(y), b: enc(z) }, args);
    }
    case 'display-p3':
      return withAlpha(p3ToRgb(x, y, z), args);
    default:
      return null;
  }
}
