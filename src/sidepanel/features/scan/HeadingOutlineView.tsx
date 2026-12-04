import type { HeadingItem, HeadingOutline } from '@core/findings/headings';
import type { Targets } from '@core/messaging/protocol';
import { Badge } from '../../components/Controls';

interface Props {
  outline: HeadingOutline;
  activeHighlight: string | null;
  onHighlight: (key: string, targets: Targets, focus?: number) => void;
}

function issueText(h: HeadingItem): string[] {
  return h.issues.map((issue) => {
    switch (issue) {
      case 'empty':
        return 'Empty';
      case 'skipped-level':
        return `Skips from H${h.previousLevel ?? '?'}`;
      case 'extra-h1':
        return 'Extra H1';
    }
  });
}

export function HeadingOutlineView({ outline, activeHighlight, onHighlight }: Props) {
  const notes: string[] = [];
  if (outline.missingH1) notes.push('The page has no H1, so it has no top-level heading.');
  if (outline.multipleH1) notes.push('The page has more than one H1.');

  if (outline.headings.length === 0) {
    return (
      <p className="al-muted">
        No headings found. Headings help screen reader users understand and navigate a page.
      </p>
    );
  }

  return (
    <div className="al-stack">
      {notes.length ? (
        <ul className="al-notes">
          {notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      ) : null}
      <ol className="al-outline">
        {outline.headings.map((h, index) => {
          const key = `heading:${index}`;
          const issues = issueText(h);
          return (
            <li key={key} style={{ '--depth': h.level - 1 } as React.CSSProperties}>
              <button
                type="button"
                className="al-outline__item"
                aria-pressed={activeHighlight === key}
                // Explicit name: inline text is joined without spaces by some engines.
                aria-label={[`Heading level ${h.level}: ${h.text || 'empty'}`, ...issues].join(
                  ', ',
                )}
                onClick={() => {
                  onHighlight(key, [h.target], 0);
                }}
              >
                <span className="al-outline__level" aria-hidden="true">
                  H{h.level}
                </span>
                <span className={h.text ? 'al-outline__text' : 'al-outline__text al-muted'}>
                  {h.text || '(empty)'}
                </span>
                {issues.map((t) => (
                  <Badge key={t} tone="moderate">
                    {t}
                  </Badge>
                ))}
              </button>
            </li>
          );
        })}
      </ol>
      <p className="al-muted al-small">
        Select a heading to show it on the page. Heading structure supports WCAG 1.3.1 and 2.4.6;
        these notes are for review rather than automatic failures.
      </p>
    </div>
  );
}
