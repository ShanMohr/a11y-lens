import type { ErrorInfo, PageInfo, Result } from '@core/messaging/protocol';
import type { TabContext } from '@core/tabs/tab-context';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  connectPage,
  currentWindowId,
  getContext,
  onPermissionsChanged,
  onWorkerEvent,
  requestWorker,
} from '../lib/extension';

type ContextState =
  | { status: 'loading' }
  | { status: 'ready'; context: TabContext }
  | { status: 'error'; error: ErrorInfo };

const toState = (result: Result<TabContext>): ContextState =>
  result.ok ? { status: 'ready', context: result.data } : { status: 'error', error: result.error };

/** Tracks the active tab of the panel's window and its access level. */
export function useTabContext() {
  const [state, setState] = useState<ContextState>({ status: 'loading' });
  const [windowId, setWindowId] = useState<number | null>(null);
  const shownTabId = useRef<number | null>(null);

  useEffect(() => {
    shownTabId.current = state.status === 'ready' ? state.context.tabId : null;
  }, [state]);

  const load = useCallback(async () => {
    setState(toState(await getContext()));
  }, []);

  useEffect(() => {
    let active = true;
    void currentWindowId().then((id) => {
      if (active) setWindowId(id);
    });
    void getContext().then((result) => {
      if (active) setState(toState(result));
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const offEvent = onWorkerEvent('context/changed', (context) => {
      // Each window has its own side panel; ignore events for other windows.
      if (windowId === null || context.windowId !== windowId) return;
      if (context.tabId === shownTabId.current) {
        setState({ status: 'ready', context });
      } else {
        // Another tab changed: it may have just become active, so re-query the active tab.
        void load();
      }
    });
    const offPermissions = onPermissionsChanged(() => void load());
    return () => {
      offEvent();
      offPermissions();
    };
  }, [windowId, load]);

  const refresh = useCallback(async () => {
    if (state.status !== 'ready') {
      await load();
      return;
    }
    const result = await requestWorker('context/refresh', { tabId: state.context.tabId });
    if (result.ok) setState({ status: 'ready', context: result.data });
    else await load();
  }, [state, load]);

  return { state, refresh };
}

export type ConnectionState =
  | { status: 'idle' }
  | { status: 'connecting' }
  | { status: 'connected'; page: PageInfo }
  | { status: 'error'; error: ErrorInfo };

/**
 * Injects the content script and confirms two-way messaging with the page.
 * Reconnects whenever the tab, its URL or its access level changes, or on `retry()`.
 */
export function usePageConnection(context: TabContext | null) {
  const inspectable = context?.access === 'granted' || context?.access === 'temporary';
  const tabId = context?.tabId;
  const [attempt, setAttempt] = useState(0);
  const key =
    inspectable && tabId !== undefined ? `${tabId}|${context.url ?? ''}|${attempt}` : null;
  const [settled, setSettled] = useState<{ key: string; result: Result<PageInfo> } | null>(null);

  useEffect(() => {
    if (key === null || tabId === undefined) return;
    let active = true;
    void connectPage(tabId).then((result) => {
      if (active) setSettled({ key, result });
    });
    return () => {
      active = false;
    };
  }, [key, tabId]);

  let state: ConnectionState;
  if (key === null) state = { status: 'idle' };
  else if (settled?.key !== key) state = { status: 'connecting' };
  else if (settled.result.ok) state = { status: 'connected', page: settled.result.data };
  else state = { status: 'error', error: settled.result.error };

  const retry = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  return { state, retry };
}
