import { classifyUrl, type TabContext } from '@core/tabs/tab-context';

/**
 * Works out what A11Y Lens is allowed to do on a tab.
 *
 * Temporary access comes from `activeTab`: when the user clicks the toolbar icon (or presses
 * the shortcut) Chrome grants access to that tab until it navigates to another site. We
 * remember which origin was granted in `chrome.storage.session`, which survives service
 * worker restarts but is cleared when the browser closes.
 */

const TEMP_KEY = 'temporaryAccess';
type TemporaryAccess = Record<string, string>; // tabId -> origin

/**
 * Marker for a tab where the user clicked the toolbar icon but Chrome still withheld the URL.
 * That only happens on pages extensions may never access (Chrome settings, the Web Store),
 * so the panel can explain the restriction instead of asking the user to click again.
 */
const RESTRICTED_MARKER = '__restricted__';
const RESTRICTED_REASON =
  'Chrome does not allow extensions to inspect this page (for example Chrome settings, the new tab page or the Chrome Web Store).';

async function readTemporary(): Promise<TemporaryAccess> {
  const stored = await chrome.storage.session.get(TEMP_KEY);
  const value: unknown = stored[TEMP_KEY];
  return typeof value === 'object' && value !== null ? (value as TemporaryAccess) : {};
}

async function writeTemporary(map: TemporaryAccess) {
  await chrome.storage.session.set({ [TEMP_KEY]: map });
}

export async function rememberTemporaryAccess(tabId: number, url: string | undefined) {
  const map = await readTemporary();
  if (!url) {
    map[String(tabId)] = RESTRICTED_MARKER;
  } else {
    const cls = classifyUrl(url);
    if (cls.kind === 'restricted') return;
    map[String(tabId)] = cls.origin;
  }
  await writeTemporary(map);
}

/** A navigation may leave a restricted page, so the marker must not outlive it. */
export async function clearRestrictedMarker(tabId: number) {
  const map = await readTemporary();
  if (map[String(tabId)] === RESTRICTED_MARKER) await forgetTab(tabId);
}

export async function forgetTab(tabId: number) {
  const map = await readTemporary();
  const key = String(tabId);
  if (key in map) {
    const rest = Object.fromEntries(Object.entries(map).filter(([k]) => k !== key));
    await writeTemporary(rest);
  }
}

export async function buildContext(tab: chrome.tabs.Tab): Promise<TabContext> {
  const base = {
    tabId: tab.id ?? -1,
    windowId: tab.windowId,
    ...(tab.title ? { title: tab.title } : {}),
  };

  // Without any access, Chrome hides the tab URL from the extension.
  if (!tab.url) {
    const temp = await readTemporary();
    if (temp[String(base.tabId)] === RESTRICTED_MARKER) {
      return { ...base, access: 'restricted', restrictedReason: RESTRICTED_REASON };
    }
    await forgetTab(base.tabId);
    return { ...base, access: 'unknown' };
  }

  const cls = classifyUrl(tab.url);
  if (cls.kind === 'restricted') {
    return { ...base, url: tab.url, access: 'restricted', restrictedReason: cls.reason };
  }

  const withUrl = { ...base, url: tab.url, origin: cls.origin };

  if (await chrome.permissions.contains({ origins: [cls.pattern] })) {
    return { ...withUrl, access: 'granted' };
  }

  const temp = await readTemporary();
  if (temp[String(base.tabId)] === cls.origin) {
    return { ...withUrl, access: 'temporary' };
  }

  return { ...withUrl, access: 'none' };
}

export function canInspect(ctx: TabContext) {
  return ctx.access === 'granted' || ctx.access === 'temporary';
}
