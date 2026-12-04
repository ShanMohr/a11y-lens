/**
 * Heading outline types, shared by the content script (which builds the outline) and the side
 * panel (which shows it). Implementation: src/content/checks/headings.ts.
 */

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type HeadingIssue = 'empty' | 'skipped-level' | 'extra-h1';

export interface HeadingItem {
  level: HeadingLevel;
  /** Approximate accessible name. */
  text: string;
  /** `h1`–`h6` element or `role="heading"`. */
  source: 'native' | 'aria';
  /** Selector path, as used by findings (see dom/selector.ts). */
  target: string[];
  issues: HeadingIssue[];
  /** For skipped levels: the level of the previous heading. */
  previousLevel?: HeadingLevel;
}

export interface HeadingOutline {
  headings: HeadingItem[];
  missingH1: boolean;
  multipleH1: boolean;
  skippedLevels: number;
  emptyHeadings: number;
}
