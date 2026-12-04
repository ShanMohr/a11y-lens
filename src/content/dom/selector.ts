/**
 * Builds selectors that locate an element again later, e.g. to highlight it.
 *
 * Returns one selector per DOM tree crossed: elements inside open shadow roots produce
 * `[hostSelector, …, innerSelector]`, matching the axe-core target format used in findings.
 */
export function selectorPath(element: Element): string[] {
  const path: string[] = [];
  let current: Element | null = element;
  while (current) {
    const root = current.getRootNode();
    path.unshift(uniqueSelector(current, root as Document | ShadowRoot));
    current = root instanceof ShadowRoot ? root.host : null;
  }
  return path;
}

/** A short selector that matches exactly `element` within `root`. */
export function uniqueSelector(element: Element, root: Document | ShadowRoot): string {
  if (element.id && isUnique(`#${CSS.escape(element.id)}`, root)) {
    return `#${CSS.escape(element.id)}`;
  }

  const parts: string[] = [];
  let node: Element | null = element;
  while (node) {
    const parent: Element | null = node.parentElement;
    let part = node.localName;
    if (node.id && isUnique(`#${CSS.escape(node.id)}`, root)) {
      parts.unshift(`#${CSS.escape(node.id)}`);
      break;
    }
    if (parent) {
      const siblings = [...parent.children].filter((c) => c.localName === node?.localName);
      if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(node) + 1})`;
    }
    parts.unshift(part);
    const candidate = parts.join(' > ');
    if (isUnique(candidate, root)) return candidate;
    node = parent;
  }
  return parts.join(' > ');
}

function isUnique(selector: string, root: Document | ShadowRoot): boolean {
  try {
    return root.querySelectorAll(selector).length === 1;
  } catch {
    return false;
  }
}

/** Resolves a selector path produced by `selectorPath`. */
export function resolveSelectorPath(
  path: readonly string[],
  doc: Document = document,
): Element | null {
  let root: Document | ShadowRoot = doc;
  let element: Element | null = null;
  for (const [i, selector] of path.entries()) {
    element = root.querySelector(selector);
    if (!element) return null;
    if (i < path.length - 1) {
      if (!element.shadowRoot) return null;
      root = element.shadowRoot;
    }
  }
  return element;
}
