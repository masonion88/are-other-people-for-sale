import { h } from '../dom';

/** What the screens need from a crowd, whoever draws it. */
export interface Crowd {
  el: HTMLElement;
  /** Move people so that exactly `would` of the 100 stand above the line. */
  set(would: number): void;
  destroy(): void;
}

/** Stand-in crowd: 100 plain boxes. */
export function boxCrowd(): Crowd {
  const above = h('div', { class: 'boxes' });
  const below = h('div', { class: 'boxes' });
  const people = Array.from({ length: 100 }, () => h('i'));
  return {
    el: h('div', { class: 'crowd', 'aria-hidden': 'true' }, above, below),
    set(would) {
      above.replaceChildren(...people.slice(0, would));
      below.replaceChildren(...people.slice(would));
    },
    destroy() {},
  };
}
