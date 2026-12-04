import type { AxeResults } from 'axe-core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { normalizeAxe } from '@core/findings/axe';
import fixture from '../../../../tests/fixtures/axe/known-issues.json';
import { FindingItem } from './FindingItem';
import { HeadingOutlineView } from './HeadingOutlineView';
import { announcementFor } from './ScanView';

const report = normalizeAxe(fixture as unknown as AxeResults);
const find = (id: string) => {
  const f = report.findings.find((x) => x.id === id);
  if (!f) throw new Error(id);
  return f;
};

describe('announcementFor', () => {
  it('summarises a scan for screen reader users', () => {
    expect(announcementFor(report)).toMatch(
      /^Scan complete\. 13 issues: 5 critical, 5 serious, 3 moderate\. 1 item to review\.$/,
    );
  });
  it('never claims a clean page is compliant', () => {
    const clean = { ...report, summary: { ...report.summary, violations: 0, needsReview: 0 } };
    expect(announcementFor(clean)).toBe(
      'Scan complete. No automated issues found. Manual testing is still needed.',
    );
  });
});

describe('FindingItem', () => {
  it('shows a collapsed summary with severity in text, not just colour', () => {
    render(
      <ul>
        <FindingItem
          headingLevel={4}
          finding={find('violation:color-contrast')}
          activeHighlight={null}
          onHighlight={vi.fn()}
        />
      </ul>,
    );
    const toggle = screen.getByRole('button', {
      name: /Elements must meet minimum color contrast/,
    });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveTextContent('Serious');
    expect(toggle).toHaveTextContent('1.4.3 AA');
    expect(toggle).toHaveTextContent('1 element');
  });

  it('labels best practices as such', () => {
    render(
      <ul>
        <FindingItem
          headingLevel={4}
          finding={find('violation:heading-order')}
          activeHighlight={null}
          onHighlight={vi.fn()}
        />
      </ul>,
    );
    expect(screen.getByRole('button', { name: /Heading levels/ })).toHaveTextContent(
      'Best practice',
    );
  });

  it('expands to show fixes, links and elements, and highlights on request', async () => {
    const user = userEvent.setup();
    const onHighlight = vi.fn();
    render(
      <ul>
        <FindingItem
          headingLevel={4}
          finding={find('violation:target-size')}
          activeHighlight={null}
          onHighlight={onHighlight}
        />
      </ul>,
    );
    await user.click(screen.getByRole('button', { name: /touch targets/i }));
    expect(screen.getByRole('button', { name: /touch targets/i })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(
      screen.getByRole('link', { name: 'Understanding 2.5.8 Target Size (Minimum)' }),
    ).toHaveAttribute('href', 'https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum');
    expect(screen.getAllByRole('button', { name: /Show element \d on the page/ })).toHaveLength(3);

    await user.click(screen.getByRole('button', { name: 'Show element 2 on the page' }));
    expect(onHighlight).toHaveBeenLastCalledWith('violation:target-size:1', [expect.any(Array)], 0);

    await user.click(screen.getByRole('button', { name: 'Highlight all 3' }));
    expect(onHighlight).toHaveBeenLastCalledWith('violation:target-size:all', expect.any(Array), 0);
  });

  it('uses the heading level it is given, so outlines nest correctly', () => {
    render(
      <ul>
        <FindingItem
          headingLevel={3}
          finding={find('needs-review:color-contrast')}
          activeHighlight={null}
          onHighlight={vi.fn()}
        />
      </ul>,
    );
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(/color contrast/);
  });

  it('marks the active highlight as pressed', async () => {
    const user = userEvent.setup();
    render(
      <ul>
        <FindingItem
          headingLevel={4}
          finding={find('violation:image-alt')}
          activeHighlight="violation:image-alt:0"
          onHighlight={vi.fn()}
        />
      </ul>,
    );
    await user.click(screen.getByRole('button', { name: /Images must have alternative text/ }));
    expect(screen.getByRole('button', { name: 'Show element 1 on the page' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});

describe('HeadingOutlineView', () => {
  it('lists headings with levels and issues, and highlights them', async () => {
    const user = userEvent.setup();
    const onHighlight = vi.fn();
    render(
      <HeadingOutlineView
        outline={{
          headings: [
            { level: 1, text: 'Menu', source: 'native', target: ['h1'], issues: [] },
            {
              level: 4,
              text: 'Seasonal',
              source: 'native',
              target: ['h4'],
              issues: ['skipped-level'],
              previousLevel: 1,
            },
          ],
          missingH1: false,
          multipleH1: false,
          skippedLevels: 1,
          emptyHeadings: 0,
        }}
        activeHighlight={null}
        onHighlight={onHighlight}
      />,
    );
    const item = screen.getByRole('button', { name: 'Heading level 4: Seasonal, Skips from H1' });
    expect(screen.getByRole('button', { name: 'Heading level 1: Menu' })).toBeInTheDocument();
    await user.click(item);
    expect(onHighlight).toHaveBeenCalledWith('heading:1', [['h4']], 0);
  });

  it('explains when there are no headings', () => {
    render(
      <HeadingOutlineView
        outline={{
          headings: [],
          missingH1: true,
          multipleH1: false,
          skippedLevels: 0,
          emptyHeadings: 0,
        }}
        activeHighlight={null}
        onHighlight={vi.fn()}
      />,
    );
    expect(screen.getByText(/No headings found/)).toBeInTheDocument();
  });
});
