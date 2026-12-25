# Are other people for sale?

A two-minute story about how much we think money sways other people, told by one crowd: 17,303 small people, one for each lost wallet in a 2019 study.

1. The crowd spells the question. One of them is you.
2. **The lost wallet.** You draw a line through three wallets: empty, $13 and $94. Then the crowd shows what happened, what other people guessed, and how it went in 40 countries.
3. **Blood, for real.** You guess how many of 1,000 Red Cross donors gave for a $15 gift card, anywhere from 0 to 1,000.
4. **Blood, in a survey.** You guess how many of 100 students would give for free and for $15, then see what they guessed about each other.
5. The crowd spells the answer.

It is a static site: no backend, accounts, cookies, analytics or saved answers. Refreshing clears everything.

At the end you can share a poster of your guesses, without the answers. It is drawn on your own device and goes nowhere unless you send it.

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
| `npm test` | Tests the story, the drawing, the reveals, where people stand, the poster and the numbers. |
| `npm run build` | Checks types and builds to `dist`. Fails while any number is unverified. |
| `npm run recount` | Downloads the replication's raw answers and compares them with `src/data.ts`. Saves nothing. |

## The numbers

Every research number on the page lives in [`src/data.ts`](src/data.ts) with its source, where it appears there, and who checked it. Set `verified: false` on any of them and `npm run build` stops and names it.

What was checked on December 24 and 25, 2026, and how:

- **Cohn et al. 2019, the wallets.** science.org would not open. The full text was read from an [archived copy](https://web.archive.org/web/20190705005244/https://science.sciencemag.org/content/365/6448/70.full.txt) of Science's own page. "Contacted the owner" means an email within 100 days.
  - The predictions are from the same paper: 299 people, paid a bonus for accuracy, and 279 academic economists. Both groups guessed about the US only. On average the 299 predicted 73%, 65% and 55%. 64% of them expected the rate to fall as the money rose, and 18% expected it to rise. 29% of the economists expected it to rise.
  - "38 of 40 countries" is how many had a higher rate with money than without. In the picture, which two blocks stay pale means nothing. The page says so.
- **Miller & Ratner 1998, Study 1.** Read in full from an [archived copy](https://web.archive.org/web/20170810020828/https://www.rhsmith.umd.edu/files/Documents/Faculty/TheDisparityBetweenTheActualAndAssumedPowerOfSelf-Interest.pdf) of the co-author's page. The average guess for "free" is 32.64%, so the page shows 33%, not 32%. The gap is 10.7 points before rounding. The page uses 73 − 63 = 10, the two numbers people see.
- **Brick et al. 2021.** The published Table 4 matches a recount of the raw answers. The US sample is 799, because the authors left out one person who gave their age as 11.
- **Lacetera, Macis & Slonim 2014, the Red Cross.** Read in full from the [co-author's page](https://mariomacis.net/files/papers/ManSci2014.pdf). It replaces their 2011 working paper.

Things worth knowing before quoting these studies:

- The Red Cross rates, 0.53% and 1.33%, are shares of recent donors who were mailed a flyer and gave blood **at the drive on that flyer**. They are not shares of people who gave blood anywhere. The 1.33% is the authors' estimate: 0.53 plus the 0.80 points in their Table 6. Some donors were mailed more than once.
- The $5 and $10 gift cards the crowd passes on its way to 13 gave 0.77% and 0.99%.
- About 31% of the Red Cross increase was donors switching from other drives, averaged over all the gift cards. For the $15 card the paper says nearly 45%.
- The 46%, 61% and 72% for wallets are the US, the UK and Poland pooled. The 40% and 51% are all 40 countries.
- The 1998 paper does not say the 63 vs. 73 difference was "not statistically significant." Its first footnote says the authors could not run a suitable test. The page leaves the phrase out and says how small the sample was.
- The 2021 paper reports that US participants overestimated the effect of money by 12.2 points. Its own Table 4 gives about 4.4, and the raw answers give 4.3. Its analysis code appears to subtract the UK effect from both samples. The page shows the figure from Table 4, rounded to 4.

## Change things

- **Essay link:** `src/config.ts`. The "Read the essay" button stays hidden until there is a link.
- **Every word of the story:** `src/story.ts`. The order of the scenes is in `src/flow.ts`, and each scene is a file in `src/scenes`.
- **The sentences at the end:** `src/gap.ts`. "About right" means within 5 people out of 100, or 3 out of 1,000.
- **The people:** `src/world/person.ts` draws 500 of them by code, from a few choices each. Six color orders and two directions turn those into 6,000 looks, so some looks come up more than once in the full crowd. No two of the 1,000 donors look alike.
- **Where people stand and how they move:** `src/world/places.ts` and `src/world/world.ts`. The graphics chip draws the crowd through WebGL 2. Without it, people are plain blocks.
- **The shared poster:** `src/share.ts`. Its web address is in `src/config.ts`.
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
