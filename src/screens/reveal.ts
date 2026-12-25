import { h, heading } from '../dom';
import { crowdOf } from '../crowd/of';
import type { ScreenMaker } from '../flow';
import { isStill } from '../motion';
import type { Reveal } from '../rounds';

/** Long enough to see where your guess stood before anyone moves. */
const PAUSE = 1000;
/** How long the whole crossing takes, however far apart the two numbers are. */
const CROSSING = 1500;
/** Between stops, when a step has more than one. */
const REST = 900;

/** The crowd moves from your guess to what the study found, one step at a time. */
export const reveal =
  ({ yes, no, total, beats }: Reveal): ScreenMaker =>
  ({ answers, next }) => {
    const steps = beats(answers);
    let step = 0;
    let timer = 0;
    let at = steps[0].guess ?? 0;
    const people = crowdOf(total, at);
    const title = h('h1', { tabindex: -1 });
    const news = h('p', { class: 'news', role: 'status' });
    const above = h('b');
    const below = h('b');
    const yours = h('span', { class: 'mark yours' }, 'you');
    const here = h('span', { class: 'mark here' });
    const button = h('button', { type: 'button', click: onward });

    function place(n: number, jump = false) {
      at = n;
      people.set(n, jump);
      above.textContent = String(n);
      below.textContent = String(total - n);
      here.style.setProperty('--at', String(n));
    }

    /** Go to each stop in turn. */
    function visit([to, ...rest]: number[]) {
      const onArrival = () => {
        if (rest.length) timer = window.setTimeout(() => visit(rest), REST);
      };
      const from = at;
      const far = Math.abs(to - from);
      if (!far || isStill()) {
        place(to);
        return onArrival();
      }
      const beat = Math.min(90, CROSSING / far);
      const start = performance.now();
      const move = () => {
        const n = Math.min(far, 1 + Math.floor((performance.now() - start) / beat));
        place(from + Math.sign(to - from) * n);
        if (n < far) timer = window.setTimeout(move, beat);
        else onArrival();
      };
      move();
    }

    function begin(first: boolean) {
      const { setup, title: text, guess, stops, says, then } = steps[step];
      clearTimeout(timer);
      title.replaceChildren(...heading(setup, text));
      news.textContent = '';
      button.textContent = then;
      yours.hidden = guess === null;
      if (guess !== null) {
        yours.style.setProperty('--at', String(guess));
        place(guess, first);
      }
      timer = window.setTimeout(() => {
        news.textContent = says;
        visit(stops);
      }, PAUSE);
    }

    function onward() {
      if (step === steps.length - 1) return next();
      step++;
      begin(false);
      title.focus();
    }

    begin(true);
    return {
      el: h(
        'section',
        { class: 'screen' },
        h('div', { class: 'said' }, title, news),
        h(
          'div',
          { class: 'field' },
          h('p', { class: 'side would' }, above, ` ${yes}`),
          people.el,
          h('div', { class: 'line', 'aria-hidden': 'true' }, yours, here),
        ),
        h('div', { class: 'bar' }, h('p', { class: 'side' }, below, ` ${no}`), button),
      ),
      destroy() {
        clearTimeout(timer);
        people.destroy();
      },
    };
  };
