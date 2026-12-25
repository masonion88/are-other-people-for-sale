import { h } from '../dom';
import type { ScreenMaker } from '../flow';
import { answer as text, title, verdict } from '../story';
import { spell } from './lettering';
import { boxOf, next as button } from './parts';

/** Everyone, spelling out the answer. */
export const answer: ScreenMaker = ({ world, next }) => {
  const field = h('div', { class: 'field' });
  let stop = () => {};
  return {
    el: h(
      'section',
      { class: 'scene poster arrives late' },
      h('h1', { class: 'sr', tabindex: -1 }, `${title} ${text}`),
      field,
      h('div', { class: 'bar' }, button(verdict.then, next)),
    ),
    start: () => void (stop = spell(world, text, () => boxOf(field, world), 2400)),
    destroy: () => stop(),
  };
};
