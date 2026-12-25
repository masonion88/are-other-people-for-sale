import { h } from '../dom';
import { people, sideBySide } from '../crowd/crowd';
import type { Person } from '../crowd/person';
import { figures as f, whole } from '../data';
import type { ScreenMaker } from '../flow';
import { canShare, drawGuesses, fileName, shareOrSave } from '../share';
import { bloodGap, bloodSentence, donorSentence, gavePaid, walletGap, walletSentence } from '../gap';

/** The people who crossed the line between two numbers. */
const between = (a: number, b: number): Person[] => people.slice(Math.min(a, b), Math.max(a, b));

const change = (gap: number) => (gap ? `${Math.abs(gap)} ${gap < 0 ? 'fewer' : 'more'}` : 'no change');

/** All three rounds: one plain sentence each, and the people it is about. */
export const gap: ScreenMaker = ({ answers: { guess }, next }) => {
  const [empty, cash, free, paid, donors] = [guess.walletEmpty, guess.walletCash, guess.bloodFree, guess.bloodPaid, guess.donorsPaid].map((n) => n ?? 0);
  const rounds = [
    {
      name: 'The lost wallet',
      says: walletSentence(empty, cash),
      mine: between(empty, cash),
      study: between(whole(f.walletEmpty), whole(f.walletCash)),
      labels: [change(cash - empty), change(walletGap)],
    },
    {
      name: 'Giving blood, in a survey',
      says: bloodSentence(free, paid),
      mine: between(free, paid),
      study: between(whole(f.wouldFree), whole(f.wouldPaid)),
      labels: [change(paid - free), change(bloodGap)],
    },
    {
      name: 'Giving blood, for real',
      says: donorSentence(donors),
      mine: between(0, donors),
      study: between(0, gavePaid),
      labels: [String(donors), String(gavePaid)],
    },
  ].map((round) => ({ ...round, stage: sideBySide(round.mine, round.study) }));

  // Drawn ahead, because some browsers only open the share menu right after a press.
  const picture = drawGuesses(guess).catch(() => null);
  const note = h('p', { class: 'note', id: 'note', role: 'status' }, 'The image shows your guesses, not the answers.');
  const share = h('button', { type: 'button', 'aria-describedby': 'note', click: sendPicture }, canShare() ? 'Share my guesses' : 'Save my guesses');
  async function sendPicture() {
    const blob = await picture;
    if (!blob) return void (note.textContent = 'This browser can’t make the image.');
    if ((await shareOrSave(blob)) === 'saved') note.textContent = `Saved as ${fileName}.`;
  }

  return {
    el: h(
      'section',
      { class: 'screen page gap' },
      h('h1', { tabindex: -1 }, 'Your guesses and the studies'),
      ...rounds.map(({ name, says, labels, stage }) =>
        h(
          'section',
          { class: 'round' },
          h('h2', {}, name),
          h('p', {}, says),
          // The sentence says it all; the picture repeats it.
          h('div', { class: 'pair', 'aria-hidden': 'true' }, stage.el),
          h('div', { class: 'labels', 'aria-hidden': 'true' }, h('span', {}, 'Your guess: ', labels[0]), h('span', {}, 'The study: ', labels[1])),
        ),
      ),
      note,
      h('div', { class: 'bar' }, share, h('button', { type: 'button', click: next }, 'Next')),
    ),
    destroy: () => rounds.forEach(({ stage }) => stage.destroy()),
  };
};
