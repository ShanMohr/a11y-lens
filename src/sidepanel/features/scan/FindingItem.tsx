import { IMPACT_LABELS, type Finding } from '@core/findings/model';
import type { Targets } from '@core/messaging/protocol';
import { useId, useState } from 'react';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Controls';
import { Icon } from '../../components/Icon';
import { criteriaLabels, parseFixSummary, plural } from './format';

interface FindingItemProps {
  finding: Finding;
  /** Heading level for the item's title, so it nests correctly under its section. */
  headingLevel: 3 | 4;
  /** Key of the currently highlighted item, if any. */
  activeHighlight: string | null;
  onHighlight: (key: string, targets: Targets, focus?: number) => void;
}

/** Only top-document targets can be highlighted; iframe content needs frame support. */
const topDocumentTargets = (finding: Finding): Targets =>
  finding.nodes.flatMap((n) => (n.target.length === 1 && n.target[0] ? [n.target[0]] : []));

export function FindingItem({
  finding,
  headingLevel,
  activeHighlight,
  onHighlight,
}: FindingItemProps) {
  const Heading = headingLevel === 3 ? 'h3' : 'h4';
  const SubHeading = headingLevel === 3 ? 'h4' : 'h5';
  const [open, setOpen] = useState(false);
  const id = useId();
  const targets = topDocumentTargets(finding);
  const allKey = `${finding.id}:all`;

  return (
    <li className={`al-finding al-finding--${finding.impact}`}>
      <Heading className="al-finding__heading">
        <button
          type="button"
          className="al-finding__toggle"
          aria-expanded={open}
          aria-controls={`${id}-details`}
          onClick={() => {
            setOpen((o) => !o);
          }}
        >
          <Icon name="chevron" className="al-finding__chevron" />
          <span className="al-finding__title">{finding.title}</span>
          <span className="al-finding__meta">
            <Badge tone={finding.kind === 'violation' ? finding.impact : 'neutral'}>
              {finding.kind === 'violation' ? IMPACT_LABELS[finding.impact] : 'Review'}
            </Badge>
            {criteriaLabels(finding).map((label) => (
              <span key={label} className="al-chip">
                {label}
              </span>
            ))}
            <span className="al-finding__count">{plural(finding.nodeCount, 'element')}</span>
          </span>
        </button>
      </Heading>

      <div id={`${id}-details`} className="al-finding__details" hidden={!open}>
        {open ? (
          <>
            <p>{finding.description}.</p>

            <ul className="al-links al-links--compact">
              {finding.criteria.map((c) => (
                <li key={c.id}>
                  <a href={c.understandingUrl} target="_blank" rel="noreferrer">
                    Understanding {c.id} {c.title}
                  </a>
                </li>
              ))}
              <li>
                <a href={finding.helpUrl} target="_blank" rel="noreferrer">
                  Rule details ({finding.ruleId})
                </a>
              </li>
            </ul>

            <div className="al-finding__elements-head">
              <SubHeading className="eyebrow">Affected elements</SubHeading>
              {targets.length > 1 ? (
                <Button
                  variant="ghost"
                  icon="target"
                  aria-pressed={activeHighlight === allKey}
                  onClick={() => {
                    onHighlight(allKey, targets, 0);
                  }}
                >
                  Highlight all {targets.length}
                </Button>
              ) : null}
            </div>

            <ol className="al-elements">
              {finding.nodes.map((node, index) => {
                const key = `${finding.id}:${index}`;
                const chain = node.target.length === 1 ? node.target[0] : undefined;
                return (
                  <li key={key} className="al-element">
                    <code className="al-element__html">{node.html}</code>
                    {parseFixSummary(node.summary).map((group) => (
                      <div key={group.heading || 'fix'} className="al-element__fix">
                        {group.heading ? (
                          <p className="al-element__fix-head">{group.heading}</p>
                        ) : null}
                        <ul>
                          {group.items.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                    {chain ? (
                      <Button
                        variant="secondary"
                        icon="target"
                        aria-pressed={activeHighlight === key}
                        aria-label={`Show element ${index + 1} on the page`}
                        onClick={() => {
                          onHighlight(key, [chain], 0);
                        }}
                      >
                        Show on page
                      </Button>
                    ) : (
                      <p className="al-muted al-small">
                        Inside a frame: highlighting isn’t supported yet.
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
            {finding.nodeCount > finding.nodes.length ? (
              <p className="al-muted al-small">
                Showing the first {finding.nodes.length} of {finding.nodeCount} elements.
              </p>
            ) : null}
          </>
        ) : null}
      </div>
    </li>
  );
}
