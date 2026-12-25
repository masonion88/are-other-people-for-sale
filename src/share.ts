import { siteAddress } from './config';
import type { Answers } from './flow';
import { FACE, stencil } from './scenes/lettering';
import { columns, title } from './story';
import { DESK, INKS, LINE, MINT, PAPER, SHEET, WALLET, lookOf, sheet } from './world/art';
import { H, POSES, W } from './world/person';
import { columns as stand, fill } from './world/places';

/** The poster you can share: your guesses, and none of the answers. Drawn here, on your device. */

const WIDTH = 1080;
const HEIGHT = 1350;
const EDGE = 60;
const YELLOW = INKS[2];

export const fileName = 'my-guesses.png';

interface Panel {
  /** Two lines. */
  asks: [string, string];
  columns: string[];
  values: number[];
  n: number;
}

/** Every word and number on the poster. The answers must never be in here. */
export const panels = (guess: Answers['guess']): Panel[] => [
  { asks: ['Of 100 handed a lost wallet,', 'how many contacted the owner'], columns: columns.wallet, values: guess.wallet ?? [0, 0, 0], n: 100 },
  { asks: ['Of 100 students,', 'how many would give blood'], columns: columns.blood, values: guess.blood ?? [0, 0], n: 100 },
  { asks: ['Of 1,000 past donors,', 'how many gave blood'], columns: columns.donors, values: [guess.donors ?? 0], n: 1000 },
];

/** Lit in everyone's own colors, lit in orange only, or pale. */
type Print = number | 'orange' | 'pale';
const ORDERS = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]];
const RUST = '#a34c27'; // halfway from line to orange, so letters made of people stay easy to read

/** Prints people on an ordinary canvas, from the same sheet the crowd uses. */
function printer() {
  const art = sheet();
  const across = 25;
  const plates = new Map<Print, HTMLCanvasElement>();
  // One number for each color: red in the lowest byte, solid in the highest.
  const pixel = (hex: string) => [5, 3, 1].reduce((n, i) => n * 256 + parseInt(hex.slice(i, i + 2), 16), 255);

  /** Everyone, standing still, in one kind of print. */
  function plate(print: Print) {
    const canvas = document.createElement('canvas');
    canvas.width = across * W;
    canvas.height = Math.ceil(DESK / across) * H;
    const ctx = canvas.getContext('2d')!;
    const image = ctx.createImageData(canvas.width, canvas.height);
    const dots = new Uint32Array(image.data.buffer);
    const paper = pixel(PAPER);
    const line = pixel(print === 'pale' ? MINT : print === 'orange' ? RUST : LINE);
    const inks = [0, 1, 2].map((n) => pixel(print === 'pale' ? MINT : INKS[print === 'orange' ? 0 : ORDERS[print][n]]));
    for (let look = 0; look < DESK; look++)
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const from = ((Math.floor(look / SHEET.across) * H + y) * SHEET.w + (look % SHEET.across) * POSES.length * W + x) * 2;
          if (!art[from]) continue;
          const ink = art[from + 1];
          dots[(Math.floor(look / across) * H + y) * across * W + (look % across) * W + x] = art[from] > 1 ? line : ink ? inks[ink - 1] : paper;
        }
    ctx.putImageData(image, 0, 0);
    return canvas;
  }

  return (ctx: CanvasRenderingContext2D, look: number, print: Print, x: number, y: number, k: number) => {
    let from = plates.get(print);
    if (!from) plates.set(print, (from = plate(print)));
    ctx.imageSmoothingEnabled = k < 1;
    ctx.drawImage(from, (look % across) * W, Math.floor(look / across) * H, W, H, Math.round(x - (W * k) / 2), Math.round(y - (H - 1) * k), W * k, H * k);
  };
}

export async function drawPoster(canvas: HTMLCanvasElement, guess: Answers['guess']): Promise<Blob | null> {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  // The page's own typeface, once it has loaded. Without it, the system's.
  await Promise.all([700, 900].map((weight) => document.fonts?.load(`${weight} 40px ${FACE}`))).catch(() => {});
  await new Promise((done) => setTimeout(done, 30)); // let the page show itself first

  const write = (text: string, x: number, y: number, size: number, weight = 700, color = LINE, align: CanvasTextAlign = 'left') => {
    ctx.font = `${weight} ${size}px ${FACE}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
  };
  const block = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const stamp = printer();

  // The crowd spells the question.
  block(0, 0, WIDTH, HEIGHT, PAPER);
  const sky = { w: WIDTH, h: 640, dpr: 1 };
  const inLetter = stencil(title, { x: 28, y: 24, w: WIDTH - 56, h: sky.h - 60 });
  const crowd = fill(sky, [], 6200);
  crowd.slots.forEach((s, i) => {
    stamp(ctx, lookOf(i + 1).look, inLetter(s.x, s.y - 7 * crowd.zoom) ? 'orange' : 'pale', s.x, s.y, crowd.zoom);
  });

  // Your three lines.
  block(0, sky.h, WIDTH, HEIGHT - sky.h, YELLOW);
  block(0, sky.h, WIDTH, 8, LINE);
  write('My guesses', EDGE, sky.h + 82, 60, 900);
  const [wallet, blood, donors] = panels(guess);
  const wide = WIDTH - 2 * EDGE;
  const panel = (p: Panel, x: number, y: number, w: number, tall: number, things: boolean) => {
    write(p.asks[0], x, y, 28);
    write(p.asks[1], x, y + 33, 28);
    const plot = { x, y: y + 66, w, h: tall };
    const gap = 16;
    const each = (w - gap * (p.columns.length - 1)) / p.columns.length;
    const boxes = p.columns.map((_, i) => ({ ...plot, x: x + i * (each + gap), w: each }));
    const { zoom, slots } = stand(boxes, p.n, 1);
    slots
      .map((s, i) => ({ s, i }))
      .sort((a, b) => a.s.y - b.s.y)
      .forEach(({ s, i }) => {
        const { look, tint } = lookOf(i + 1);
        stamp(ctx, look, p.values[s.group] > s.rank ? tint : 'pale', s.x, s.y, zoom);
      });
    boxes.forEach((b, i) => {
      const at = b.y + b.h * (1 - p.values[i] / p.n);
      block(b.x, at - 4, b.w, 8, LINE);
      const tag = p.values[i].toLocaleString('en-US');
      ctx.font = `900 32px ${FACE}`;
      const room = ctx.measureText(tag).width + 24 || 60;
      block(b.x + b.w / 2 - room / 2, at - 23, room, 46, LINE);
      write(tag, b.x + b.w / 2, at + 11, 32, 900, PAPER, 'center');
      if (things) stamp(ctx, WALLET + i, 0, b.x + 26, b.y + b.h + 48, 2);
      write(p.columns[i], b.x + (things ? 56 : b.w / 2), b.y + b.h + 40, 28, 700, LINE, things ? 'left' : 'center');
    });
  };
  panel(wallet, EDGE, sky.h + 136, wide * 0.5 - 20, 336, true);
  panel(blood, EDGE + wide * 0.5 + 20, sky.h + 136, wide * 0.5 - 20, 98, false);
  panel(donors, EDGE + wide * 0.5 + 20, sky.h + 394, wide * 0.5 - 20, 78, false);

  block(0, HEIGHT - 100, WIDTH, 100, LINE);
  write('What would you guess?', EDGE, HEIGHT - 38, 38, 900, PAPER);
  write(siteAddress, WIDTH - EDGE, HEIGHT - 38, 27, 600, PAPER, 'right');

  return new Promise((done) => canvas.toBlob(done, 'image/png'));
}

const asFile = (blob: Blob) => new File([blob], fileName, { type: 'image/png' });

/** Whether this device can hand an image to another app. If not, the button saves it. */
export function canShare(): boolean {
  try {
    return navigator.canShare?.({ files: [asFile(new Blob(['x'], { type: 'image/png' }))] }) ?? false;
  } catch {
    return false;
  }
}

function save(blob: Blob) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

/** Opens the device's own share menu, or saves the picture if there isn't one. */
export async function shareOrSave(blob: Blob): Promise<'shared' | 'saved' | 'closed'> {
  if (canShare()) {
    try {
      await navigator.share({ files: [asFile(blob)] });
      return 'shared';
    } catch (error) {
      if ((error as Error).name === 'AbortError') return 'closed'; // you closed the menu
    }
  }
  save(blob);
  return 'saved';
}
