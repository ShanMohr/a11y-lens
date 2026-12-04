import { selectorPath } from '../dom/selector';

/**
 * Builds the page's heading outline, the structure screen reader users navigate by, and
 * flags common problems.
 *
 * axe-core already reports skipped levels (`heading-order`), empty headings (`empty-heading`)
 * and a missing h1 (`page-has-heading-one`). This module adds what axe doesn't give: the full
 * outline to inspect, and multiple-h1 detection. None of these issues is a WCAG failure on its
 * own; they're best practices that support 1.3.1 Info and Relationships and 2.4.6 Headings and
 * Labels, so the UI presents them as "review", not as violations.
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

const NATIVE = /^h([1-6])$/;

function levelOf(el: Element): { level: HeadingLevel; source: 'native' | 'aria' } | null {
  const role = el.getAttribute('role')?.trim().split(/\s+/)[0] ?? '';
  const native = NATIVE.exec(el.localName);
  const aria = Number.parseInt(el.getAttribute('aria-level') ?? '', 10);
  const ariaLevel = aria >= 1 && aria <= 6 ? (aria as HeadingLevel) : null;

  if (role === 'heading') {
    return {
      level: ariaLevel ?? (native ? (Number(native[1]) as HeadingLevel) : 2),
      source: 'aria',
    };
  }
  // Any other explicit role (including none/presentation) removes heading semantics from h1–h6.
  if (native && !role) {
    return { level: ariaLevel ?? (Number(native[1]) as HeadingLevel), source: 'native' };
  }
  return null;
}

/** Hidden from assistive technology: `hidden`, display:none, visibility:hidden or aria-hidden. */
export function isHidden(el: Element): boolean {
  if ('checkVisibility' in el && typeof el.checkVisibility === 'function') {
    if (!el.checkVisibility({ visibilityProperty: true })) return true;
  }
  for (let node: Element | null = el; node; node = parentAcrossShadow(node)) {
    if (node.getAttribute('aria-hidden') === 'true' || node.hasAttribute('hidden')) return true;
    const style = node.ownerDocument.defaultView?.getComputedStyle(node);
    if (style?.display === 'none') return true;
    if (node === el && style?.visibility === 'hidden') return true;
  }
  return false;
}

function parentAcrossShadow(el: Element): Element | null {
  if (el.parentElement) return el.parentElement;
  const root = el.getRootNode();
  return root instanceof ShadowRoot ? root.host : null;
}

/**
 * Approximate accessible name: aria-labelledby, then aria-label, then text content including
 * image alt text. A full accessible-name computation is out of scope here.
 */
export function headingText(el: Element): string {
  const doc = el.ownerDocument;
  const labelledBy = el.getAttribute('aria-labelledby');
  if (labelledBy) {
    const text = labelledBy
      .split(/\s+/)
      .map((id) => doc.getElementById(id)?.textContent ?? '')
      .join(' ');
    if (text.trim()) return normalize(text);
  }
  const label = el.getAttribute('aria-label');
  if (label?.trim()) return normalize(label);
  return normalize(visibleText(el));
}

function visibleText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (!(node instanceof Element)) return '';
  if (node.getAttribute('aria-hidden') === 'true') return '';
  if (node.localName === 'img') return node.getAttribute('alt') ?? '';
  return [...node.childNodes].map(visibleText).join(' ');
}

const normalize = (s: string) => s.replace(/\s+/g, ' ').trim();

/** All elements in document order, descending into open shadow roots. */
function* walk(root: Document | ShadowRoot): Generator<Element> {
  const doc = root instanceof Document ? root : root.ownerDocument;
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n as Element;
    yield el;
    if (el.shadowRoot) yield* walk(el.shadowRoot);
  }
}

export function headingOutline(doc: Document = document): HeadingOutline {
  const headings: HeadingItem[] = [];
  let previous: HeadingLevel | null = null;
  let h1Count = 0;

  for (const el of walk(doc)) {
    const info = levelOf(el);
    if (!info || isHidden(el)) continue;

    const item: HeadingItem = {
      level: info.level,
      text: headingText(el),
      source: info.source,
      target: selectorPath(el),
      issues: [],
    };
    if (!item.text) item.issues.push('empty');
    if (previous !== null && item.level > previous + 1) {
      item.issues.push('skipped-level');
      item.previousLevel = previous;
    }
    if (item.level === 1 && ++h1Count > 1) item.issues.push('extra-h1');

    headings.push(item);
    previous = item.level;
  }

  return {
    headings,
    missingH1: h1Count === 0,
    multipleH1: h1Count > 1,
    skippedLevels: headings.filter((h) => h.issues.includes('skipped-level')).length,
    emptyHeadings: headings.filter((h) => h.issues.includes('empty')).length,
  };
}
