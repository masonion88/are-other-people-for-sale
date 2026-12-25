import { h } from '../dom';
import type { ScreenMaker } from '../flow';
import { everyone as words } from '../story';
import { fill } from '../world/places';
import { boxOf, clearings, flag, next as button } from './parts';

/** The camera pulls back from you to everyone who was handed a wallet. */
export const everyone: ScreenMaker = ({ world, next }) => {
  const you = flag(world);
  const text = h('div', { class: 'words' }, h('h1', { tabindex: -1 }, words.text), h('p', {}, words.more));
  const bar = h('div', { class: 'bar' }, button(words.then, next));
  /** The middle of the room the words leave: beside them, or below. */
  const focus = () => {
    const { w, h: tall } = world.view();
    const [a, b] = [boxOf(text, world), boxOf(bar, world)];
    const beside = a.x + a.w < w * 0.7;
    return beside ? { x: (a.x + a.w + w) / 2, y: tall / 2 } : { x: w / 2, y: (b.y + b.h + tall) / 2 };
  };
  return {
    el: h(
      'section',
      { class: 'scene arrives late' },
      text,
      bar,
      you.el,
    ),
    start() {
      const there = world.show(() => ({ ...fill(world.view(), clearings(world)), first: 0, focus: focus() }), 3000);
      world.orange = false;
      world.ripple = true;
      world.level(0, 1);
      void there.then(() => {
        you.plant(14);
        world.onfit = () => requestAnimationFrame(() => you.plant(14));
      });
    },
  };
};
