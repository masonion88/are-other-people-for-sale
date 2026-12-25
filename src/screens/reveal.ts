import { h } from '../dom';
import { crowd } from '../crowd/crowd';
import { figures, show, sources, whole } from '../data';
import type { ScreenMaker } from '../flow';
import { isStill } from '../motion';

/** Long enough to see where your guess stood before anyone moves. */
const PAUSE = 1000;
/** How long the whole crossing takes, however far apart the two numbers are. */
const CROSSING = 1500;

/** The crowd moves from your guess to the study's number. Free first, then $15. */
export const reveal: ScreenMaker = ({ answers, next }) => {
  const price = show(figures.payment);
  const rounds = [
    {
      asked: (n: number) => `You said ${answers.would.blood ? 'yes' : 'no'}. You guessed ${n} of 100 others would.`,
      guess: answers.guess.bloodFree ?? 0,
      found: whole(figures.wouldFree),
      says: `In a ${sources.miller1998.year} study of ${show(figures.students)} students, ${show(figures.wouldFree)} said yes.`,
      then: `Now for ${price}`,
    },
    {
      asked: (n: number) => `For ${price}, you guessed ${n} of 100.`,
      guess: answers.guess.bloodPaid ?? 0,
      found: whole(figures.wouldPaid),
      says: `In the study, ${show(figures.wouldPaid)} said yes.`,
      then: 'Next',
    },
  ];

  let round = 0;
  let timer = 0;
  const people = crowd(rounds[0].guess);
  const title = h('h1', { tabindex: -1 });
  const news = h('p', { class: 'news', role: 'status' });
  const would = h('b');
  const wouldnt = h('b');
  const yours = h('span', { class: 'mark yours' }, 'you');
  const here = h('span', { class: 'mark here' });
  const button = h('button', { type: 'button', click: onward });

  function place(n: number, jump = false) {
    people.set(n, jump);
    would.textContent = String(n);
    wouldnt.textContent = String(100 - n);
    here.style.setProperty('--at', String(n));
  }

  function cross(from: number, to: number) {
    if (from === to || isStill()) return place(to);
    const step = Math.sign(to - from);
    const beat = Math.min(90, CROSSING / Math.abs(to - from));
    const start = performance.now();
    const move = () => {
      const n = Math.min(Math.abs(to - from), 1 + Math.floor((performance.now() - start) / beat));
      place(from + step * n);
      if (from + step * n !== to) timer = window.setTimeout(move, beat);
    };
    move();
  }

  function begin(first: boolean) {
    const { asked, guess, found, says, then } = rounds[round];
    clearTimeout(timer);
    title.textContent = asked(guess);
    news.textContent = '';
    button.textContent = then;
    yours.style.setProperty('--at', String(guess));
    place(guess, first);
    timer = window.setTimeout(() => {
      news.textContent = says;
      cross(guess, found);
    }, PAUSE);
  }

  function onward() {
    if (round === rounds.length - 1) return next();
    round++;
    begin(false);
    title.focus();
  }

  begin(true);
  return {
    el: h(
      'section',
      { class: 'screen' },
      title,
      news,
      h(
        'div',
        { class: 'field' },
        h('p', { class: 'side would' }, would, ' would'),
        people.el,
        h('div', { class: 'line', 'aria-hidden': 'true' }, yours, here),
      ),
      h('div', { class: 'bar' }, h('p', { class: 'side' }, wouldnt, ' wouldn’t'), button),
    ),
    destroy() {
      clearTimeout(timer);
      people.destroy();
    },
  };
};
