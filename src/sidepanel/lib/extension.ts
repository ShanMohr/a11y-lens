import {
  isContentEvent,
  isHighlightResult,
  isPageInfo,
  isResult,
  isScanResult,
  isTabContext,
  isWorkerEvent,
} from '@core/messaging/guards';
import {
  envelope,
  fail,
  type ContentEvents,
  type HighlightRequest,
  type HighlightResult,
  type PageInfo,
  type Result,
  type ScanResult,
  type WorkerEvents,
  type WorkerRequests,
  type WorkerRequestType,
} from '@core/messaging/protocol';
import type { TabContext } from '@core/tabs/tab-context';

/**
 * The side panel's only gateway to Chrome APIs. Components talk to this module, never to
 * `chrome.*` directly, which keeps them easy to test and keeps all validation in one place.
 */

const responseGuards: {
  [K in WorkerRequestType]: (v: unknown) => v is WorkerRequests[K]['response'];
} = {
  'context/get': isTabContext,
  'context/refresh': isTabContext,
  'page/connect': isPageInfo,
  'page/scan': isScanResult,
  'page/highlight': isHighlightResult,
  'page/clear-highlights': isHighlightResult,
};

export async function requestWorker<K extends WorkerRequestType>(
  type: K,
  payload: WorkerRequests[K]['request'],
): Promise<Result<WorkerRequests[K]['response']>> {
  try {
    const response: unknown = await chrome.runtime.sendMessage(envelope(type, payload));
    if (isResult(response, responseGuards[type])) return response;
    return fail('invalid-message', 'Unexpected response from the extension.');
  } catch (error) {
    return fail('internal', error instanceof Error ? error.message : 'Extension unavailable.');
  }
}

export function onWorkerEvent<K extends keyof WorkerEvents>(
  type: K,
  listener: (payload: WorkerEvents[K]) => void,
): () => void {
  const handler = (message: unknown, sender: chrome.runtime.MessageSender) => {
    if (sender.id !== chrome.runtime.id) return;
    // `as string` keeps this check meaningful as more event types are added.
    if (isWorkerEvent(message) && (message.type as string) === type) {
      listener(message.payload);
    }
  };
  chrome.runtime.onMessage.addListener(handler);
  return () => {
    chrome.runtime.onMessage.removeListener(handler);
  };
}

export async function currentWindowId(): Promise<number> {
  const win = await chrome.windows.getCurrent();
  if (win.id === undefined) throw new Error('No browser window.');
  return win.id;
}

export const getContext = async (): Promise<Result<TabContext>> =>
  requestWorker('context/get', { windowId: await currentWindowId() });

export const connectPage = (tabId: number): Promise<Result<PageInfo>> =>
  requestWorker('page/connect', { tabId });

export const scanPage = (tabId: number): Promise<Result<ScanResult>> =>
  requestWorker('page/scan', { tabId });

export const highlightOnPage = (
  tabId: number,
  request: HighlightRequest,
): Promise<Result<HighlightResult>> => requestWorker('page/highlight', { tabId, ...request });

export const clearPageHighlights = (tabId: number): Promise<Result<HighlightResult>> =>
  requestWorker('page/clear-highlights', { tabId });

/** Events sent by the content script in a specific tab. */
export function onContentEvent<K extends keyof ContentEvents>(
  type: K,
  tabId: number,
  listener: (payload: ContentEvents[K]) => void,
): () => void {
  const handler = (message: unknown, sender: chrome.runtime.MessageSender) => {
    if (sender.id !== chrome.runtime.id || sender.tab?.id !== tabId) return;
    if (isContentEvent(message) && (message.type as string) === type) listener(message.payload);
  };
  chrome.runtime.onMessage.addListener(handler);
  return () => {
    chrome.runtime.onMessage.removeListener(handler);
  };
}

/* ------------------------------------------------------------------ permissions */

export const ALL_SITES = '<all_urls>';

/** Must be called from a click handler: Chrome requires a user gesture. */
export function requestSite(pattern: string): Promise<boolean> {
  return chrome.permissions.request({ origins: [pattern] });
}

export function removeSite(pattern: string): Promise<boolean> {
  return chrome.permissions.remove({ origins: [pattern] });
}

export async function grantedSites(): Promise<string[]> {
  const { origins = [] } = await chrome.permissions.getAll();
  return origins;
}

export function onPermissionsChanged(listener: () => void): () => void {
  chrome.permissions.onAdded.addListener(listener);
  chrome.permissions.onRemoved.addListener(listener);
  return () => {
    chrome.permissions.onAdded.removeListener(listener);
    chrome.permissions.onRemoved.removeListener(listener);
  };
}

/* ------------------------------------------------------------------ settings */

export type ThemePreference = 'system' | 'light' | 'dark';
const THEME_KEY = 'theme';

export async function loadTheme(): Promise<ThemePreference> {
  const stored = await chrome.storage.local.get(THEME_KEY);
  const value: unknown = stored[THEME_KEY];
  return value === 'light' || value === 'dark' ? value : 'system';
}

export function saveTheme(theme: ThemePreference): Promise<void> {
  return chrome.storage.local.set({ [THEME_KEY]: theme });
}
