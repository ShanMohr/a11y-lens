import { describe, expect, it } from 'vitest';
import {
  isContentRequest,
  isPageInfo,
  isResult,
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
