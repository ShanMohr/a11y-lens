import { describe, expect, it } from 'vitest';
import { resolveTheme } from './useTheme';

describe('resolveTheme', () => {
  it('follows the system setting by default', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });
  it('respects an explicit choice', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});
