import { h } from '../dom';
import { crowd } from '../crowd/crowd';
import { figures, show } from '../data';
import type { ScreenMaker } from '../flow';

/** Screens 3 and 4: how many of them would? The line between them is the slider. */
export const guess =
  (deal: 'free' | 'paid'): ScreenMaker =>
  ({ answers, next }) => {
    const people = crowd();
    const would = h('b', {}, '0');
    const wouldnt = h('b', {}, '100');
    const done = h('button', { type: 'button', click: next, disabled: true }, 'Next');
    const slider = h('input', {
      type: 'range',
      id: 'guess',
      min: 0,
      max: 100,
      step: 1,
      value: 0,
      'aria-describedby': 'hint',
      input: () => place(slider.valueAsNumber),
    });

    function place(n: number) {
      done.disabled = false;
      write(n);
      people.set(n);
    }

    function write(n: number) {
      if (deal === 'free') answers.guessFree = n;
      else answers.guessPaid = n;
      would.textContent = String(n);
      wouldnt.textContent = String(100 - n);
      slider.setAttribute('aria-valuetext', `${n} of 100 would`);
    }
    write(0);

    // You can also drag anywhere in the crowd; the handle follows your finger.
    const follow = (e: PointerEvent) => {
      const track = slider.getBoundingClientRect();
      const handle = 44;
      slider.valueAsNumber = Math.round(((e.clientX - track.left - handle / 2) / (track.width - handle)) * 100);
      place(slider.valueAsNumber);
    };
    people.el.addEventListener('pointerdown', (e) => {
      people.el.setPointerCapture(e.pointerId);
      follow(e);
    });
    people.el.addEventListener('pointermove', (e) => {
      if (people.el.hasPointerCapture(e.pointerId)) follow(e);
    });

    return {
      el: h(
        'section',
        { class: 'screen' },
        h('h1', { tabindex: -1 }, `How many of these 100 people would give blood for ${deal === 'free' ? 'free' : show(figures.payment)}?`),
        h('p', { id: 'hint', class: 'hint' }, 'Drag the line to guess.'),
        h(
          'div',
          { class: 'field guess' },
          h('p', { class: 'side would' }, would, ' would'),
          people.el,
          h('div', { class: 'line' }, h('label', { for: 'guess', class: 'sr' }, 'Your guess'), slider),
        ),
        h('div', { class: 'bar' }, h('p', { class: 'side' }, wouldnt, ' wouldn’t'), done),
      ),
      destroy: people.destroy,
    };
  };
