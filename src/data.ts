/**
 * Every research number the page shows, in one place.
 *
 * `npm run build` fails while any of these has `verified: false`.
 * Set it to true only after finding the number in the source itself, and say
 * where you found it. If a source won't open, leave it false. Never guess.
 */

export type SourceId = 'cohn2019' | 'miller1998' | 'brick2021' | 'lacetera2014';

export interface Source {
  authors: string;
  year: number;
  title: string;
  published: string;
  url: string;
  data?: string;
}

export interface Figure {
  /** As exact as the source gives it. The page rounds it. */
  value: number;
  unit: 'percent' | 'count' | 'dollars';
  what: string;
  source: SourceId;
  /** Where in the source the number is. */
  where: string;
  verified: boolean;
  /** Who checked it, when, and against what. */
  checked: string;
}

export const sources: Record<SourceId, Source> = {
  cohn2019: {
    authors: 'Cohn, Maréchal, Tannenbaum & Zünd',
    year: 2019,
    title: 'Civic honesty around the globe',
    published: 'Science, 365(6448), 70–73',
    url: 'https://doi.org/10.1126/science.aau8712',
  },
  miller1998: {
    authors: 'Miller & Ratner',
    year: 1998,
    title: 'The disparity between the actual and assumed power of self-interest',
    published: 'Journal of Personality and Social Psychology, 74(1), 53–62',
    url: 'https://doi.org/10.1037/0022-3514.74.1.53',
  },
  brick2021: {
    authors: 'Brick et al.',
    year: 2021,
    title:
      'Self-interest is overestimated: Two successful pre-registered replications and extensions of Miller and Ratner (1998)',
    published: 'Collabra: Psychology, 7(1), 23443',
    url: 'https://doi.org/10.1525/collabra.23443',
    data: 'https://osf.io/57mdc/',
  },
  lacetera2014: {
    authors: 'Lacetera, Macis & Slonim',
    year: 2014,
    title: 'Rewarding volunteers: A field experiment',
    published: 'Management Science, 60(5), 1107–1129',
    url: 'https://doi.org/10.1287/mnsc.2013.1826',
  },
};

// science.org would not open, so the full text was read from an archived copy of Science's own page:
// https://web.archive.org/web/20190705005244/https://science.sciencemag.org/content/365/6448/70.full.txt
const paper2019 = 'Claude, 2026-12-25, against an archived copy of the full text';
// Full text read from an archived copy of the co-author's own page:
// https://web.archive.org/web/20170810020828/https://www.rhsmith.umd.edu/files/Documents/Faculty/TheDisparityBetweenTheActualAndAssumedPowerOfSelf-Interest.pdf
const paper1998 = 'Claude, 2026-12-24, against the full text of the paper';
// `npm run recount` downloads the raw answers and does this again.
const recount = 'Claude, 2026-12-24, against Table 4 and a recount of the raw answers on OSF';

// Full text read from the co-author's own page: https://mariomacis.net/files/papers/ManSci2014.pdf
const paper2014 = 'Claude, 2026-12-25, against the full text of the paper';

const figure = (f: Figure) => f;

export const figures = {
  wallets: figure({
    value: 17_303,
    unit: 'count',
    what: 'Wallets handed in',
    source: 'cohn2019',
    where: 'Main text, first paragraph on the design',
    verified: true,
    checked: paper2019,
  }),
  countries: figure({
    value: 40,
    unit: 'count',
    what: 'Countries the wallets were handed in',
    source: 'cohn2019',
    where: 'Main text, first paragraph on the design',
    verified: true,
    checked: paper2019,
  }),
  walletMoney: figure({
    value: 13.45,
    unit: 'dollars',
    what: 'Money in the wallet, adjusted to local prices',
    source: 'cohn2019',
    where: 'Main text, on the NoMoney and Money conditions',
    verified: true,
    checked: paper2019,
  }),
  walletMoreMoney: figure({
    value: 94.15,
    unit: 'dollars',
    what: 'Money in the wallet in the larger condition, run in the US, the UK and Poland',
    source: 'cohn2019',
    where: 'Main text, on the BigMoney condition, and Fig. 2',
    verified: true,
    checked: paper2019,
  }),
  walletEmpty: figure({
    value: 40,
    unit: 'percent',
    what: 'Empty wallets whose owner was contacted, 40 countries',
    source: 'cohn2019',
    where: 'Main text, on Fig. 1',
    verified: true,
    checked: paper2019,
  }),
  walletCash: figure({
    value: 51,
    unit: 'percent',
    what: 'Wallets with $13.45 whose owner was contacted, 40 countries',
    source: 'cohn2019',
    where: 'Main text, on Fig. 1',
    verified: true,
    checked: paper2019,
  }),
  threeEmpty: figure({
    value: 46,
    unit: 'percent',
    what: 'Empty wallets whose owner was contacted, US, UK and Poland together',
    source: 'cohn2019',
    where: 'Main text, on Fig. 2',
    verified: true,
    checked: paper2019,
  }),
  threeCash: figure({
    value: 61,
    unit: 'percent',
    what: 'Wallets with $13.45 whose owner was contacted, US, UK and Poland together',
    source: 'cohn2019',
    where: 'Main text, on Fig. 2',
    verified: true,
    checked: paper2019,
  }),
  threeMore: figure({
    value: 72,
    unit: 'percent',
    what: 'Wallets with $94.15 whose owner was contacted, US, UK and Poland together',
    source: 'cohn2019',
    where: 'Main text, on Fig. 2',
    verified: true,
    checked: paper2019,
  }),
  countriesUp: figure({
    value: 38,
    unit: 'count',
    what: 'Countries where wallets with money were reported more often than empty ones',
    source: 'cohn2019',
    where: 'Main text, on Fig. 1',
    verified: true,
    checked: paper2019,
  }),
  guessers: figure({
    value: 299,
    unit: 'count',
    what: 'People asked to predict the US results, with a bonus for the most accurate',
    source: 'cohn2019',
    where: 'Main text, on Fig. 3B',
    verified: true,
    checked: paper2019,
  }),
  predictedEmpty: figure({
    value: 73,
    unit: 'percent',
    what: 'Their average prediction for an empty wallet, US',
    source: 'cohn2019',
    where: 'Main text, on Fig. 3B',
    verified: true,
    checked: paper2019,
  }),
  predictedCash: figure({
    value: 65,
    unit: 'percent',
    what: 'Their average prediction for a wallet with $13.45, US',
    source: 'cohn2019',
    where: 'Main text, on Fig. 3B',
    verified: true,
    checked: paper2019,
  }),
  predictedMore: figure({
    value: 55,
    unit: 'percent',
    what: 'Their average prediction for a wallet with $94.15, US',
    source: 'cohn2019',
    where: 'Main text, on Fig. 3B',
    verified: true,
    checked: paper2019,
  }),
  saidDown: figure({
    value: 64,
    unit: 'percent',
    what: 'Of the 299, predicted that reporting would fall as the money rose',
    source: 'cohn2019',
    where: 'Main text, on Fig. 3B',
    verified: true,
    checked: paper2019,
  }),
  saidUp: figure({
    value: 18,
    unit: 'percent',
    what: 'Of the 299, predicted that reporting would rise as the money rose',
    source: 'cohn2019',
    where: 'Main text, on Fig. 3B',
    verified: true,
    checked: paper2019,
  }),
  economists: figure({
    value: 279,
    unit: 'count',
    what: 'Academic economists asked for the same predictions',
    source: 'cohn2019',
    where: 'Main text, on Fig. 3C',
    verified: true,
    checked: paper2019,
  }),
  economistsUp: figure({
    value: 29,
    unit: 'percent',
    what: 'Of the 279 economists, predicted that reporting would rise as the money rose',
    source: 'cohn2019',
    where: 'Main text, on Fig. 3C',
    verified: true,
    checked: paper2019,
  }),

  payment: figure({
    value: 15,
    unit: 'dollars',
    what: 'Payment offered in the question',
    source: 'miller1998',
    where: 'Study 1, Procedure, p. 54',
    verified: true,
    checked: paper1998,
  }),
  students: figure({
    value: 56,
    unit: 'count',
    what: 'Undergraduates in Study 1',
    source: 'miller1998',
    where: 'Study 1, Participants, p. 54',
    verified: true,
    checked: `${paper1998}. Brick et al. list 54 in their tables; the paper itself says 56.`,
  }),
  wouldFree: figure({
    value: 62.5,
    unit: 'percent',
    what: 'Said they would give blood for free (35 of 56)',
    source: 'miller1998',
    where: 'Table 1, p. 55, and p. 54',
    verified: true,
    checked: paper1998,
  }),
  wouldPaid: figure({
    value: 73.21,
    unit: 'percent',
    what: 'Said they would give blood for $15 (41 of 56)',
    source: 'miller1998',
    where: 'Table 1, p. 55, and p. 54',
    verified: true,
    checked: paper1998,
  }),
  guessedFree: figure({
    value: 32.64,
    unit: 'percent',
    what: 'Average guess for peers, for free',
    source: 'miller1998',
    where: 'Table 1, p. 55, and p. 54',
    verified: true,
    checked: paper1998,
  }),
  guessedPaid: figure({
    value: 62.46,
    unit: 'percent',
    what: 'Average guess for peers, for $15',
    source: 'miller1998',
    where: 'Table 1, p. 55, and p. 54',
    verified: true,
    checked: paper1998,
  }),

  usPeople: figure({
    value: 799,
    unit: 'count',
    what: 'US sample (800 took part; the authors left out one who gave their age as 11)',
    source: 'brick2021',
    where: 'Table 4 and Participants',
    verified: true,
    checked: recount,
  }),
  usWouldFree: figure({
    value: 59.2,
    unit: 'percent',
    what: 'US, said they would for free (473 of 799)',
    source: 'brick2021',
    where: 'Table 4',
    verified: true,
    checked: recount,
  }),
  usWouldPaid: figure({
    value: 72.7,
    unit: 'percent',
    what: 'US, said they would for $15 (581 of 799)',
    source: 'brick2021',
    where: 'Table 4',
    verified: true,
    checked: recount,
  }),
  usGuessedFree: figure({
    value: 37.9,
    unit: 'percent',
    what: 'US, average guess for peers, for free',
    source: 'brick2021',
    where: 'Table 4',
    verified: true,
    checked: recount,
  }),
  usGuessedPaid: figure({
    value: 55.8,
    unit: 'percent',
    what: 'US, average guess for peers, for $15',
    source: 'brick2021',
    where: 'Table 4',
    verified: true,
    checked: recount,
  }),
  ukPeople: figure({
    value: 799,
    unit: 'count',
    what: 'UK sample',
    source: 'brick2021',
    where: 'Table 4 and Participants',
    verified: true,
    checked: recount,
  }),
  ukWouldFree: figure({
    value: 71.2,
    unit: 'percent',
    what: 'UK, said they would for free (569 of 799)',
    source: 'brick2021',
    where: 'Table 4',
    verified: true,
    checked: recount,
  }),
  ukWouldPaid: figure({
    value: 76.8,
    unit: 'percent',
    what: 'UK, said they would for $15 (614 of 799)',
    source: 'brick2021',
    where: 'Table 4',
    verified: true,
    checked: recount,
  }),
  ukGuessedFree: figure({
    value: 42.4,
    unit: 'percent',
    what: 'UK, average guess for peers, for free',
    source: 'brick2021',
    where: 'Table 4',
    verified: true,
    checked: recount,
  }),
  ukGuessedPaid: figure({
    value: 59.9,
    unit: 'percent',
    what: 'UK, average guess for peers, for $15',
    source: 'brick2021',
    where: 'Table 4',
    verified: true,
    checked: recount,
  }),

  donors: figure({
    value: 98_278,
    unit: 'count',
    what: 'Red Cross donors contacted, in Northern Ohio. All had given blood in the past two years',
    source: 'lacetera2014',
    where: '§3.1, p. 1109. Who gets a flyer: §2, p. 1109',
    verified: true,
    checked: paper2014,
  }),
  giftCard: figure({
    value: 15,
    unit: 'dollars',
    what: 'Largest gift card offered to people who came to the drive',
    source: 'lacetera2014',
    where: '§3.1.1, p. 1110',
    verified: true,
    checked: paper2014,
  }),
  gaveFree: figure({
    value: 0.53,
    unit: 'percent',
    what: 'Donors mailed about a drive who gave blood at that drive, with no reward offered',
    source: 'lacetera2014',
    where: 'Introduction, p. 1108, and Table 6, p. 1119',
    verified: true,
    checked: paper2014,
  }),
  gavePaid: figure({
    value: 1.33,
    unit: 'percent',
    what: 'The same, told of a $15 gift card. An estimate: 0.53 plus the 0.80 points in Table 6',
    source: 'lacetera2014',
    where: 'Introduction, p. 1108, and Table 6, p. 1119',
    verified: true,
    checked: paper2014,
  }),
  cardSmall: figure({
    value: 5,
    unit: 'dollars',
    what: 'Smallest gift card offered',
    source: 'lacetera2014',
    where: '§3.1.1, p. 1110',
    verified: true,
    checked: paper2014,
  }),
  cardMiddle: figure({
    value: 10,
    unit: 'dollars',
    what: 'Middle gift card offered',
    source: 'lacetera2014',
    where: '§3.1.1, p. 1110',
    verified: true,
    checked: paper2014,
  }),
  gaveSmall: figure({
    value: 0.77,
    unit: 'percent',
    what: 'Donors mailed about a drive who gave blood there, told of a $5 gift card',
    source: 'lacetera2014',
    where: 'Introduction, p. 1108',
    verified: true,
    checked: paper2014,
  }),
  gaveMiddle: figure({
    value: 0.99,
    unit: 'percent',
    what: 'The same, told of a $10 gift card',
    source: 'lacetera2014',
    where: 'Introduction, p. 1108',
    verified: true,
    checked: paper2014,
  }),
  switched: figure({
    value: 31,
    unit: 'percent',
    what: 'Share of the increase explained by donors giving less at other Red Cross drives, average of all gift cards',
    source: 'lacetera2014',
    where: 'Introduction, p. 1108, and Result 4, p. 1119',
    verified: true,
    checked: paper2014,
  }),
};

export type FigureId = keyof typeof figures;

/** A whole number, for the crowd and the text: 62.5 is 63 people, as the paper prints it. */
export const whole = (f: Figure) => Math.round(f.value);

/** A small percentage as people out of 1,000: 0.53% is 5. */
export const per1000 = (f: Figure) => Math.round(f.value * 10);

export const show = (f: Figure) =>
  f.unit === 'percent' ? `${whole(f)}%` : f.unit === 'dollars' ? `$${whole(f)}` : f.value.toLocaleString('en-US');

/** The names of every figure nobody has checked yet. */
export const unverified = (all: Record<string, Figure> = figures) =>
  Object.keys(all).filter((id) => all[id].verified !== true);
