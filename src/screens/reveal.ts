import { h } from '../dom';
import type { ScreenMaker } from '../flow';

/** Screen 5: from your guess to the study's number. */
export const reveal: ScreenMaker = ({ answers, next }) => ({
  el: h(
    'section',
    { class: 'screen' },
    h('h1', { tabindex: -1 }, `You guessed ${answers.guessFree} for free and ${answers.guessPaid} for $15.`),
    h('p', { class: 'body' }, 'The crowd moves to the study’s numbers here.'),
    h('div', { class: 'bar' }, h('button', { type: 'button', click: next }, 'Next')),
  ),
});
