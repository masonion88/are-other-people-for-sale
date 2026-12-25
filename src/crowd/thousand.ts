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
/** Largest print, in device pixels per drawn pixel. Any bigger and the sheet outgrows what iPhones allow. */
const MOST = 3;

const STANDING: Pose[] = ['rest', 'blink', 'a', 'b'];
const WALKING: Pose[] = ['walk1', 'walk2'];
const poses = (i: number) => (i < WALKERS ? [...STANDING, ...WALKING] : STANDING);

/** A color as a canvas stores it. */
const packed = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
};

interface Sheet {
  canvas: HTMLCanvasElement;
  k: number;
  cellW: number;
  cellH: number;
  at: Map<string, [number, number]>;
}

/** Everyone, in every pose, on one sheet at the size they are shown. One stamp per person, not three. */
function print(k: number): Sheet {
  const slip = 1; // ink printed a hair off its line
  const cellW = W * k + slip;
  const cellH = H * k;
  const across = 60;
  const cells = thousand.flatMap((who, i) => poses(i).map((pose) => ({ who, i, pose })));
  const canvas = h('canvas', { width: across * cellW, height: Math.ceil(cells.length / across) * cellH });
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(canvas.width, canvas.height);
  const out = new Uint32Array(image.data.buffer);
  const paper = packed(PAPER);
  const line = packed(LINE);
  const inks = INKS.map(packed);
  const at = new Map<string, [number, number]>();

  cells.forEach(({ who, i, pose }, n) => {
    const left = (n % across) * cellW;
    const top = Math.floor(n / across) * cellH;
    at.set(`${i} ${pose}`, [left, top]);
    const g = pixels(who, pose);
    const v = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : g[y * W + x]);
    const fill = (x: number, y: number, color: number, off = 0) => {
      const from = left + x * k + off;
      for (let row = 0; row < k; row++) {
        const start = (top + y * k + row) * canvas.width + from;
        out.fill(color, start, start + k);
      }
    };
    const each = (run: (x: number, y: number, ink: number) => void) => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) run(x, y, g[y * W + x]);
    };
    each((x, y, ink) => ink && fill(x, y, paper));
    each((x, y, ink) => ink > 1 && ink < 5 && fill(x, y, inks[ink - 2], slip));
    each((x, y, ink) => (ink === 1 || (!ink && (v(x - 1, y) || v(x + 1, y) || v(x, y - 1) || v(x, y + 1)))) && fill(x, y, line));
  });
  ctx.putImageData(image, 0, 0);
  return { canvas, k, cellW, cellH, at };
}

/** Kept between the guess and the reveal, so it is printed once. */
let sheet: Sheet | null = null;

const oneSheet: Prints = {
  size(k) {
    if (sheet?.k !== k) sheet = print(k);
  },
  stamp(ctx, i, pose, x, y) {
    if (!sheet) return;
    const [sx, sy] = sheet.at.get(`${i} ${pose}`) ?? sheet.at.get(`${i} rest`)!;
    ctx.drawImage(sheet.canvas, sx, sy, sheet.cellW, sheet.cellH, x, y, sheet.cellW, sheet.cellH);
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
