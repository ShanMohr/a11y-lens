// IIFE build: one self-contained file, no web-accessible resources exposed to pages.
import contentScript from '@content/index?script&iife';
import {
  isContentRequest,
  isPageInfo,
  isResult,
  isTrustedSender,
  isWorkerRequest,
} from '@core/messaging/guards';
import {
  envelope,
  fail,
  ok,
  type ContentRequestEnvelope,
  type PageInfo,
  type Result,
  type WorkerRequestEnvelope,
} from '@core/messaging/protocol';
import type { TabContext } from '@core/tabs/tab-context';
import {
  buildContext,
  canInspect,
  clearRestrictedMarker,
  forgetTab,
  rememberTemporaryAccess,
} from './access';

/* ------------------------------------------------------------------ opening the panel */

// We open the panel ourselves (rather than `openPanelOnActionClick`) so the click is also
// recorded as a temporary `activeTab` grant for that tab.
void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false });

chrome.action.onClicked.addListener((tab) => {
  if (tab.id === undefined) return;
  // `sidePanel.open` must be called synchronously inside the user gesture.
  void chrome.sidePanel.open({ tabId: tab.id });
  void rememberTemporaryAccess(tab.id, tab.url).then(() => broadcastFor(tab.id));
});

/* ------------------------------------------------------------------ tab lifecycle */

async function broadcastFor(tabId: number | undefined) {
  if (tabId === undefined) return;
  try {
    const tab = await chrome.tabs.get(tabId);
    const context = await buildContext(tab);
    await chrome.runtime.sendMessage(envelope('context/changed', context));
  } catch {
    // No side panel is listening, or the tab closed. Both are normal.
  }
}

chrome.tabs.onActivated.addListener(({ tabId }) => void broadcastFor(tabId));
chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.status === 'loading') {
    void clearRestrictedMarker(tabId).then(() => broadcastFor(tabId));
  } else if (info.status === 'complete' || info.title) {
    void broadcastFor(tabId);
  }
});
chrome.tabs.onRemoved.addListener((tabId) => void forgetTab(tabId));
chrome.permissions.onAdded.addListener(() => void broadcastActive());
chrome.permissions.onRemoved.addListener(() => void broadcastActive());

async function broadcastActive() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  await broadcastFor(tab?.id);
}

/* ------------------------------------------------------------------ content script */

async function sendToContent<T>(
  tabId: number,
  message: ContentRequestEnvelope,
  guard: (v: unknown) => v is T,
): Promise<Result<T>> {
  try {
    const response: unknown = await chrome.tabs.sendMessage(tabId, message, { frameId: 0 });
    if (isResult(response, guard)) return response;
    return fail('invalid-message', 'The page sent an unexpected response.');
  } catch {
    return fail('no-response', 'The page did not respond.');
  }
}

async function connect(tabId: number): Promise<Result<PageInfo>> {
  let context: TabContext;
  try {
    context = await buildContext(await chrome.tabs.get(tabId));
  } catch {
    return fail('tab-gone', 'This tab is no longer open.');
  }
  if (context.access === 'restricted') {
    return fail('restricted', context.restrictedReason ?? 'Chrome does not allow access here.');
  }
  if (!canInspect(context)) {
    return fail('no-access', 'A11Y Lens does not have access to this page yet.');
  }

  const ping = envelope('content/ping', {});
  const existing = await sendToContent(tabId, ping, isPageInfo);
  if (existing.ok) return existing;

  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: [contentScript] });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return fail('injection-failed', `A11Y Lens could not run on this page. ${message}`);
  }
  return sendToContent(tabId, ping, isPageInfo);
}

/* ------------------------------------------------------------------ requests */

async function handle(message: WorkerRequestEnvelope): Promise<Result<unknown>> {
  switch (message.type) {
    case 'context/get': {
      const [tab] = await chrome.tabs.query({ active: true, windowId: message.payload.windowId });
      if (tab?.id === undefined) return fail('tab-gone', 'No active tab in this window.');
      return ok(await buildContext(tab));
    }
    case 'context/refresh': {
      try {
        return ok(await buildContext(await chrome.tabs.get(message.payload.tabId)));
      } catch {
        return fail('tab-gone', 'This tab is no longer open.');
      }
    }
    case 'page/connect':
      return connect(message.payload.tabId);
  }
}

chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
  if (!isTrustedSender(sender, chrome.runtime.id)) return false;
  // Content requests are addressed to pages, not to the worker.
  if (isContentRequest(message)) return false;
  if (!isWorkerRequest(message)) {
    sendResponse(fail('invalid-message', 'Unrecognised message.'));
    return false;
  }
  handle(message)
    .then(sendResponse)
    .catch((error: unknown) => {
      sendResponse(fail('internal', error instanceof Error ? error.message : 'Unexpected error.'));
    });
  return true; // keep the channel open for the async response
});
