import { beforeEach, describe, expect, it, vi } from 'vitest';
import { figures, per1000, show, sources, unverified, whole, type Figure } from '../src/data';
import { screens } from '../src/flow';
import { requireVerified } from '../scripts/require-verified';
import { real, theirs } from '../src/story';
import { answers, stage } from './helpers';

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
  it('all come from the data file, your guesses, or a sum of the two', async () => {
    const mine = answers([41, 38, 7], 640, [21, 88]);
    // Worked out from the figures: out of 1,000, the gaps, and the overshoots checked below.
    const derived = ['5', '8', '10', '13', '987', '26', '10.7', '62.5', '73.2', '19', '4', '12', '1,000'];
    const allowed = new Set([
      ...Object.values(figures).flatMap((f) => [show(f).replace(/[%$]/g, ''), String(f.value), String(whole(f))]),
      ...derived,
      ...['41', '38', '7', '640', '21', '88', '34', '67', '0', '100'], // guesses, and the gaps between them
      ...['1998', '2019'], // years
    ]);
    let all = '';
    for (const make of screens) {
      const { screen } = stage(make, mine);
      await new Promise((done) => setTimeout(done)); // everything is still, so reveals finish at once
      const el = screen.el;
      el.querySelector('.cites')?.remove(); // volume and page numbers
      const words = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let text = '';
      while (words.nextNode()) text += ` ${words.currentNode.textContent}`; // keep table cells apart
      all += text;
      for (const n of text.match(/\d[\d,]*(\.\d+)?/g) ?? []) expect(allowed, `${n} in "${text}"`).toContain(n.replace(/,$/, ''));
    }
    for (const said of ['It went up.', '13 did.', 'only 18%', 'only 33 of 100']) expect(all).toContain(said); // the reveals were read too
  });

  it('turns the Red Cross rates into people out of 1,000', () => {
    expect(real.donors).toEqual([5, 8, 10, 13]);
    expect(per1000(figures.gavePaid)).toBe(13);
  });

  it('has the numbers the pictures show', () => {
    expect([real.wallet, real.blood, theirs.wallet, theirs.blood]).toEqual([[46, 61, 72], [63, 73], [73, 65, 55], [33, 62]]);
    expect(figures.saidDown.value).toBeGreaterThan(50); // "so did most people"
  });

  it('works out the overshoots from the figures', () => {
    const { el } = screens.at(-1)!({ answers: null as never, world: null as never, next() {}, restart() {} });
    const f = figures;
    const over = (gf: Figure, gp: Figure, wf: Figure, wp: Figure) => Math.round(gp.value - gf.value - wp.value + wf.value);
    expect(el.textContent).toContain(
      `about ${over(f.guessedFree, f.guessedPaid, f.wouldFree, f.wouldPaid)} points among the students, ` +
        `${over(f.usGuessedFree, f.usGuessedPaid, f.usWouldFree, f.usWouldPaid)} in the US and ` +
        `${over(f.ukGuessedFree, f.ukGuessedPaid, f.ukWouldFree, f.ukWouldPaid)} in the UK`,
    );
  });
});
