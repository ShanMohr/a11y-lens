import { IMPACT_LABELS, IMPACT_ORDER, type Finding, type ScanReport } from '@core/findings/model';
import type { TabContext } from '@core/tabs/tab-context';
import { useEffect, useRef } from 'react';
import { useAnnounce } from '../../components/Announcer';
import { Button } from '../../components/Button';
import { Callout } from '../../components/Controls';
import { useScan } from '../../hooks/useScan';
import { FindingItem } from './FindingItem';
import { formatDuration, formatTime, plural } from './format';
import { HeadingOutlineView } from './HeadingOutlineView';

export function announcementFor(report: ScanReport): string {
  const { violations, needsReview, byImpact } = report.summary;
  if (violations === 0 && needsReview === 0) {
    return 'Scan complete. No automated issues found. Manual testing is still needed.';
  }
  const parts = IMPACT_ORDER.filter((i) => byImpact[i] > 0).map(
    (i) => `${byImpact[i]} ${IMPACT_LABELS[i].toLowerCase()}`,
  );
  const issues = violations ? `${plural(violations, 'issue')}: ${parts.join(', ')}` : 'No issues';
  return `Scan complete. ${issues}. ${plural(needsReview, 'item')} to review.`;
}

export function ScanView({ context }: { context: TabContext }) {
  const { state, scan, highlight, show, clear } = useScan(context);
  const announce = useAnnounce();
  const resultsHeading = useRef<HTMLHeadingElement>(null);

  // Announce completion and move focus to the results heading, so keyboard and screen reader
  // users land at the start of what changed.
  const finishedAt = state.status === 'done' ? state.result.report.scannedAt : null;
  useEffect(() => {
    if (state.status === 'done' && !state.stale) {
      announce(announcementFor(state.result.report));
      resultsHeading.current?.focus();
    } else if (state.status === 'error') {
      announce(`Scan failed. ${state.error.message}`);
    }
    // Only when a new result arrives, not on every state change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishedAt, state.status]);

  const onHighlight = (key: string, targets: string[][], focus?: number) => {
    if (highlight?.key === key) {
      void clear();
      return;
    }
    void show(key, targets, focus).then((r) => {
      if (r.ok && r.data.found < targets.length) {
        announce(
          r.data.found === 0
            ? 'That element is no longer on the page. Try scanning again.'
            : `Showing ${r.data.found} of ${targets.length} elements; the rest are no longer on the page.`,
        );
      }
    });
  };

  const scanning = state.status === 'scanning';

  return (
    <div className="al-stack al-stack--lg">
      <div className="al-scan-actions">
        <Button variant="primary" size="lg" icon="scan" busy={scanning} onClick={() => void scan()}>
          {scanning ? 'Scanning…' : state.status === 'done' ? 'Scan again' : 'Scan this page'}
        </Button>
        {highlight ? (
          <Button variant="ghost" icon="close" onClick={() => void clear()}>
            Clear highlights
          </Button>
        ) : null}
      </div>

      {state.status === 'idle' ? (
        <p className="al-muted">
          Checks this page against WCAG 2.2 A and AA rules and common best practices using axe-core.
          The scan runs entirely in your browser.
        </p>
      ) : null}

      {state.status === 'error' ? (
        <Callout icon="alert" tone="critical" title="The scan couldn’t finish">
          <p>{state.error.message}</p>
        </Callout>
      ) : null}

      {state.status === 'done' ? (
        <Results
          report={state.result.report}
          stale={state.stale}
          headingRef={resultsHeading}
          onRescan={() => void scan()}
          activeHighlight={highlight?.key ?? null}
          onHighlight={onHighlight}
          outline={
            <HeadingOutlineView
              outline={state.result.outline}
              activeHighlight={highlight?.key ?? null}
              onHighlight={onHighlight}
            />
          }
        />
      ) : null}
    </div>
  );
}

interface ResultsProps {
  report: ScanReport;
  stale: boolean;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onRescan: () => void;
  activeHighlight: string | null;
  onHighlight: (key: string, targets: string[][], focus?: number) => void;
  outline: React.ReactNode;
}

function Results({
  report,
  stale,
  headingRef,
  onRescan,
  activeHighlight,
  onHighlight,
  outline,
}: ResultsProps) {
  const { summary } = report;
  const violations = report.findings.filter((f) => f.kind === 'violation');
  const review = report.findings.filter((f) => f.kind === 'needs-review');
  const list = (findings: Finding[], headingLevel: 3 | 4) => (
    <ul className="al-findings">
      {findings.map((f) => (
        <FindingItem
          key={f.id}
          finding={f}
          headingLevel={headingLevel}
          activeHighlight={activeHighlight}
          onHighlight={onHighlight}
        />
      ))}
    </ul>
  );

  return (
    <>
      {stale ? (
        <Callout
          icon="refresh"
          tone="accent"
          title="The page has changed since this scan"
          actions={<Button onClick={onRescan}>Scan again</Button>}
          live
        >
          <p>Results may no longer match what’s on the page.</p>
        </Callout>
      ) : null}

      <section className="al-summary" aria-labelledby="summary-heading">
        <h2 id="summary-heading" ref={headingRef} tabIndex={-1} className="al-summary__headline">
          {summary.violations === 0
            ? 'No automated issues found'
            : `${plural(summary.violations, 'issue')} on ${plural(summary.affectedElements, 'element')}`}
        </h2>
        <ul className="al-summary__impacts" aria-label="Issues by severity">
          {IMPACT_ORDER.map((impact) => (
            <li key={impact} className={`al-summary__impact al-summary__impact--${impact}`}>
              <span className="al-summary__count">{summary.byImpact[impact]}</span>
              <span className="al-summary__label">{IMPACT_LABELS[impact]}</span>
            </li>
          ))}
        </ul>
        <p className="al-muted al-small">
          {plural(summary.needsReview, 'item')} to review · {plural(summary.passedRules, 'rule')}{' '}
          passed
        </p>
      </section>

      {violations.length ? (
        <section className="al-section" aria-labelledby="issues-heading">
          <h2 id="issues-heading" className="al-section__title">
            Issues
          </h2>
          {IMPACT_ORDER.map((impact) => {
            const group = violations.filter((f) => f.impact === impact);
            return group.length ? (
              <section key={impact} aria-labelledby={`impact-${impact}`} className="al-group">
                <h3
                  id={`impact-${impact}`}
                  className={`al-group__title al-group__title--${impact}`}
                >
                  <span className="al-dot-sev" aria-hidden="true" />
                  {IMPACT_LABELS[impact]} <span className="al-muted">({group.length})</span>
                </h3>
                {list(group, 4)}
              </section>
            ) : null;
          })}
        </section>
      ) : null}

      {review.length ? (
        <section className="al-section" aria-labelledby="review-heading">
          <h2 id="review-heading" className="al-section__title">
            Needs review <span className="al-muted">({review.length})</span>
          </h2>
          <p className="al-muted">
            The scanner couldn’t decide these automatically, for example text over a background
            image. Check each one yourself.
          </p>
          {list(review, 3)}
        </section>
      ) : null}

      <section className="al-section" aria-labelledby="headings-heading">
        <h2 id="headings-heading" className="al-section__title">
          Headings
        </h2>
        {outline}
      </section>

      <footer className="al-scan-footer">
        <p>
          <strong>Automated checks find only some accessibility issues.</strong> No issues here
          doesn’t mean the page meets WCAG. Test with a keyboard and a screen reader too.
        </p>
        <p className="al-muted al-small">
          {report.engine.name} {report.engine.version} · {formatDuration(report.durationMs)} ·{' '}
          {formatTime(report.scannedAt)} · Top document and open shadow DOM; iframes not yet
          included.
        </p>
      </footer>
    </>
  );
}
