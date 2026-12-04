/** sRGB colour with 0–255 channels (may be fractional) and 0–1 alpha. */
export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** Opaque sRGB colour with 0–255 channels. */
export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** HSL with hue in degrees and saturation/lightness as 0–100 percentages. */
export interface Hsl {
  h: number;
  s: number;
  l: number;
}

/** OKLCH: perceptual lightness 0–1, chroma ≥ 0, hue in degrees. */
export interface Oklch {
  l: number;
  c: number;
  h: number;
}

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
