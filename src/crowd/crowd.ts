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
  /** Exactly `would` people stand above the line. */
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

/** Two groups on one line: your guess on the left, the study on the right. Drawn at one size, so they compare. */
export function sideBySide(mine: Person[], study: Person[]): Stage {
  return pixelStage([...mine, ...study], (w, h) => {
    const half = w / 2;
    const most = Math.max(mine.length, study.length, 1);
    let scale = 1;
    let cols = 1;
    let rows = most;
    for (scale of sizes(2, 0.6)) {
      cols = Math.floor((half - 14) / (WIDE * scale));
      rows = Math.ceil(most / cols);
      if ((rows - 1) * 8 * scale + (TALL + 1) * scale <= h) break;
    }
    const rowH = Math.min(11 * scale, (h - (TALL + 1) * scale) / Math.max(1, rows - 1));
    return {
      scale,
      spot(i) {
        const ours = i < mine.length;
        const k = ours ? i : i - mine.length;
        const row = Math.floor(k / cols);
        return { x: (ours ? 0 : half) + WIDE * scale * ((k % cols) + 0.5 + (row % 2) / 2), y: h - 1 - row * rowH };
      },
    };
  });
}
