import { figures as f, show } from './data';
import { real, slope } from './story';

export type GapKind = 'over' | 'right' | 'under' | 'none' | 'negative';

/** This close to the study counts as about right, in people out of 100. */
export const closeEnough = 5;
/** The same for the Red Cross round, out of 1,000. */
export const closeEnoughOf1000 = 3;

const change = (v: number[]) => v[v.length - 1] - v[0];

/** How many more of 100 contacted the owner with $94 than with nothing: 72, up from 46. */
export const walletGap = change(real.wallet);
/** How many more of 100 said yes for $15: 73, up from 63. Unrounded it is 10.7. */
export const bloodGap = change(real.blood);
/** Out of 1,000 donors: 5 gave with no reward, 13 with the $15 gift card. */
export const gaveFree = real.donors[0];
export const gavePaid = real.donors[real.donors.length - 1];

/** What kind of guess it was. `gap` is the change you guessed, `found` the change in the study. */
export function gapKind(gap: number, found: number, near: number): GapKind {
  if (gap < 0) return 'negative';
  if (gap === 0) return 'none';
  if (Math.abs(gap - found) <= near) return 'right';
  return gap > found ? 'over' : 'under';
}

/*
 * One plain sentence for each part. It says what you guessed and what the
 * study found, and leaves it there.
 */

const price = show(f.payment);
const more = show(f.walletMoreMoney);

export function walletSentence(guess: number[]): string {
  const gap = change(guess);
  switch (slope(guess)) {
    case 'down':
      return `You expected cash to make fewer people contact the owner: with ${more} inside you guessed ${-gap} fewer of 100, and ${walletGap} more did.`;
    case 'flat':
      return `You expected cash to make no difference: you guessed the same number with ${more} inside as with nothing, and ${walletGap} more of 100 contacted the owner.`;
    case 'up': {
      const kind = { over: 'more than it did', right: 'about as much as it did', under: 'less than it did', none: '', negative: '' }[gapKind(gap, walletGap, closeEnough)];
      return `You expected cash to help ${kind}: with ${more} inside you guessed ${gap} more of 100, and ${walletGap} more did.`;
    }
  }
}

export function donorSentence(guess: number): string {
  const both = `you guessed ${guess.toLocaleString('en-US')} of 1,000, and ${gavePaid} did`;
  switch (gapKind(guess - gaveFree, gavePaid - gaveFree, closeEnoughOf1000)) {
    case 'over':
      return `You expected the gift card to do more than it did: ${both}.`;
    case 'right':
      return `You expected the gift card to do about as much as it did: ${both}.`;
    case 'under':
      return `You expected the gift card to do less than it did: ${both}.`;
    case 'none':
      return `You expected the gift card to make no difference: you guessed ${guess} of 1,000, the same as with no reward, and ${gavePaid} did.`;
    case 'negative':
      return `You expected the gift card to put people off: you guessed ${guess} of 1,000, fewer than the ${gaveFree} with no reward, and ${gavePaid} did.`;
  }
}

export function bloodSentence(guess: number[]): string {
  const gap = change(guess);
  const both = `for ${price} you guessed ${gap} more of 100 would say yes, and ${bloodGap} more did`;
  switch (gapKind(gap, bloodGap, closeEnough)) {
    case 'over':
      return `You expected money to matter more than it did: ${both}.`;
    case 'right':
      return `You expected money to matter about as much as it did: ${both}.`;
    case 'under':
      return `You expected money to matter less than it did: ${both}.`;
    case 'none':
      return `You expected money to make no difference: you guessed the same number for ${price} as for free, and ${bloodGap} more of 100 said yes.`;
    case 'negative':
      return `You expected money to put people off: for ${price} you guessed ${-gap} fewer of 100, and ${bloodGap} more said yes.`;
  }
}
