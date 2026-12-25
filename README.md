# Are other people for sale?

A one-minute page about how much we think money sways other people. You guess how many of 100 people would give blood for free, then for $15, and see what a study found.

It is a static site: no backend, accounts, cookies, analytics or saved answers. Refreshing clears everything.

## Why I made this

<!-- Mason: yours to write. -->

## Run it

Needs Node 24.

```
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the page locally. Works even with unverified numbers. |
| `npm test` | Tests the flow, the gap sentences, the reveal and the data. |
| `npm run build` | Checks types and builds to `dist`. Fails while any number is unverified. |
| `npm run recount` | Downloads the replication's raw answers and compares them with `src/data.ts`. Saves nothing. |

## The numbers

Every research number on the page lives in [`src/data.ts`](src/data.ts) with its source, where it appears there, and who checked it. Set `verified: false` on any of them and `npm run build` stops and names it.

What was checked on December 24, 2026, and how:

- **Miller & Ratner 1998, Study 1.** Read in full from an [archived copy](https://web.archive.org/web/20170810020828/https://www.rhsmith.umd.edu/files/Documents/Faculty/TheDisparityBetweenTheActualAndAssumedPowerOfSelf-Interest.pdf) of the co-author's page. The average guess for "free" is 32.64%, so the page shows 33%, not 32%. The gap is 10.7 points before rounding. The page uses 73 − 63 = 10, the two numbers people see.
- **Brick et al. 2021.** The published Table 4 matches a recount of the raw answers. The US sample is 799, because the authors left out one person who gave their age as 11.
- **Lacetera, Macis & Slonim.** Only the abstract opened. It supports "nearly 100,000" and that rewards raised donations. The full PDF did not open.

Two things worth knowing before quoting these studies:

- The 1998 paper does not say the 63 vs. 73 difference was "not statistically significant." Its first footnote says the authors could not run a suitable test. The page leaves the phrase out and says how small the sample was.
- The 2021 paper reports that US participants overestimated the effect of money by 12.2 points. Its own Table 4 gives about 4.4, and the raw answers give 4.3. Its analysis code appears to subtract the UK effect from both samples. The page shows the figure from Table 4, rounded to 4.

## Change things

- **Essay link:** `src/config.ts`. The "Read the essay" button stays hidden until there is a link.
- **Gap sentences:** `src/gap.ts`. "About right" means within 5 points.
- **The people:** `src/crowd/person.ts`. All drawn by code, from a few choices each.
- **Colors and layout:** `src/styles.css`.

## Deploy

[`vercel.json`](vercel.json) runs the tests and then the build, so Vercel refuses to deploy an unverified number. It also sets a policy that blocks anything loaded from another site, and stops other sites from embedding the page.

```
npx vercel
npx vercel --prod
```

The first makes a preview that only you can open. The second updates the public site. The one exception is a brand-new Vercel project: its first deploy counts as the public one, whichever command you use.

## Credits

Typeface: [Schibsted Grotesk](https://github.com/schibsted/schibsted-grotesk), SIL Open Font License, served from this site.
