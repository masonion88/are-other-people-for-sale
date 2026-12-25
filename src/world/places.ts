import { figures } from '../data';
import { seeded } from './person';

/**
 * Where everyone stands. Only geometry in here: no drawing.
 *
 * There is one person for each wallet in the study, and they are the same
 * people from the first screen to the last. Person 0 is you.
 */

export const CROWD = figures.wallets.value;

/** A rectangle on the screen, in CSS pixels. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface View {
  w: number;
  h: number;
  dpr: number;
}

/** Someone's place: x is their middle, y is under their feet. */
export interface Slot {
  x: number;
  y: number;
  /** Which part of the crowd they are in, and how early they light up. */
  group: number;
  rank: number;
  /** Drawn this much larger than the rest. */
  scale?: number;
}

/** A thing lying around, such as a wallet. It drops in from above. */
export interface Thing extends Pick<Slot, 'x' | 'y'> {
  look: number;
  scale: number;
}

export interface Formation {
  /** CSS pixels per drawn pixel. */
  zoom: number;
  /** Places for `first`, `first + 1` and so on. Everyone else leaves the screen. */
  slots: Slot[];
  first: number;
  /** Where you stand, with everyone else around you. Otherwise that's the middle of the screen. */
  focus?: { x: number; y: number };
  things?: Thing[];
}

/** The room one person takes, in drawn pixels. Rows overlap a little, as crowds do. */
const WIDE = 12.5;
const CLOSE = 10; // shoulder to shoulder, in the columns
const TALL = 15;

/** The nearest size that lands on whole device pixels, so the art stays crisp. Small people don't need it. */
export const crisp = (k: number, dpr: number) => (k * dpr >= 4 ? Math.floor(k * dpr) / dpr : k);

/** Puts places in a steady order (from the middle out, then around), so people move as little as they can. */
export function order<T extends { x: number; y: number }>(slots: T[], mid: { x: number; y: number }): T[] {
  const far = slots.map((s) => ({ s, d: Math.hypot(s.x - mid.x, s.y - mid.y), a: Math.atan2(s.y - mid.y, s.x - mid.x) }));
  far.sort((p, q) => p.d - q.d);
  const out: T[] = [];
  for (let ring = 0, from = 0; from < far.length; ring++) {
    const to = Math.min(far.length, 1 + 3 * ring * (ring + 1));
    out.push(...far.slice(from, to).sort((p, q) => p.a - q.a).map((f) => f.s));
    from = to;
  }
  return out;
}

/** Rows and columns that fit `n` people in a box at the largest size. `even` means every row is full. */
export function pack(n: number, w: number, h: number, wide = WIDE, tall = TALL, even = false) {
  let best = { k: 0, cols: 1, rows: n };
  for (let cols = 1; cols <= n; cols++) {
    if (even && n % cols) continue;
    const rows = Math.ceil(n / cols);
    const k = Math.min(w / cols / wide, h / rows / tall);
    if (k > best.k) best = { k, cols, rows };
  }
  return best;
}

/** Fills the whole screen with exactly `n` people, leaving the holes clear so words can be read. */
export function fill(view: View, holes: Box[], n = CROWD): { zoom: number; slots: Slot[] } {
  const place = (k: number, keep?: Slot[]) => {
    const cols = Math.ceil(view.w / (WIDE * k));
    const rows = Math.ceil(view.h / (TALL * k)) + 1;
    const dx = view.w / cols;
    const dy = (view.h + 6 * k) / rows;
    let count = 0;
    for (let r = 0; r < rows; r++) {
      const y = dy * (r + 1);
      const shift = 0.25 + (r % 2) * 0.5;
      // Clear of a hole means the whole person is, not only their feet.
      const near = holes.filter((b) => y > b.y && y < b.y + b.h + 17 * k);
      if (!near.length && !keep) {
        count += cols;
        continue;
      }
      for (let c = 0; c < cols; c++) {
        const x = dx * (c + shift);
        let free = true;
        for (const b of near) if (x > b.x - 6 * k && x < b.x + b.w + 6 * k) free = false;
        if (!free) continue;
        count++;
        keep?.push({ x, y, group: 0, rank: 0 });
      }
    }
    return count;
  };
  // With no holes everyone would be about this large. Holes only make them smaller.
  const most = Math.sqrt((view.w * view.h) / (n * WIDE * TALL)) * 1.2;
  let low = most / 4;
  let high = most;
  for (let i = 0; i < 16; i++) {
    const k = (low + high) / 2;
    if (place(k) >= n) low = k;
    else high = k;
  }
  const slots: Slot[] = [];
  place(low, slots);
  // A few places too many: leave random ones empty.
  const r = seeded(7);
  while (slots.length > n) slots.splice(Math.floor(r() * slots.length), 1);
  for (const s of slots) {
    s.x += (r() - 0.5) * 4 * low;
    s.y += (r() - 0.5) * 3 * low;
  }
  return { zoom: low, slots };
}

/** People standing in columns, `n` in each, counted from the bottom up. */
export function columns(boxes: Box[], n: number, dpr: number): { zoom: number; slots: Slot[] } {
  const fit = pack(n, boxes[0].w, boxes[0].h, CLOSE, n > 100 ? TALL : 18, true);
  const zoom = crisp(fit.k, dpr);
  const r = seeded(11);
  const slots = boxes.flatMap((b, group) =>
    Array.from({ length: n }, (_, i) => {
      const row = Math.floor(i / fit.cols);
      const col = i % fit.cols;
      const inRow = Math.min(fit.cols, n - row * fit.cols);
      return {
        x: b.x + b.w / 2 + ((col + 0.5 - inRow / 2) * b.w) / fit.cols + (r() - 0.5) * 2 * zoom,
        y: b.y + b.h - (row * b.h) / fit.rows - (r() * 2 + 1) * zoom,
        group,
        rank: i + 0.5,
      };
    }),
  );
  return { zoom, slots };
}

/** The few who did, in front and large. The rest wait behind them. */
export function stepOut(box: Box, few: number, n: number): { zoom: number; slots: Slot[] } {
  const front = box.h * 0.34;
  const rest = { x: box.x, y: box.y + front, w: box.w, h: box.h - front };
  const fit = pack(n - few, rest.w, rest.h);
  const lead = pack(few, box.w, front * 0.86, 14, 21);
  const r = seeded(17);
  const slots = Array.from({ length: n }, (_, i) => {
    const out = i < few;
    const { cols } = out ? lead : fit;
    const j = out ? i : i - few;
    const row = Math.floor(j / cols);
    const inRow = Math.min(cols, (out ? few : n - few) - row * cols);
    const x = (j % cols) + 0.5;
    return out
      ? { x: box.x + box.w / 2 + (x - inRow / 2) * (box.w / cols), y: box.y + (row + 1) * 21 * lead.k, group: 0, rank: i + 0.5, scale: lead.k / fit.k }
      : { x: box.x + (x * box.w) / cols + (r() - 0.5) * fit.k, y: rest.y + ((row + 1) * rest.h) / fit.rows, group: 0, rank: i + 0.5 };
  });
  return { zoom: fit.k, slots };
}

/** Everyone, in as many blocks as there were countries. */
export function blocks(box: Box, count: number, n = CROWD): { zoom: number; slots: Slot[] } {
  let across = 1;
  let best = 0;
  for (let c = 1; c <= count; c++) {
    if (count % c) continue;
    const size = Math.min(box.w / c, box.h / (count / c));
    if (size > best) [best, across] = [size, c];
  }
  const down = count / across;
  const cell = { w: box.w / across, h: box.h / down };
  const gap = Math.min(cell.w, cell.h) * 0.14;
  const each = Math.ceil(n / count);
  const fit = pack(each, cell.w - gap, cell.h - gap);
  const r = seeded(13);
  const slots: Slot[] = [];
  for (let i = 0; i < n; i++) {
    const group = i % count;
    const at = Math.floor(i / count);
    slots.push({
      x: box.x + (group % across) * cell.w + gap / 2 + (((at % fit.cols) + 0.5) * (cell.w - gap)) / fit.cols,
      y: box.y + Math.floor(group / across) * cell.h + gap / 2 + ((Math.floor(at / fit.cols) + 1) * (cell.h - gap)) / fit.rows,
      group,
      rank: r() * 100,
    });
  }
  return { zoom: fit.k, slots };
}

/** How far away from the middle is certainly off the screen, in drawn pixels. */
export const away = (view: View, zoom: number) => Math.hypot(view.w, view.h) / 2 / zoom + 40;
