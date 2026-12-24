/**
 * npm run recount
 *
 * Downloads the replication's raw answers from osf.io/57mdc, counts them again
 * and compares the result with src/data.ts. Nothing is written to disk: the raw
 * files hold IP addresses, so they do not belong in this repository.
 */
import { figures, type FigureId } from '../src/data.ts';

type Row = Record<string, string>;

function parse(text: string): Row[] {
  const rows: string[][] = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',' || c === '\n') {
      rows.at(-1)!.push(cell.replace(/\r$/, ''));
      cell = '';
      if (c === '\n') rows.push([]);
    } else cell += c;
  }
  if (cell || rows.at(-1)!.length) rows.at(-1)!.push(cell);
  const [head, ...body] = rows.filter((r) => r.length > 1);
  return body.map((r) => Object.fromEntries(head.map((name, i) => [name.replace(/^\uFEFF/, ''), r[i] ?? ''])));
}

async function download(url: string): Promise<Row[]> {
  for (let tries = 1; ; tries++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (!res.ok) throw new Error(`${res.status} from ${url}`);
      return parse(await res.text());
    } catch (error) {
      if (tries === 3) throw error;
    }
  }
}

const mean = (rows: Row[], column: string) => rows.reduce((sum, r) => sum + Number(r[column]), 0) / rows.length;

const [us, uk] = await Promise.all([
  download('https://osf.io/download/hky8b/'), // a_anon.csv, MTurk
  download('https://osf.io/download/9jf4k/'), // b_anon.csv, Prolific
]);
const usKept = us.filter((r) => Number(r.age) > 15); // the authors' own rule, in clean.R

const counted: Partial<Record<FigureId, number>> = {
  usPeople: usKept.length,
  usWouldFree: 100 * mean(usKept, 'blood_nonpaid_actual'),
  usWouldPaid: 100 * mean(usKept, 'blood_paid_actual'),
  usGuessedFree: mean(usKept, 'blood_nonpaid_esti'),
  usGuessedPaid: mean(usKept, 'blood_paid_esti'),
  ukPeople: uk.length,
  ukWouldFree: 100 * mean(uk, 'S1_NoPay_Actual'),
  ukWouldPaid: 100 * mean(uk, 'S1_Pay_Actual'),
  ukGuessedFree: mean(uk, 'S1_NoPay_Estimate'),
  ukGuessedPaid: mean(uk, 'S1_Pay_Estimate'),
};

let wrong = 0;
for (const [id, value] of Object.entries(counted) as [FigureId, number][]) {
  const same = Math.abs(value - figures[id].value) < 0.06; // the paper prints one decimal
  if (!same) wrong++;
  console.log(`${same ? 'match' : 'WRONG'}  ${id.padEnd(14)} counted ${value.toFixed(2).padStart(7)}   data.ts ${figures[id].value}`);
}

const over = (paidGuess: number, freeGuess: number, paid: number, free: number) => paidGuess - freeGuess - (paid - free);
console.log(
  `\nHow far guesses overshot the real gap, in points: US ${over(counted.usGuessedPaid!, counted.usGuessedFree!, counted.usWouldPaid!, counted.usWouldFree!).toFixed(1)}, UK ${over(counted.ukGuessedPaid!, counted.ukGuessedFree!, counted.ukWouldPaid!, counted.ukWouldFree!).toFixed(1)}`,
);
console.log('The paper prints 12.2 for the US. Its code (Main manuscript.Rmd) subtracts 5.6, the UK gap, from both samples.');
process.exitCode = wrong ? 1 : 0;
