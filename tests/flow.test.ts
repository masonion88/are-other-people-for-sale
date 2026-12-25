import { beforeEach, describe, expect, it, vi } from 'vitest';
import { essayUrl } from '../src/config';
import { screens, startFlow } from '../src/flow';

const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;
const sliders = () => [...document.querySelectorAll<HTMLInputElement>('input')];
const heading = () => $('h1').textContent!;
const button = (label: string) => [...document.querySelectorAll('button')].find((b) => b.textContent === label && !b.hidden);
const press = async (label: string) => {
  const b = button(label);
  if (!b) throw new Error(`No "${label}" button on "${heading()}"`);
  b.click();
  await new Promise((done) => setTimeout(done));
};
const set = (...values: number[]) =>
  values.forEach((v, i) => {
    sliders()[i].value = String(v);
    sliders()[i].dispatchEvent(new Event('input', { bubbles: true }));
  });

const toWallets = async () => {
  await press('Find me');
  await press('Yes');
  await press('Some had cash inside');
};
const toDonors = async (wallet = [70, 50, 30]) => {
  await toWallets();
  set(...wallet);
  await press('That’s my line');
  await press('Did anyone see that coming?');
  await press('Was it a fluke?');
  await press('So what can money buy?');
};
const toBlood = async (donors = 400, would = 'Yes') => {
  await toDonors();
  set(donors);
  await press('That’s my guess');
  await press('Back to you');
  await press(would);
};

beforeEach(() => {
  window.scrollTo = vi.fn() as never;
  document.body.innerHTML = '<div id="app"></div>';
  startFlow($('#app'));
});

describe('the story', () => {
  it('runs from the question to the answer', async () => {
    const seen = [heading()];
    const go = async (label: string) => (await press(label), seen.push(heading()));
    await go('Find me');
    await go('Yes');
    await go('Some had cash inside');
    set(70, 50, 30);
    await go('That’s my line');
    await go('Did anyone see that coming?');
    await go('Was it a fluke?');
    await go('So what can money buy?');
    set(640);
    await go('That’s my guess');
    await go('Back to you');
    await go('No');
    set(53, 70);
    await go('That’s my line');
    await go('What did they guess?');
    await go('So, are other people for sale?');
    await go('See my guesses');
    await go('Next');
    expect(seen).toEqual([
      'Are other people for sale?',
      'This is you, working a front desk. Someone hands you a lost wallet. Would you contact the owner?',
      'This really happened, 17,303 times.',
      'In the US, UK and Poland they tried three amounts. Draw how many of 100 contacted the owner.',
      'You drew 70, 50 and 30.',
      'You drew it going down. So did most people.',
      'It happened in 38 of 40 countries.',
      'The Red Cross invited recent donors to a local blood drive. With no reward, 5 of every 1,000 gave there. How many of 1,000 gave for a $15 gift card?',
      'You guessed 640 of 1,000.',
      'One more about you. Would you give blood for free?',
      '56 students were asked the same thing. Draw how many of 100 said yes.',
      'You said no. You guessed 53 of 100 others would.',
      'They sold each other short.',
      'Are other people for sale? Less than we think.',
      'Your guesses and the studies',
      'What this doesn’t prove',
    ]);
    expect(seen).toHaveLength(screens.length);
  });

  it('puts focus on each new heading, but not on the first', async () => {
    expect(document.activeElement).toBe(document.body);
    await press('Find me');
    expect(document.activeElement).toBe($('h1'));
  });

  it('goes back one screen, and not before the first', async () => {
    expect(button('Back')).toBeUndefined();
    await press('Find me');
    await press('Back');
    expect(heading()).toBe('Are other people for sale?');
  });

  it('keeps the page name out of the way while the crowd spells it', async () => {
    expect($('.name').hidden).toBe(true);
    await press('Find me');
    expect($('.name').hidden).toBe(false);
  });

  it('has no essay button until there is an essay to link to', () => {
    const { el } = screens.at(-1)!({ answers: null as never, world: null as never, next() {}, restart() {} });
    expect(essayUrl).toBeNull();
    expect(el.textContent).not.toContain('essay');
  });

  it('saves nothing', () => {
    expect(document.cookie).toBe('');
    expect(localStorage.length + sessionStorage.length).toBe(0);
  });
});

describe('guessing about the donors', () => {
  it.each([0, 1, 99, 100, 101, 640, 1000])('takes %i of 1,000', async (n) => {
    await toDonors();
    expect(sliders().map((s) => [s.min, s.max, s.value])).toEqual([['0', '1000', '5']]);
    set(n);
    const said = `${n.toLocaleString('en-US')} of 1,000`;
    expect(sliders()[0].getAttribute('aria-valuetext')).toBe(said);
    await press('That’s my guess');
    expect(heading()).toBe(`You guessed ${said}.`);
  });

  it('starts from the 5 who gave with no reward, which is not a guess yet', async () => {
    await toDonors();
    expect(button('That’s my guess')!.disabled).toBe(true);
    set(5);
    expect(button('That’s my guess')!.disabled).toBe(false);
  });
});

describe('drawing a line', () => {
  it('waits for every column, and accepts zero', async () => {
    await toWallets();
    set(0, 20);
    expect(button('That’s my line')!.disabled).toBe(true);
    expect($('.hint').textContent).toBe('Keep going: every column needs a guess.');
    set(0, 20, 0);
    expect(button('That’s my line')!.disabled).toBe(false);
  });

  it('names each slider for a screen reader', async () => {
    await toWallets();
    set(38, 20, 4);
    expect(sliders().map((s) => `${s.getAttribute('aria-label')}: ${s.getAttribute('aria-valuetext')}`)).toEqual([
      'with an empty wallet: 38 of 100',
      'with $13 inside: 20 of 100',
      'with $94 inside: 4 of 100',
    ]);
  });

  it('keeps your line when you come back to it, and forgets it when you start again', async () => {
    await toBlood();
    set(53, 70);
    await press('That’s my line');
    await press('Back');
    expect(sliders().map((s) => s.value)).toEqual(['53', '70']);
    await press('That’s my line');
    await press('What did they guess?');
    await press('So, are other people for sale?');
    await press('See my guesses');
    await press('Next');
    await press('Start again');
    await toWallets();
    expect(sliders().map((s) => s.value)).toEqual(['0', '0', '0']);
    expect(button('That’s my line')!.disabled).toBe(true);
  });

  /** A plot 300 wide and 100 tall, and a finger on it. */
  const finger = () => {
    const plot = $('.plot');
    const field = $('.field');
    Object.defineProperty(plot, 'clientWidth', { value: 300 });
    Object.defineProperty(plot, 'clientHeight', { value: 100 });
    plot.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 100 }) as DOMRect;
    let down = false;
    field.setPointerCapture = () => void (down = true);
    field.hasPointerCapture = () => down;
    return {
      go: (type: string, clientX: number, clientY: number) => field.dispatchEvent(new PointerEvent(type, { clientX, clientY, bubbles: true })),
      lift: () => (down = false),
    };
  };

  it('takes one drag across all the columns', async () => {
    await toWallets();
    const { go } = finger();
    go('pointerdown', 43, 30);
    go('pointermove', 150, 50);
    go('pointermove', 257, 90);
    expect(sliders().map((s) => s.value)).toEqual(['70', '50', '10']);
    expect($('.tag').textContent).toBe('70');
  });

  it('keeps the height you drew at each column, however slowly you go on to the next', async () => {
    await toWallets();
    const { go } = finger();
    go('pointerdown', 43, 10);
    const line = (from: number[], to: number[]) => {
      for (let i = 1; i <= 80; i++) go('pointermove', Math.round(from[0] + ((to[0] - from[0]) * i) / 80), Math.round(from[1] + ((to[1] - from[1]) * i) / 80));
    };
    line([43, 10], [150, 60]);
    line([150, 60], [257, 20]);
    const [a, b, c] = sliders().map((s) => Number(s.value));
    expect(Math.max(Math.abs(a - 90), Math.abs(b - 40), Math.abs(c - 80)), `${a}, ${b}, ${c}`).toBeLessThanOrEqual(5);
  });

  it('follows a finger straight up and down, off to the side of a column', async () => {
    await toWallets();
    const { go } = finger();
    go('pointerdown', 70, 90);
    for (let y = 90; y >= 20; y -= 2) go('pointermove', 70 + (y % 4 ? 1 : 0), y);
    expect(sliders()[0].value).toBe('80');
  });

  it('fills in a column that a quick swipe jumped over', async () => {
    await toWallets();
    const { go } = finger();
    go('pointerdown', 43, 20);
    go('pointermove', 257, 60);
    expect(sliders().map((s) => s.value)).toEqual(['80', '60', '40']);
  });

  it('stops at the top and the bottom, and does nothing without a press', async () => {
    await toDonors();
    const { go, lift } = finger();
    go('pointermove', 150, 50);
    expect(sliders()[0].value).toBe('5');
    go('pointerdown', 150, 50);
    expect(sliders()[0].value).toBe('500');
    go('pointermove', 150, -400);
    expect(sliders()[0].value).toBe('1000');
    go('pointermove', 150, 900);
    expect(sliders()[0].value).toBe('0');
    lift();
    go('pointermove', 150, 50);
    expect(sliders()[0].value).toBe('0');
  });
});
