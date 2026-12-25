import { describe, expect, it } from 'vitest';
import { bloodGap, bloodSentence, closeEnough, closeEnoughOf1000, donorSentence, gapKind, gaveFree, gavePaid, walletGap, walletSentence } from '../src/gap';

describe('which sentence', () => {
  it('compares with the real numbers', () => {
    expect([walletGap, bloodGap, gaveFree, gavePaid]).toEqual([26, 10, 5, 13]);
    expect([closeEnough, closeEnoughOf1000]).toEqual([5, 3]);
  });

  it.each([
    [-100, 'negative'], [-1, 'negative'], [0, 'none'], [1, 'under'], [20, 'under'],
    [21, 'right'], [26, 'right'], [31, 'right'], [32, 'over'], [100, 'over'],
  ])('the wallet: a gap of %i is %s', (gap, kind) => expect(gapKind(gap, walletGap, closeEnough)).toBe(kind));

  it.each([
    [-100, 'negative'], [-1, 'negative'], [0, 'none'], [1, 'under'], [4, 'under'],
    [5, 'right'], [10, 'right'], [15, 'right'], [16, 'over'], [100, 'over'],
  ])('the survey: a gap of %i is %s', (gap, kind) => expect(gapKind(gap, bloodGap, closeEnough)).toBe(kind));

  it.each([
    [0, 'negative'], [4, 'negative'], [5, 'none'], [6, 'under'], [9, 'under'],
    [10, 'right'], [13, 'right'], [16, 'right'], [17, 'over'], [1000, 'over'],
  ])('the Red Cross: a guess of %i is %s', (guess, kind) =>
    expect(gapKind(guess - gaveFree, gavePaid - gaveFree, closeEnoughOf1000)).toBe(kind));
});

describe('the wallet sentences', () => {
  it.each([
    [[70, 50, 30], 'You expected cash to make fewer people contact the owner: with $94 inside you guessed 40 fewer of 100, and 26 more did.'],
    [[50, 90, 50], 'You expected cash to make no difference: you guessed the same number with $94 inside as with nothing, and 26 more of 100 contacted the owner.'],
    [[10, 50, 90], 'You expected cash to help more than it did: with $94 inside you guessed 80 more of 100, and 26 more did.'],
    [[40, 50, 65], 'You expected cash to help about as much as it did: with $94 inside you guessed 25 more of 100, and 26 more did.'],
    [[40, 41, 42], 'You expected cash to help less than it did: with $94 inside you guessed 2 more of 100, and 26 more did.'],
  ])('%j', (line, text) => expect(walletSentence(line)).toBe(text));
});

describe('the survey sentences', () => {
  it.each([
    [[38, 62], 'You expected money to matter more than it did: for $15 you guessed 24 more of 100 would say yes, and 10 more did.'],
    [[50, 62], 'You expected money to matter about as much as it did: for $15 you guessed 12 more of 100 would say yes, and 10 more did.'],
    [[50, 51], 'You expected money to matter less than it did: for $15 you guessed 1 more of 100 would say yes, and 10 more did.'],
    [[40, 40], 'You expected money to make no difference: you guessed the same number for $15 as for free, and 10 more of 100 said yes.'],
    [[60, 52], 'You expected money to put people off: for $15 you guessed 8 fewer of 100, and 10 more said yes.'],
  ])('%j', (line, text) => expect(bloodSentence(line)).toBe(text));
});

describe('the Red Cross sentences', () => {
  it.each([
    [1000, 'You expected the gift card to do more than it did: you guessed 1,000 of 1,000, and 13 did.'],
    [12, 'You expected the gift card to do about as much as it did: you guessed 12 of 1,000, and 13 did.'],
    [8, 'You expected the gift card to do less than it did: you guessed 8 of 1,000, and 13 did.'],
    [5, 'You expected the gift card to make no difference: you guessed 5 of 1,000, the same as with no reward, and 13 did.'],
    [2, 'You expected the gift card to put people off: you guessed 2 of 1,000, fewer than the 5 with no reward, and 13 did.'],
  ])('a guess of %i', (guess, text) => expect(donorSentence(guess)).toBe(text));
});

describe('every sentence', () => {
  const problem = (text: string) =>
    text.match(/[.!?](\s|$)/g)?.length !== 1 ||
    /!|wrong|mistake|only|just|should|actually|sorry|well done|great|good|correct|nice|cynic|bias/i.test(text) ||
    /undefined|NaN|--|-\d|  /.test(text);

  it('is one sentence with no scolding or praise, for every possible guess', () => {
    const said: string[] = [];
    for (let n = 0; n <= 1000; n++) said.push(donorSentence(n));
    for (let a = 0; a <= 100; a++) for (let b = 0; b <= 100; b++) said.push(walletSentence([a, 50, b]), bloodSentence([a, b]));
    expect(said.filter(problem)).toEqual([]);
  });
});
