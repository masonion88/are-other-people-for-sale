import { figures, show, whole } from './data';

export type GapKind = 'over' | 'right' | 'under' | 'none' | 'negative';

/**
 * How many more of the 100 said yes for $15 in the study. This is the
 * difference you see in the crowd (63 people, then 73). Unrounded it is 10.7.
 */
export const studyGap = whole(figures.wouldPaid) - whole(figures.wouldFree);

/** This close to the study counts as about right. */
export const closeEnough = 5;

export const gapOf = (free: number, paid: number) => paid - free;

export function gapKind(gap: number): GapKind {
  if (gap < 0) return 'negative';
  if (gap === 0) return 'none';
  if (Math.abs(gap - studyGap) <= closeEnough) return 'right';
  return gap > studyGap ? 'over' : 'under';
}

/** One plain sentence. It says what you guessed and what the study found, and leaves it there. */
export function gapSentence(free: number, paid: number): string {
  const gap = gapOf(free, paid);
  const price = show(figures.payment);
  const people = Math.abs(gap) === 1 ? 'person' : 'people';
  const more = `for ${price} you guessed ${gap} more ${people} out of 100`;
  switch (gapKind(gap)) {
    case 'over':
      return `You expected money to matter more than it did: ${more}, and the study found about ${studyGap}.`;
    case 'right':
      return `You expected money to matter about as much as it did: ${more}, and the study found about ${studyGap}.`;
    case 'under':
      return `You expected money to matter less than it did: ${more}, and the study found about ${studyGap}.`;
    case 'none':
      return `You expected money to make no difference: you guessed the same number for ${price} as for free, and the study found about ${studyGap} more out of 100.`;
    case 'negative':
      return `You expected money to put people off: for ${price} you guessed ${-gap} fewer ${people} out of 100, and the study found about ${studyGap} more.`;
  }
}
