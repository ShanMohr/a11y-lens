/**
 * The axe-core rule tags A11Y Lens runs. WCAG 2.0, 2.1 and 2.2 at levels A and AA, plus
 * best practices. Best-practice findings are labelled as such and never reported as WCAG
 * failures. AAA rules are opt-in later because most sites don't target AAA.
 */
export const SCAN_TAGS = [
  'wcag2a',
  'wcag2aa',
  'wcag21a',
  'wcag21aa',
  'wcag22aa',
  'best-practice',
] as const;

/** Result types A11Y Lens shows. Passes and inapplicable rules are only counted. */
export const RESULT_TYPES = ['violations', 'incomplete'] as const;
