import { classifyUrl, siteLabel, type TabContext } from '@core/tabs/tab-context';
import { useState, type ReactNode } from 'react';
import { Button } from '../../components/Button';
import { Badge, Callout } from '../../components/Controls';
import { usePageConnection } from '../../hooks/useTabContext';
import { requestSite } from '../../lib/extension';

interface PageViewProps {
  context: TabContext;
  onAccessChanged: () => void;
  /** Rendered once A11Y Lens can inspect the page. */
  children: ReactNode;
}

/**
 * Gate for every page tool: explains each access state and how to grant access, and shows
 * the inspected site once access is available.
 */
export function PageView({ context, onAccessChanged, children }: PageViewProps) {
  const site = siteLabel(context.origin);
  const pattern = context.url ? classifyUrl(context.url) : null;
  const sitePattern = pattern && pattern.kind !== 'restricted' ? pattern.pattern : null;
  const [asking, setAsking] = useState(false);

  const allowSite = async () => {
    if (!sitePattern) return;
    setAsking(true);
    try {
      if (await requestSite(sitePattern)) onAccessChanged();
    } finally {
      setAsking(false);
    }
  };

  switch (context.access) {
    case 'restricted':
      return (
        <Callout icon="lock" title="This page can’t be inspected">
          <p>{context.restrictedReason}</p>
          <p>Open a website in this tab to use A11Y Lens.</p>
        </Callout>
      );

    case 'unknown':
      return (
        <Callout icon="cursor" tone="accent" title="Inspect this tab">
          <p>
            For your privacy, Chrome only shares a tab with A11Y Lens when you ask. Click the A11Y
            Lens icon in the toolbar, or press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>A</kbd>.
          </p>
          <p>To skip this step, allow sites individually or turn on all sites in Settings.</p>
        </Callout>
      );

    case 'none':
      return (
        <Callout
          icon="globe"
          tone="accent"
          title={`Allow A11Y Lens on ${site}?`}
          actions={
            <Button variant="primary" busy={asking} onClick={() => void allowSite()}>
              Allow on {site}
            </Button>
          }
        >
          <p>
            A11Y Lens reads this page only when you use it. Everything is processed in your browser
            and nothing is sent anywhere.
          </p>
          <p>
            For one-time access instead, click the A11Y Lens toolbar icon or press <kbd>Alt</kbd>+
            <kbd>Shift</kbd>+<kbd>A</kbd>.
          </p>
        </Callout>
      );

    case 'temporary':
    case 'granted':
      return (
        <div className="al-stack al-stack--lg">
          <SiteCard
            context={context}
            site={site}
            canRemember={context.access === 'temporary' && sitePattern !== null}
            asking={asking}
            onRemember={() => void allowSite()}
          />
          {children}
        </div>
      );
  }
}

interface SiteCardProps {
  context: TabContext;
  site: string;
  canRemember: boolean;
  asking: boolean;
  onRemember: () => void;
}

function SiteCard({ context, site, canRemember, asking, onRemember }: SiteCardProps) {
  const { state, retry } = usePageConnection(context);

  return (
    <section className="al-site" aria-labelledby="site-heading">
      <div className="al-site__row">
        <p className="eyebrow" id="site-heading">
          Inspecting
        </p>
        {context.access === 'granted' ? (
          <Badge tone="accent">Always allowed</Badge>
        ) : (
          <Badge>This visit only</Badge>
        )}
      </div>
      <p className="al-site__name">{site}</p>
      {context.title ? <p className="al-site__title">{context.title}</p> : null}
      <div className="al-site__status" role="status">
        {state.status === 'connecting' ? <span>Connecting to the page…</span> : null}
        {state.status === 'connected' ? (
          <span className="al-site__ok">
            <span className="al-dot" aria-hidden="true" /> Connected
          </span>
        ) : null}
        {state.status === 'error' ? (
          <span className="al-site__err">{state.error.message}</span>
        ) : null}
      </div>
      <div className="al-site__actions">
        {state.status === 'error' ? (
          <Button icon="refresh" onClick={retry}>
            Try again
          </Button>
        ) : null}
        {canRemember ? (
          <Button busy={asking} onClick={onRemember}>
            Always allow on {site}
          </Button>
        ) : null}
      </div>
      {canRemember ? (
        <p className="al-muted al-small">Access for this visit ends when you leave {site}.</p>
      ) : null}
    </section>
  );
}
