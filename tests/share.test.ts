import { afterEach, describe, expect, it, vi } from 'vitest';
import { siteAddress } from '../src/config';
import { figures, show } from '../src/data';
import type { Answers } from '../src/flow';
import { gap } from '../src/scenes/gap';
import { drawPoster, shareOrSave } from '../src/share';
import { real, theirs } from '../src/story';

const guess: Answers['guess'] = { wallet: [91, 92, 93], donors: 987, blood: [94, 95] };
const picture = new Blob(['png'], { type: 'image/png' });

afterEach(() => {
  vi.restoreAllMocks();
  for (const name of ['share', 'canShare']) Reflect.deleteProperty(navigator, name);
});

/** A canvas that only remembers the words written on it. */
function listen() {
  const words: string[] = [];
  const does: Record<string, unknown> = {
    fillText: (text: string) => words.push(text),
    measureText: (text: string) => ({ width: text.length * 10 }),
    getImageData: () => ({ data: [] }),
    createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  };
  const ctx = new Proxy({}, { get: (_, name) => does[name as string] ?? (() => {}), set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) => done(picture));
  return words;
}

const menu = (share: () => Promise<void>) => Object.assign(navigator, { canShare: () => true, share: vi.fn(share) });
const watchSave = () => {
  Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL() {} });
  return vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
};

describe('the poster', () => {
  it('shows all six guesses and where to play, and never an answer', async () => {
    const words = listen();
    expect(await drawPoster(document.createElement('canvas'), guess)).toBe(picture);
    expect(words).toContain(siteAddress);
    const numbers = words.join(' ').match(/\$?\d[\d,]*/g)!.map((n) => n.replace(/,$/, ''));
    const asked = ['100', '1,000', ...[figures.walletMoney, figures.walletMoreMoney, figures.payment, figures.giftCard].map(show)];
    expect(numbers.filter((n) => !asked.includes(n)).sort()).toEqual(['91', '92', '93', '94', '95', '987']);
    for (const answer of [...Object.values(real), ...Object.values(theirs)].flat()) expect(numbers).not.toContain(String(answer));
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
      const { el } = gap({ answers: { would: { wallet: true, blood: true }, guess }, world: null as never, next() {}, restart() {} });
      const button = [...el.querySelectorAll('button')].find((b) => b.textContent === 'Save my guesses')!;
      const before = el.querySelector('.note')!.textContent;
      button.click();
      await vi.waitFor(() => expect(el.querySelector('.note')!.textContent).not.toBe(before));
      return el.querySelector('.note')!.textContent;
    };
    expect(await press()).toBe('This browser can’t make the image.'); // the test browser has no canvas
    watchSave();
    listen();
    expect(await press()).toBe('Saved as my-guesses.png.');
  });
});
