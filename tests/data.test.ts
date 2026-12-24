import { beforeEach, describe, expect, it, vi } from 'vitest';
import { figures, show, sources, unverified, type Figure } from '../src/data';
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

describe('numbers on the page', () => {
  it('all come from the data file, the guess, or a count of 100', () => {
    const answers = { wouldFree: true, wouldPaid: true, guessFree: 41, guessPaid: 88 };
    const derived = ['10', '10.7', '62.5', '73.2', '19', '4', '12']; // worked out from the figures; checked below
    const allowed = new Set([
      ...Object.values(figures).flatMap((f) => [show(f).replace(/[%$]/g, ''), String(f.value)]),
      ...derived,
      ...['0', '41', '88', '47', '100'],
      ...['1998', '2019'], // years
    ]);
    for (const make of screens) {
      const { el } = make({ answers: { ...answers }, next() {}, restart() {} });
      el.querySelector('.cites')?.remove(); // volume and page numbers
      const words = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let text = '';
      while (words.nextNode()) text += ` ${words.currentNode.textContent}`; // keep table cells apart
      const found = text.match(/\d[\d,]*(\.\d+)?/g) ?? [];
      for (const n of found.map((n) => n.replace(/,$/, ''))) expect(allowed, `${n} in "${text}"`).toContain(n);
    }
  });

  it('works out the overshoots from the figures', () => {
    const { el } = screens[6]({ answers: null as never, next() {}, restart() {} });
    const f = figures;
    const over = (gf: Figure, gp: Figure, wf: Figure, wp: Figure) => Math.round(gp.value - gf.value - wp.value + wf.value);
    expect(el.textContent).toContain(
      `about ${over(f.guessedFree, f.guessedPaid, f.wouldFree, f.wouldPaid)} points among the students, ` +
        `${over(f.usGuessedFree, f.usGuessedPaid, f.usWouldFree, f.usWouldPaid)} in the US and ` +
        `${over(f.ukGuessedFree, f.ukGuessedPaid, f.ukWouldFree, f.ukWouldPaid)} in the UK`,
    );
  });
});
