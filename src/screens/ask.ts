import { h, heading } from '../dom';
import { onTheLine } from '../crowd/crowd';
import type { ScreenMaker } from '../flow';
import { isStill } from '../motion';
import type { Ask } from '../rounds';

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Would you? You stand on the line until you pick a side. */
export const ask =
  ({ id, setup, text }: Ask): ScreenMaker =>
  ({ answers, next }) => {
    const you = onTheLine(answers.would[id]);
    let gone = false;
    const answer = (yes: boolean) => async () => {
      answers.would[id] = yes;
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
        h('h1', { tabindex: -1 }, ...heading(setup, text)),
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
