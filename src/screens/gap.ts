import { h } from '../dom';
import { gapSentence } from '../gap';
import type { ScreenMaker } from '../flow';

/** Screen 6: one plain sentence about your gap. */
export const gap: ScreenMaker = ({ answers, next }) => ({
  el: h(
    'section',
    { class: 'screen' },
    h('h1', { tabindex: -1 }, gapSentence(answers.guessFree, answers.guessPaid)),
    h('div', { class: 'bar' }, h('button', { type: 'button', click: next }, 'Next')),
  ),
});
