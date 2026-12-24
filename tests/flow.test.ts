import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screens, startFlow } from '../src/flow';

const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;
const heading = () => $('h1').textContent!;
const press = (label: string) => {
  const button = [...document.querySelectorAll('button')].find((b) => b.textContent === label && !b.hidden);
  if (!button) throw new Error(`No "${label}" button on "${heading()}"`);
  button.click();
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
  it('has seven screens', () => expect(screens).toHaveLength(7));

  it('asks you first, then asks about the crowd', () => {
    expect(heading()).toBe('Would you give blood for free?');
    press('Yes');
    expect(heading()).toBe('Would you give blood for $15?');
    press('No');
    expect(heading()).toContain('for free?');
    drag(38);
    press('Next');
    expect(heading()).toContain('for $15?');
  });

  it('waits for a guess before moving on, and accepts zero as one', () => {
    press('Yes');
    press('Yes');
    const next = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Next')!;
    expect(next.disabled).toBe(true);
    drag(4);
    drag(0);
    expect(next.disabled).toBe(false);
  });

  it('goes back one screen, and not before the first', () => {
    expect([...document.querySelectorAll('button')].find((b) => b.textContent === 'Back')!.hidden).toBe(true);
    press('Yes');
    press('Back');
    expect(heading()).toBe('Would you give blood for free?');
  });

  it('puts focus on each new heading', () => {
    press('Yes');
    expect(document.activeElement).toBe($('h1'));
  });

  it('says the guess in words for a screen reader', () => {
    press('Yes');
    press('Yes');
    drag(38);
    expect($('input').getAttribute('aria-valuetext')).toBe('38 of 100 would');
  });
});
