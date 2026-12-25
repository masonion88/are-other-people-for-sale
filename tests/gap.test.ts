import { describe, expect, it } from 'vitest';
import { bloodGap, bloodSentence, closeEnough, closeEnoughOf1000, donorSentence, gapKind, gaveFree, gavePaid, walletGap, walletSentence } from '../src/gap';

describe('which sentence', () => {
  it('compares with the real numbers', () => {
    expect([walletGap, bloodGap, gaveFree, gavePaid]).toEqual([11, 10, 5, 13]);
    expect([closeEnough, closeEnoughOf1000]).toEqual([5, 3]);
  });

  it.each([
    [-100, 'negative'], [-1, 'negative'], [0, 'none'], [1, 'under'], [5, 'under'],
    [6, 'right'], [11, 'right'], [16, 'right'], [17, 'over'], [100, 'over'],
  ])('the wallet: a gap of %i is %s', (gap, kind) => expect(gapKind(gap, walletGap, closeEnough)).toBe(kind));

  it.each([
    [-100, 'negative'], [-1, 'negative'], [0, 'none'], [1, 'under'], [4, 'under'],
    [5, 'right'], [10, 'right'], [15, 'right'], [16, 'over'], [100, 'over'],
  ])('the survey: a gap of %i is %s', (gap, kind) => expect(gapKind(gap, bloodGap, closeEnough)).toBe(kind));

  it.each([
    [0, 'negative'], [4, 'negative'], [5, 'none'], [6, 'under'], [9, 'under'],
    [10, 'right'], [13, 'right'], [16, 'right'], [17, 'over'], [100, 'over'],
  ])('the Red Cross: a guess of %i is %s', (guess, kind) =>
    expect(gapKind(guess - gaveFree, gavePaid - gaveFree, closeEnoughOf1000)).toBe(kind));
});

describe('the wallet sentences', () => {
  it.each([
    [30, 60, 'You expected the cash to matter more than it did: you guessed 30 more people out of 100 would contact the owner, and 11 more did.'],
    [30, 40, 'You expected the cash to matter about as much as it did: you guessed 10 more people out of 100 would contact the owner, and 11 more did.'],
    [30, 31, 'You expected the cash to matter less than it did: you guessed 1 more person out of 100 would contact the owner, and 11 more did.'],
    [30, 30, 'You expected the cash to make no difference: you guessed the same number with and without it, and 11 more out of 100 contacted the owner when it was there.'],
    [70, 30, 'You expected fewer people to contact the owner with cash in the wallet: you guessed 40 fewer out of 100, and 11 more did.'],
  ])('%i empty, %i with cash', (empty, cash, text) => expect(walletSentence(empty, cash)).toBe(text));
});

describe('the survey sentences', () => {
  it.each([
    [38, 62, 'You expected money to matter more than it did: for $15 you guessed 24 more people out of 100, and the study found about 10.'],
    [50, 62, 'You expected money to matter about as much as it did: for $15 you guessed 12 more people out of 100, and the study found about 10.'],
    [50, 53, 'You expected money to matter less than it did: for $15 you guessed 3 more people out of 100, and the study found about 10.'],
    [50, 51, 'You expected money to matter less than it did: for $15 you guessed 1 more person out of 100, and the study found about 10.'],
    [40, 40, 'You expected money to make no difference: you guessed the same number for $15 as for free, and the study found about 10 more out of 100.'],
    [60, 52, 'You expected money to put people off: for $15 you guessed 8 fewer people out of 100, and the study found about 10 more.'],
    [60, 59, 'You expected money to put people off: for $15 you guessed 1 fewer person out of 100, and the study found about 10 more.'],
  ])('%i free, %i for $15', (free, paid, text) => expect(bloodSentence(free, paid)).toBe(text));
});

describe('the Red Cross sentences', () => {
  it.each([
    [40, 'You expected the gift card to bring in more people than it did: you guessed 40 out of 1,000, and about 13 did.'],
    [12, 'You expected the gift card to bring in about as many people as it did: you guessed 12 out of 1,000, and about 13 did.'],
    [8, 'You expected the gift card to bring in fewer people than it did: you guessed 8 out of 1,000, and about 13 did.'],
    [5, 'You expected the gift card to make no difference: you guessed 5 out of 1,000, the same as with no reward, and about 13 did.'],
    [2, 'You expected the gift card to put people off: you guessed 2 out of 1,000, fewer than the 5 with no reward, and about 13 did.'],
  ])('a guess of %i', (guess, text) => expect(donorSentence(guess)).toBe(text));
});

describe('every sentence', () => {
  it('is one sentence with no scolding or praise, for every possible guess', () => {
    const plain = (text: string) => {
      expect(text.match(/[.!?](\s|$)/g)).toHaveLength(1);
      expect(text).not.toMatch(/!|wrong|mistake|only|just|should|actually|sorry|well done|great|good|correct|nice|cynic|bias/i);
      expect(text).not.toMatch(/undefined|NaN|--|-\d/);
    };
    for (let a = 0; a <= 100; a++) {
      plain(donorSentence(a));
      for (let b = 0; b <= 100; b++) {
        plain(walletSentence(a, b));
        plain(bloodSentence(a, b));
      }
    }
  });
});
