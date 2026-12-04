import { beforeEach, describe, expect, it } from 'vitest';
import { headingOutline, headingText } from './headings';

const outline = (html: string) => {
  document.body.innerHTML = html;
  return headingOutline(document);
};

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('headingOutline', () => {
  it('lists native and ARIA headings in document order', () => {
    const o = outline(`
      <h1>Menu</h1>
      <div role="heading" aria-level="2">Drinks</div>
      <h3>Hot</h3>
      <div role="heading">Defaults to level 2</div>`);
    expect(o.headings.map((h) => [h.level, h.text, h.source])).toEqual([
      [1, 'Menu', 'native'],
      [2, 'Drinks', 'aria'],
      [3, 'Hot', 'native'],
      [2, 'Defaults to level 2', 'aria'],
    ]);
    expect(o.missingH1).toBe(false);
    expect(o.skippedLevels).toBe(0);
  });

  it('flags skipped levels relative to the previous heading', () => {
    const o = outline('<h1>A</h1><h4>B</h4><h2>C</h2><h3>D</h3>');
    expect(o.headings.map((h) => h.issues)).toEqual([[], ['skipped-level'], [], []]);
    expect(o.headings[1]?.previousLevel).toBe(1);
    expect(o.skippedLevels).toBe(1);
  });

  it('does not treat a first heading below h1 as skipped', () => {
    expect(outline('<h2>Start</h2><h3>Next</h3>').skippedLevels).toBe(0);
  });

  it('flags empty headings, missing and multiple h1', () => {
    expect(outline('<h2>Only</h2>').missingH1).toBe(true);
    const o = outline('<h1>One</h1><h1>Two</h1><h2>   </h2>');
    expect(o.multipleH1).toBe(true);
    expect(o.headings[1]?.issues).toContain('extra-h1');
    expect(o.headings[2]?.issues).toContain('empty');
    expect(o.emptyHeadings).toBe(1);
  });

  it('skips headings hidden from assistive technology', () => {
    const o = outline(`
      <h1>Shown</h1>
      <h2 hidden>hidden attr</h2>
      <h2 style="display:none">display none</h2>
      <div aria-hidden="true"><h2>inside aria-hidden</h2></div>
      <h2 style="visibility:hidden">visibility hidden</h2>`);
    expect(o.headings.map((h) => h.text)).toEqual(['Shown']);
  });

  it('respects roles that remove or add heading semantics', () => {
    const o = outline(
      '<h2 role="presentation">Not a heading</h2><h3 role="tab">Tab</h3><p role="heading" aria-level="4">Para</p>',
    );
    expect(o.headings.map((h) => [h.level, h.text])).toEqual([[4, 'Para']]);
  });

  it('honours aria-level on native headings', () => {
    expect(outline('<h2 aria-level="5">Five</h2>').headings[0]?.level).toBe(5);
    expect(outline('<h2 aria-level="9">Invalid level</h2>').headings[0]?.level).toBe(2);
  });

  it('includes headings inside open shadow roots, with a crossing selector', () => {
    document.body.innerHTML = '<h1>Page</h1><x-widget></x-widget>';
    const host = document.querySelector('x-widget');
    host
      ?.attachShadow({ mode: 'open' })
      .append(Object.assign(document.createElement('h2'), { textContent: 'Widget title' }));
    const o = headingOutline(document);
    expect(o.headings.map((h) => h.text)).toEqual(['Page', 'Widget title']);
    expect(o.headings[1]?.target).toHaveLength(2);
  });
});

describe('headingText', () => {
  it('uses aria-labelledby, then aria-label, then text with image alt', () => {
    document.body.innerHTML = `
      <span id="l1">Labelled</span><span id="l2">twice</span>
      <h2 id="a" aria-labelledby="l1 l2">ignored</h2>
      <h2 id="b" aria-label=" Named ">ignored</h2>
      <h2 id="c">Hello <img alt="world"> <span aria-hidden="true">✶</span></h2>`;
    const get = (id: string) => {
      const el = document.getElementById(id);
      if (!el) throw new Error(id);
      return headingText(el);
    };
    expect(get('a')).toBe('Labelled twice');
    expect(get('b')).toBe('Named');
    expect(get('c')).toBe('Hello world');
  });
});
