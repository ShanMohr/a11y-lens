import type { TabAccess, TabContext } from '../tabs/tab-context';
import {
  CHANNEL,
  PROTOCOL_VERSION,
  type ContentRequestEnvelope,
  type PageInfo,
  type Result,
  type WorkerEventEnvelope,
  type WorkerRequestEnvelope,
} from './protocol';

/**
 * Runtime validation for every message crossing a context boundary.
 * TypeScript types disappear at runtime, so anything received from `chrome.runtime` or
 * `chrome.tabs` messaging is treated as `unknown` until one of these guards accepts it.
 */

type Rec = Record<string, unknown>;

const isRecord = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const isOptString = (v: unknown) => v === undefined || typeof v === 'string';
const isEmptyRecord = (v: unknown) => isRecord(v) && Object.keys(v).length === 0;

const ACCESS: readonly TabAccess[] = ['granted', 'temporary', 'none', 'unknown', 'restricted'];

function isEnvelopeShape(v: unknown): v is Rec & { type: string; payload: unknown } {
  return (
    isRecord(v) &&
    v.channel === CHANNEL &&
    v.v === PROTOCOL_VERSION &&
    typeof v.type === 'string' &&
    'payload' in v
  );
}

export function isTabContext(v: unknown): v is TabContext {
  return (
    isRecord(v) &&
    isInt(v.tabId) &&
    isInt(v.windowId) &&
    typeof v.access === 'string' &&
    (ACCESS as readonly string[]).includes(v.access) &&
    isOptString(v.url) &&
    isOptString(v.origin) &&
    isOptString(v.title) &&
    isOptString(v.restrictedReason)
  );
}

export function isPageInfo(v: unknown): v is PageInfo {
  return (
    isRecord(v) &&
    typeof v.url === 'string' &&
    typeof v.title === 'string' &&
    (v.readyState === 'loading' || v.readyState === 'interactive' || v.readyState === 'complete') &&
    typeof v.contentVersion === 'string'
  );
}

export function isWorkerRequest(v: unknown): v is WorkerRequestEnvelope {
  if (!isEnvelopeShape(v) || !isRecord(v.payload)) return false;
  const p = v.payload;
  switch (v.type) {
    case 'context/get':
      return isInt(p.windowId) && Object.keys(p).length === 1;
    case 'context/refresh':
    case 'page/connect':
      return isInt(p.tabId) && Object.keys(p).length === 1;
    default:
      return false;
  }
}

export function isContentRequest(v: unknown): v is ContentRequestEnvelope {
  if (!isEnvelopeShape(v)) return false;
  switch (v.type) {
    case 'content/ping':
      return isEmptyRecord(v.payload);
    default:
      return false;
  }
}

export function isWorkerEvent(v: unknown): v is WorkerEventEnvelope {
  if (!isEnvelopeShape(v)) return false;
  switch (v.type) {
    case 'context/changed':
      return isTabContext(v.payload);
    default:
      return false;
  }
}

/** Validates a `Result<T>` response with a payload guard. */
export function isResult<T>(v: unknown, guard: (d: unknown) => d is T): v is Result<T> {
  if (!isRecord(v)) return false;
  if (v.ok === true) return guard(v.data);
  return (
    v.ok === false &&
    isRecord(v.error) &&
    typeof v.error.code === 'string' &&
    typeof v.error.message === 'string'
  );
}

/**
 * Only messages sent by this extension's own pages, worker or content scripts are trusted.
 * The manifest declares no `externally_connectable`, so web pages and other extensions
 * cannot message us; this check is defence in depth.
 */
export function isTrustedSender(sender: chrome.runtime.MessageSender, extensionId: string) {
  return sender.id === extensionId;
}
