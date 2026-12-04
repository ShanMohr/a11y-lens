import { isContentRequest, isTrustedSender } from '@core/messaging/guards';
import {
  fail,
  ok,
  type ContentRequests,
  type ContentRequestType,
  type PageInfo,
  type Result,
} from '@core/messaging/protocol';

/**
 * Content script injected on demand into the inspected page (isolated world).
 *
 * It only listens to `chrome.runtime` messages from this extension. It never listens to
 * `window.postMessage`, so the inspected page cannot drive it.
 */

declare global {
  interface Window {
    __a11yLensContent?: string;
  }
}

const CONTENT_VERSION = '1';

function pageInfo(): PageInfo {
  return {
    url: location.href,
    title: document.title,
    readyState: document.readyState,
    contentVersion: CONTENT_VERSION,
  };
}

type Handlers = {
  [K in ContentRequestType]: (
    payload: ContentRequests[K]['request'],
  ) => Result<ContentRequests[K]['response']>;
};

const handlers: Handlers = {
  'content/ping': () => ok(pageInfo()),
};

function handle(message: unknown): Result<unknown> {
  if (!isContentRequest(message)) return fail('invalid-message', 'Unrecognised message.');
  return handlers[message.type](message.payload);
}

// Guard against double injection (e.g. the panel reconnecting after a service worker restart).
if (window.__a11yLensContent !== CONTENT_VERSION) {
  window.__a11yLensContent = CONTENT_VERSION;
  chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
    if (!isTrustedSender(sender, chrome.runtime.id)) return false;
    sendResponse(handle(message));
    return false;
  });
}
