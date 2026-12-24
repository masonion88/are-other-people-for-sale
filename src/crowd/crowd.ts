import { makePerson, seeded, you, type Person } from './person';
import { pixelStage, sizes, type Plan, type Spot, type Stage } from './stage';

/** The same 100 people on every screen. */
export const people = Array.from({ length: 100 }, (_, i) => makePerson(i + 1));

/** Average drawn size of a person, in their own pixels. */
const WIDE = 12.5;
const TALL = 17;
/** Clear space either side of the line, for the slider's handle. */
const LINE_GAP = 27;

export interface Crowd extends Stage {
  /** Exactly `would` of the 100 stand above the line. */
  set(would: number, jump?: boolean): void;
}

/** 100 people either side of a line across the middle: would above, wouldn't below. */
export function crowd(start = 0): Crowd {
  let would = start;

  const plan = (w: number, h: number): Plan => {
    const half = h / 2;
    const label = 26; // the "38 would" label at the top
    let scale = 2;
    let cols = 1;
    let rows = 100;
    for (scale of sizes(4, 1.6)) {
      cols = Math.floor((w - 16) / (WIDE * scale));
      rows = Math.ceil(100 / cols);
      if ((rows - 1) * 10.5 * scale + TALL * scale + LINE_GAP + label <= half) break;
    }
    const room = half - LINE_GAP - TALL * scale - label;
    const rowH = Math.min(12.5 * scale, room / Math.max(1, rows - 1));
    const colW = (w - 16) / cols;
    const r = seeded(11);
    const jitter = () => (r() - 0.5) * 4 * scale;
    const slots = Array.from({ length: rows * cols }, (_, k) => {
      const row = Math.floor(k / cols);
      const x = 8 + colW * ((k % cols) + 0.5) + ((row % 2 ? 1 : -1) * colW) / 4 + jitter();
      const edge = 8 * scale;
      return { row, x: Math.max(edge, Math.min(w - edge, x)), dy: Math.min(rowH / 4, 2 * scale) * (r() * 2 - 1) };
    });
    // Fill the row nearest the line first, from the middle out.
    slots.sort((a, b) => a.row - b.row || Math.abs(a.x - w / 2) - Math.abs(b.x - w / 2));
    const above: Spot[] = slots.map((s) => ({ x: s.x, y: half - LINE_GAP - 2 - s.row * rowH + Math.min(0, s.dy) }));
    const below: Spot[] = slots.map((s) => ({ x: s.x, y: half + LINE_GAP + TALL * scale + s.row * rowH + Math.max(0, s.dy) }));
    // One more yes moves one person, from the back of one side to the back of the other.
    return { scale, spot: (i) => (i < would ? above[i] : below[99 - i]) };
  };

  const stage = pixelStage(people, plan);
  stage.el.className = 'crowd';
  return {
    ...stage,
    set(n, jump) {
      would = n;
      stage.move(jump);
    },
  };
}

/** You, standing on the line until you pick a side. */
export function onTheLine(picked: boolean | null): Stage & { pick(yes: boolean): Promise<void> } {
  let side: 'line' | 'would' | 'wouldnt' = picked === null ? 'line' : picked ? 'would' : 'wouldnt';
  const stage = pixelStage([you], (w, h) => {
    const [scale] = sizes(Math.max(5, Math.min(8, h / 62)), 1);
    const tall = 14 * scale;
    const y = { line: h / 2 + tall / 2, would: h / 2 - 18, wouldnt: h / 2 + 18 + tall };
    return { scale, spot: () => ({ x: w * 0.27, y: y[side] }) };
  });
  stage.el.className = 'crowd';
  return {
    ...stage,
    pick(yes) {
      side = yes ? 'would' : 'wouldnt';
      stage.move();
      return stage.settled();
    },
  };
}

/**
 * People on two lines, in rows of ten: the ones your guess says $15 brings in,
 * and the ones it brought in in the study. Drawn at one size, so they compare.
 */
export function comparison(mine: Person[], study: Person[], onFit: (mineHeight: number, studyHeight: number) => void): Stage {
  const caption = 40; // the line and the words under it
  const air = 10;
  return pixelStage([...mine, ...study], (w, h) => {
    const rows = Math.max(1, Math.ceil(mine.length / 10));
    let scale = 2;
    let studyH = 0;
    for (scale of sizes(5, 1.6)) {
      studyH = TALL * scale + air + caption;
      const mineNeeds = (rows - 1) * 9 * scale + TALL * scale + air + caption;
      if (108 * scale <= w && mineNeeds <= h - studyH) break;
    }
    const mineH = h - studyH;
    const colW = Math.min(w / 10, WIDE * scale);
    const rowH = Math.min(WIDE * scale, (mineH - caption - air - TALL * scale) / Math.max(1, rows - 1));
    onFit(mineH, studyH);
    return {
      scale,
      spot(i) {
        const ours = i < mine.length;
        const k = ours ? i : i - mine.length;
        return {
          x: colW * ((k % 10) + 0.5),
          y: (ours ? mineH : h) - caption - 1 - Math.floor(k / 10) * rowH,
        };
      },
    };
  });
}
