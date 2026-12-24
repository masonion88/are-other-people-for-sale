import { h } from '../dom';
import type { ScreenMaker } from '../flow';

/** Screens 1 and 2: would you? */
export const ask =
  (deal: 'free' | 'paid'): ScreenMaker =>
  ({ answers, next }) => {
    const answer = (yes: boolean) => () => {
      if (deal === 'free') answers.wouldFree = yes;
      else answers.wouldPaid = yes;
      next();
    };
    return {
      el: h(
        'section',
        { class: 'screen' },
        h('h1', { tabindex: -1 }, deal === 'free' ? 'Would you give blood for free?' : 'Would you give blood for $15?'),
        h(
          'div',
          { class: 'field' },
          h('button', { type: 'button', class: 'answer yes', click: answer(true) }, 'Yes'),
          h('div', { class: 'line' }),
          h('button', { type: 'button', class: 'answer no', click: answer(false) }, 'No'),
        ),
      ),
    };
  };
