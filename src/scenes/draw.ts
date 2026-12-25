import { h, heading } from '../dom';
import type { Answers, ScreenMaker } from '../flow';
import { chart, type Setup } from './chart';

interface Drawing extends Setup {
  setup: string;
  text: string;
  /** What each column's number counts, for a screen reader. */
  names: string[];
  start: number[];
  then: string;
  keep(answers: Answers, values: number[]): void;
  /** The line you drew here before, if you came back to it. */
  kept(answers: Answers): number[] | null;
}

/** You draw a line across the columns. It is a real slider in each column, so keys and screen readers work too. */
export const draw =
  (d: Drawing): ScreenMaker =>
  ({ answers, world, next }) => {
    const c = chart(world, d);
    const before = d.kept(answers);
    const values = [...(before ?? d.start)];
    const touched = d.columns.map(() => !!before);
    const many = d.n.toLocaleString('en-US');
    const say = (v: number) => `${v.toLocaleString('en-US')} of ${many}`;

    const done = h('button', { type: 'button', disabled: !before, click: () => (d.keep(answers, [...values]), next()) }, d.then);
    const hint = h('p', { class: 'hint' }, d.columns.length > 1 ? 'Drag across the columns.' : 'Drag up through the crowd.');
    const reach = d.names.map((name, i) =>
      h('input', {
        type: 'range', class: 'reach', min: 0, max: d.n, step: 1, value: values[i], 'aria-label': name, 'aria-valuetext': say(values[i]),
        input: () => set(i, Number(reach[i].value)),
      }),
    );
    c.plot.append(...reach);

    function set(i: number, v: number) {
      values[i] = v;
      touched[i] = true;
      reach[i].value = String(v);
      reach[i].setAttribute('aria-valuetext', say(v));
      c.line('mine', [...values]);
      c.plot.classList.add('begun');
      if (touched.every(Boolean)) {
        done.disabled = false;
        hint.textContent = d.columns.length > 1 ? '' : `${say(v)}`;
      } else hint.textContent = 'Keep going: every column needs a guess.';
    }

    // One finger draws the whole line. Each column keeps the height at which the finger passed its middle.
    type Point = { x: number; y: number };
    let last: Point | null = null;
    let turn: Point = { x: 0, y: 0 };
    let lifting = true; // moving up or down, not across
    const move = (e: PointerEvent) => {
      const box = c.plot.getBoundingClientRect();
      const now = { x: e.clientX - box.left, y: e.clientY - box.top };
      const value = (y: number) => Math.round(Math.min(1, Math.max(0, 1 - y / box.height)) * d.n);
      const middles = c.boxes().map((b) => b.x + b.w / 2);
      const nearest = (x: number) => middles.reduce((best, m, i) => (Math.abs(m - x) < Math.abs(middles[best] - x) ? i : best), 0);
      const near = nearest(now.x);
      if (!last || middles.length === 1) set(near, value(now.y));
      else {
        const from = last;
        const step = { x: now.x - turn.x, y: now.y - turn.y };
        if (Math.hypot(step.x, step.y) > 8) {
          lifting = Math.abs(step.y) > 1.6 * Math.abs(step.x);
          turn = now;
        }
        const passed = middles.map((m) => (m - from.x) / (now.x - from.x)).map((t) => (t > 0 && t <= 1 ? t : null));
        passed.forEach((t, i) => t !== null && set(i, value(from.y + (now.y - from.y) * t)));
        const closer = Math.abs(now.x - middles[near]) < Math.abs(from.x - middles[near]);
        if (passed[near] === null && (lifting || closer)) set(near, value(now.y));
      }
      last = now;
    };
    c.field.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      e.preventDefault();
      c.field.setPointerCapture?.(e.pointerId);
      last = null;
      lifting = true;
      move(e);
      turn = last ?? turn;
    });
    c.field.addEventListener('pointermove', (e) => {
      if (c.field.hasPointerCapture?.(e.pointerId)) move(e);
    });

    return {
      el: h(
        'section',
        { class: 'scene drawing arrives soon' },
        h('div', { class: 'words' }, h('h1', { tabindex: -1 }, ...heading(d.setup, d.text)), hint),
        c.field,
        h('div', { class: 'bar' }, done),
      ),
      start() {
        void c.gather(2000);
        c.line('mine', [...values]);
        if (before) c.plot.classList.add('begun');
      },
    };
  };
