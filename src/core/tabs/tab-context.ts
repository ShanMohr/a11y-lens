/**
 * What A11Y Lens knows about the tab the side panel is attached to.
 *
 * - `granted`    the user permanently allowed this site (optional host permission)
 * - `temporary`  the user clicked the toolbar icon on this tab (activeTab); lasts until the
 *                tab navigates to another site
 * - `none`       the URL is known but A11Y Lens has no access yet
 * - `unknown`    Chrome hides the URL because A11Y Lens has no access to this tab
 * - `restricted` Chrome never lets extensions run on this page
 */
export type TabAccess = 'granted' | 'temporary' | 'none' | 'unknown' | 'restricted';

export interface TabContext {
  tabId: number;
  windowId: number;
  access: TabAccess;
  url?: string;
  origin?: string;
  title?: string;
  restrictedReason?: string;
}

export type UrlClass =
  | { kind: 'web'; origin: string; pattern: string }
  | { kind: 'file'; origin: string; pattern: string }
  | { kind: 'restricted'; reason: string };

const RESTRICTED_SCHEMES: Record<string, string> = {
  'chrome:': 'Chrome settings and internal pages',
  'chrome-extension:': 'Pages that belong to other extensions',
  'chrome-untrusted:': 'Chrome internal pages',
  'chrome-search:': 'The Chrome new tab page',
  'devtools:': 'Chrome DevTools',
  'edge:': 'Browser internal pages',
  'about:': 'Browser internal pages',
  'view-source:': 'View-source pages',
  'data:': 'Data URLs',
  'blob:': 'Blob URLs',
  'javascript:': 'JavaScript URLs',
};

const STORE_HOSTS: { host: string; pathPrefix?: string }[] = [
  { host: 'chromewebstore.google.com' },
  { host: 'chrome.google.com', pathPrefix: '/webstore' },
];

const RESTRICTION_SUFFIX = 'Chrome does not allow extensions to inspect these pages.';

/** Classifies a tab URL and derives the host-permission pattern for its site. */
export function classifyUrl(raw: string): UrlClass {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { kind: 'restricted', reason: `This address could not be read. ${RESTRICTION_SUFFIX}` };
  }

  const schemeReason = RESTRICTED_SCHEMES[url.protocol];
  if (schemeReason) {
    return { kind: 'restricted', reason: `${schemeReason}. ${RESTRICTION_SUFFIX}` };
  }

  if (
    STORE_HOSTS.some(
      (s) => url.hostname === s.host && (!s.pathPrefix || url.pathname.startsWith(s.pathPrefix)),
    )
  ) {
    return { kind: 'restricted', reason: `The Chrome Web Store. ${RESTRICTION_SUFFIX}` };
  }

  if (url.protocol === 'file:') {
    return { kind: 'file', origin: 'file://', pattern: 'file:///*' };
  }

  if (url.protocol === 'http:' || url.protocol === 'https:') {
    return { kind: 'web', origin: url.origin, pattern: `${url.origin}/*` };
  }

  return { kind: 'restricted', reason: `Unsupported page type (${url.protocol}).` };
}

/** Human-friendly site label, e.g. "example.com" or "localhost:5173". */
export function siteLabel(origin: string | undefined): string {
  if (!origin) return 'this page';
  if (origin === 'file://') return 'local files';
  try {
    return new URL(origin).host.replace(/^www\./, '');
  } catch {
    return origin;
  }
}
