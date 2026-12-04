import { describe, expect, it } from 'vitest';
import { contrastRatio, parseHex, relativeLuminance } from './contrast';

describe('parseHex', () => {
  it('parses short and long forms', () => {
    expect(parseHex('#fff')).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseHex('0b7a75')).toEqual({ r: 11, g: 122, b: 117 });
  });
  it('rejects invalid input', () => {
    expect(() => parseHex('#12345')).toThrow();
    expect(() => parseHex('teal')).toThrow();
  });
});

describe('contrast', () => {
  it('matches WCAG reference values', () => {
    expect(relativeLuminance(parseHex('#000'))).toBe(0);
    expect(relativeLuminance(parseHex('#fff'))).toBe(1);
    expect(contrastRatio(parseHex('#000'), parseHex('#fff'))).toBe(21);
    expect(contrastRatio(parseHex('#777'), parseHex('#fff'))).toBeCloseTo(4.48, 2);
    expect(contrastRatio(parseHex('#767676'), parseHex('#fff'))).toBeCloseTo(4.54, 2);
  });
  it('is symmetric', () => {
    const a = parseHex('#0b7a75');
    const b = parseHex('#f7f6f2');
    expect(contrastRatio(a, b)).toBe(contrastRatio(b, a));
  });
});
