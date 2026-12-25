import { vi } from 'vitest';
import type { Answers, Screen, ScreenMaker } from '../src/flow';
import type { World } from '../src/world/world';

/** A crowd that draws nothing and remembers how many it was told to light. */
export function stubWorld() {
  const lit: Record<number, number[]> = {};
  const world = {
    el: document.createElement('canvas'),
    view: () => ({ w: 360, h: 740, dpr: 1 }),
    show: vi.fn(async () => {}),
    level: (g: number, to: number) => void (lit[g] ??= []).push(to),
    wave: 0, orange: false, ripple: false, onfit: null,
    you: () => ({ x: 0, y: 0 }),
    hide() {},
  } satisfies World;
  return { world, lit };
}

export const answers = (wallet = [70, 50, 30], donors = 400, blood = [53, 70], would = true): Answers => ({
  would: { wallet: would, blood: would },
  guess: { wallet, donors, blood },
});

/** Puts one scene on the page by itself. */
export function stage(make: ScreenMaker, given: Answers) {
  const next = vi.fn();
  const { world, lit } = stubWorld();
  const screen: Screen = make({ answers: given, world, next, restart() {} });
  document.body.replaceChildren(screen.el);
  screen.start?.();
  return { screen, next, lit, $: (q: string) => document.querySelector<HTMLElement>(q)! };
}
