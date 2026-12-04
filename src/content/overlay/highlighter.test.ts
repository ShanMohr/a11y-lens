import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearHighlights, isOverlayNode, showHighlights } from './highlighter';

const overlay = () => document.querySelector('a11y-lens-overlay');

afterEach(() => {
  clearHighlights();
  document.body.innerHTML = '';
});

describe('highlighter', () => {
  it('adds one isolated overlay and reports how many targets were found', () => {
    document.body.innerHTML = '<img id="logo"><p class="a">1</p>';
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    window.matchMedia = vi.fn().mockReturnValue({ matches: false });

    const result = showHighlights({ targets: [['#logo'], ['p.a'], ['#gone']], focus: 0 });
    expect(result).toEqual({ found: 2 });
    expect(document.querySelectorAll('a11y-lens-overlay')).toHaveLength(1);
    // Closed shadow root: page scripts can't reach the overlay's contents.
    expect(overlay()?.shadowRoot).toBeNull();
    expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ block: 'center' }));
    expect(isOverlayNode(overlay() as Node)).toBe(true);
  });

  it('scrolls without smooth animation when reduced motion is preferred', () => {
    document.body.innerHTML = '<p id="x">x</p>';
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });
    showHighlights({ targets: [['#x']], focus: 0 });
    expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'auto' }));
  });

  it('replaces previous highlights and removes everything on clear', () => {
    document.body.innerHTML = '<p id="a">a</p><p id="b">b</p>';
    window.matchMedia = vi.fn().mockReturnValue({ matches: false });
    showHighlights({ targets: [['#a']] });
    showHighlights({ targets: [['#b']] });
    expect(document.querySelectorAll('a11y-lens-overlay')).toHaveLength(1);
    expect(clearHighlights()).toEqual({ found: 1 });
    expect(overlay()).toBeNull();
  });

  it('ignores invalid selectors instead of throwing', () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: false });
    expect(showHighlights({ targets: [['::not a selector((']] })).toEqual({ found: 0 });
  });
});
