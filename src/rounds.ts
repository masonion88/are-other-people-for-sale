import { figures as f, show, sources, whole } from './data';
import type { Answers, Guess, Question } from './flow';

/** What each round asks and says. The screens only know how to ask a question, take a guess and show an answer. */

export interface Ask {
  id: Question;
  /** The situation, in smaller type above the question. */
  setup?: string;
  text: string;
}

export interface GuessAsk {
  id: Guess;
  setup?: string;
  text: string;
  /** What the people above and below the line did. */
  yes: string;
  no: string;
}

/** One step of a reveal: where your guess stood, then where the crowd goes. */
export interface Beat {
  setup: string;
  title: string;
  /** Your guess, or null when there was none. */
  guess: number | null;
  /** The crowd stops at each of these in turn. */
  stops: number[];
  says: string;
  /** The button that leaves this step. */
  then: string;
}

export interface Reveal {
  yes: string;
  no: string;
  beats(answers: Answers): Beat[];
}

const yesNo = (would: boolean | null) => (would ? 'yes' : 'no');
const price = show(f.payment);
const cash = show(f.walletMoney);
const more = show(f.walletMoreMoney);

export const wallet = {
  ask: {
    id: 'wallet',
    setup: 'You work a front desk and someone hands you a lost wallet.',
    text: 'Would you contact the owner?',
  } satisfies Ask,

  empty: {
    id: 'walletEmpty',
    setup: 'Researchers handed lost wallets to people at front desks.',
    text: 'How many of 100 contacted the owner when it was empty?',
    yes: 'did',
    no: 'didn’t',
  } satisfies GuessAsk,

  cash: {
    id: 'walletCash',
    text: `How many of 100 did when it had about ${cash} in it?`,
    yes: 'did',
    no: 'didn’t',
  } satisfies GuessAsk,

  reveal: {
    yes: 'did',
    no: 'didn’t',
    beats: ({ would, guess }) => [
      {
        setup: 'An empty wallet',
        title: `You said ${yesNo(would.wallet)}. You guessed ${guess.walletEmpty ?? 0} of 100 others would.`,
        guess: guess.walletEmpty ?? 0,
        stops: [whole(f.walletEmpty)],
        says: `${whole(f.walletEmpty)} did, in a ${sources.cohn2019.year} study of ${show(f.wallets)} wallets in ${show(f.countries)} countries.`,
        then: `Now with ${cash}`,
      },
      {
        setup: `A wallet with about ${cash}`,
        title: `You guessed ${guess.walletCash ?? 0} of 100.`,
        guess: guess.walletCash ?? 0,
        stops: [whole(f.walletCash)],
        says: `${whole(f.walletCash)} did.`,
        then: `And with ${more}?`,
      },
      {
        setup: 'In the US, the UK and Poland',
        title: `They also tried about ${more}.`,
        guess: null,
        stops: [whole(f.threeEmpty), whole(f.threeCash), whole(f.threeMore)],
        says: `There, ${whole(f.threeEmpty)} did when it was empty, ${whole(f.threeCash)} with ${cash} and ${whole(f.threeMore)} with ${more}.`,
        then: 'Next',
      },
    ],
  } satisfies Reveal,
};

export const blood = {
  ask: { id: 'blood', text: 'Would you give blood for free?' } satisfies Ask,

  free: {
    id: 'bloodFree',
    text: 'How many of these 100 people would give blood for free?',
    yes: 'would',
    no: 'wouldn’t',
  } satisfies GuessAsk,

  paid: {
    id: 'bloodPaid',
    text: `How many of these 100 people would give blood for ${price}?`,
    yes: 'would',
    no: 'wouldn’t',
  } satisfies GuessAsk,

  reveal: {
    yes: 'would',
    no: 'wouldn’t',
    beats: ({ would, guess }) => [
      {
        setup: 'Giving blood for free',
        title: `You said ${yesNo(would.blood)}. You guessed ${guess.bloodFree ?? 0} of 100 others would.`,
        guess: guess.bloodFree ?? 0,
        stops: [whole(f.wouldFree)],
        says: `In a ${sources.miller1998.year} study of ${show(f.students)} students, ${show(f.wouldFree)} said yes.`,
        then: `Now for ${price}`,
      },
      {
        setup: `Giving blood for ${price}`,
        title: `You guessed ${guess.bloodPaid ?? 0} of 100.`,
        guess: guess.bloodPaid ?? 0,
        stops: [whole(f.wouldPaid)],
        says: `In the study, ${show(f.wouldPaid)} said yes.`,
        then: 'Next',
      },
    ],
  } satisfies Reveal,
};
