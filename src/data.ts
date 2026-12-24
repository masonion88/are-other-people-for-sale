/**
 * Every research number the page shows, in one place.
 *
 * `npm run build` fails while any of these has `verified: false`.
 * Set it to true only after finding the number in the source itself, and say
 * where you found it. If a source won't open, leave it false. Never guess.
 */

export type SourceId = 'miller1998' | 'brick2021' | 'lacetera2011';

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
  unit: 'percent' | 'people' | 'dollars';
  what: string;
  source: SourceId;
  /** Where in the source the number is. */
  where: string;
  verified: boolean;
  /** Who checked it, when, and against what. */
  checked: string;
}

export const sources: Record<SourceId, Source> = {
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
  lacetera2011: {
    authors: 'Lacetera, Macis & Slonim',
    year: 2011,
    title: 'Rewarding altruism? A natural field experiment',
    published: 'NBER Working Paper 17636',
    url: 'https://www.nber.org/papers/w17636',
  },
};

// Full text read from an archived copy of the co-author's own page:
// https://web.archive.org/web/20170810020828/https://www.rhsmith.umd.edu/files/Documents/Faculty/TheDisparityBetweenTheActualAndAssumedPowerOfSelf-Interest.pdf
const paper1998 = 'Claude, 2026-12-24, against the full text of the paper';
// `npm run recount` downloads the raw answers and does this again.
const recount = 'Claude, 2026-12-24, against Table 4 and a recount of the raw answers on OSF';

const figure = (f: Figure) => f;

export const figures = {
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
    unit: 'people',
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
    unit: 'people',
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
    unit: 'people',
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

  fieldTest: figure({
    value: 100_000,
    unit: 'people',
    what: 'People in the field test (the source says "nearly 100,000")',
    source: 'lacetera2011',
    where: 'Abstract',
    verified: true,
    checked: 'Claude, 2026-12-24, against the abstract on nber.org. The full PDF would not open.',
  }),
};

export type FigureId = keyof typeof figures;

/** A whole number, for the crowd and the text: 62.5 is 63 people, as the paper prints it. */
export const whole = (f: Figure) => Math.round(f.value);

export const show = (f: Figure) =>
  f.unit === 'percent' ? `${whole(f)}%` : f.unit === 'dollars' ? `$${f.value}` : f.value.toLocaleString('en-US');

/** The names of every figure nobody has checked yet. */
export const unverified = (all: Record<string, Figure> = figures) =>
  Object.keys(all).filter((id) => all[id].verified !== true);
