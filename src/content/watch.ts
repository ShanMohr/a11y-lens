import { isOverlayNode } from './overlay/highlighter';

/**
 * Notices when the page changes after a scan (single-page app navigation, content loaded on
 * demand, opened dialogs) so the panel can mark results as out of date.
 *
 * It only counts mutations and never reads page content. It reports once per scan, after a
 * short quiet period, so a busy page doesn't flood the panel with messages.
 */

const QUIET_MS = 800;
/** Ignore tiny changes such as a ticking clock. */
const MIN_CHANGES = 3;

let observer: MutationObserver | null = null;
let timer = 0;
let changes = 0;
let lastUrl = '';

export function watchForChanges(onChange: (url: string) => void) {
  stopWatching();
  lastUrl = location.href;
  observer = new MutationObserver((records) => {
    for (const record of records) {
      const relevant =
        record.type === 'childList'
          ? [...record.addedNodes, ...record.removedNodes].some((n) => !isOverlayNode(n))
          : !isOverlayNode(record.target);
      if (relevant) changes++;
    }
    if (location.href !== lastUrl) changes += MIN_CHANGES; // client-side navigation
    if (changes < MIN_CHANGES) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      const url = location.href;
      stopWatching();
      onChange(url);
    }, QUIET_MS);
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'hidden', 'aria-hidden', 'style', 'open'],
  });
}

export function stopWatching() {
  observer?.disconnect();
  observer = null;
  window.clearTimeout(timer);
  changes = 0;
}
