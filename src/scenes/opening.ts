import { h } from '../dom';
import type { ScreenMaker } from '../flow';
import { opening as words, title } from '../story';
import { spell } from './lettering';
import { boxOf, next as button } from './parts';

/** Everyone, spelling out the question. */
export const opening: ScreenMaker = ({ world, next }) => {
  const field = h('div', { class: 'field' });
  let stop = () => {};
  return {
    el: h(
      'section',
      { class: 'scene poster' },
      h('h1', { class: 'sr', tabindex: -1 }, title),
      field,
      h('div', { class: 'words' }, h('p', {}, words.text)),
      h('div', { class: 'bar' }, button(words.then, next)),
    ),
    start: () => void (stop = spell(world, title, () => boxOf(field, world), 1600)),
    destroy: () => stop(),
  };
};
