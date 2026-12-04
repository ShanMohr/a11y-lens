import { describe, expect, it } from 'vitest';
import { parseColor } from './parse';
import type { Rgba } from './types';

const close = (actual: Rgba | null, expected: Rgba, tolerance = 0.6) => {
  expect(actual).not.toBeNull();
  if (!actual) return;
  for (const k of ['r', 'g', 'b'] as const) {
    expect(Math.abs(actual[k] - expected[k]), `${k}: ${actual[k]} vs ${expected[k]}`).toBeLessThan(
      tolerance,
    );
  }
  expect(actual.a).toBeCloseTo(expected.a, 3);
};

describe('parseColor', () => {
  it('parses hex in all four lengths', () => {
    expect(parseColor('#0b7a75')).toEqual({ r: 11, g: 122, b: 117, a: 1 });
    expect(parseColor('#FFF')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor('#0008')).toEqual({ r: 0, g: 0, b: 0, a: 0x88 / 255 });
    expect(parseColor('#11223380')).toEqual({ r: 17, g: 34, b: 51, a: 0x80 / 255 });
  });

  it('parses computed-style rgb() and rgba()', () => {
    expect(parseColor('rgb(21, 24, 28)')).toEqual({ r: 21, g: 24, b: 28, a: 1 });
    expect(parseColor('rgba(0, 0, 0, 0.5)')).toEqual({ r: 0, g: 0, b: 0, a: 0.5 });
    expect(parseColor('rgb(255 128 0 / 25%)')).toEqual({ r: 255, g: 128, b: 0, a: 0.25 });
    expect(parseColor('rgb(100% 0% 50%)')).toEqual({ r: 255, g: 0, b: 127.5, a: 1 });
  });

  it('parses hsl() with angle units', () => {
    close(parseColor('hsl(120, 100%, 25%)'), { r: 0, g: 127.5, b: 0, a: 1 });
    close(parseColor('hsl(0.5turn 50% 50% / 0.4)'), { r: 63.75, g: 191.25, b: 191.25, a: 0.4 });
    close(parseColor('hsla(-120deg, 100%, 50%, 1)'), { r: 0, g: 0, b: 255, a: 1 });
  });

  it('parses oklch() and oklab() (reference: sRGB red)', () => {
    close(parseColor('oklch(0.627955 0.257683 29.2339)'), { r: 255, g: 0, b: 0, a: 1 }, 1);
    close(parseColor('oklch(62.7955% 0.257683 29.2339 / 0.5)'), { r: 255, g: 0, b: 0, a: 0.5 }, 1);
    close(parseColor('oklab(1 0 0)'), { r: 255, g: 255, b: 255, a: 1 }, 1);
  });

  it('parses CIE lab() and lch() in D50 (reference: sRGB red)', () => {
    close(parseColor('lab(54.2905 80.8049 69.891)'), { r: 255, g: 0, b: 0, a: 1 }, 1.5);
    close(parseColor('lch(54.2905 106.8372 40.8526)'), { r: 255, g: 0, b: 0, a: 1 }, 1.5);
    close(parseColor('lab(100 0 0)'), { r: 255, g: 255, b: 255, a: 1 }, 1);
  });

  it('parses color() spaces and clips wide-gamut colours to sRGB', () => {
    close(parseColor('color(srgb 1 0.5 0)'), { r: 255, g: 127.5, b: 0, a: 1 });
    close(parseColor('color(srgb-linear 1 1 1)'), { r: 255, g: 255, b: 255, a: 1 });
    close(parseColor('color(display-p3 1 1 1)'), { r: 255, g: 255, b: 255, a: 1 }, 1);
    const p3red = parseColor('color(display-p3 1 0 0)');
    expect(p3red?.r).toBe(255);
    expect(p3red?.g).toBe(0);
  });

  it('treats transparent and `none` per CSS Color 4', () => {
    expect(parseColor('transparent')).toEqual({ r: 0, g: 0, b: 0, a: 0 });
    expect(parseColor('rgb(none 0 0)')).toEqual({ r: 0, g: 0, b: 0, a: 1 });
  });

  it.each([
    'red',
    'currentcolor',
    '#12',
    '#ggg',
    'rgb(1 2)',
    'rgb(1, 2, 3, 4, 5)',
    'rgb(1 2 3 / 1 / 2)',
    'hsl(x 1% 1%)',
    'color(rec2020 1 0 0)',
    '',
  ])('returns null for unsupported input %j', (input) => {
    expect(parseColor(input)).toBeNull();
  });
});
