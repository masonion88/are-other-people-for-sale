import { h } from '../dom';
import { essayUrl } from '../config';
import { figures as f, show, sources, whole, type Figure, type Source } from '../data';
import type { ScreenMaker } from '../flow';

/** How far guesses overshot: the guessed gap minus the real one, in whole points. */
export const overshoot = (guessFree: Figure, guessPaid: Figure, free: Figure, paid: Figure) =>
  Math.round(guessPaid.value - guessFree.value - (paid.value - free.value));

const link = (href: string, text: string) => h('a', { href }, text);

const row = (who: string, ...cells: Figure[]) =>
  h('tr', {}, h('th', { scope: 'row' }, who), ...cells.map((c) => h('td', {}, show(c))));

const cite = (s: Source) =>
  h(
    'li',
    {},
    `${s.authors} (${s.year}). `,
    link(s.url, s.title),
    `. ${s.published}.`,
    s.data && ' ',
    s.data && link(s.data, 'Open data'),
    s.data && '.',
  );

/** What this doesn't prove, sources, essay. */
export const end: ScreenMaker = ({ restart }) => {
  const rawGap = (f.wouldPaid.value - f.wouldFree.value).toFixed(1);
  return {
    page: true,
    el: h(
      'section',
      { class: 'read end' },
      h('h1', { tabindex: -1 }, 'What this doesn’t prove'),
      h('p', {}, 'The wallets went to people working at front desks, not to people on the street.'),
      h(
        'p',
        {},
        `The ${show(f.guessers)} people were offered a bonus for the closest guess. They and the ${show(f.economists)} economists guessed about the US only. The line that goes up is the US, the UK and Poland together. ` +
          'In the picture of the countries, which two blocks stay pale doesn’t say which countries they were.',
      ),
      h(
        'p',
        {},
        `The two blood questions had different people and different questions. One is what ${show(f.students)} undergraduates ` +
          'said they would do. The other is what Red Cross donors in northern Ohio did.',
      ),
      h(
        'p',
        {},
        'Those donors had all given in the past two years, and most of them gave nowhere that day. ' +
          'Some of the increase was donors switching from other drives: ' +
          `about ${show(f.switched)} of it, averaged over all the gift card amounts.`,
      ),
      h('p', {}, 'Money can matter. “Less than we think” is about how much we assume it does.'),
      h('h2', {}, 'The blood survey: what people said, and what they guessed'),
      h(
        'table',
        {},
        h('caption', { class: 'sr' }, 'Percent who said they would give blood, and the average guess for other people'),
        h('colgroup'),
        h('colgroup', { span: 2 }),
        h('colgroup', { span: 2 }),
        h(
          'thead',
          {},
          h('tr', {}, h('td', {}), h('th', { scope: 'colgroup', colspan: 2 }, 'I would'), h('th', { scope: 'colgroup', colspan: 2 }, 'Others would')),
          h(
            'tr',
            {},
            h('td', {}),
            ...['free', show(f.payment), 'free', show(f.payment)].map((t) => h('th', { scope: 'col' }, t)),
          ),
        ),
        h(
          'tbody',
          {},
          row('Students, 1998', f.wouldFree, f.wouldPaid, f.guessedFree, f.guessedPaid),
          row('US adults, 2019', f.usWouldFree, f.usWouldPaid, f.usGuessedFree, f.usGuessedPaid),
          row('UK adults, 2019', f.ukWouldFree, f.ukWouldPaid, f.ukGuessedFree, f.ukGuessedPaid),
        ),
      ),
      h(
        'p',
        {},
        `The question was asked again of ${show(f.usPeople)} people in the US and ${show(f.ukPeople)} in the UK. ` +
          'Each time, people overestimated the pull of money on others, but not by the same amount: ' +
          `about ${overshoot(f.guessedFree, f.guessedPaid, f.wouldFree, f.wouldPaid)} points among the students, ` +
          `${overshoot(f.usGuessedFree, f.usGuessedPaid, f.usWouldFree, f.usWouldPaid)} in the US ` +
          `and ${overshoot(f.ukGuessedFree, f.ukGuessedPaid, f.ukWouldFree, f.ukWouldPaid)} in the UK.`,
      ),
      h('h2', {}, 'Sources'),
      h('ul', { class: 'cites' }, cite(sources.cohn2019), cite(sources.miller1998), cite(sources.brick2021), cite(sources.lacetera2014)),
      h(
        'p',
        { class: 'fine' },
        `Percentages are rounded. In the 1998 study, ${whole(f.wouldFree)} and ${whole(f.wouldPaid)} are ` +
          `${f.wouldFree.value} and ${f.wouldPaid.value.toFixed(1)} before rounding, a gap of ${rawGap} points. ` +
          `The Red Cross rates are ${f.gaveFree.value}% with no reward and ${f.gavePaid.value}% with the ${show(f.giftCard)} card, ` +
          'which is the authors’ estimate. They count people who gave blood at the drive on their flyer. ' +
          `The wallets held $${f.walletMoney.value} or $${f.walletMoreMoney.value}, adjusted to local prices.`,
      ),
      h(
        'div',
        { class: 'bar' },
        essayUrl && h('a', { href: essayUrl, class: 'button' }, 'Read the essay'),
        h('button', { type: 'button', click: restart }, 'Start again'),
      ),
    ),
  };
};
