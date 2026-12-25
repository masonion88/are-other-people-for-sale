import { figures as f, per1000, show, whole } from './data';
import type { Answers } from './flow';

/** Every word of the story, in order. The scenes only know how to show it. */

const cash = show(f.walletMoney);
const more = show(f.walletMoreMoney);
const price = show(f.payment);
const card = show(f.giftCard);
const list = (v: number[]) => v.join(', ').replace(/, ([^,]*)$/, ' and $1');
const yesNo = (would: boolean | null) => (would ? 'yes' : 'no');

export const title = 'Are other people for sale?';
export const answer = 'Less than we think.';

/** What the studies found, in the order the columns stand. */
export const real = {
  wallet: [f.threeEmpty, f.threeCash, f.threeMore].map(whole),
  donors: [f.gaveFree, f.gaveSmall, f.gaveMiddle, f.gavePaid].map(per1000),
  blood: [f.wouldFree, f.wouldPaid].map(whole),
};
/** What people in those studies guessed about other people. */
export const theirs = {
  wallet: [f.predictedEmpty, f.predictedCash, f.predictedMore].map(whole),
  blood: [f.guessedFree, f.guessedPaid].map(whole),
};

export const columns = {
  wallet: ['Empty', cash, more],
  donors: [`${card} gift card`],
  blood: ['For free', `For ${price}`],
};

export const opening = {
  text: `This is ${show(f.wallets)} people. One of them is you.`,
  then: 'Find me',
};

export const askWallet = {
  setup: 'This is you, working a front desk. Someone hands you a lost wallet.',
  text: 'Would you contact the owner?',
};

export const everyone = {
  text: `This really happened, ${show(f.wallets)} times.`,
  more: `Researchers handed in lost wallets at front desks in ${show(f.countries)} countries. This is one person for each.`,
  then: 'Some had cash inside',
};

export const drawWallet = {
  setup: 'In the US, UK and Poland they tried three amounts.',
  text: 'Draw how many of 100 contacted the owner.',
  names: ['with an empty wallet', `with ${cash} inside`, `with ${more} inside`],
  then: 'That’s my line',
};

export type Slope = 'up' | 'down' | 'flat';
/** Which way a line goes, from its first point to its last. */
export const slope = (v: number[]): Slope => {
  const d = v[v.length - 1] - v[0];
  return d > 0 ? 'up' : d < 0 ? 'down' : 'flat';
};

export const showWallet = {
  title: ({ guess }: Answers) => `You drew ${list(guess.wallet ?? [])}.`,
  news: 'It went up.',
  more: 'The more there was to keep, the more people tried to give it back.',
  numbers: `${real.wallet[0]} of 100 with an empty wallet, ${real.wallet[1]} with ${cash}, ${real.wallet[2]} with ${more}.`,
  then: 'Did anyone see that coming?',
};

export const guessers = {
  title: ({ guess }: Answers) =>
    ({
      down: 'You drew it going down. So did most people.',
      up: 'You drew it going up. Most people drew it going down.',
      flat: 'You ended where you started. Most people drew it going down.',
    })[slope(guess.wallet ?? [0])],
  more:
    `Of ${show(f.guessers)} people asked, only ${show(f.saidUp)} said it would go up. ` +
    `Of ${show(f.economists)} economists, ${show(f.economistsUp)} did.`,
  numbers: `Their average guess for the US: ${list(theirs.wallet)}.`,
  then: 'Was it a fluke?',
};

export const countries = {
  title: `It happened in ${show(f.countriesUp)} of ${show(f.countries)} countries.`,
  more: `With ${cash} inside, ${whole(f.walletCash)} of 100 contacted the owner on average, up from ${whole(f.walletEmpty)}.`,
  then: 'So what can money buy?',
};

export const drawDonors = {
  setup: `The Red Cross invited recent donors to a local blood drive. With no reward, ${real.donors[0]} of every 1,000 gave there.`,
  text: `How many of 1,000 gave for a ${card} gift card?`,
  names: [`gave for a ${card} gift card`],
  then: 'That’s my guess',
};

export const showDonors = {
  title: ({ guess }: Answers) => `You guessed ${(guess.donors ?? 0).toLocaleString('en-US')} of 1,000.`,
  news: `${real.donors[3]} did.`,
  more: `Money did work: ${real.donors[0]} became ${real.donors[3]}. The other ${1000 - real.donors[3]} didn’t give at that drive.`,
  steps: ['No reward', `${show(f.cardSmall)} gift card`, `${show(f.cardMiddle)} gift card`, `${card} gift card`],
  then: 'Back to you',
};

export const askBlood = {
  setup: 'One more about you.',
  text: 'Would you give blood for free?',
};

export const drawBlood = {
  setup: `${show(f.students)} students were asked the same thing.`,
  text: 'Draw how many of 100 said yes.',
  names: ['said yes for free', `said yes for ${price}`],
  then: 'That’s my line',
};

export const showBlood = {
  title: ({ would, guess }: Answers) => `You said ${yesNo(would.blood)}. You guessed ${guess.blood?.[0] ?? 0} of 100 others would.`,
  news: `${real.blood[0]} said yes.`,
  more: `For ${price}, ${real.blood[1]} did.`,
  then: 'What did they guess?',
};

export const shorted = {
  title: 'They sold each other short.',
  more: `On average they guessed that only ${theirs.blood[0]} of 100 others would for free, and ${theirs.blood[1]} for ${price}.`,
  then: 'So, are other people for sale?',
};

export const verdict = { then: 'See my guesses' };
