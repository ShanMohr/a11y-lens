import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrastRatio, parseHex } from '@core/color/contrast';
import { describe, expect, it } from 'vitest';

/**
 * Guards the design system against contrast regressions: every text colour must reach
 * WCAG AA (4.5:1) on every surface it can appear on, and UI boundaries must reach 3:1.
 */
const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, 'tokens.css'), 'utf8');

function themeTokens(selector: string): Record<string, string> {
  const start = css.indexOf(selector);
  const block = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{3,6})\s*;/gi)].map((m) => [m[1], m[2]]),
  ) as Record<string, string>;
}

const themes = {
  light: themeTokens("[data-theme='light']"),
  dark: themeTokens("[data-theme='dark']"),
};

const SURFACES = ['bg', 'surface', 'surface-2'];
const TEXT = [
  'text',
  'text-2',
  'text-3',
  'link',
  'critical',
  'serious',
  'moderate',
  'minor',
  'success',
];
const NON_TEXT = ['border-strong', 'focus', 'accent'];
const PAIRS: [string, string][] = [
  ['accent-text', 'accent'],
  ['accent-text', 'accent-hover'],
  ['accent-soft-text', 'accent-soft'],
];

describe.each(Object.entries(themes))('%s theme', (_name, t) => {
  const ratio = (fg: string, bg: string) => {
    const a = t[fg];
    const b = t[bg];
    if (!a || !b) throw new Error(`Missing token ${!a ? fg : bg}`);
    return contrastRatio(parseHex(a), parseHex(b));
  };

  it.each(TEXT.flatMap((fg) => SURFACES.map((bg) => [fg, bg])))(
    'text token %s on %s meets 4.5:1',
    (fg, bg) => {
      expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(NON_TEXT.flatMap((fg) => SURFACES.map((bg) => [fg, bg])))(
    'UI token %s on %s meets 3:1',
    (fg, bg) => {
      expect(ratio(fg, bg)).toBeGreaterThanOrEqual(3);
    },
  );

  it.each(PAIRS)('%s on %s meets 4.5:1', (fg, bg) => {
    expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
});
