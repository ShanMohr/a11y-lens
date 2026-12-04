import { describe, expect, it } from 'vitest';
import { formatColor, formatHex, formatHsl, formatRgb } from './format';

describe('formatting', () => {
  const teal = { r: 11, g: 122, b: 117 };

  it('formats hex, rgb and hsl', () => {
    expect(formatHex(teal)).toBe('#0b7a75');
    expect(formatRgb(teal)).toBe('rgb(11 122 117)');
    expect(formatHsl(teal)).toBe('hsl(177.3 83.5% 26.1%)');
  });

  it('includes alpha only when translucent', () => {
    expect(formatHex({ ...teal, a: 1 })).toBe('#0b7a75');
    expect(formatHex({ ...teal, a: 0.5 })).toBe('#0b7a7580');
    expect(formatRgb({ ...teal, a: 0.5 })).toBe('rgb(11 122 117 / 0.5)');
    expect(formatHsl({ ...teal, a: 0.25 })).toBe('hsl(177.3 83.5% 26.1% / 0.25)');
  });

  it('rounds and clamps channels', () => {
    expect(formatHex({ r: 127.5, g: -3, b: 300 })).toBe('#8000ff');
  });

  it('dispatches by format name', () => {
    expect(formatColor(teal, 'hex')).toBe('#0b7a75');
    expect(formatColor(teal, 'rgb')).toBe('rgb(11 122 117)');
  });
});
