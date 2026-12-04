import { describe, expect, it } from 'vitest';
import { formatDuration, parseFixSummary, plural } from './format';

describe('scan formatting', () => {
  it('pluralises', () => {
    expect(plural(1, 'issue')).toBe('1 issue');
    expect(plural(3, 'issue')).toBe('3 issues');
    expect(plural(0, 'item')).toBe('0 items');
  });

  it('parses axe failure summaries into groups', () => {
    const summary =
      'Fix any of the following:\n  Element does not have an alt attribute\n  aria-label attribute does not exist\nFix all of the following:\n  Element is in tab order';
    expect(parseFixSummary(summary)).toEqual([
      {
        heading: 'Fix any of the following:',
        items: ['Element does not have an alt attribute', 'aria-label attribute does not exist'],
      },
      { heading: 'Fix all of the following:', items: ['Element is in tab order'] },
    ]);
    expect(parseFixSummary('Just one line')).toEqual([{ heading: '', items: ['Just one line'] }]);
    expect(parseFixSummary('')).toEqual([]);
  });

  it('formats durations', () => {
    expect(formatDuration(420)).toBe('420 ms');
    expect(formatDuration(1530)).toBe('1.5 s');
  });
});
