import type { AxeResults, NodeResult, Result } from 'axe-core';
import {
  compareFindings,
  criteriaFromTags,
  summarize,
  type Finding,
  type FindingKind,
  type FindingNode,
  type Impact,
  type ScanReport,
} from './model';

/** Category tags axe-core puts on rules, with readable labels. */
const CATEGORIES: Record<string, string> = {
  'cat.aria': 'ARIA',
  'cat.color': 'Colour',
  'cat.forms': 'Forms',
  'cat.keyboard': 'Keyboard',
  'cat.language': 'Language',
  'cat.name-role-value': 'Names and roles',
  'cat.parsing': 'Parsing',
  'cat.semantics': 'Semantics',
  'cat.sensory-and-visual-cues': 'Sensory and visual cues',
  'cat.structure': 'Structure',
  'cat.tables': 'Tables',
  'cat.text-alternatives': 'Text alternatives',
  'cat.time-and-media': 'Time and media',
};

export interface NormalizeOptions {
  /** Maximum elements kept per finding; the rest are counted. Keeps big pages responsive. */
  maxNodesPerFinding?: number;
  /** Maximum characters kept from each element's HTML. */
  maxHtmlLength?: number;
  durationMs?: number;
  title?: string;
}

const DEFAULTS = { maxNodesPerFinding: 100, maxHtmlLength: 400 };

/** axe selector segments are a string or, for shadow DOM, an array of strings. */
function normalizeTarget(target: NodeResult['target']): string[][] {
  return target.map((segment) => (typeof segment === 'string' ? [segment] : [...segment]));
}

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function toImpact(value: Result['impact']): Impact {
  return value ?? 'minor';
}

function toFinding(
  result: Result,
  kind: FindingKind,
  options: Required<Pick<NormalizeOptions, 'maxNodesPerFinding' | 'maxHtmlLength'>>,
): Finding {
  const { criteria, level, principle } = criteriaFromTags(result.tags);
  const nodes: FindingNode[] = result.nodes.slice(0, options.maxNodesPerFinding).map((n) => ({
    target: normalizeTarget(n.target),
    html: truncate(n.html, options.maxHtmlLength),
    summary: (n.failureSummary ?? '').trim(),
  }));
  return {
    id: `${kind}:${result.id}`,
    kind,
    ruleId: result.id,
    impact: toImpact(result.impact),
    title: result.help,
    description: result.description,
    criteria,
    level,
    principle,
    bestPractice: result.tags.includes('best-practice') && criteria.length === 0,
    helpUrl: result.helpUrl,
    categories: result.tags.flatMap((t) => (CATEGORIES[t] ? [CATEGORIES[t]] : [])),
    nodes,
    nodeCount: result.nodes.length,
    source: 'axe-core',
  };
}

/**
 * Converts axe-core results into an A11Y Lens scan report.
 * Only violations and incomplete ("needs review") results become findings; passes are
 * counted. Findings are sorted most severe first.
 */
export function normalizeAxe(results: AxeResults, options: NormalizeOptions = {}): ScanReport {
  const opts = { ...DEFAULTS, ...options };
  const findings = [
    ...results.violations.map((r) => toFinding(r, 'violation', opts)),
    ...results.incomplete.map((r) => toFinding(r, 'needs-review', opts)),
  ].sort(compareFindings);

  return {
    schemaVersion: 1,
    url: results.url,
    title: options.title ?? '',
    scannedAt: results.timestamp,
    durationMs: options.durationMs ?? 0,
    engine: { name: results.testEngine.name, version: results.testEngine.version },
    findings,
    summary: summarize(findings, results.passes.length),
  };
}
