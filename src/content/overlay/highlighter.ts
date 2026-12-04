import type { HighlightRequest, HighlightResult, Targets } from '@core/messaging/protocol';
import { resolveSelectorPath } from '../dom/selector';

/**
 * Draws outlines around elements on the inspected page.
 *
 * The overlay lives in a closed shadow root on a custom element, so page styles can't change
 * it and page scripts can't reach into it. It ignores pointer events, so the page stays
 * usable, and it follows scrolling and resizing. Removing it leaves the page untouched.
 */

const HOST_TAG = 'a11y-lens-overlay';
const MAX_DRAWN = 200;

const CSS = `
  :host { all: initial; position: fixed; inset: 0; pointer-events: none; z-index: 2147483647; }
  .box {
    position: fixed; box-sizing: border-box; border-radius: 3px;
    outline: 2px solid #ff4fa3; outline-offset: 1px;
    background: rgb(255 79 163 / 0.10);
    box-shadow: 0 0 0 1px rgb(255 255 255 / 0.9);
  }
  .box.focus {
    outline: 3px solid #3dd6c6; background: rgb(61 214 198 / 0.14);
    box-shadow: 0 0 0 2px #0e1013;
    animation: pulse 1.2s ease-out 2;
  }
  .label {
    position: absolute; top: -22px; left: -2px; padding: 2px 6px; border-radius: 4px;
    font: 600 11px/16px ui-sans-serif, system-ui, sans-serif; white-space: nowrap;
    background: #0e1013; color: #ffffff;
  }
  @keyframes pulse { 0% { box-shadow: 0 0 0 2px #0e1013, 0 0 0 0 rgb(61 214 198 / 0.6); }
                     70% { box-shadow: 0 0 0 2px #0e1013, 0 0 0 12px rgb(61 214 198 / 0); } }
  @media (prefers-reduced-motion: reduce) { .box.focus { animation: none; } }
`;

interface Drawn {
  element: Element;
  box: HTMLDivElement;
}

let host: HTMLElement | null = null;
let layer: ShadowRoot | null = null;
let drawn: Drawn[] = [];
let frame = 0;

function ensureLayer(): ShadowRoot {
  if (host?.isConnected && layer) return layer;
  host = document.createElement(HOST_TAG);
  layer = host.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = CSS;
  layer.append(style);
  document.documentElement.append(host);
  window.addEventListener('scroll', schedule, { capture: true, passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  return layer;
}

function schedule() {
  if (frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    position();
  });
}

function position() {
  for (const { element, box } of drawn) {
    const r = element.getBoundingClientRect();
    const visible = element.isConnected && (r.width > 0 || r.height > 0);
    box.style.display = visible ? 'block' : 'none';
    if (!visible) continue;
    box.style.left = `${r.left}px`;
    box.style.top = `${r.top}px`;
    box.style.width = `${Math.max(r.width, 4)}px`;
    box.style.height = `${Math.max(r.height, 4)}px`;
  }
}

function resolve(targets: Targets): (Element | null)[] {
  return targets.map((chain) => {
    try {
      return resolveSelectorPath(chain);
    } catch {
      return null;
    }
  });
}

export function showHighlights({ targets, focus }: HighlightRequest): HighlightResult {
  clearHighlights();
  const elements = resolve(targets);
  const root = ensureLayer();

  elements.forEach((element, index) => {
    if (!element || drawn.length >= MAX_DRAWN) return;
    const box = document.createElement('div');
    box.className = index === focus ? 'box focus' : 'box';
    if (targets.length > 1) {
      const label = document.createElement('span');
      label.className = 'label';
      label.textContent = String(index + 1);
      box.append(label);
    }
    root.append(box);
    drawn.push({ element, box });
  });

  const focused = focus === undefined ? undefined : elements[focus];
  if (focused) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    focused.scrollIntoView({
      block: 'center',
      inline: 'nearest',
      behavior: reduce ? 'auto' : 'smooth',
    });
  }
  position();
  schedule();
  return { found: elements.filter(Boolean).length };
}

export function clearHighlights(): HighlightResult {
  const count = drawn.length;
  for (const { box } of drawn) box.remove();
  drawn = [];
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  window.removeEventListener('scroll', schedule, { capture: true });
  window.removeEventListener('resize', schedule);
  host?.remove();
  host = null;
  layer = null;
  return { found: count };
}

/** Elements that belong to the overlay itself, so the change watcher can ignore them. */
export function isOverlayNode(node: Node): boolean {
  return node instanceof Element && node.localName === HOST_TAG;
}
