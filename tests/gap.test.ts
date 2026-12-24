import { describe, expect, it } from 'vitest';
import { gapKind, gapSentence, studyGap } from '../src/gap';

describe('which sentence', () => {
  it('compares with a real gap of 10', () => expect(studyGap).toBe(10));

  it.each([
    [-100, 'negative'],
    [-1, 'negative'],
    [0, 'none'],
    [1, 'under'],
    [4, 'under'],
    [5, 'right'],
    [10, 'right'],
    [15, 'right'],
    [16, 'over'],
    [100, 'over'],
  ])('a gap of %i is %s', (gap, kind) => expect(gapKind(gap)).toBe(kind));
});

describe('the sentences', () => {
  it.each([
    [38, 62, 'You expected money to matter more than it did: for $15 you guessed 24 more people out of 100, and the study found about 10.'],
    [50, 62, 'You expected money to matter about as much as it did: for $15 you guessed 12 more people out of 100, and the study found about 10.'],
    [50, 53, 'You expected money to matter less than it did: for $15 you guessed 3 more people out of 100, and the study found about 10.'],
    [50, 51, 'You expected money to matter less than it did: for $15 you guessed 1 more person out of 100, and the study found about 10.'],
    [40, 40, 'You expected money to make no difference: you guessed the same number for $15 as for free, and the study found about 10 more out of 100.'],
    [60, 52, 'You expected money to put people off: for $15 you guessed 8 fewer people out of 100, and the study found about 10 more.'],
    [60, 59, 'You expected money to put people off: for $15 you guessed 1 fewer person out of 100, and the study found about 10 more.'],
  ])('%i free, %i for $15', (free, paid, text) => expect(gapSentence(free, paid)).toBe(text));

  it('is one sentence with no scolding or praise, for every possible guess', () => {
    for (let free = 0; free <= 100; free++)
      for (let paid = 0; paid <= 100; paid++) {
        const text = gapSentence(free, paid);
        expect(text.match(/[.!?](\s|$)/g)).toHaveLength(1);
        expect(text).not.toMatch(/!|wrong|mistake|only|just|should|actually|sorry|well done|great|good|correct|nice|cynic|bias/i);
        expect(text).not.toMatch(/undefined|NaN|--|-\d/);
      }
  });
});
