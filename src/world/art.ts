import { H, POSES, W, makePerson, pixels, you, type Person } from './person';

/** Everyone's looks, as one sheet of numbers for the graphics chip. */

export const LINE = '#32241e';
export const PAPER = '#ffffff';
export const INKS = ['#ff6c2f', '#4a6fd0', '#ffd23f'];
export const MINT = '#8fdcd4';

/** 500 people, each printed in six color orders and facing two ways: 6,000 looks. */
export const LOOKS = 500;
export const lookOf = (i: number) => ({ look: i % LOOKS, tint: Math.floor(i / LOOKS) % 6, flip: Math.floor(i / LOOKS / 6) % 2 });

export const YOU = LOOKS;
export const WALLET = LOOKS + 1; // then with some cash, then with a lot
export const DESK = LOOKS + 4;

const persons: Person[] = [];
export const person = (i: number): Person => (i === YOU ? you : (persons[i] ??= makePerson(i + 1)));

/** A wallet, seen from the front: 1 is line, 2 to 4 are inks, 5 is paper. */
function wallet(notes: number): Uint8Array {
  const g = new Uint8Array(W * H);
  const box = (x: number, y: number, w: number, h: number, c: number) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g[(y + j) * W + x + i] = c;
  };
  for (let n = notes; n > 0; n--) {
    const top = 15 - n * 2;
    box(3 + (n % 2), top, 12, 8, n % 2 ? 5 : 3);
    box(3 + (n % 2), top, 12, 1, 1);
    box(8 + (n % 2), top + 1, 2, 1, 1);
  }
  box(2, 16, 15, 9, 2);
  box(2, 18, 15, 1, 1);
  box(12, 20, 5, 3, 4);
  box(13, 21, 1, 1, 1);
  return g;
}

/** A front desk, with a bell. */
function desk(): Uint8Array {
  const g = new Uint8Array(W * H);
  const box = (x: number, y: number, w: number, h: number, c: number) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g[(y + j) * W + x + i] = c;
  };
  box(1, 17, 17, 2, 4);
  box(1, 19, 17, 1, 1);
  box(2, 20, 15, 5, 3);
  box(6, 21, 1, 4, 1);
  box(12, 21, 1, 4, 1);
  box(3, 15, 3, 1, 4);
  box(4, 14, 1, 1, 1);
  box(2, 16, 5, 1, 1);
  return g;
}

const ACROSS = 16;
export const SHEET = { w: W * POSES.length * ACROSS, h: H * Math.ceil((DESK + 1) / ACROSS), across: ACROSS };

let made: Uint8Array | null = null;
/** Two numbers for each drawn pixel: 1 paper or 2 line, then which ink (1 to 3) goes on top. */
export const sheet = () => (made ??= print());

function print(): Uint8Array {
  const out = new Uint8Array(SHEET.w * SHEET.h * 2);
  const stamp = (n: number, col: number, g: Uint8Array) => {
    const left = ((n % ACROSS) * POSES.length + col) * W;
    const top = Math.floor(n / ACROSS) * H;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const v = g[i];
        const edge = !v && ((x > 0 && g[i - 1]) || (x < W - 1 && g[i + 1]) || (y > 0 && g[i - W]) || (y < H - 1 && g[i + W]));
        const to = ((top + y) * SHEET.w + left + x) * 2;
        out[to] = v === 1 || edge ? 2 : v ? 1 : 0;
        out[to + 1] = v > 1 && v < 5 ? v - 1 : 0;
      }
  };
  for (let n = 0; n <= YOU; n++) POSES.forEach((pose, col) => stamp(n, col, pixels(person(n), pose)));
  for (let notes = 0; notes < 3; notes++) POSES.forEach((_, col) => stamp(WALLET + notes, col, wallet([0, 1, 4][notes])));
  POSES.forEach((_, col) => stamp(DESK, col, desk()));
  return out;
}
