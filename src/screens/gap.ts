import { h } from '../dom';
import { comparison, people } from '../crowd/crowd';
import { figures, whole } from '../data';
import { gapSentence } from '../gap';
import type { ScreenMaker } from '../flow';

/** One plain sentence about your gap, and the people it is about. */
export const gap: ScreenMaker = ({ answers, next }) => {
  const guessFree = answers.guess.bloodFree ?? 0;
  const guessPaid = answers.guess.bloodPaid ?? 0;
  // The same people who crossed the line between your two guesses, and between the study's two numbers.
  const mine = people.slice(Math.min(guessFree, guessPaid), Math.max(guessFree, guessPaid));
  const theirs = people.slice(whole(figures.wouldFree), whole(figures.wouldPaid));
  const yours = h('p', { class: 'stand' }, guessPaid < guessFree ? 'Your guess, fewer' : 'Your guess');
  const study = h('p', { class: 'stand' }, 'The study');
  const both = comparison(mine, theirs, (mineHeight, studyHeight) => {
    yours.style.height = `${mineHeight}px`;
    study.style.height = `${studyHeight}px`;
  });
  return {
    el: h(
      'section',
      { class: 'screen gap' },
      h('h1', { tabindex: -1 }, gapSentence(guessFree, guessPaid)),
      // The sentence says it all; the picture repeats it.
      h('div', { class: 'pair', 'aria-hidden': 'true' }, both.el, yours, study),
      h('div', { class: 'bar' }, h('button', { type: 'button', click: next }, 'Next')),
    ),
    destroy: both.destroy,
  };
};
