import { contrastRatio } from './contrast';
import { oklchToRgbInGamut, rgbToOklab, rgbToOklch } from './convert';
import type { Rgb } from './types';

export interface Suggestion {
  color: Rgb;
  ratio: number;
  /** Whether the suggestion is lighter or darker than the original colour. */
  direction: 'lighter' | 'darker';
  /** Perceptual distance from the original (ΔE OK, 0 = identical). */
  distance: number;
}

const deltaE = (a: Rgb, b: Rgb) => {
  const [l1, a1, b1] = rgbToOklab(a);
  const [l2, a2, b2] = rgbToOklab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
};

const round = ({ r, g, b }: Rgb): Rgb => ({
  r: Math.round(r),
  g: Math.round(g),
  b: Math.round(b),
});

/**
 * Finds the colour closest to `color` that reaches `target` contrast against `against`, by
 * changing only OKLCH lightness. Hue is kept, and chroma is reduced only where sRGB can't
 * display it. Searches both lighter and darker directions and returns every direction that
 * can succeed, closest first. Results are rounded to whole sRGB values and re-checked, so a
 * suggestion is never rounded below the target.
 */
export function suggestColors(color: Rgb, against: Rgb, target: number): Suggestion[] {
  const base = rgbToOklch(color);
  const results: Suggestion[] = [];

  for (const direction of ['darker', 'lighter'] as const) {
    const end = direction === 'darker' ? 0 : 1;
    const at = (l: number) => round(oklchToRgbInGamut({ ...base, l }));
    if (contrastRatio(at(end), against) < target) continue;

    // Binary search for the lightness nearest the original that still passes.
    let pass = end;
    let fail = base.l;
    for (let i = 0; i < 32; i++) {
      const mid = (pass + fail) / 2;
      if (contrastRatio(at(mid), against) >= target) pass = mid;
      else fail = mid;
    }

    // Nudge through rounding so the whole-number colour is guaranteed to pass.
    let candidate = at(pass);
    for (let step = 0; contrastRatio(candidate, against) < target && step < 50; step++) {
      pass += direction === 'darker' ? -0.002 : 0.002;
      candidate = at(Math.min(1, Math.max(0, pass)));
    }

    const ratio = contrastRatio(candidate, against);
    if (ratio >= target) {
      results.push({ color: candidate, ratio, direction, distance: deltaE(color, candidate) });
    }
  }

  return results.sort((a, b) => a.distance - b.distance);
}
