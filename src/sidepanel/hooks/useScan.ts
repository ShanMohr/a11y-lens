import type { ErrorInfo, ScanResult, Targets } from '@core/messaging/protocol';
import type { TabContext } from '@core/tabs/tab-context';
import { useCallback, useEffect, useRef, useState } from 'react';
import { clearPageHighlights, highlightOnPage, onContentEvent, scanPage } from '../lib/extension';

export type ScanState =
  | { status: 'idle' }
  | { status: 'scanning' }
  | { status: 'done'; result: ScanResult; stale: boolean }
  | { status: 'error'; error: ErrorInfo };

export interface ActiveHighlight {
  /** Identifies what is highlighted, e.g. a finding id or "heading:3". */
  key: string;
  found: number;
  requested: number;
}

/**
 * Scan state for the panel's current tab. Results are discarded when the tab or its URL
 * changes, and marked stale when the content script reports that the page changed.
 */
export function useScan(context: TabContext) {
  const { tabId, url } = context;
  const [state, setState] = useState<ScanState>({ status: 'idle' });
  const [highlight, setHighlight] = useState<ActiveHighlight | null>(null);

  // A different tab or page makes previous results meaningless. Resetting during render is
  // React's recommended way to adjust state when a prop changes.
  const key = `${tabId}|${url ?? ''}`;
  const [pageKey, setPageKey] = useState(key);
  if (pageKey !== key) {
    setPageKey(key);
    setState({ status: 'idle' });
    setHighlight(null);
  }

  // Lets an in-flight scan notice that the user has moved to another page.
  const latestKey = useRef(key);
  useEffect(() => {
    latestKey.current = key;
  }, [key]);

  useEffect(
    () =>
      onContentEvent('page/changed', tabId, () => {
        setState((s) => (s.status === 'done' ? { ...s, stale: true } : s));
      }),
    [tabId],
  );

  const scan = useCallback(async () => {
    setState({ status: 'scanning' });
    setHighlight(null);
    const startedOn = `${tabId}|${url ?? ''}`;
    const result = await scanPage(tabId);
    if (latestKey.current !== startedOn) return; // the user moved on mid-scan
    setState(
      result.ok
        ? { status: 'done', result: result.data, stale: false }
        : { status: 'error', error: result.error },
    );
  }, [tabId, url]);

  const show = useCallback(
    async (key: string, targets: Targets, focus?: number) => {
      const result = await highlightOnPage(
        tabId,
        focus === undefined ? { targets } : { targets, focus },
      );
      setHighlight(result.ok ? { key, found: result.data.found, requested: targets.length } : null);
      return result;
    },
    [tabId],
  );

  const clear = useCallback(async () => {
    setHighlight(null);
    await clearPageHighlights(tabId);
  }, [tabId]);

  return { state, scan, highlight, show, clear };
}
