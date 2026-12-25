import { h } from '../dom';
import type { Crowd } from './crowd';
import { H, W, makePerson, pixels, seeded, type Pose } from './person';
import { INKS, LINE, PAPER, pixelStage, sizes, type Plan, type Prints, type Spot } from './stage';

const ALL = 1000;
/** Only the first 100 ever cross the line, because the guess stops at 100. */
const WALKERS = 100;

/** The 100 people from the other rounds, and 900 more. */
export const thousand = Array.from({ length: ALL }, (_, i) => makePerson(i + 1));

const WIDE = 12.5;
const TALL = 17;
const LINE_GAP = 27;
const LABEL = 26;
/** Largest print, in device pixels per drawn pixel. Bigger costs a phone too much memory for no more detail. */
const MOST = 3;

/** A color as a canvas stores it. */
const packed = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
};
const COLORS = [0, packed(LINE), ...INKS.map(packed), packed(PAPER)];

/** People are printed 250 to a sheet, one sheet for each pose. */
const PER_SHEET = 250;
const ACROSS = 25;
const SLIP = 1; // ink printed a hair off its line

/** Everyone from `first` on in one pose, at the size they are shown. One stamp per person, not three. */
function print(first: number, count: number, pose: Pose, k: number): HTMLCanvasElement {
  const cellW = W * k + SLIP;
  const cellH = H * k;
  const canvas = h('canvas', { width: ACROSS * cellW, height: Math.ceil(count / ACROSS) * cellH });
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(canvas.width, canvas.height);
  const out = new Uint32Array(image.data.buffer);
  const wide = canvas.width;
  for (let n = 0; n < count; n++) {
    const corner = Math.floor(n / ACROSS) * cellH * wide + (n % ACROSS) * cellW;
    const g = pixels(thousand[first + n], pose);
    const fill = (x: number, y: number, color: number, off: number) => {
      for (let row = 0; row < k; row++) {
        const from = corner + (y * k + row) * wide + x * k + off;
        for (let col = 0; col < k; col++) out[from + col] = color;
      }
    };
    // Paper first, then ink, then the line. Nobody touches the edge of their grid.
    for (let i = 0; i < g.length; i++) if (g[i]) fill(i % W, (i / W) | 0, COLORS[5], 0);
    for (let i = 0; i < g.length; i++) if (g[i] > 1 && g[i] < 5) fill(i % W, (i / W) | 0, COLORS[g[i]], SLIP);
    for (let i = 0; i < g.length; i++)
      if (g[i] === 1 || (!g[i] && (g[i - 1] || g[i + 1] || g[i - W] || g[i + W]))) fill(i % W, (i / W) | 0, COLORS[1], 0);
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

/** Kept between the guess and the reveal, so everyone is printed once. */
let size = 0;
let sheets = new Map<string, HTMLCanvasElement>();
let later = 0;

const oneSheet: Prints = {
  size(k) {
    if (size === k) return;
    clearTimeout(later);
    size = k;
    sheets = new Map();
    // Everyone standing first, so the round opens quickly. Then the walkers, then everyone's small habits.
    const jobs: [number, number, Pose][] = [];
    const add = (pose: Pose, many: number) => {
      for (let first = 0; first < many; first += PER_SHEET) jobs.push([first, Math.min(PER_SHEET, many - first), pose]);
    };
    add('rest', ALL);
    const now = jobs.length;
    add('walk1', WALKERS);
    add('walk2', WALKERS);
    for (const pose of ['blink', 'a', 'b'] as const) add(pose, ALL);
    const run = ([first, count, pose]: (typeof jobs)[number]) => sheets.set(`${pose} ${first}`, print(first, count, pose, k));
    jobs.splice(0, now).forEach(run);
    const more = () => {
      const job = jobs.shift();
      if (!job) return;
      run(job);
      later = window.setTimeout(more, 40);
    };
    later = window.setTimeout(more, 40);
  },
  stamp(ctx, i, pose, x, y) {
    const n = i % PER_SHEET;
    const sheet = sheets.get(`${pose} ${i - n}`) ?? sheets.get(`rest ${i - n}`)!;
    const w = W * size + SLIP;
    const tall = H * size;
    ctx.drawImage(sheet, (n % ACROSS) * w, Math.floor(n / ACROSS) * tall, w, tall, x, y, w, tall);
  },
};

/** 1,000 people, up to 100 of them above the line. The line sits higher, because so few cross it. */
export function crowdOf1000(start = 0): Crowd {
  let above = start;

  const plan = (w: number, hgt: number): Plan => {
    const dpr = devicePixelRatio || 1;
    let scale = 1;
    let cols = 1;
    let up = 1;
    let down = 1;
    for (scale of sizes(Math.min(2, MOST / dpr), 0.5)) {
      cols = Math.floor((w - 12) / (WIDE * scale));
      up = Math.ceil(WALKERS / cols);
      down = Math.ceil(ALL / cols);
      if (LABEL + 2 * LINE_GAP + 2 * TALL * scale + (up + down - 2) * 8.5 * scale + 6 <= hgt) break;
    }
    const spare = hgt - LABEL - 2 * LINE_GAP - 2 * TALL * scale - 6;
    const rowH = Math.min(TALL * scale, spare / (up + down - 2));
    const line = LABEL + TALL * scale + (up - 1) * rowH + LINE_GAP + 2;
    stage.el.parentElement?.style.setProperty('--line', `${line}px`);

    const colW = (w - 12) / cols;
    const r = seeded(11);
    const slots = (rows: number) =>
      Array.from({ length: rows * cols }, (_, n) => {
        const row = Math.floor(n / cols);
        const x = 6 + colW * ((n % cols) + 0.5) + ((row % 2 ? 1 : -1) * colW) / 4 + (r() - 0.5) * 3 * scale;
        return { row, x, dy: r() * 1.2 * scale };
      }).sort((a, b) => a.row - b.row || Math.abs(a.x - w / 2) - Math.abs(b.x - w / 2));
    const ups: Spot[] = slots(up).map((s) => ({ x: s.x, y: line - LINE_GAP - s.row * rowH - s.dy }));
    const downs: Spot[] = slots(down).map((s) => ({ x: s.x, y: line + LINE_GAP + TALL * scale + s.row * rowH + s.dy }));
    // Whoever crosses leaves a gap at the front, so you can see how few there are.
    return { scale, spot: (i) => (i < above ? ups[i] : downs[i]) };
  };

  const stage = pixelStage(thousand, plan, oneSheet);
  stage.el.className = 'crowd';
  return {
    ...stage,
    set(n, jump) {
      above = n;
      stage.move(jump);
    },
  };
}
