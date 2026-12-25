import { h } from '../dom';
import type { ScreenMaker } from '../flow';
import { figures as f } from '../data';
import { countries as words } from '../story';
import { blocks } from '../world/places';
import { tween } from '../world/world';
import { boxOf, next as button } from './parts';

/** Which blocks stay unlit says nothing about which countries they were: the blocks have no names. */
const REST = [11, 29];

/** One block of people for each country. The ones where it happened light up. */
export const countries: ScreenMaker = ({ world, next }) => {
  const field = h('div', { class: 'field blocks' });
  let wave: ReturnType<typeof tween> | null = null;
  const up = Array.from({ length: f.countries.value }, (_, i) => i).filter((i) => !REST.includes(i));
  return {
    el: h(
      'section',
      { class: 'scene arrives' },
      h('div', { class: 'words' }, h('h1', { tabindex: -1 }, words.title), h('p', {}, words.more)),
      field,
      h('div', { class: 'bar' }, button(words.then, next)),
    ),
    async start() {
      const there = world.show(() => ({ ...blocks(boxOf(field, world), f.countries.value), first: 0 }), 2200);
      world.orange = false;
      world.ripple = false;
      world.wave = 30;
      for (let g = 0; g < 40; g++) world.level(g, 0);
      let live = true;
      wave = { done: Promise.resolve(), stop: () => void (live = false) };
      await there;
      if (!live) return;
      wave = tween(2800, (t) => {
        up.forEach((g, i) => world.level(g, 101 * Math.min(1, Math.max(0, (t - (i / up.length) * 0.8) * 5))));
      });
    },
    destroy: () => wave?.stop(),
  };
};
