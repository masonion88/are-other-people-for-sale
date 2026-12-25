type Child = Node | string | null | undefined | false;
type Attrs = Record<string, string | number | boolean | ((e: Event) => void)>;

/** Tiny element builder. Text is always text, never markup. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...kids: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (typeof value === 'function') el.addEventListener(name, value);
    else if (value === true) el.setAttribute(name, '');
    else if (value !== false) el.setAttribute(name, String(value));
  }
  for (const kid of kids) if (kid) el.append(kid);
  return el;
}

/** A screen's heading: the situation in smaller type, then the question. Read out as one heading. */
export function heading(setup: string | undefined, text: string): (Node | string)[] {
  if (!setup) return [text];
  const stop = /[.?]$/.test(setup) ? ' ' : h('span', { class: 'sr' }, '. ');
  return [h('span', { class: 'setup' }, setup), stop, text];
}
