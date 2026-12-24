import { h } from '../dom';
import type { ScreenMaker } from '../flow';

/** Screen 6: one plain sentence about your gap. */
export const gap: ScreenMaker = ({ answers, next }) => ({
  el: h(
    'section',
    { class: 'screen' },
    h('h1', { tabindex: -1 }, `Your gap: ${answers.guessPaid - answers.guessFree}.`),
    h('div', { class: 'bar' }, h('button', { type: 'button', click: next }, 'Next')),
  ),
});
