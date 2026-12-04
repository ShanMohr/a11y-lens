import { describe, expect, it } from 'vitest';
import { CRITERIA, criterionFromTag, lowestLevel, slug } from './criteria';

describe('WCAG 2.2 criteria', () => {
  it('lists all 86 current success criteria (4.1.1 is obsolete)', () => {
    expect(CRITERIA.size).toBe(86);
    expect(CRITERIA.has('4.1.1')).toBe(false);
    const levels = [...CRITERIA.values()].reduce<Record<string, number>>((acc, c) => {
      acc[c.level] = (acc[c.level] ?? 0) + 1;
      return acc;
    }, {});
    expect(levels).toEqual({ A: 31, AA: 24, AAA: 31 });
  });

  it('includes the criteria new in WCAG 2.2', () => {
    for (const id of [
      '2.4.11',
      '2.4.12',
      '2.4.13',
      '2.5.7',
      '2.5.8',
      '3.2.6',
      '3.3.7',
      '3.3.8',
      '3.3.9',
    ]) {
      expect(CRITERIA.get(id), id).toBeDefined();
    }
  });

  it('builds Understanding URLs from titles', () => {
    expect(slug('Contrast (Minimum)')).toBe('contrast-minimum');
    expect(slug('Name, Role, Value')).toBe('name-role-value');
    expect(slug('Error Prevention (Legal, Financial, Data)')).toBe(
      'error-prevention-legal-financial-data',
    );
    expect(CRITERIA.get('2.5.8')?.understandingUrl).toBe(
      'https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum',
    );
  });

  it('assigns principles from the first digit', () => {
    expect(CRITERIA.get('1.1.1')?.principle).toBe('perceivable');
    expect(CRITERIA.get('2.1.1')?.principle).toBe('operable');
    expect(CRITERIA.get('3.1.1')?.principle).toBe('understandable');
    expect(CRITERIA.get('4.1.2')?.principle).toBe('robust');
  });
});

describe('criterionFromTag', () => {
  it('reads axe-core criterion tags, including two-digit criteria', () => {
    expect(criterionFromTag('wcag143')?.id).toBe('1.4.3');
    expect(criterionFromTag('wcag1410')?.id).toBe('1.4.10');
    expect(criterionFromTag('wcag2411')?.id).toBe('2.4.11');
  });
  it('ignores version and level tags', () => {
    for (const tag of ['wcag2a', 'wcag21aa', 'wcag22aa', 'best-practice', 'cat.color', 'wcag411']) {
      expect(criterionFromTag(tag), tag).toBeUndefined();
    }
  });
});

describe('lowestLevel', () => {
  it('returns the strictest level', () => {
    const a = CRITERIA.get('1.3.1');
    const aa = CRITERIA.get('1.4.3');
    if (!a || !aa) throw new Error('missing');
    expect(lowestLevel([aa, a])).toBe('A');
    expect(lowestLevel([aa])).toBe('AA');
    expect(lowestLevel([])).toBeNull();
  });
});
