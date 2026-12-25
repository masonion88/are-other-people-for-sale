import { h } from '../dom';
import type { Box } from '../world/places';
import type { World } from '../world/world';

/** An element's box, measured from the corner of the crowd's canvas. */
export function boxOf(el: Element, world: World): Box {
  const a = el.getBoundingClientRect();
  const b = world.el.getBoundingClientRect();
  return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
}

/** Where the crowd has to stay clear: every line of text on the page, and every button. */
export function clearings(world: World, room = 9): Box[] {
  const from = world.el.getBoundingClientRect();
  const boxes = (rects: Iterable<DOMRect>) =>
    [...rects]
      .filter((r) => r.width > 1 && r.height > 1)
      .map((r) => ({ x: r.left - from.left - room, y: r.top - from.top - room, w: r.width + room * 2, h: r.height + room * 2 }));
  const lines: Box[] = [];
  document.querySelectorAll('.name:not([hidden]), .words h1:not(.sr), .words p').forEach((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    lines.push(...boxes(range.getClientRects()));
  });
  document.querySelectorAll('.bar button').forEach((el) => lines.push(...boxes([el.getBoundingClientRect()])));
  // A short line between two longer ones would leave a slot for a single row of people. Close it.
  const tools = [...document.querySelectorAll('.tools button:not([hidden])')].flatMap((el) => boxes([el.getBoundingClientRect()]));
  return [...closeGaps(lines), ...tools];
}

/** Makes each line at least as long as the shorter of its two neighbors. */
export const closeGaps = (lines: Box[]): Box[] =>
  lines.map((b, i) => {
    const [above, below] = [lines[i - 1], lines[i + 1]];
    if (!above || !below || below.y > b.y + b.h || b.y > above.y + above.h) return b;
    return { ...b, w: Math.max(b.w, Math.min(above.x + above.w, below.x + below.w) - b.x) };
  });

export const next = (text: string, click: () => void) => h('button', { type: 'button', click }, text);

/** The small "you" flag. It stands over person 0. */
export function flag(world: World) {
  const el = h('p', { class: 'flag', 'aria-hidden': 'true' }, 'you');
  return {
    el,
    /** `lift` is how far above their feet it sits. */
    plant(lift: number) {
      const at = world.you();
      el.style.setProperty('--x', `${at.x}px`);
      el.style.setProperty('--y', `${at.y - lift}px`);
      el.classList.add('up');
    },
  };
}
