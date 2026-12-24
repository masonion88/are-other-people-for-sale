import { h } from '../dom';
import { boxCrowd } from '../crowd/boxes';
import type { ScreenMaker } from '../flow';

/** Screens 3 and 4: how many of them would? */
export const guess =
  (deal: 'free' | 'paid'): ScreenMaker =>
  ({ answers, next }) => {
    const crowd = boxCrowd();
    const would = h('b', {}, '0');
    const wouldnt = h('b', {}, '100');
    const done = h('button', { type: 'button', click: next, disabled: true }, 'Next');
    const hint = h('p', { id: 'hint', class: 'hint' }, 'Drag the line to guess.');
    const slider = h('input', {
      type: 'range',
      id: 'guess',
      min: 0,
      max: 100,
      step: 1,
      value: 0,
      'aria-describedby': 'hint',
      input: () => {
        done.disabled = false;
        show(slider.valueAsNumber);
      },
    });

    function show(n: number) {
      if (deal === 'free') answers.guessFree = n;
      else answers.guessPaid = n;
      crowd.set(n);
      would.textContent = String(n);
      wouldnt.textContent = String(100 - n);
      slider.setAttribute('aria-valuetext', `${n} of 100 would`);
    }
    show(0);

    return {
      el: h(
        'section',
        { class: 'screen' },
        h('h1', { tabindex: -1 }, `How many of these 100 people would give blood ${deal === 'free' ? 'for free' : 'for $15'}?`),
        hint,
        h(
          'div',
          { class: 'field' },
          h('p', { class: 'side would' }, would, ' would'),
          crowd.el,
          h('div', { class: 'line' }, h('label', { for: 'guess', class: 'sr' }, 'Your guess'), slider),
        ),
        h('div', { class: 'bar' }, h('p', { class: 'side' }, wouldnt, ' wouldn’t'), done),
      ),
      destroy: crowd.destroy,
    };
  };
