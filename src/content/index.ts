import { isContentRequest, isTrustedSender } from '@core/messaging/guards';
import {
  envelope,
  fail,
  ok,
  type ContentRequestEnvelope,
  type PageInfo,
  type Result,
} from '@core/messaging/protocol';
import { clearHighlights, showHighlights } from './overlay/highlighter';
import { runScan, ScanError } from './scanner';
import { watchForChanges } from './watch';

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

const CONTENT_VERSION = '2';

function pageInfo(): PageInfo {
  return {
    url: location.href,
    title: document.title,
    readyState: document.readyState,
    contentVersion: CONTENT_VERSION,
  };
}

async function scan() {
  try {
    clearHighlights();
    const result = await runScan();
    watchForChanges((url) => {
      void chrome.runtime.sendMessage(envelope('page/changed', { url })).catch(() => {
        // The panel may be closed; there is nobody to notify.
      });
    });
    return ok(result);
  } catch (error) {
    const message = error instanceof ScanError ? error.message : 'The scan failed unexpectedly.';
    return fail('scan-failed', message);
  }
}

async function handle(message: ContentRequestEnvelope): Promise<Result<unknown>> {
  switch (message.type) {
    case 'content/ping':
      return ok(pageInfo());
    case 'scan/run':
      return scan();
    case 'highlight/show':
      return ok(showHighlights(message.payload));
    case 'highlight/clear':
      return ok(clearHighlights());
  }
}

// Guard against double injection (e.g. the panel reconnecting after a service worker restart).
if (window.__a11yLensContent !== CONTENT_VERSION) {
  window.__a11yLensContent = CONTENT_VERSION;
  chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
    if (!isTrustedSender(sender, chrome.runtime.id)) return false;
    if (!isContentRequest(message)) {
      sendResponse(fail('invalid-message', 'Unrecognised message.'));
      return false;
    }
    void handle(message).then(sendResponse);
    return true; // respond asynchronously
  });
}
