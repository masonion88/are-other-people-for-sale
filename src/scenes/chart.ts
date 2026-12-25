import { h } from '../dom';
import { columns as stand, stepOut, type Box } from '../world/places';
import type { World } from '../world/world';
import { boxOf } from './parts';

/** Columns of people with a line across them. The line says how many are lit. */

export type LineName = 'mine' | 'theirs' | 'real';
const KEY: Record<LineName, string> = { mine: 'You', theirs: 'Their guess', real: 'What happened' };

const svg = (tag: string, cls: string) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  el.setAttribute('class', cls);
  return el;
};

export interface Setup {
  columns: string[];
  /** People in each column. */
  n: number;
  things?: number[];
}

/** Splits a box into columns with a gap between them. */
export function split(box: Box, count: number): Box[] {
  const gap = count > 1 ? box.w * 0.07 : 0;
  const w = (box.w - gap * (count - 1)) / count;
  return Array.from({ length: count }, (_, i) => ({ x: box.x + i * (w + gap), y: box.y, w, h: box.h }));
}

export function chart(world: World, { columns, n, things }: Setup) {
  const art = svg('svg', 'lines');
  art.setAttribute('aria-hidden', 'true');
  const plot = h('div', { class: 'plot' });
  const feet = h('div', { class: things ? 'feet things' : 'feet' }, ...columns.map((c) => h('span', {}, c)));
  const field = h('div', { class: 'field chart' }, plot, feet);
  const key = h('p', { class: 'key' });
  plot.append(art);

  const lines = new Map<LineName, { values: number[]; part: number; case: Element; ink: Element; tags: HTMLElement[] }>();

  const boxes = () => split({ x: 0, y: 0, w: plot.clientWidth, h: plot.clientHeight }, columns.length);
  const height = (value: number) => plot.clientHeight * (1 - value / n);

  function render(name: LineName) {
    const line = lines.get(name);
    if (!line) return;
    const cols = boxes();
    const at: [number, number][] = cols.flatMap((b, i) => [[b.x, height(line.values[i])], [b.x + b.w, height(line.values[i])]] as [number, number][]);
    // Draw only the first part of the line, as if a hand were still moving.
    const end = line.part * plot.clientWidth;
    const shown: [number, number][] = [];
    at.forEach(([x, y], i) => {
      if (x <= end + 0.01) shown.push([x, y]);
      else if (i && at[i - 1][0] < end) {
        const [px, py] = at[i - 1];
        shown.push([end, py + ((y - py) * (end - px)) / (x - px)]);
      }
    });
    const d = shown.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
    line.case.setAttribute('points', d);
    line.ink.setAttribute('points', d);
    line.tags.forEach((tag, i) => {
      tag.style.setProperty('--x', `${cols[i].x + cols[i].w / 2}px`);
      tag.style.setProperty('--y', `${height(line.values[i])}px`);
      tag.textContent = Math.round(line.values[i]).toLocaleString('en-US');
      tag.hidden = cols[i].x + cols[i].w / 2 > end;
    });
  }

  const place = () => {
    const at = boxOf(plot, world);
    const cols = split(at, columns.length);
    const { dpr } = world.view();
    const all = stand(cols, n, dpr);
    const scale = Math.max(1, Math.round(2.6 * all.zoom * dpr)) / (all.zoom * dpr);
    const base = boxOf(feet, world);
    return {
      ...all,
      first: 1,
      things: things?.map((look, i) => ({ look, scale, x: cols[i].x + cols[i].w / 2, y: base.y + 68 })),
    };
  };

  return {
    field,
    plot,
    feet,
    key,
    boxes,
    /** Adds a line, or moves it. `part` is how much of it is drawn so far, from 0 to 1. */
    line(name: LineName, values: number[], part = 1) {
      let line = lines.get(name);
      if (!line) {
        line = {
          values, part,
          case: svg('polyline', 'case'), ink: svg('polyline', `ink ${name}`),
          tags: columns.map(() => h('b', { class: `tag ${name}`, 'aria-hidden': 'true' })),
        };
        art.append(line.case, line.ink);
        plot.append(...line.tags);
        lines.set(name, line);
        key.append(h('span', { class: name }, KEY[name]));
      }
      line.values = values;
      line.part = part;
      render(name);
      if (name !== 'theirs' && (name === 'real' || !lines.has('real'))) values.forEach((v, g) => world.level(g, v));
    },
    /** The few who did walk to the front. The line has done its work, so it goes. */
    async stepOut(few: number) {
      field.classList.add('out');
      const there = world.show(() => ({ ...stepOut(boxOf(plot, world), few, n), first: 1 }), 1500);
      world.level(0, few);
      await there;
    },
    /** Everyone comes to stand in their column. */
    gather(ms: number) {
      const there = world.show(place, ms);
      world.orange = false;
      world.ripple = false;
      world.wave = n / 14;
      world.onfit = () => lines.forEach((_, name) => render(name));
      return there;
    },
  };
}
