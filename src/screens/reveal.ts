import { h } from '../dom';
import { figures, show } from '../data';
import type { ScreenMaker } from '../flow';

/** Screen 5: from your guess to the study's number. */
export const reveal: ScreenMaker = ({ answers, next }) => ({
  el: h(
    'section',
    { class: 'screen' },
    h('h1', { tabindex: -1 }, `You guessed ${answers.guessFree} for free and ${answers.guessPaid} for ${show(figures.payment)}.`),
    h('p', {}, `In the study, ${show(figures.wouldFree)} said yes for free and ${show(figures.wouldPaid)} for ${show(figures.payment)}.`),
    h('div', { class: 'bar' }, h('button', { type: 'button', click: next }, 'Next')),
  ),
});
