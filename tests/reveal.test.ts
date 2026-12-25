import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Answers } from '../src/flow';
import { setStill } from '../src/motion';
import { blood, donors, wallet, type Reveal } from '../src/rounds';
import { reveal } from '../src/screens/reveal';

const show = (spec: Reveal, answers: Answers) => {
  const next = vi.fn();
  const screen = reveal(spec)({ answers, next, restart() {} });
  document.body.replaceChildren(screen.el);
  const $ = (q: string) => document.querySelector<HTMLElement>(q)!;
  return {
    next,
    screen,
    button: () => $('.bar button'),
    see: () => ({ title: $('h1').textContent, news: $('.news').textContent, above: $('.would').textContent, below: $('.bar .side').textContent }),
    you: () => !$('.mark.yours').hidden,
  };
};
const answers = (would: boolean, guesses: Partial<Answers['guess']>): Answers => ({
  would: { wallet: would, blood: would },
  guess: { walletEmpty: null, walletCash: null, bloodFree: null, bloodPaid: null, donorsPaid: null, ...guesses },
});
const start = (bloodFree: number, bloodPaid: number, would = true) => show(blood.reveal, answers(would, { bloodFree, bloodPaid }));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe.each([
  ['with motion', false],
  ['with reduced motion', true],
])('the reveal %s', (_, still) => {
  beforeEach(() => setStill(still));

  it('shows your guess, then the study: free first, then $15', () => {
    const { see, button, next } = start(38, 90);
    expect(see()).toEqual({ title: 'Giving blood for free. You said yes. You guessed 38 of 100 others would.', news: '', above: '38 would', below: '62 wouldn’t' });
    vi.advanceTimersByTime(5000);
    expect(see()).toEqual({
      title: 'Giving blood for free. You said yes. You guessed 38 of 100 others would.',
      news: 'In a 1998 study of 56 students, 63% said yes.',
      above: '63 would',
      below: '37 wouldn’t',
    });
    button().click();
    expect(see()).toMatchObject({ title: 'Giving blood for $15. You guessed 90 of 100.', news: '', above: '90 would' });
    vi.advanceTimersByTime(5000);
    expect(see()).toMatchObject({ news: 'In the study, 73% said yes.', above: '73 would' });
    expect(next).not.toHaveBeenCalled();
    button().click();
    expect(next).toHaveBeenCalledOnce();
  });

  it(still ? 'moves in one jump' : 'moves people over a few at a time', () => {
    const { see } = start(38, 90);
    const seen = new Set<string | null>();
    for (let t = 0; t < 4000; t += 20) {
      vi.advanceTimersByTime(20);
      seen.add(see().above);
    }
    if (still) expect([...seen]).toEqual(['38 would', '63 would']);
    else expect(seen.size).toBeGreaterThan(20);
  });

  it('says it as plainly when you said no', () => {
    expect(start(38, 90, false).see().title).toBe('Giving blood for free. You said no. You guessed 38 of 100 others would.');
  });

  it('works when the guess was exactly right', () => {
    const { see } = start(63, 73);
    vi.advanceTimersByTime(5000);
    expect(see().above).toBe('63 would');
  });

  it('lets you go on early, and nothing moves after you leave', () => {
    const { see, button, screen } = start(0, 100);
    button().click();
    vi.advanceTimersByTime(1100);
    screen.destroy!();
    const left = see().above;
    vi.advanceTimersByTime(5000);
    expect(see().above).toBe(left);
  });

  it('counts the Red Cross round out of 1,000', () => {
    const { see } = show(donors.reveal, answers(true, { donorsPaid: 40 }));
    expect(see()).toEqual({ title: 'With a $15 gift card. You guessed 40 of 1,000.', news: '', above: '40 gave', below: '960 didn’t' });
    vi.advanceTimersByTime(5000);
    expect(see()).toMatchObject({
      news: 'About 13 did. The gift card more than doubled it, and 987 still didn’t give blood at that drive.',
      above: '13 gave',
      below: '987 didn’t',
    });
  });

  it('plays the wallet round: empty, then $13, then three countries with $94', () => {
    const { see, you, button, next } = show(wallet.reveal, answers(false, { walletEmpty: 70, walletCash: 30 }));
    expect(see()).toEqual({ title: 'An empty wallet. You said no. You guessed 70 of 100 others would.', news: '', above: '70 did', below: '30 didn’t' });
    vi.advanceTimersByTime(5000);
    expect(see()).toMatchObject({ news: '40 did, in a 2019 study of 17,303 wallets in 40 countries.', above: '40 did', below: '60 didn’t' });
    button().click();
    expect(see()).toMatchObject({ title: 'A wallet with about $13. You guessed 30 of 100.', above: '30 did' });
    vi.advanceTimersByTime(5000);
    expect(see()).toMatchObject({ news: '51 did.', above: '51 did' });
    button().click();
    expect(see().title).toBe('In the US, the UK and Poland. They also tried about $94.');
    expect(you()).toBe(false); // you made no guess here
    const seen = new Set<string | null>();
    for (let t = 0; t < 9000; t += 20) {
      vi.advanceTimersByTime(20);
      seen.add(see().above);
    }
    expect([...seen]).toEqual(expect.arrayContaining(['46 did', '61 did', '72 did']));
    expect(see()).toMatchObject({ news: 'There, 46 did when it was empty, 61 with $13 and 72 with $94.', above: '72 did', below: '28 didn’t' });
    expect(next).not.toHaveBeenCalled();
    button().click();
    expect(next).toHaveBeenCalledOnce();
  });
});
