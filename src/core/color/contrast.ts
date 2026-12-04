import { toLinear } from './convert';
import type { Rgb, Rgba } from './types';

/**
 * WCAG 2.x relative luminance, contrast ratio and conformance thresholds.
 * https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
 * https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio
 */

export type { Rgb } from './types';

/** Parses #rgb or #rrggbb. Throws on anything else so mistakes surface in tests. */
export function parseHex(hex: string): Rgb {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m?.[1]) throw new Error(`Invalid hex colour: ${hex}`);
  const h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

export function relativeLuminance({ r, g, b }: Rgb): number {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** Composites a (possibly translucent) colour over an opaque backdrop ("source over"). */
export function composite(top: Rgba, under: Rgb): Rgb {
  const a = top.a;
  return {
    r: top.r * a + under.r * (1 - a),
    g: top.g * a + under.g * (1 - a),
    b: top.b * a + under.b * (1 - a),
  };
}

/** Flattens a stack of colours, top first, over an opaque base (white by default). */
export function flatten(layers: readonly Rgba[], base: Rgb = { r: 255, g: 255, b: 255 }): Rgb {
  return layers.reduceRight<Rgb>((under, layer) => composite(layer, under), base);
}

export const THRESHOLDS = {
  normalText: { aa: 4.5, aaa: 7 },
  largeText: { aa: 3, aaa: 4.5 },
  nonText: { aa: 3 },
} as const;

export interface ContrastResult {
  /** Exact ratio, from 1 to 21. */
  ratio: number;
  /** Ratio truncated (never rounded up) to two decimals, e.g. "4.49:1". */
  label: string;
  normalText: { aa: boolean; aaa: boolean };
  largeText: { aa: boolean; aaa: boolean };
  /** 1.4.11 Non-text Contrast (UI components and graphics). */
  nonText: { aa: boolean };
}

/**
 * Evaluates foreground over background against WCAG 2.2:
 * 1.4.3 Contrast (Minimum) – AA, 1.4.6 Contrast (Enhanced) – AAA, 1.4.11 Non-text Contrast.
 * A translucent foreground is composited over the background first.
 * Ratios are compared unrounded: 4.499:1 fails AA.
 */
export function evaluateContrast(foreground: Rgba | Rgb, background: Rgb): ContrastResult {
  const fg = 'a' in foreground ? composite(foreground, background) : foreground;
  const ratio = contrastRatio(fg, background);
  const t = THRESHOLDS;
  return {
    ratio,
    label: `${(Math.floor(ratio * 100) / 100).toFixed(2)}:1`,
    normalText: { aa: ratio >= t.normalText.aa, aaa: ratio >= t.normalText.aaa },
    largeText: { aa: ratio >= t.largeText.aa, aaa: ratio >= t.largeText.aaa },
    nonText: { aa: ratio >= t.nonText.aa },
  };
}

/**
 * WCAG "large scale" text: at least 18pt (24px), or 14pt (18.66px) and bold (700+).
 * https://www.w3.org/TR/WCAG22/#dfn-large-scale
 */
export function isLargeText(fontSizePx: number, fontWeight: number): boolean {
  return fontSizePx >= 24 || (fontSizePx >= (14 * 4) / 3 && fontWeight >= 700);
}
