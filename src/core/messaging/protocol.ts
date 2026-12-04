import type { HeadingOutline } from '../findings/headings';
import type { ScanReport } from '../findings/model';
import type { TabContext } from '../tabs/tab-context';

/**
 * A single, typed message protocol shared by every extension context.
 *
 * Every message travels inside an envelope tagged with `channel` and `v` so receivers can
 * cheaply reject anything that is not ours. Each request type maps to exactly one response
 * type, which keeps `send()` calls fully typed end to end.
 */
export const CHANNEL = 'a11y-lens' as const;
export const PROTOCOL_VERSION = 1 as const;

export interface ErrorInfo {
  code: ErrorCode;
  message: string;
}

export type ErrorCode =
  | 'invalid-message'
  | 'no-access'
  | 'restricted'
  | 'tab-gone'
  | 'injection-failed'
  | 'no-response'
  | 'scan-failed'
  | 'busy'
  | 'internal';

export type Result<T> = { ok: true; data: T } | { ok: false; error: ErrorInfo };

export interface PageInfo {
  url: string;
  title: string;
  readyState: DocumentReadyState;
  contentVersion: string;
}

export interface ScanResult {
  report: ScanReport;
  outline: HeadingOutline;
}

/**
 * Element locations, one per element. Each is a selector chain: one selector per document or
 * shadow root crossed (see content/dom/selector.ts).
 */
export type Targets = string[][];

export interface HighlightRequest {
  targets: Targets;
  /** Index in `targets` to scroll to and emphasise. */
  focus?: number;
}

export interface HighlightResult {
  /** How many targets were found on the page. */
  found: number;
}

/** Limits applied to highlight requests, enforced by the guards. */
export const MAX_HIGHLIGHT_TARGETS = 500;
export const MAX_SELECTOR_LENGTH = 2000;

/** Requests handled by the service worker. */
export interface WorkerRequests {
  'context/get': { request: { windowId: number }; response: TabContext };
  'context/refresh': { request: { tabId: number }; response: TabContext };
  'page/connect': { request: { tabId: number }; response: PageInfo };
  'page/scan': { request: { tabId: number }; response: ScanResult };
  'page/highlight': { request: { tabId: number } & HighlightRequest; response: HighlightResult };
  'page/clear-highlights': { request: { tabId: number }; response: HighlightResult };
}

/** Requests handled by the content script running in the inspected page. */
export interface ContentRequests {
  'content/ping': { request: Record<string, never>; response: PageInfo };
  'scan/run': { request: Record<string, never>; response: ScanResult };
  'highlight/show': { request: HighlightRequest; response: HighlightResult };
  'highlight/clear': { request: Record<string, never>; response: HighlightResult };
}

/** Events broadcast by the service worker to open side panels. */
export interface WorkerEvents {
  'context/changed': TabContext;
}

/** Events sent by the content script to open side panels. */
export interface ContentEvents {
  /** The page's DOM changed noticeably since the last scan. */
  'page/changed': { url: string };
}

export type WorkerRequestType = keyof WorkerRequests;
export type ContentRequestType = keyof ContentRequests;
export type WorkerEventType = keyof WorkerEvents;
export type ContentEventType = keyof ContentEvents;

export interface Envelope<T extends string, P> {
  channel: typeof CHANNEL;
  v: typeof PROTOCOL_VERSION;
  type: T;
  payload: P;
}

export type WorkerRequestEnvelope = {
  [K in WorkerRequestType]: Envelope<K, WorkerRequests[K]['request']>;
}[WorkerRequestType];

export type ContentRequestEnvelope = {
  [K in ContentRequestType]: Envelope<K, ContentRequests[K]['request']>;
}[ContentRequestType];

export type ContentEventEnvelope = {
  [K in ContentEventType]: Envelope<K, ContentEvents[K]>;
}[ContentEventType];

export type WorkerEventEnvelope = {
  [K in WorkerEventType]: Envelope<K, WorkerEvents[K]>;
}[WorkerEventType];

export function envelope<T extends string, P>(type: T, payload: P): Envelope<T, P> {
  return { channel: CHANNEL, v: PROTOCOL_VERSION, type, payload };
}

export function ok<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function fail(code: ErrorCode, message: string): Result<never> {
  return { ok: false, error: { code, message } };
}
