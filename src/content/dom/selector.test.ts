import { beforeEach, describe, expect, it } from 'vitest';
import { resolveSelectorPath, selectorPath, uniqueSelector } from './selector';

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('selectorPath', () => {
  it('prefers a unique id, escaping special characters', () => {
    document.body.innerHTML = '<main><p id="intro:1">Hi</p></main>';
    const p = document.querySelector('p');
    if (!p) throw new Error('fixture');
    expect(selectorPath(p)).toEqual(['#intro\\:1']);
    expect(resolveSelectorPath(selectorPath(p))).toBe(p);
  });

  it('builds a short nth-of-type path when there is no id', () => {
    document.body.innerHTML =
      '<ul><li>a</li><li>b</li><li><span>c</span></li></ul><ul><li>d</li></ul>';
    const span = document.querySelector('ul li:nth-of-type(3) span');
    if (!span) throw new Error('fixture');
    const path = selectorPath(span);
    expect(path).toHaveLength(1);
    expect(document.querySelectorAll(path[0] ?? '')).toHaveLength(1);
    expect(resolveSelectorPath(path)).toBe(span);
  });

  it('ignores duplicate ids and anchors on a unique ancestor id', () => {
    document.body.innerHTML = '<div id="card"><b id="dup">1</b><b id="dup">2</b></div>';
    const second = document.querySelectorAll('b')[1];
    if (!second) throw new Error('fixture');
    const path = selectorPath(second);
    expect(path[0]).not.toContain('#dup');
    expect(resolveSelectorPath(path)).toBe(second);
  });

  it('crosses open shadow roots', () => {
    document.body.innerHTML = '<x-card></x-card>';
    const host = document.querySelector('x-card');
    if (!host) throw new Error('fixture');
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<section><h2>Inside</h2></section>';
    const h2 = shadow.querySelector('h2');
    if (!h2) throw new Error('fixture');
    const path = selectorPath(h2);
    expect(path).toHaveLength(2);
    expect(resolveSelectorPath(path)).toBe(h2);
  });

  it('returns null for paths that no longer match', () => {
    expect(resolveSelectorPath(['#missing'])).toBeNull();
    expect(uniqueSelector(document.body, document)).toBe('body');
  });
});
