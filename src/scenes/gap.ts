import { h } from '../dom';
import type { ScreenMaker } from '../flow';
import { bloodSentence, donorSentence, walletSentence } from '../gap';
import { canShare, drawPoster, fileName, shareOrSave } from '../share';

/** What you guessed and what the studies found, in one sentence each, and a poster to share. */
export const gap: ScreenMaker = ({ answers, next }) => {
  const { guess } = answers;
  const part = (title: string, says: string) => h('div', { class: 'round' }, h('h2', {}, title), h('p', {}, says));

  // Drawn ahead, because some browsers only open the share menu right after a press.
  const poster = h('canvas', { class: 'poster-picture', role: 'img', 'aria-label': 'A poster with your guesses and none of the answers' });
  const picture = drawPoster(poster, guess).catch(() => null);
  const note = h('p', { class: 'note', id: 'note', role: 'status' }, 'The poster shows your guesses, not the answers.');
  const share = h('button', { type: 'button', 'aria-describedby': 'note', click: send }, canShare() ? 'Share my guesses' : 'Save my guesses');
  async function send() {
    const blob = await picture;
    if (!blob) return void (note.textContent = 'This browser can’t make the image.');
    if ((await shareOrSave(blob)) === 'saved') note.textContent = `Saved as ${fileName}.`;
  }

  return {
    page: true,
    el: h(
      'section',
      { class: 'read gap' },
      h(
        'div',
        { class: 'told' },
        h('h1', { tabindex: -1 }, 'Your guesses and the studies'),
        part('The lost wallet', walletSentence(guess.wallet ?? [0, 0, 0])),
        part('Blood, for real', donorSentence(guess.donors ?? 0)),
        part('Blood, in a survey', bloodSentence(guess.blood ?? [0, 0])),
      ),
      h('div', { class: 'show' }, poster, note),
      h('div', { class: 'bar' }, share, h('button', { type: 'button', click: next }, 'Next')),
    ),
  };
};
