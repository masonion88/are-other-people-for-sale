import { h } from './dom';
import { isStill, onMotionChange, setStill, systemStill } from './motion';
import { blood, donors, wallet } from './rounds';
import { ask } from './screens/ask';
import { guess } from './screens/guess';
import { reveal } from './screens/reveal';
import { gap } from './screens/gap';
import { end } from './screens/end';

/** The yes or no questions, about you. */
export type Question = 'wallet' | 'blood';
/** The guesses, about other people. */
export type Guess = 'walletEmpty' | 'walletCash' | 'bloodFree' | 'bloodPaid' | 'donorsPaid';

/** Everything the page knows about you. It lives here until you leave or refresh. */
export interface Answers {
  would: Record<Question, boolean | null>;
  guess: Record<Guess, number | null>;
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
  ask(wallet.ask),
  guess(wallet.empty),
  guess(wallet.cash),
  reveal(wallet.reveal),

  ask(blood.ask),
  guess(blood.free),
  guess(blood.paid),
  reveal(blood.reveal),

  guess(donors.paid),
  reveal(donors.reveal),

  gap,
  end,
];

const blank = (): Answers => ({
  would: { wallet: null, blood: null },
  guess: { walletEmpty: null, walletCash: null, bloodFree: null, bloodPaid: null, donorsPaid: null },
});

export function startFlow(root: HTMLElement) {
  let at = 0;
  let current: Screen | null = null;
  let answers = blank();

  const back = h('button', { type: 'button', class: 'quiet', click: () => go(at - 1) }, 'Back');
  const hold = h('button', { type: 'button', class: 'quiet', click: () => setStill(!isStill()) });
  const main = h('main');
  root.replaceChildren(
    h('header', {}, h('p', { class: 'name' }, 'Are other people for sale?'), h('div', { class: 'tools' }, hold, back)),
    main,
  );

  // If the system already asks for less motion, nothing moves and there is nothing to pause.
  const labelHold = () => {
    hold.textContent = isStill() ? 'Move again' : 'Hold still';
    hold.hidden = systemStill();
  };
  onMotionChange(labelHold);
  labelHold();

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
