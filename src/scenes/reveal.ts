import { h } from '../dom';
import type { Answers, ScreenMaker } from '../flow';
import { isStill } from '../motion';
import { tween } from '../world/world';
import { chart, type Setup } from './chart';
import { next as button } from './parts';

interface Showing extends Setup {
  title: string | ((a: Answers) => string);
  /** The line you drew. */
  mine(a: Answers): number[];
  /** What the study found, one move at a time. */
  steps?: { col: number; to: number; label?: string }[];
  /** Or what it found, already shown on the last screen. */
  done?: number[];
  /** Then this many walk to the front. */
  stepOut?: number;
  /** What the people in the study guessed, drawn on top. */
  theirs?: number[];
  news?: string;
  more: string;
  /** The numbers in the picture, for a screen reader. */
  numbers?: string;
  then: string;
}

const BREATH = 500;

/** Your line stays. The crowd goes where it really went. */
export const reveal =
  (d: Showing): ScreenMaker =>
  ({ answers, world, next }) => {
    const c = chart(world, d);
    const mine = d.mine(answers);
    const title = typeof d.title === 'string' ? d.title : d.title(answers);
    const news = h('div', { class: 'news', 'aria-live': 'polite' });
    let running: ReturnType<typeof tween> | null = null;
    let timer = 0;
    let live = true;

    const tell = () =>
      news.replaceChildren(
        ...(d.news ? [h('p', { class: 'big' }, d.news)] : []),
        h('p', {}, d.more),
        ...(d.numbers ? [h('p', { class: 'sr' }, d.numbers)] : []),
      );
    const rest = (ms: number) => (isStill() ? Promise.resolve() : new Promise<void>((done) => (timer = window.setTimeout(done, ms))));

    async function play() {
      const now = [...mine];
      c.line('mine', mine);
      if (d.done) c.line('real', d.done);
      await c.gather(700);
      if (!live) return;
      if (d.steps) {
        await rest(BREATH);
        for (const { col, to, label } of d.steps) {
          if (!live) return;
          if (label) c.feet.children[col].textContent = label;
          const from = now[col];
          // Far falls take longer than short steps.
          running = tween(Math.min(1900, 550 + (Math.abs(to - from) / d.n) * 1700), (t) => {
            const s = 1 - (1 - t) ** 3;
            now[col] = t === 1 ? to : from + (to - from) * s;
            c.line('real', [...now]);
          });
          await running.done;
          await rest(label ? 300 : 120);
        }
      }
      if (d.stepOut && live) {
        tell();
        await c.stepOut(d.stepOut);
        return;
      }
      if (d.theirs && live) {
        running = tween(1500, (t) => c.line('theirs', d.theirs!, t));
        await running.done;
      }
      if (live) tell();
    }

    // With nothing to wait for, the words are there from the start.
    const waits = !!d.news;
    if (!waits) tell();

    return {
      el: h(
        'section',
        { class: 'scene' },
        h('div', { class: 'words' }, h('h1', { tabindex: -1 }, title), news, c.key),
        c.field,
        h('div', { class: 'bar' }, button(d.then, next)),
      ),
      start: () => void play(),
      destroy() {
        live = false;
        running?.stop();
        clearTimeout(timer);
      },
    };
  };
