import { describe, expect, it } from 'vitest';
import { hslToRgb, inGamut, oklchToRgb, oklchToRgbInGamut, rgbToHsl, rgbToOklch } from './convert';

describe('HSL', () => {
  it('round-trips sRGB colours', () => {
    for (const c of [
      { r: 11, g: 122, b: 117 },
      { r: 255, g: 0, b: 0 },
      { r: 128, g: 128, b: 128 },
      { r: 61, g: 214, b: 198 },
    ]) {
      const back = hslToRgb(rgbToHsl(c));
      expect(back.r).toBeCloseTo(c.r, 6);
      expect(back.g).toBeCloseTo(c.g, 6);
      expect(back.b).toBeCloseTo(c.b, 6);
    }
  });
  it('treats greys as hue 0, saturation 0', () => {
    expect(rgbToHsl({ r: 128, g: 128, b: 128 })).toMatchObject({ h: 0, s: 0 });
  });
});

describe('OKLCH', () => {
  it('matches the OKLab reference for sRGB red', () => {
    const { l, c, h } = rgbToOklch({ r: 255, g: 0, b: 0 });
    expect(l).toBeCloseTo(0.62796, 4);
    expect(c).toBeCloseTo(0.25768, 4);
    expect(h).toBeCloseTo(29.2339, 2);
  });
  it('round-trips', () => {
    const c = { r: 11, g: 122, b: 117 };
    const back = oklchToRgb(rgbToOklch(c));
    expect(back.r).toBeCloseTo(c.r, 4);
    expect(back.g).toBeCloseTo(c.g, 4);
    expect(back.b).toBeCloseTo(c.b, 4);
  });
  it('maps out-of-gamut colours into sRGB by reducing chroma', () => {
    const vivid = { l: 0.7, c: 0.4, h: 150 };
    expect(inGamut(oklchToRgb(vivid))).toBe(false);
    const mapped = oklchToRgbInGamut(vivid);
    expect(inGamut(mapped)).toBe(true);
    expect(rgbToOklch(mapped).l).toBeCloseTo(0.7, 2);
    expect(rgbToOklch(mapped).h).toBeCloseTo(150, 0);
  });
});
