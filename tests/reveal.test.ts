import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screens } from '../src/flow';
import { setStill } from '../src/motion';
import { answers, stage } from './helpers';

const [wallet, guessers, donors, blood, shorted] = [4, 5, 8, 11, 12].map((i) => screens[i]);
const tags = (name: string) => [...document.querySelectorAll(`.tag.${name}`)].map((t) => t.textContent);

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  setStill(true);
});

describe.each([
  ['with motion', false],
  ['with reduced motion', true],
])('the reveals %s', (_, still) => {
  beforeEach(() => setStill(still));

  it('keeps your line and moves the crowd to what happened', async () => {
    const { $, lit } = stage(wallet, answers([70, 50, 30]));
    expect($('h1').textContent).toBe('You drew 70, 50 and 30.');
    expect($('.news').textContent).toBe(''); // no answer yet
    await vi.advanceTimersByTimeAsync(9000);
    expect(tags('mine')).toEqual(['70', '50', '30']);
    expect(tags('real')).toEqual(['46', '61', '72']);
    expect([0, 1, 2].map((g) => lit[g].at(-1))).toEqual([46, 61, 72]);
    expect($('.news').textContent).toContain('It went up.');
    expect($('.news .sr').textContent).toBe('46 of 100 with an empty wallet, 61 with $13, 72 with $94.');
  });

  it('drops the donors to 5, then climbs with the gift card to 13, who step out', async () => {
    const { $, lit } = stage(donors, answers(undefined, 1000));
    expect($('h1').textContent).toBe('You guessed 1,000 of 1,000.');
    const seen = [$('.feet').textContent];
    for (let t = 0; t < 12_000; t += 20) {
      await vi.advanceTimersByTimeAsync(20);
      if (seen.at(-1) !== $('.feet').textContent) seen.push($('.feet').textContent);
    }
    expect(tags('real')).toEqual(['13']);
    expect(lit[0][0]).toBe(1000);
    expect(lit[0].at(-1)).toBe(13);
    expect(Math.min(...lit[0])).toBeGreaterThanOrEqual(5);
    expect($('.feet').textContent).toBe('$15 gift card');
    if (!still) expect(seen).toEqual(['$15 gift card', 'No reward', '$5 gift card', '$10 gift card', '$15 gift card']);
    expect($('.news').textContent).toBe('13 did.Money did work: 5 became 13. The other 987 didn’t give at that drive.');
    expect($('.field').classList.contains('out')).toBe(true);
  });

  it(still ? 'moves in one jump' : 'moves a little at a time', async () => {
    const { lit } = stage(blood, answers(undefined, undefined, [10, 95]));
    await vi.advanceTimersByTimeAsync(9000);
    const steps = new Set(lit[0]).size;
    if (still) expect(steps).toBe(2);
    else expect(steps).toBeGreaterThan(20);
    expect([lit[0].at(-1), lit[1].at(-1)]).toEqual([63, 73]);
  });

  it('works when the guess was exactly right', async () => {
    stage(blood, answers(undefined, undefined, [63, 73]));
    await vi.advanceTimersByTimeAsync(9000);
    expect(tags('real')).toEqual(['63', '73']);
  });

  it('adds what people in the studies guessed', async () => {
    const first = stage(guessers, answers());
    expect(first.$('.news').textContent).toContain('only 18% said it would go up.');
    await vi.advanceTimersByTimeAsync(5000);
    expect(tags('real')).toEqual(['46', '61', '72']);
    expect(tags('theirs')).toEqual(['73', '65', '55']);
    stage(shorted, answers());
    await vi.advanceTimersByTimeAsync(5000);
    expect(tags('theirs')).toEqual(['33', '62']);
  });
});

describe('your own answers and lines', () => {
  it.each([[true, 'You said yes. You guessed 53 of 100 others would.'], [false, 'You said no. You guessed 53 of 100 others would.']])(
    'uses your answer about blood: %s',
    (would, text) => expect(stage(blood, answers(undefined, undefined, undefined, would)).$('h1').textContent).toBe(text),
  );

  it.each([
    [[70, 50, 30], 'You drew it going down. So did most people.'],
    [[30, 50, 70], 'You drew it going up. Most people drew it going down.'],
    [[50, 90, 50], 'You ended where you started. Most people drew it going down.'],
  ])('compares the way you drew %j', (line, text) => expect(stage(guessers, answers(line)).$('h1').textContent).toBe(text));
});

it('lets you go on early, and nothing moves after you leave', async () => {
  setStill(false);
  const { $, next, screen, lit } = stage(donors, answers(undefined, 900));
  await vi.advanceTimersByTimeAsync(1100);
  $('.bar').querySelector('button')!.click();
  expect(next).toHaveBeenCalledOnce();
  screen.destroy!();
  const left = lit[0].length;
  await vi.advanceTimersByTimeAsync(9000);
  expect(lit[0]).toHaveLength(left);
});

it('lights 38 of the 40 countries', async () => {
  const { lit } = stage(screens[6], answers());
  await vi.advanceTimersByTimeAsync(9000);
  const full = Object.values(lit).filter((l) => l.at(-1)! > 100);
  expect([Object.keys(lit).length, full.length]).toEqual([40, 38]);
});
