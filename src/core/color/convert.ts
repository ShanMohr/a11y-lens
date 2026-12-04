import { clamp, type Hsl, type Oklch, type Rgb } from './types';

/*
 * Colour space conversions. sRGB ↔ linear ↔ OKLab follow Björn Ottosson's reference
 * implementation (https://bottosson.github.io/posts/oklab/). Lab/LCH (CIE, D50) use the
 * CSS Color 4 sample code with Bradford chromatic adaptation.
 */

export const toLinear = (c: number) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

export const fromLinear = (c: number) => {
  const s = c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
  return s * 255;
};

type Vec3 = [number, number, number];

const mul = (m: readonly Vec3[], [x, y, z]: Vec3): Vec3 =>
  m.map((row) => row[0] * x + row[1] * y + row[2] * z) as Vec3;

/* ------------------------------------------------------------------ HSL */

export function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l: l * 100 };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === rn) h = ((gn - bn) / d) % 6;
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: (h * 60 + 360) % 360, s: s * 100, l: l * 100 };
}

export function hslToRgb({ h, s, l }: Hsl): Rgb {
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n: number) => ln - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return { r: f(0) * 255, g: f(8) * 255, b: f(4) * 255 };
}

/* ------------------------------------------------------------------ OKLab / OKLCH */

const LMS_FROM_LINEAR: Vec3[] = [
  [0.4122214708, 0.5363325363, 0.0514459929],
  [0.2119034982, 0.6806995451, 0.1073969566],
  [0.0883024619, 0.2817188376, 0.6299787005],
];
const LAB_FROM_LMS: Vec3[] = [
  [0.2104542553, 0.793617785, -0.0040720468],
  [1.9779984951, -2.428592205, 0.4505937099],
  [0.0259040371, 0.7827717662, -0.808675766],
];
const LMS_FROM_LAB: Vec3[] = [
  [1, 0.3963377774, 0.2158037573],
  [1, -0.1055613458, -0.0638541728],
  [1, -0.0894841775, -1.291485548],
];
const LINEAR_FROM_LMS: Vec3[] = [
  [4.0767416621, -3.3077115913, 0.2309699292],
  [-1.2684380046, 2.6097574011, -0.3413193965],
  [-0.0041960863, -0.7034186147, 1.707614701],
];

export function rgbToOklab({ r, g, b }: Rgb): Vec3 {
  const lms = mul(LMS_FROM_LINEAR, [toLinear(r), toLinear(g), toLinear(b)]);
  return mul(LAB_FROM_LMS, lms.map(Math.cbrt) as Vec3);
}

/** Converts OKLab to sRGB. Out-of-gamut results fall outside 0–255; see `inGamut`. */
export function oklabToRgb(lab: Vec3): Rgb {
  const lms = mul(LMS_FROM_LAB, lab).map((v) => v ** 3) as Vec3;
  const [lr, lg, lb] = mul(LINEAR_FROM_LMS, lms);
  return { r: fromLinear(lr), g: fromLinear(lg), b: fromLinear(lb) };
}

export function rgbToOklch(rgb: Rgb): Oklch {
  const [l, a, b] = rgbToOklab(rgb);
  const c = Math.hypot(a, b);
  const h = c < 1e-6 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return { l, c, h };
}

export function oklchToRgb({ l, c, h }: Oklch): Rgb {
  const rad = (h * Math.PI) / 180;
  return oklabToRgb([l, c * Math.cos(rad), c * Math.sin(rad)]);
}

const EPS = 1e-6;
export const inGamut = ({ r, g, b }: Rgb) =>
  [r, g, b].every((v) => v >= -EPS * 255 && v <= 255 + EPS * 255);

export const clampRgb = ({ r, g, b }: Rgb): Rgb => ({
  r: clamp(r, 0, 255),
  g: clamp(g, 0, 255),
  b: clamp(b, 0, 255),
});

/**
 * Maps an OKLCH colour into sRGB by reducing chroma (keeping lightness and hue), the
 * approach recommended by CSS Color 4 for gamut mapping.
 */
export function oklchToRgbInGamut(color: Oklch): Rgb {
  const direct = oklchToRgb(color);
  if (inGamut(direct)) return clampRgb(direct);
  let lo = 0;
  let hi = color.c;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(oklchToRgb({ ...color, c: mid }))) lo = mid;
    else hi = mid;
  }
  return clampRgb(oklchToRgb({ ...color, c: lo }));
}

/* ------------------------------------------------------------------ CIE Lab / LCH (D50) */

const D50: Vec3 = [0.3457 / 0.3585, 1, (1 - 0.3457 - 0.3585) / 0.3585];
const D65_FROM_D50: Vec3[] = [
  [0.955473421488075, -0.02309845494876471, 0.06325924320057072],
  [-0.0283697093338637, 1.0099953980813041, 0.021041441191917323],
  [0.012314014864481998, -0.020507649298898964, 1.330365926242124],
];
const LINEAR_SRGB_FROM_XYZ: Vec3[] = [
  [3.2409699419045226, -1.537383177570094, -0.4986107602930034],
  [-0.9692436362808796, 1.8759675015077202, 0.04155505740717559],
  [0.05563007969699366, -0.20397695888897652, 1.0569715142428786],
];

export function labToRgb(l: number, a: number, b: number): Rgb {
  const k = 24389 / 27;
  const e = 216 / 24389;
  const fy = (l + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;
  const xyz: Vec3 = [
    (fx ** 3 > e ? fx ** 3 : (116 * fx - 16) / k) * D50[0],
    (l > k * e ? ((l + 16) / 116) ** 3 : l / k) * D50[1],
    (fz ** 3 > e ? fz ** 3 : (116 * fz - 16) / k) * D50[2],
  ];
  const [lr, lg, lb] = mul(LINEAR_SRGB_FROM_XYZ, mul(D65_FROM_D50, xyz));
  return { r: fromLinear(lr), g: fromLinear(lg), b: fromLinear(lb) };
}

/* ------------------------------------------------------------------ Display P3 */

const XYZ_FROM_LINEAR_P3: Vec3[] = [
  [0.4865709486482162, 0.26566769316909306, 0.1982172852343625],
  [0.2289745640697488, 0.6917385218365064, 0.079286914093745],
  [0, 0.04511338185890264, 1.043944368900976],
];

/** Display P3 channels (0–1, gamma-encoded) to sRGB. */
export function p3ToRgb(r: number, g: number, b: number): Rgb {
  const lin = (c: number) => {
    const s = Math.abs(c);
    return Math.sign(c) * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
  };
  const xyz = mul(XYZ_FROM_LINEAR_P3, [lin(r), lin(g), lin(b)]);
  const [lr, lg, lb] = mul(LINEAR_SRGB_FROM_XYZ, xyz);
  return { r: fromLinear(lr), g: fromLinear(lg), b: fromLinear(lb) };
}
