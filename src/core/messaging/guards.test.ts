import { describe, expect, it } from 'vitest';
import {
  isContentEvent,
  isContentRequest,
  isHighlightResult,
  isPageInfo,
  isResult,
  isScanResult,
  isTabContext,
  isTrustedSender,
  isWorkerEvent,
  isWorkerRequest,
} from './guards';
import { envelope } from './protocol';

const context = {
  tabId: 4,
  windowId: 1,
  access: 'granted',
  url: 'https://a.test/',
  origin: 'https://a.test',
};

describe('envelopes', () => {
  it('accepts well-formed worker requests', () => {
    expect(isWorkerRequest(envelope('context/get', { windowId: 1 }))).toBe(true);
    expect(isWorkerRequest(envelope('context/refresh', { tabId: 3 }))).toBe(true);
    expect(isWorkerRequest(envelope('page/connect', { tabId: 3 }))).toBe(true);
  });

  it.each([
    ['unknown type', envelope('page/delete-everything', { tabId: 3 })],
    ['wrong channel', { ...envelope('page/connect', { tabId: 3 }), channel: 'other' }],
    ['wrong version', { ...envelope('page/connect', { tabId: 3 }), v: 2 }],
    ['missing payload', { channel: 'a11y-lens', v: 1, type: 'page/connect' }],
    ['non-integer id', envelope('page/connect', { tabId: 1.5 })],
    ['negative id', envelope('page/connect', { tabId: -1 })],
    ['string id', envelope('page/connect', { tabId: '3' })],
    ['extra fields', envelope('page/connect', { tabId: 3, script: 'alert(1)' })],
    ['null', null],
    ['array', []],
    ['string', 'page/connect'],
  ])('rejects %s', (_label, message) => {
    expect(isWorkerRequest(message)).toBe(false);
  });

  it('validates content requests', () => {
    expect(isContentRequest(envelope('content/ping', {}))).toBe(true);
    expect(isContentRequest(envelope('content/ping', { extra: true }))).toBe(false);
    expect(isContentRequest(envelope('context/get', { windowId: 1 }))).toBe(false);
  });

  it('validates worker events', () => {
    expect(isWorkerEvent(envelope('context/changed', context))).toBe(true);
    expect(isWorkerEvent(envelope('context/changed', { ...context, access: 'root' }))).toBe(false);
  });
});

describe('payload guards', () => {
  it('validates tab contexts', () => {
    expect(isTabContext(context)).toBe(true);
    expect(isTabContext({ tabId: 1, windowId: 1, access: 'unknown' })).toBe(true);
    expect(isTabContext({ ...context, url: 42 })).toBe(false);
  });

  it('validates page info', () => {
    const page = {
      url: 'https://a.test/',
      title: 'A',
      readyState: 'complete',
      contentVersion: '1',
    };
    expect(isPageInfo(page)).toBe(true);
    expect(isPageInfo({ ...page, readyState: 'done' })).toBe(false);
  });

  it('validates results with a data guard', () => {
    expect(isResult({ ok: true, data: context }, isTabContext)).toBe(true);
    expect(isResult({ ok: true, data: {} }, isTabContext)).toBe(false);
    expect(isResult({ ok: false, error: { code: 'no-access', message: 'x' } }, isTabContext)).toBe(
      true,
    );
    expect(isResult({ ok: false }, isTabContext)).toBe(false);
  });
});

describe('isTrustedSender', () => {
  it('only trusts this extension', () => {
    expect(isTrustedSender({ id: 'me' }, 'me')).toBe(true);
    expect(isTrustedSender({ id: 'other' }, 'me')).toBe(false);
    expect(isTrustedSender({}, 'me')).toBe(false);
  });
});

describe('scan and highlight messages', () => {
  it('validates highlight requests with limits', () => {
    const ok = envelope('page/highlight', {
      tabId: 1,
      targets: [['#a'], ['x-card', 'h2']],
      focus: 1,
    });
    expect(isWorkerRequest(ok)).toBe(true);
    expect(isContentRequest(envelope('highlight/show', { targets: [['#a']] }))).toBe(true);

    const bad = [
      { tabId: 1, targets: [['#a']], focus: 1 }, // focus out of range
      { tabId: 1, targets: [[]] }, // empty chain
      { tabId: 1, targets: [['']] }, // empty selector
      { tabId: 1, targets: [[42]] },
      { tabId: 1, targets: [['x'.repeat(2001)]] },
      { tabId: 1, targets: Array.from({ length: 501 }, () => ['p']) },
      { tabId: 1, targets: [['#a']], script: 'x' },
    ];
    for (const payload of bad)
      expect(isWorkerRequest(envelope('page/highlight', payload))).toBe(false);
  });

  it('accepts scan requests and page-changed events', () => {
    expect(isWorkerRequest(envelope('page/scan', { tabId: 2 }))).toBe(true);
    expect(isContentRequest(envelope('scan/run', {}))).toBe(true);
    expect(isContentEvent(envelope('page/changed', { url: 'https://a.test/' }))).toBe(true);
    expect(isContentEvent(envelope('page/changed', { url: 1 }))).toBe(false);
  });

  const finding = {
    id: 'violation:image-alt',
    kind: 'violation',
    ruleId: 'image-alt',
    title: 'Images must have alternative text',
    helpUrl: 'https://dequeuniversity.com/rules/axe/4.14/image-alt',
    criteria: [],
    nodes: [{ html: '<img>', summary: 'Fix it', target: [['img']] }],
  };
  const result = (overrides: Record<string, unknown> = {}) => ({
    report: {
      schemaVersion: 1,
      url: 'https://a.test/',
      scannedAt: '2026-12-04T12:00:00.000Z',
      durationMs: 10,
      engine: { name: 'axe-core', version: '4.14.1' },
      summary: {},
      findings: [{ ...finding, ...overrides }],
    },
    outline: { headings: [{ level: 1, text: 'Menu', target: ['h1'] }] },
  });

  it('validates scan results from the page', () => {
    expect(isScanResult(result())).toBe(true);
    expect(isHighlightResult({ found: 2 })).toBe(true);
    expect(isHighlightResult({ found: -1 })).toBe(false);
  });

  it('rejects links that are not https, so a page cannot inject javascript: URLs', () => {
    expect(isScanResult(result({ helpUrl: 'javascript:alert(1)' }))).toBe(false);
    expect(isScanResult(result({ helpUrl: 'http://example.com' }))).toBe(false);
  });

  it('rejects malformed findings', () => {
    expect(isScanResult(result({ kind: 'warning' }))).toBe(false);
    expect(isScanResult(result({ nodes: [{ html: 1, summary: '', target: [['img']] }] }))).toBe(
      false,
    );
  });
});
