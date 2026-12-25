import { afterEach, describe, expect, it, vi } from 'vitest';
import { siteAddress } from '../src/config';
import { figures, per1000, show, whole } from '../src/data';
import type { Answers } from '../src/flow';
import { gap } from '../src/screens/gap';
import { drawGuesses, shareOrSave } from '../src/share';

const guess: Answers['guess'] = { walletEmpty: 91, walletCash: 92, bloodFree: 93, bloodPaid: 94, donorsPaid: 95 };
const picture = new Blob(['png'], { type: 'image/png' });
const settle = () => new Promise((done) => setTimeout(done));

afterEach(() => {
  vi.restoreAllMocks();
  for (const name of ['share', 'canShare']) Reflect.deleteProperty(navigator, name);
});

/** A canvas that only remembers the words written on it. */
function listen() {
  const words: string[] = [];
  const ctx = new Proxy({}, { get: (_, name) => (name === 'fillText' ? (text: string) => words.push(text) : () => {}), set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) => done(picture));
  return words;
}

const menu = (share: () => Promise<void>) => Object.assign(navigator, { canShare: () => true, share: vi.fn(share) });
const watchSave = () => {
  Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL() {} });
  return vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
};

describe('the picture', () => {
  it('shows all five guesses and where to play', async () => {
    const words = listen();
    expect(await drawGuesses(guess)).toBe(picture);
    for (const n of Object.values(guess)) expect(words.join(' ')).toContain(`: ${n}`);
    expect(words).toContain(siteAddress);
  });

  it('never shows an answer', async () => {
    const words = listen();
    await drawGuesses(guess);
    const numbers = words.join(' ').match(/\$?\d[\d,]*/g)!;
    const asked = ['100', '1,000', show(figures.walletMoney), show(figures.payment), show(figures.giftCard)];
    expect(numbers.filter((n) => !asked.includes(n)).sort()).toEqual(Object.values(guess).map(String).sort());
    const { walletEmpty, walletCash, wouldFree, wouldPaid, gavePaid } = figures;
    for (const answer of [walletEmpty, walletCash, wouldFree, wouldPaid].map(whole).concat(per1000(gavePaid)))
      expect(numbers).not.toContain(String(answer));
  });
});

describe('sending it', () => {
  it('opens the share menu where there is one', async () => {
    const { share } = menu(async () => {});
    const save = watchSave();
    expect(await shareOrSave(picture)).toBe('shared');
    expect(share).toHaveBeenCalledOnce();
    expect(save).not.toHaveBeenCalled();
  });

  it('does nothing more if you close the menu', async () => {
    menu(() => Promise.reject(new DOMException('', 'AbortError')));
    const save = watchSave();
    expect(await shareOrSave(picture)).toBe('closed');
    expect(save).not.toHaveBeenCalled();
  });

  it('saves the picture if there is no menu, or it fails', async () => {
    const save = watchSave();
    expect(await shareOrSave(picture)).toBe('saved');
    menu(() => Promise.reject(new DOMException('', 'NotAllowedError')));
    expect(await shareOrSave(picture)).toBe('saved');
    expect(save).toHaveBeenCalledTimes(2);
  });

  it('says so when it saves, and when it can’t', async () => {
    const press = async () => {
      const { el } = gap({ answers: { would: { wallet: true, blood: true }, guess }, next() {}, restart() {} });
      const button = [...el.querySelectorAll('button')].find((b) => b.textContent === 'Save my guesses')!;
      button.click();
      await settle();
      return el.querySelector('.note')!.textContent;
    };
    expect(await press()).toBe('This browser can’t make the image.'); // the test browser has no canvas
    watchSave();
    listen();
    expect(await press()).toBe('Saved as my-guesses.png.');
  });
});
