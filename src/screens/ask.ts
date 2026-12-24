import { h } from '../dom';
import { onTheLine } from '../crowd/crowd';
import { figures, show } from '../data';
import type { ScreenMaker } from '../flow';
import { isStill } from '../motion';

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Screens 1 and 2: would you? You stand on the line until you pick a side. */
export const ask =
  (deal: 'free' | 'paid'): ScreenMaker =>
  ({ answers, next }) => {
    const you = onTheLine();
    let gone = false;
    const answer = (yes: boolean) => async () => {
      if (deal === 'free') answers.wouldFree = yes;
      else answers.wouldPaid = yes;
      // Let the step be seen, but never let it hold up the page.
      await Promise.race([Promise.all([you.pick(yes), wait(isStill() ? 0 : 420)]), wait(900)]);
      if (!gone) {
        gone = true;
        next();
      }
    };
    return {
      el: h(
        'section',
        { class: 'screen' },
        h('h1', { tabindex: -1 }, `Would you give blood for ${deal === 'free' ? 'free' : show(figures.payment)}?`),
        h(
          'div',
          { class: 'field' },
          h('div', { class: 'line' }),
          you.el,
          h('button', { type: 'button', class: 'answer yes', click: answer(true) }, 'Yes'),
          h('button', { type: 'button', class: 'answer no', click: answer(false) }, 'No'),
        ),
      ),
      destroy() {
        gone = true;
        you.destroy();
      },
    };
  };
