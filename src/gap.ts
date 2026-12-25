import { figures as f, per1000, show, whole } from './data';

export type GapKind = 'over' | 'right' | 'under' | 'none' | 'negative';

/** This close to the study counts as about right, in people out of 100. */
export const closeEnough = 5;
/** The same for the Red Cross round, out of 1,000. */
export const closeEnoughOf1000 = 3;

/** How many more of 100 contacted the owner with cash in the wallet: 51, up from 40. */
export const walletGap = whole(f.walletCash) - whole(f.walletEmpty);
/**
 * How many more of 100 said yes for $15 in the study. This is the
 * difference you see in the crowd (63 people, then 73). Unrounded it is 10.7.
 */
export const bloodGap = whole(f.wouldPaid) - whole(f.wouldFree);
/** Out of 1,000 donors: 5 gave with no reward, 13 with the gift card. */
export const gaveFree = per1000(f.gaveFree);
export const gavePaid = per1000(f.gavePaid);

/** What kind of guess it was. `gap` is the change you guessed, `real` the change the study found. */
export function gapKind(gap: number, real: number, near: number): GapKind {
  if (gap < 0) return 'negative';
  if (gap === 0) return 'none';
  if (Math.abs(gap - real) <= near) return 'right';
  return gap > real ? 'over' : 'under';
}

/*
 * One plain sentence for each round. It says what you guessed and what the
 * study found, and leaves it there.
 */

const people = (n: number) => (Math.abs(n) === 1 ? 'person' : 'people');
const price = show(f.payment);

export function walletSentence(empty: number, cash: number): string {
  const gap = cash - empty;
  const more = `you guessed ${gap} more ${people(gap)} out of 100 would contact the owner, and ${walletGap} more did`;
  switch (gapKind(gap, walletGap, closeEnough)) {
    case 'over':
      return `You expected the cash to matter more than it did: ${more}.`;
    case 'right':
      return `You expected the cash to matter about as much as it did: ${more}.`;
    case 'under':
      return `You expected the cash to matter less than it did: ${more}.`;
    case 'none':
      return `You expected the cash to make no difference: you guessed the same number with and without it, and ${walletGap} more out of 100 contacted the owner when it was there.`;
    case 'negative':
      return `You expected fewer people to contact the owner with cash in the wallet: you guessed ${-gap} fewer out of 100, and ${walletGap} more did.`;
  }
}

export function bloodSentence(free: number, paid: number): string {
  const gap = paid - free;
  const more = `for ${price} you guessed ${gap} more ${people(gap)} out of 100, and the study found about ${bloodGap}`;
  switch (gapKind(gap, bloodGap, closeEnough)) {
    case 'over':
      return `You expected money to matter more than it did: ${more}.`;
    case 'right':
      return `You expected money to matter about as much as it did: ${more}.`;
    case 'under':
      return `You expected money to matter less than it did: ${more}.`;
    case 'none':
      return `You expected money to make no difference: you guessed the same number for ${price} as for free, and the study found about ${bloodGap} more out of 100.`;
    case 'negative':
      return `You expected money to put people off: for ${price} you guessed ${-gap} fewer ${people(gap)} out of 100, and the study found about ${bloodGap} more.`;
  }
}

export function donorSentence(guess: number): string {
  const both = `you guessed ${guess} out of 1,000, and about ${gavePaid} did`;
  switch (gapKind(guess - gaveFree, gavePaid - gaveFree, closeEnoughOf1000)) {
    case 'over':
      return `You expected the gift card to bring in more people than it did: ${both}.`;
    case 'right':
      return `You expected the gift card to bring in about as many people as it did: ${both}.`;
    case 'under':
      return `You expected the gift card to bring in fewer people than it did: ${both}.`;
    case 'none':
      return `You expected the gift card to make no difference: you guessed ${guess} out of 1,000, the same as with no reward, and about ${gavePaid} did.`;
    case 'negative':
      return `You expected the gift card to put people off: you guessed ${guess} out of 1,000, fewer than the ${gaveFree} with no reward, and about ${gavePaid} did.`;
  }
}
