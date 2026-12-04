import {
  criterionFromTag,
  lowestLevel,
  type Criterion,
  type Level,
  type Principle,
} from '../wcag/criteria';

/**
 * The findings model: a stable, UI- and export-friendly shape for accessibility results.
 * Raw engine output (axe-core) is converted into this by `normalizeAxe`.
 */

export type Impact = 'critical' | 'serious' | 'moderate' | 'minor';

/**
 * - `violation`: the engine is confident the element fails the rule.
 * - `needs-review`: the engine couldn't decide (e.g. text over an image); a person must check.
 */
export type FindingKind = 'violation' | 'needs-review';

export interface FindingNode {
  /**
   * CSS selector path. One entry per document or shadow root crossed: the last entry targets
   * the element itself, earlier entries locate the iframes or shadow hosts that contain it.
   */
  target: string[][];
  /** Outer HTML snippet, truncated. */
  html: string;
  /** Plain-language explanation of what to fix for this element. */
  summary: string;
}

export interface Finding {
  /** Unique within a report, e.g. "violation:image-alt". */
  id: string;
  kind: FindingKind;
  ruleId: string;
  impact: Impact;
  /** Short statement of the rule, e.g. "Images must have alternative text". */
  title: string;
  /** Longer description of what the rule checks. */
  description: string;
  /** WCAG 2.2 success criteria this rule maps to (empty for best practices). */
  criteria: Criterion[];
  /** Strictest WCAG level among `criteria`, or null for best practices. */
  level: Level | null;
  /** WCAG principle, or null for best practices. */
  principle: Principle | null;
  /** True when the rule is a best practice, not a WCAG requirement. */
  bestPractice: boolean;
  /** Engine documentation for the rule. */
  helpUrl: string;
  /** Category labels for filtering, e.g. "Color", "Forms". */
  categories: string[];
  nodes: FindingNode[];
  /** Total affected elements, which can exceed `nodes.length` when nodes were capped. */
  nodeCount: number;
  source: 'axe-core' | 'a11y-lens';
}

export interface ReportSummary {
  violations: number;
  needsReview: number;
  /** Affected elements across all violations. */
  affectedElements: number;
  byImpact: Record<Impact, number>;
  byPrinciple: Record<Principle | 'best-practice', number>;
  passedRules: number;
}

export interface ScanReport {
  schemaVersion: 1;
  url: string;
  title: string;
  scannedAt: string;
  durationMs: number;
  engine: { name: string; version: string };
  findings: Finding[];
  summary: ReportSummary;
}

export const IMPACT_ORDER: readonly Impact[] = ['critical', 'serious', 'moderate', 'minor'];
export const IMPACT_LABELS: Record<Impact, string> = {
  critical: 'Critical',
  serious: 'Serious',
  moderate: 'Moderate',
  minor: 'Minor',
};

/** Sorts violations before needs-review, then by impact, then by affected elements. */
export function compareFindings(a: Finding, b: Finding): number {
  if (a.kind !== b.kind) return a.kind === 'violation' ? -1 : 1;
  const impact = IMPACT_ORDER.indexOf(a.impact) - IMPACT_ORDER.indexOf(b.impact);
  if (impact !== 0) return impact;
  if (a.nodeCount !== b.nodeCount) return b.nodeCount - a.nodeCount;
  return a.ruleId.localeCompare(b.ruleId);
}

export function summarize(findings: readonly Finding[], passedRules: number): ReportSummary {
  const byImpact: Record<Impact, number> = { critical: 0, serious: 0, moderate: 0, minor: 0 };
  const byPrinciple: ReportSummary['byPrinciple'] = {
    perceivable: 0,
    operable: 0,
    understandable: 0,
    robust: 0,
    'best-practice': 0,
  };
  let violations = 0;
  let needsReview = 0;
  let affectedElements = 0;

  for (const f of findings) {
    if (f.kind === 'needs-review') {
      needsReview++;
      continue;
    }
    violations++;
    affectedElements += f.nodeCount;
    byImpact[f.impact]++;
    byPrinciple[f.principle ?? 'best-practice']++;
  }

  return { violations, needsReview, affectedElements, byImpact, byPrinciple, passedRules };
}

/** Helpers shared by engines. */
export function criteriaFromTags(tags: readonly string[]) {
  const seen = new Map<string, Criterion>();
  for (const tag of tags) {
    const c = criterionFromTag(tag);
    if (c) seen.set(c.id, c);
  }
  const criteria = [...seen.values()];
  return { criteria, level: lowestLevel(criteria), principle: criteria[0]?.principle ?? null };
}
