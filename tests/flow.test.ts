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

beforeEach(() => {
  window.scrollTo = vi.fn() as never;
  document.body.innerHTML = '<div id="app"></div>';
  startFlow($('#app'));
});

describe('the flow', () => {
  it('has six screens', () => expect(screens).toHaveLength(6));

  it('asks you first, then asks about the crowd', async () => {
    expect(heading()).toBe('Would you give blood for free?');
    await press('No');
    expect(heading()).toContain('for free?');
    drag(38);
    await press('Next');
    expect(heading()).toContain('for $15?');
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
    expect(heading()).toBe('Would you give blood for free?');
  });

  it('puts focus on each new heading', async () => {
    await press('Yes');
    expect(document.activeElement).toBe($('h1'));
  });

  it('says the guess in words for a screen reader', async () => {
    await press('Yes');
    drag(38);
    expect($('input').getAttribute('aria-valuetext')).toBe('38 of 100 would');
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
    await press('Now for $15');
    await press('Next');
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
