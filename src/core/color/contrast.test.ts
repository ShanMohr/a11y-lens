import { describe, expect, it } from 'vitest';
import {
  composite,
  contrastRatio,
  evaluateContrast,
  flatten,
  isLargeText,
  parseHex,
  relativeLuminance,
} from './contrast';

const white = { r: 255, g: 255, b: 255 };
const black = { r: 0, g: 0, b: 0 };

describe('parseHex', () => {
  it('parses short and long forms', () => {
    expect(parseHex('#fff')).toEqual(white);
    expect(parseHex('0b7a75')).toEqual({ r: 11, g: 122, b: 117 });
  });
  it('rejects invalid input', () => {
    expect(() => parseHex('#12345')).toThrow();
    expect(() => parseHex('teal')).toThrow();
  });
});

describe('contrastRatio', () => {
  it('matches WCAG reference values', () => {
    expect(relativeLuminance(black)).toBe(0);
    expect(relativeLuminance(white)).toBe(1);
    expect(contrastRatio(black, white)).toBe(21);
    expect(contrastRatio(parseHex('#777'), white)).toBeCloseTo(4.48, 2);
    expect(contrastRatio(parseHex('#767676'), white)).toBeCloseTo(4.54, 2);
  });
  it('is symmetric', () => {
    const a = parseHex('#0b7a75');
    const b = parseHex('#f7f6f2');
    expect(contrastRatio(a, b)).toBe(contrastRatio(b, a));
  });
});

describe('compositing', () => {
  it('blends translucent colours over a backdrop', () => {
    expect(composite({ ...black, a: 0.5 }, white)).toEqual({ r: 127.5, g: 127.5, b: 127.5 });
    expect(composite({ ...black, a: 0 }, white)).toEqual(white);
  });
  it('flattens a stack top-first over white', () => {
    const result = flatten([
      { r: 255, g: 0, b: 0, a: 0.5 },
      { ...black, a: 0.5 },
    ]);
    expect(result).toEqual({ r: 191.25, g: 63.75, b: 63.75 });
  });
});

describe('evaluateContrast', () => {
  it('reports AA and AAA for each category', () => {
    const r = evaluateContrast(parseHex('#767676'), white);
    expect(r.label).toBe('4.54:1');
    expect(r.normalText).toEqual({ aa: true, aaa: false });
    expect(r.largeText).toEqual({ aa: true, aaa: true });
    expect(r.nonText).toEqual({ aa: true });
  });

  it('never rounds a failing ratio up to a pass', () => {
    const r = evaluateContrast(parseHex('#777'), white);
    expect(r.ratio).toBeLessThan(4.5);
    expect(r.label).toBe('4.47:1');
    expect(r.normalText.aa).toBe(false);
  });

  it('composites a translucent foreground before measuring', () => {
    const translucent = evaluateContrast({ ...black, a: 0.5 }, white);
    const flat = evaluateContrast({ r: 127.5, g: 127.5, b: 127.5 }, white);
    expect(translucent.ratio).toBeCloseTo(flat.ratio, 10);
  });
});

describe('isLargeText', () => {
  it('follows the WCAG definition of large scale', () => {
    expect(isLargeText(24, 400)).toBe(true);
    expect(isLargeText(23.9, 400)).toBe(false);
    expect(isLargeText(18.67, 700)).toBe(true);
    expect(isLargeText(18.67, 600)).toBe(false);
    expect(isLargeText(18, 700)).toBe(false);
  });
});
