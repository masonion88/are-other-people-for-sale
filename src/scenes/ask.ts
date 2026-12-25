import { h, heading } from '../dom';
import type { Answers, ScreenMaker } from '../flow';
import { DESK, WALLET } from '../world/art';
import { crisp } from '../world/places';
import { boxOf, flag } from './parts';

/** A yes or no question about you. You are the only one on the screen. */
export const ask =
  (id: keyof Answers['would'], words: { setup: string; text: string }, desk = false): ScreenMaker =>
  ({ answers, world, next }) => {
    const field = h('div', { class: 'field' });
    const you = flag(world);
    let size = 1;
    const reply = (yes: boolean) =>
      h('button', { type: 'button', click: () => ((answers.would[id] = yes), next()) }, yes ? 'Yes' : 'No');
    const place = () => {
      const box = boxOf(field, world);
      size = crisp(Math.min(box.w / 34, box.h / 36, 16), world.view().dpr);
      const x = box.x + box.w / 2;
      const y = box.y + box.h / 2 + 13 * size;
      return {
        zoom: size,
        first: 0,
        slots: [{ x: desk ? x - 3 * size : x, y: desk ? y - 9 * size : y, group: 0, rank: 0 }],
        // The desk stands in front of you, and the wallet lands on it.
        things: desk
          ? [
              { x, y: y + size, look: DESK, scale: 1.5 },
              { x: x + 7.5 * size, y: y - 12.6 * size, look: WALLET, scale: 0.55 },
            ]
          : [],
      };
    };
    const plant = () => you.plant(24 * size);
    return {
      el: h(
        'section',
        { class: 'scene arrives' },
        h('div', { class: 'words' }, h('h1', { tabindex: -1 }, ...heading(words.setup, words.text))),
        field,
        h('div', { class: 'bar pair' }, reply(true), reply(false)),
        you.el,
      ),
      start() {
        const there = world.show(place, 2600);
        world.ripple = false;
        void there.then(() => {
          plant();
          world.onfit = () => requestAnimationFrame(plant);
        });
      },
    };
  };
