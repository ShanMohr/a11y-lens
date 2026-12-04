import type { AxeResults } from 'axe-core';
import { describe, expect, it } from 'vitest';
import fixture from '../../../tests/fixtures/axe/known-issues.json';
import { normalizeAxe } from './axe';
import { IMPACT_ORDER } from './model';

// Real axe-core 4.14.1 output for tests/fixtures/pages/known-issues.html.
// Regenerate with: node scripts/generate-axe-fixture.mjs
const results = fixture as unknown as AxeResults;
const report = normalizeAxe(results, { title: 'Known issues', durationMs: 120 });
const byRule = (id: string, kind = 'violation') =>
  report.findings.find((f) => f.id === `${kind}:${id}`);

describe('normalizeAxe', () => {
  it('records report metadata', () => {
    expect(report).toMatchObject({
      schemaVersion: 1,
      url: 'https://northwind-coffee.test/menu',
      title: 'Known issues',
      durationMs: 120,
      engine: { name: 'axe-core', version: '4.14.1' },
    });
  });

  it('finds every issue documented in the fixture page', () => {
    const rules = report.findings.filter((f) => f.kind === 'violation').map((f) => f.ruleId);
    expect(rules).toEqual(
      expect.arrayContaining([
        'image-alt',
        'color-contrast',
        'label',
        'button-name',
        'link-name',
        'aria-roles',
        'aria-required-attr',
        'listitem',
        'heading-order',
        'html-has-lang',
        'target-size',
        'region',
      ]),
    );
  });

  it('keeps "needs review" results separate from violations', () => {
    const review = byRule('color-contrast', 'needs-review');
    expect(review?.kind).toBe('needs-review');
    expect(report.summary.needsReview).toBe(results.incomplete.length);
    expect(report.summary.violations).toBe(results.violations.length);
  });

  it('maps WCAG criteria, level and principle', () => {
    const contrast = byRule('color-contrast');
    expect(contrast?.criteria.map((c) => c.id)).toEqual(['1.4.3']);
    expect(contrast?.level).toBe('AA');
    expect(contrast?.principle).toBe('perceivable');
    expect(contrast?.bestPractice).toBe(false);

    expect(byRule('target-size')?.criteria.map((c) => c.id)).toEqual(['2.5.8']);
    // axe-core 4.14 maps form labels to 4.1.2 Name, Role, Value.
    expect(byRule('label')?.criteria.map((c) => c.id)).toEqual(['4.1.2']);
    expect(byRule('label')?.principle).toBe('robust');

    // A rule mapped to several criteria keeps them all; the first sets the principle.
    const link = byRule('link-name');
    expect(link?.criteria.map((c) => c.id)).toEqual(['2.4.4', '4.1.2']);
    expect(link?.level).toBe('A');
    expect(link?.principle).toBe('operable');
  });

  it('labels best practices instead of calling them WCAG failures', () => {
    const headingOrder = byRule('heading-order');
    expect(headingOrder?.bestPractice).toBe(true);
    expect(headingOrder?.criteria).toEqual([]);
    expect(headingOrder?.level).toBeNull();
    expect(headingOrder?.principle).toBeNull();
    expect(report.summary.byPrinciple['best-practice']).toBeGreaterThan(0);
  });

  it('sorts violations first, most severe first', () => {
    const kinds = report.findings.map((f) => f.kind);
    expect(kinds.indexOf('needs-review')).toBeGreaterThan(kinds.lastIndexOf('violation'));
    const impacts = report.findings
      .filter((f) => f.kind === 'violation')
      .map((f) => IMPACT_ORDER.indexOf(f.impact));
    expect(impacts).toEqual([...impacts].sort((a, b) => a - b));
  });

  it('keeps element targets, HTML and fix summaries', () => {
    const img = byRule('image-alt');
    expect(img?.nodes[0]?.target).toEqual([['img']]);
    expect(img?.nodes[0]?.html).toMatch(/^<img/);
    expect(img?.nodes[0]?.summary).toMatch(/Fix any of the following/);
    expect(img?.categories).toContain('Text alternatives');
    expect(img?.helpUrl).toMatch(/^https:\/\/dequeuniversity\.com\/rules\/axe\/4\.14\/image-alt/);
  });

  it('caps nodes per finding but keeps the true count', () => {
    const capped = normalizeAxe(results, { maxNodesPerFinding: 2 });
    const region = capped.findings.find((f) => f.id === 'violation:region');
    expect(region?.nodes).toHaveLength(2);
    expect(region?.nodeCount).toBeGreaterThan(2);
  });

  it('truncates long HTML snippets', () => {
    const short = normalizeAxe(results, { maxHtmlLength: 20 });
    for (const f of short.findings)
      for (const n of f.nodes) expect(n.html.length).toBeLessThanOrEqual(20);
  });

  it('summarises counts', () => {
    const { summary } = report;
    const impactTotal = Object.values(summary.byImpact).reduce((a, b) => a + b, 0);
    const principleTotal = Object.values(summary.byPrinciple).reduce((a, b) => a + b, 0);
    expect(impactTotal).toBe(summary.violations);
    expect(principleTotal).toBe(summary.violations);
    expect(summary.passedRules).toBe(results.passes.length);
    expect(summary.affectedElements).toBe(
      results.violations.reduce((n, r) => n + r.nodes.length, 0),
    );
  });
});
