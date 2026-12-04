import { describe, expect, it } from 'vitest';
import { contrastRatio, parseHex } from './contrast';
import { rgbToOklch } from './convert';
import { suggestColors } from './suggest';

const white = { r: 255, g: 255, b: 255 };
const black = { r: 0, g: 0, b: 0 };

describe('suggestColors', () => {
  it('finds the nearest passing colour and never rounds below the target', () => {
    const grey = parseHex('#777');
    const [best] = suggestColors(grey, white, 4.5);
    expect(best).toBeDefined();
    if (!best) return;
    expect(best.direction).toBe('darker');
    expect(contrastRatio(best.color, white)).toBeGreaterThanOrEqual(4.5);
    expect(best.ratio).toBeLessThan(4.7); // minimal change, not just "make it black"
    expect(Number.isInteger(best.color.r)).toBe(true);
  });

  it('keeps the hue of a coloured foreground', () => {
    const teal = parseHex('#3dd6c6');
    const [best] = suggestColors(teal, white, 4.5);
    expect(best).toBeDefined();
    if (!best) return;
    expect(Math.abs(rgbToOklch(best.color).h - rgbToOklch(teal).h)).toBeLessThan(4);
  });

  it('offers both directions on a mid-tone background, closest first', () => {
    const results = suggestColors(parseHex('#808080'), parseHex('#5a5a5a'), 3);
    expect(results.map((r) => r.direction).sort()).toEqual(['darker', 'lighter']);
    expect(results[0]?.distance).toBeLessThanOrEqual(results[1]?.distance ?? Infinity);
    for (const r of results) expect(r.ratio).toBeGreaterThanOrEqual(3);
  });

  it('returns only achievable directions', () => {
    expect(suggestColors(parseHex('#ccc'), white, 4.5).every((r) => r.direction === 'darker')).toBe(
      true,
    );
    expect(suggestColors(parseHex('#333'), black, 7).every((r) => r.direction === 'lighter')).toBe(
      true,
    );
  });

  it('returns nothing when no lightness can reach the target', () => {
    expect(suggestColors(parseHex('#777'), parseHex('#777'), 21)).toEqual([]);
  });
});
