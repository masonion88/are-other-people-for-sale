import { h } from './dom';
import { isStill, onMotionChange, setStill, systemStill } from './motion';
import { answer } from './scenes/answer';
import { ask } from './scenes/ask';
import { countries } from './scenes/countries';
import { draw } from './scenes/draw';
import { end } from './scenes/end';
import { everyone } from './scenes/everyone';
import { gap } from './scenes/gap';
import { opening } from './scenes/opening';
import { reveal } from './scenes/reveal';
import * as story from './story';
import { WALLET } from './world/art';
import { createWorld, type World } from './world/world';

/** Everything the page knows about you. It lives here until you leave or refresh. */
export interface Answers {
  /** About you. */
  would: { wallet: boolean | null; blood: boolean | null };
  /** About other people: one number for each column you drew. */
  guess: { wallet: number[] | null; donors: number | null; blood: number[] | null };
}

export interface Ctx {
  answers: Answers;
  world: World;
  next(): void;
  restart(): void;
}

export interface Screen {
  el: HTMLElement;
  /** Runs once the scene is on the page and can be measured. */
  start?(): void;
  destroy?(): void;
  /** A page of reading, with no crowd behind it. */
  page?: boolean;
}

export type ScreenMaker = (ctx: Ctx) => Screen;

const wallets = [WALLET, WALLET + 1, WALLET + 2];

export const screens: ScreenMaker[] = [
  opening,

  ask('wallet', story.askWallet, true),
  everyone,
  draw({
    ...story.drawWallet, columns: story.columns.wallet, n: 100, start: [0, 0, 0], things: wallets,
    keep: (a, v) => (a.guess.wallet = v), kept: (a) => a.guess.wallet,
  }),
  reveal({
    ...story.showWallet, columns: story.columns.wallet, n: 100, things: wallets,
    mine: (a) => a.guess.wallet ?? [0, 0, 0], steps: story.real.wallet.map((to, col) => ({ col, to })),
  }),
  reveal({
    ...story.guessers, columns: story.columns.wallet, n: 100, things: wallets,
    mine: (a) => a.guess.wallet ?? [0, 0, 0], done: story.real.wallet, theirs: story.theirs.wallet,
  }),
  countries,

  draw({
    ...story.drawDonors, columns: story.columns.donors, n: 1000, start: [story.real.donors[0]],
    keep: (a, [v]) => (a.guess.donors = v), kept: (a) => (a.guess.donors === null ? null : [a.guess.donors]),
  }),
  reveal({
    ...story.showDonors, columns: story.columns.donors, n: 1000,
    mine: (a) => [a.guess.donors ?? 0], stepOut: story.real.donors[3], steps: story.real.donors.map((to, i) => ({ col: 0, to, label: story.showDonors.steps[i] })),
  }),

  ask('blood', story.askBlood),
  draw({
    ...story.drawBlood, columns: story.columns.blood, n: 100, start: [0, 0],
    keep: (a, v) => (a.guess.blood = v), kept: (a) => a.guess.blood,
  }),
  reveal({
    ...story.showBlood, columns: story.columns.blood, n: 100,
    mine: (a) => a.guess.blood ?? [0, 0], steps: story.real.blood.map((to, col) => ({ col, to })),
  }),
  reveal({
    ...story.shorted, columns: story.columns.blood, n: 100,
    mine: (a) => a.guess.blood ?? [0, 0], done: story.real.blood, theirs: story.theirs.blood,
  }),

  answer,
  gap,
  end,
];

const blank = (): Answers => ({ would: { wallet: null, blood: null }, guess: { wallet: null, donors: null, blood: null } });

export function startFlow(root: HTMLElement) {
  const world = createWorld();
  let at = 0;
  let current: Screen | null = null;
  let answers = blank();

  const back = h('button', { type: 'button', class: 'quiet', click: () => go(at - 1) }, 'Back');
  const hold = h('button', { type: 'button', class: 'quiet', click: () => setStill(!isStill()) });
  const name = h('p', { class: 'name' }, story.title);
  const main = h('main');
  root.replaceChildren(world.el, h('header', {}, name, h('div', { class: 'tools' }, hold, back)), main);

  // If the system already asks for less motion, nothing moves and there is nothing to pause.
  const labelHold = () => {
    hold.textContent = isStill() ? 'Move again' : 'Hold still';
    hold.hidden = systemStill();
  };
  onMotionChange(labelHold);
  onMotionChange(() => root.classList.toggle('still', isStill()));
  labelHold();

  function go(to: number, moveFocus = true) {
    current?.destroy?.();
    world.onfit = null;
    at = Math.max(0, Math.min(screens.length - 1, to));
    current = screens[at]({
      answers,
      world,
      next: () => go(at + 1),
      restart: () => {
        answers = blank();
        go(0);
      },
    });
    back.hidden = at === 0;
    name.hidden = at === 0; // the crowd is spelling it out
    root.classList.toggle('reading', !!current.page);
    main.replaceChildren(current.el);
    window.scrollTo(0, 0);
    world.hide(!!current.page);
    current.start?.();
    // Each scene starts at its heading, so a screen reader reads the new question.
    if (moveFocus) main.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  }

  go(0, false);
}
