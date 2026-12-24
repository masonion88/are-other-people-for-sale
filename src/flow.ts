import { h } from './dom';
import { ask } from './screens/ask';
import { guess } from './screens/guess';
import { reveal } from './screens/reveal';
import { gap } from './screens/gap';
import { end } from './screens/end';

/** Everything the page knows about you. It lives here until you leave or refresh. */
export interface Answers {
  wouldFree: boolean | null;
  wouldPaid: boolean | null;
  guessFree: number;
  guessPaid: number;
}

export interface Ctx {
  answers: Answers;
  next(): void;
  restart(): void;
}

export interface Screen {
  el: HTMLElement;
  destroy?(): void;
}

export type ScreenMaker = (ctx: Ctx) => Screen;

export const screens: ScreenMaker[] = [
  ask('free'),
  ask('paid'),
  guess('free'),
  guess('paid'),
  reveal,
  gap,
  end,
];

const blank = (): Answers => ({ wouldFree: null, wouldPaid: null, guessFree: 0, guessPaid: 0 });

export function startFlow(root: HTMLElement) {
  let at = 0;
  let current: Screen | null = null;
  let answers = blank();

  const back = h('button', { type: 'button', class: 'quiet', click: () => go(at - 1) }, 'Back');
  const main = h('main');
  root.replaceChildren(h('header', {}, h('p', { class: 'name' }, 'Are other people for sale?'), back), main);

  function go(to: number, moveFocus = true) {
    current?.destroy?.();
    at = Math.max(0, Math.min(screens.length - 1, to));
    current = screens[at]({
      answers,
      next: () => go(at + 1),
      restart: () => {
        answers = blank();
        go(0);
      },
    });
    main.replaceChildren(current.el);
    back.hidden = at === 0;
    window.scrollTo(0, 0);
    // Each screen starts at its heading, so a screen reader reads the new question.
    if (moveFocus) main.querySelector<HTMLElement>('h1')?.focus();
  }

  go(0, false);
}
