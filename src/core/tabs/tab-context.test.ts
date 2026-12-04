import { describe, expect, it } from 'vitest';
import { classifyUrl, siteLabel } from './tab-context';

describe('classifyUrl', () => {
  it('derives origin and permission pattern for web pages', () => {
    expect(classifyUrl('https://www.example.com/path?q=1#x')).toEqual({
      kind: 'web',
      origin: 'https://www.example.com',
      pattern: 'https://www.example.com/*',
    });
    expect(classifyUrl('http://localhost:5173/')).toMatchObject({
      kind: 'web',
      pattern: 'http://localhost:5173/*',
    });
  });

  it.each([
    'chrome://settings',
    'chrome-extension://abc/page.html',
    'about:blank',
    'view-source:https://example.com',
    'data:text/html,hi',
    'https://chromewebstore.google.com/detail/x',
    'https://chrome.google.com/webstore/category/extensions',
    'not a url',
  ])('treats %s as restricted', (url) => {
    const result = classifyUrl(url);
    expect(result.kind).toBe('restricted');
    if (result.kind === 'restricted') expect(result.reason.length).toBeGreaterThan(10);
  });

  it('does not restrict other google.com pages', () => {
    expect(classifyUrl('https://chrome.google.com/other').kind).toBe('web');
  });

  it('classifies local files separately', () => {
    expect(classifyUrl('file:///Users/me/index.html')).toEqual({
      kind: 'file',
      origin: 'file://',
      pattern: 'file:///*',
    });
  });
});

describe('siteLabel', () => {
  it('shows a readable host', () => {
    expect(siteLabel('https://www.example.com')).toBe('example.com');
    expect(siteLabel('http://localhost:5173')).toBe('localhost:5173');
    expect(siteLabel('file://')).toBe('local files');
    expect(siteLabel(undefined)).toBe('this page');
  });
});
