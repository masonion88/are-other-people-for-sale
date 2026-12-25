import { beforeEach, describe, expect, it, vi } from 'vitest';
import { figures, per1000, show, sources, unverified, type Figure } from '../src/data';
import { screens } from '../src/flow';
import { requireVerified } from '../scripts/require-verified';

beforeEach(() => {
  window.scrollTo = vi.fn() as never;
});

describe('the data file', () => {
  it('gives every number a source, a place in it and a note on who checked', () => {
    for (const f of Object.values(figures)) {
      expect(sources[f.source]).toBeDefined();
      expect(f.where).not.toBe('');
      expect(typeof f.verified).toBe('boolean');
      if (f.verified) expect(f.checked).not.toBe('');
    }
  });
});

describe('the build block', () => {
  const run = (all: Record<string, Figure>) => {
    const error = vi.fn();
    (requireVerified(all).buildStart as () => void).call({ error });
    return error;
  };

  it('stops a build and names the number', () => {
    const error = run({ ...figures, wouldPaid: { ...figures.wouldPaid, verified: false } });
    expect(error).toHaveBeenCalledOnce();
    expect(error.mock.calls[0][0]).toContain('wouldPaid');
  });

  it('lets a fully checked file through', () => {
    expect(run({ a: { ...figures.wouldPaid, verified: true } })).not.toHaveBeenCalled();
  });

  it('treats anything but true as unverified', () => {
    expect(unverified({ a: { ...figures.wouldPaid, verified: 'yes' as never } })).toEqual(['a']);
  });
});

/** Above the line plus below it is always everyone. */
function checkCount(el: HTMLElement) {
  const count = (q: string) => Number(el.querySelector(q)!.textContent!.replace(/,/g, ''));
  if (el.querySelector('.side')) expect(count('.side.would b') + count('.bar .side b')).toBe(total(el));
}
const total = (el: HTMLElement) => (/of 1,000/.test(el.textContent!) ? 1000 : 100);

/** Press through every step of a reveal and collect what it says. Other screens have one step. */
function readThrough(el: HTMLElement) {
  if (!el.querySelector('.news')) return '';
  let text = '';
  for (let i = 0; i < 4; i++) {
    vi.advanceTimersByTime(8000);
    checkCount(el);
    text += ['h1', '.news', '.side.would', '.bar button'].map((q) => ` ${el.querySelector(q)!.textContent}`).join('');
    el.querySelector<HTMLButtonElement>('.bar button')!.click();
  }
  return text;
}

describe('numbers on the page', () => {
  it('all come from the data file, the guess, or a count of 100', () => {
    vi.useFakeTimers();
    const answers = { would: { wallet: true, blood: true }, guess: { walletEmpty: 41, walletCash: 38, bloodFree: 41, bloodPaid: 88, donorsPaid: 88 } };
    const derived = ['10', '10.7', '62.5', '73.2', '19', '4', '12', '5', '13', '987', '1,000', '11']; // worked out from the figures; checked below
    const allowed = new Set([
      ...Object.values(figures).flatMap((f) => [show(f).replace(/[%$]/g, ''), String(f.value)]),
      ...derived,
      ...['0', '41', '38', '88', '47', '3', '100'],
      ...['1998', '2019'], // years
    ]);
    let all = '';
    for (const make of screens) {
      const { el } = make({ answers, next() {}, restart() {} });
      const steps = readThrough(el);
      checkCount(el);
      el.querySelector('.bar .side')?.remove(); // the rest of the crowd
      el.querySelector('.cites')?.remove(); // volume and page numbers
      const words = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let text = steps;
      while (words.nextNode()) text += ` ${words.currentNode.textContent}`; // keep table cells apart
      const found = text.match(/\d[\d,]*(\.\d+)?/g) ?? [];
      all += text;
      for (const n of found.map((n) => n.replace(/,$/, ''))) expect(allowed, `${n} in "${text}"`).toContain(n);
    }
    expect(all).toContain('72 with $94'); // the last step was read too
    vi.useRealTimers();
  });

  it('turns the Red Cross rates into people out of 1,000', () => {
    expect(per1000(figures.gaveFree)).toBe(5);
    expect(per1000(figures.gavePaid)).toBe(13);
    expect(figures.gavePaid.value / figures.gaveFree.value).toBeGreaterThan(2); // "more than doubled"
  });

  it('works out the overshoots from the figures', () => {
    const { el } = screens.at(-1)!({ answers: null as never, next() {}, restart() {} });
    const f = figures;
    const over = (gf: Figure, gp: Figure, wf: Figure, wp: Figure) => Math.round(gp.value - gf.value - wp.value + wf.value);
    expect(el.textContent).toContain(
      `about ${over(f.guessedFree, f.guessedPaid, f.wouldFree, f.wouldPaid)} points among the students, ` +
        `${over(f.usGuessedFree, f.usGuessedPaid, f.usWouldFree, f.usWouldPaid)} in the US and ` +
        `${over(f.ukGuessedFree, f.ukGuessedPaid, f.ukWouldFree, f.ukWouldPaid)} in the UK`,
    );
  });
});
