import type { TabAccess, TabContext } from '../tabs/tab-context';
import {
  CHANNEL,
  MAX_HIGHLIGHT_TARGETS,
  MAX_SELECTOR_LENGTH,
  PROTOCOL_VERSION,
  type ContentEventEnvelope,
  type ContentRequestEnvelope,
  type HighlightResult,
  type PageInfo,
  type Result,
  type ScanResult,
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

const hasOnlyKeys = (v: Rec, required: string[], optional: string[] = []) =>
  required.every((k) => k in v) &&
  Object.keys(v).every((k) => required.includes(k) || optional.includes(k));

/** A selector chain: 1–20 non-empty strings of bounded length. */
const isSelectorChain = (v: unknown): v is string[] =>
  Array.isArray(v) &&
  v.length > 0 &&
  v.length <= 20 &&
  v.every((s) => typeof s === 'string' && s.length > 0 && s.length <= MAX_SELECTOR_LENGTH);

function isHighlightPayload(p: Rec, extra: string[]): boolean {
  if (!hasOnlyKeys(p, ['targets', ...extra], ['focus'])) return false;
  const { targets, focus } = p;
  return (
    Array.isArray(targets) &&
    targets.length <= MAX_HIGHLIGHT_TARGETS &&
    targets.every(isSelectorChain) &&
    (focus === undefined || (isInt(focus) && focus < targets.length))
  );
}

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
    case 'page/scan':
    case 'page/clear-highlights':
      return isInt(p.tabId) && Object.keys(p).length === 1;
    case 'page/highlight':
      return isInt(p.tabId) && isHighlightPayload(p, ['tabId']);
    default:
      return false;
  }
}

export function isContentRequest(v: unknown): v is ContentRequestEnvelope {
  if (!isEnvelopeShape(v)) return false;
  switch (v.type) {
    case 'content/ping':
    case 'scan/run':
    case 'highlight/clear':
      return isEmptyRecord(v.payload);
    case 'highlight/show':
      return isRecord(v.payload) && isHighlightPayload(v.payload, []);
    default:
      return false;
  }
}

export function isContentEvent(v: unknown): v is ContentEventEnvelope {
  if (!isEnvelopeShape(v) || !isRecord(v.payload)) return false;
  switch (v.type) {
    case 'page/changed':
      return typeof v.payload.url === 'string' && Object.keys(v.payload).length === 1;
    default:
      return false;
  }
}

export function isHighlightResult(v: unknown): v is HighlightResult {
  return isRecord(v) && isInt(v.found) && Object.keys(v).length === 1;
}

/**
 * Structural check of a scan result coming from the content script. The content script is our
 * own code, but it runs inside the inspected page's process, so its output is still validated
 * before the panel renders it.
 */
export function isScanResult(v: unknown): v is ScanResult {
  if (!isRecord(v) || !isRecord(v.report) || !isRecord(v.outline)) return false;
  const { report, outline } = v;
  return (
    report.schemaVersion === 1 &&
    typeof report.url === 'string' &&
    typeof report.scannedAt === 'string' &&
    typeof report.durationMs === 'number' &&
    isRecord(report.engine) &&
    isRecord(report.summary) &&
    Array.isArray(report.findings) &&
    report.findings.every(isFindingShape) &&
    Array.isArray(outline.headings) &&
    outline.headings.every(
      (h) =>
        isRecord(h) && isInt(h.level) && typeof h.text === 'string' && isSelectorChain(h.target),
    )
  );
}

function isFindingShape(f: unknown): boolean {
  return (
    isRecord(f) &&
    typeof f.id === 'string' &&
    (f.kind === 'violation' || f.kind === 'needs-review') &&
    typeof f.ruleId === 'string' &&
    typeof f.title === 'string' &&
    typeof f.helpUrl === 'string' &&
    /^https:\/\//.test(f.helpUrl) &&
    Array.isArray(f.criteria) &&
    Array.isArray(f.nodes) &&
    f.nodes.every(
      (n) =>
        isRecord(n) &&
        typeof n.html === 'string' &&
        typeof n.summary === 'string' &&
        Array.isArray(n.target) &&
        n.target.every(isSelectorChain),
    )
  );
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
