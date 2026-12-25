import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setStill } from '../src/motion';
import { reveal } from '../src/screens/reveal';

const start = (guessFree: number, guessPaid: number, would = true) => {
  const next = vi.fn();
  const screen = reveal({ answers: { would: { blood: would }, guess: { bloodFree: guessFree, bloodPaid: guessPaid } }, next, restart() {} });
  document.body.replaceChildren(screen.el);
  const $ = (q: string) => document.querySelector<HTMLElement>(q)!;
  return {
    next,
    screen,
    button: () => $('.bar button'),
    see: () => ({ title: $('h1').textContent, news: $('.news').textContent, would: $('.would').textContent, wouldnt: $('.bar .side').textContent }),
  };
};

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe.each([
  ['with motion', false],
  ['with reduced motion', true],
])('the reveal %s', (_, still) => {
  beforeEach(() => setStill(still));

  it('shows your guess, then the study: free first, then $15', () => {
    const { see, button, next } = start(38, 90);
    expect(see()).toEqual({ title: 'You said yes. You guessed 38 of 100 others would.', news: '', would: '38 would', wouldnt: '62 wouldn’t' });
    vi.advanceTimersByTime(5000);
    expect(see()).toEqual({
      title: 'You said yes. You guessed 38 of 100 others would.',
      news: 'In a 1998 study of 56 students, 63% said yes.',
      would: '63 would',
      wouldnt: '37 wouldn’t',
    });
    button().click();
    expect(see()).toMatchObject({ title: 'For $15, you guessed 90 of 100.', news: '', would: '90 would' });
    vi.advanceTimersByTime(5000);
    expect(see()).toMatchObject({ news: 'In the study, 73% said yes.', would: '73 would' });
    expect(next).not.toHaveBeenCalled();
    button().click();
    expect(next).toHaveBeenCalledOnce();
  });

  it(still ? 'moves in one jump' : 'moves people over a few at a time', () => {
    const { see } = start(38, 90);
    const seen = new Set<string | null>();
    for (let t = 0; t < 4000; t += 20) {
      vi.advanceTimersByTime(20);
      seen.add(see().would);
    }
    if (still) expect([...seen]).toEqual(['38 would', '63 would']);
    else expect(seen.size).toBeGreaterThan(20);
  });

  it('says it as plainly when you said no', () => {
    expect(start(38, 90, false).see().title).toBe('You said no. You guessed 38 of 100 others would.');
  });

  it('works when the guess was exactly right', () => {
    const { see } = start(63, 73);
    vi.advanceTimersByTime(5000);
    expect(see().would).toBe('63 would');
  });

  it('lets you go on early, and nothing moves after you leave', () => {
    const { see, button, screen } = start(0, 100);
    button().click();
    vi.advanceTimersByTime(1100);
    screen.destroy!();
    const left = see().would;
    vi.advanceTimersByTime(5000);
    expect(see().would).toBe(left);
  });
});
