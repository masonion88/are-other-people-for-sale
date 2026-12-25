import { beforeEach, describe, expect, it, vi } from 'vitest';
import { essayUrl } from '../src/config';
import { screens, startFlow } from '../src/flow';

const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;
const heading = () => $('h1').textContent!;
const press = async (label: string) => {
  const button = [...document.querySelectorAll('button')].find((b) => b.textContent === label && !b.hidden);
  if (!button) throw new Error(`No "${label}" button on "${heading()}"`);
  button.click();
  await new Promise((done) => setTimeout(done)); // you step off the line first
};
const drag = (n: number) => {
  const slider = $<HTMLInputElement>('input');
  slider.value = String(n);
  slider.dispatchEvent(new Event('input', { bubbles: true }));
};

const playWallet = async () => {
  await press('Yes');
  drag(38);
  await press('Next');
  drag(50);
  await press('Next');
  await press('Now with $13');
  await press('And with $94?');
  await press('Next');
};
const playBlood = async () => {
  await press('Yes');
  drag(38);
  await press('Next');
  drag(50);
  await press('Next');
  await press('Now for $15');
  await press('Next');
};
const playDonors = async () => {
  drag(40);
  await press('Next');
  await press('Next');
};

beforeEach(() => {
  window.scrollTo = vi.fn() as never;
  document.body.innerHTML = '<div id="app"></div>';
  startFlow($('#app'));
});

describe('the flow', () => {
  it('has twelve screens', () => expect(screens).toHaveLength(12));

  it('asks you first, then asks about the crowd', async () => {
    expect(heading()).toBe('You work a front desk and someone hands you a lost wallet. Would you contact the owner?');
    await press('No');
    expect(heading()).toBe('Researchers handed lost wallets to people at front desks. How many of 100 contacted the owner when it was empty?');
    drag(38);
    await press('Next');
    expect(heading()).toBe('How many of 100 did when it had about $13 in it?');
  });

  it('goes from the wallet to the blood questions', async () => {
    await playWallet();
    expect(heading()).toBe('Would you give blood for free?');
    await press('Yes');
    expect(heading()).toBe('How many of these 100 people would give blood for free?');
    drag(38);
    expect($('input').getAttribute('aria-valuetext')).toBe('38 of 100 would');
    await press('Next');
    expect(heading()).toBe('How many of these 100 people would give blood for $15?');
  });

  it('ends the questions with 1,000 people, starting from the 5 who gave with no reward', async () => {
    await playWallet();
    await playBlood();
    expect(heading()).toContain('How many of 1,000 did when the flyer offered a $15 gift card?');
    const slider = $<HTMLInputElement>('input');
    expect([slider.min, slider.max, slider.value]).toEqual(['0', '100', '5']);
    expect($('.bar').textContent).toContain('995 didn’t');
    expect($<HTMLButtonElement>('.bar button').disabled).toBe(true); // 5 is where it starts, not your guess
    drag(40);
    expect(slider.getAttribute('aria-valuetext')).toBe('40 of 1,000 gave');
    expect($('.bar').textContent).toContain('960 didn’t');
    await press('Next');
    expect(heading()).toBe('With a $15 gift card. You guessed 40 of 1,000.');
  });

  it('waits for a guess before moving on, and accepts zero as one', async () => {
    await press('Yes');
    const next = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Next')!;
    expect(next.disabled).toBe(true);
    drag(4);
    drag(0);
    expect(next.disabled).toBe(false);
  });

  it('goes back one screen, and not before the first', async () => {
    expect([...document.querySelectorAll('button')].find((b) => b.textContent === 'Back')!.hidden).toBe(true);
    await press('Yes');
    await press('Back');
    expect(heading()).toContain('Would you contact the owner?');
  });

  it('puts focus on each new heading', async () => {
    await press('Yes');
    expect(document.activeElement).toBe($('h1'));
  });

  it('says the guess in words for a screen reader', async () => {
    await press('Yes');
    drag(38);
    expect($('input').getAttribute('aria-valuetext')).toBe('38 of 100 did');
  });

  it('keeps your guess when you come back to it, and forgets it when you start again', async () => {
    await press('Yes');
    drag(38);
    await press('Next');
    await press('Back');
    expect($<HTMLInputElement>('input').value).toBe('38');
    await press('Next');
    drag(50);
    await press('Next');
    await press('Now with $13');
    await press('And with $94?');
    await press('Next');
    await playBlood();
    await playDonors();
    await press('Next');
    expect(heading()).toBe('What this doesn’t prove');
    await press('Start again');
    await press('Yes');
    expect($<HTMLInputElement>('input').value).toBe('0');
  });

  it('lets a finger scroll past the crowd without making a guess', async () => {
    await press('Yes');
    const slider = $<HTMLInputElement>('input');
    slider.getBoundingClientRect = () => ({ left: 0, width: 144 }) as DOMRect;
    const finger = (type: string, clientX: number, clientY: number) =>
      $('canvas').dispatchEvent(new PointerEvent(type, { clientX, clientY, pointerType: 'touch', isPrimary: true, bubbles: true }));

    finger('pointerdown', 60, 60);
    finger('pointermove', 62, 90);
    finger('pointercancel', 62, 90);
    expect($<HTMLButtonElement>('.bar button').disabled).toBe(true);

    finger('pointerdown', 60, 60);
    finger('pointermove', 72, 61);
    finger('pointerup', 72, 61);
    expect(slider.value).toBe('50');

    finger('pointerdown', 92, 60);
    finger('pointerup', 92, 60);
    expect(slider.value).toBe('70');
  });

  it('has no essay button until there is an essay to link to', async () => {
    const { el } = screens.at(-1)!({ answers: null as never, next() {}, restart() {} });
    expect(essayUrl).toBeNull();
    expect(el.textContent).not.toContain('essay');
  });

  it('saves nothing', () => {
    expect(document.cookie).toBe('');
    expect(localStorage.length + sessionStorage.length).toBe(0);
  });
});
