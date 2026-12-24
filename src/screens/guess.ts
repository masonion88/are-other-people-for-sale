import { h } from '../dom';
import { crowd } from '../crowd/crowd';
import { figures, show } from '../data';
import type { Deal, ScreenMaker } from '../flow';

/** Screens 3 and 4: how many of them would? The line between them is the slider. */
export const guess =
  (deal: Deal): ScreenMaker =>
  ({ answers, next }) => {
    // Nobody starts above the line, so the page doesn't suggest a number. Coming back keeps your guess.
    const before = answers[deal].guess;
    const people = crowd(before ?? 0);
    const would = h('b');
    const wouldnt = h('b');
    const done = h('button', { type: 'button', click: next, disabled: before === null }, 'Next');
    const slider = h('input', {
      type: 'range',
      id: 'guess',
      min: 0,
      max: 100,
      step: 1,
      value: before ?? 0,
      'aria-describedby': 'hint',
      input: () => place(slider.valueAsNumber),
    });

    function place(n: number) {
      answers[deal].guess = n;
      done.disabled = false;
      write(n);
      people.set(n);
    }

    function write(n: number) {
      would.textContent = String(n);
      wouldnt.textContent = String(100 - n);
      slider.setAttribute('aria-valuetext', `${n} of 100 would`);
    }
    write(before ?? 0);

    // You can also drag anywhere in the crowd; the handle follows your finger.
    const follow = (e: PointerEvent) => {
      const track = slider.getBoundingClientRect();
      const handle = 44;
      slider.valueAsNumber = Math.round(((e.clientX - track.left - handle / 2) / (track.width - handle)) * 100);
      place(slider.valueAsNumber);
    };
    // A finger might be scrolling the page, so it only counts once it moves sideways, or taps.
    let press: { x: number; y: number; live: boolean } | null = null;
    people.el.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button) return;
      press = { x: e.clientX, y: e.clientY, live: e.pointerType !== 'touch' };
      if (!press.live) return; // fingers are captured already
      people.el.setPointerCapture(e.pointerId);
      follow(e);
    });
    people.el.addEventListener('pointermove', (e) => {
      if (!press) return;
      const dx = Math.abs(e.clientX - press.x);
      if (dx > 6 && dx > Math.abs(e.clientY - press.y)) press.live = true;
      if (press.live) follow(e);
    });
    people.el.addEventListener('pointerup', (e) => {
      if (press && !press.live && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 10) follow(e);
      press = null;
    });
    people.el.addEventListener('pointercancel', () => (press = null));

    return {
      el: h(
        'section',
        { class: 'screen' },
        h('h1', { tabindex: -1 }, `How many of these 100 people would give blood for ${deal === 'free' ? 'free' : show(figures.payment)}?`),
        h('p', { id: 'hint', class: 'hint' }, 'Drag the line to guess.', h('span', { class: 'sr' }, ' You can also use the arrow keys.')),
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
