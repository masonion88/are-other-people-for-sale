import { siteAddress } from './config';
import { people } from './crowd/crowd';
import { H, W } from './crowd/person';
import { INKS, LINE, PAPER, printer } from './crowd/stage';
import { figures as f, show } from './data';
import type { Answers } from './flow';

/** The picture you can share: your guesses, and none of the answers. Drawn here, on your device. */

const WIDTH = 1080;
const HEIGHT = 1350;
const EDGE = 64;
const FONT = "'Schibsted Grotesk Variable', system-ui, sans-serif";
const MINT = '#8fdcd4';
const YELLOW = INKS[2];

export const fileName = 'my-guesses.png';

interface Band {
  ground: string;
  asks: [string, string];
  groups: { label: string; n: number }[];
}

/** Every word and number in the picture. The answers must never be in here. */
export const bands = (guess: Answers['guess']): Band[] => [
  {
    ground: MINT,
    asks: ['How many of 100 people contacted', 'the owner of a lost wallet?'],
    groups: [
      { label: 'Empty', n: guess.walletEmpty ?? 0 },
      { label: `With ${show(f.walletMoney)} in it`, n: guess.walletCash ?? 0 },
    ],
  },
  {
    ground: YELLOW,
    asks: ['How many of 100 people said', 'they would give blood?'],
    groups: [
      { label: 'For free', n: guess.bloodFree ?? 0 },
      { label: `For ${show(f.payment)}`, n: guess.bloodPaid ?? 0 },
    ],
  },
  {
    ground: PAPER,
    asks: ['How many of 1,000 donors gave blood at', `a local drive for a ${show(f.giftCard)} gift card?`],
    groups: [{ label: 'With the gift card', n: guess.donorsPaid ?? 0 }],
  },
];

export async function drawGuesses(guess: Answers['guess']): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  // The page's own typeface, once it has loaded. Without it, the system's.
  await Promise.all([700, 800].map((weight) => document.fonts?.load(`${weight} 40px ${FONT}`))).catch(() => {});

  const write = (text: string, x: number, y: number, size: number, weight = 700, color = LINE) => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  };
  const box = (y: number, height: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, y, WIDTH, height);
  };
  const stamp = printer();

  box(0, HEIGHT, PAPER);
  write('Are other people', EDGE, 118, 88, 800);
  write('for sale?', EDGE, 208, 88, 800);
  ctx.textAlign = 'right';
  write('My guesses', WIDTH - EDGE, 206, 42);
  ctx.textAlign = 'left';

  const top = 256;
  const tall = 326;
  bands(guess).forEach(({ ground, asks, groups }, b) => {
    const y = top + b * tall;
    const line = y + 256;
    box(y, tall, ground);
    asks.forEach((words, i) => write(words, EDGE, y + 56 + i * 48, 42));

    const room = { w: (WIDTH - 2 * EDGE) / groups.length - 24, h: line - (y + 126) };
    const most = Math.max(...groups.map((g) => g.n), 1);
    // The largest whole-pixel size at which the bigger group still fits.
    let k = 6;
    let cols = 1;
    let rows = 1;
    for (; ; k--) {
      cols = Math.floor(room.w / (12.5 * k));
      rows = Math.ceil(most / cols);
      if ((rows - 1) * 9 * k + 18 * k <= room.h || k === 1) break;
    }
    groups.forEach(({ label, n }, g) => {
      const left = EDGE + (g * (WIDTH - 2 * EDGE)) / groups.length;
      for (let i = Math.ceil(n / cols) * cols - 1; i >= 0; i--) {
        if (i >= n) continue;
        const row = Math.floor(i / cols);
        const x = left + 12.5 * k * ((i % cols) + 0.5 + (row % 2) / 2);
        stamp(ctx, people[i], Math.round(x - (W * k) / 2), Math.round(line - row * 9 * k - (H - 1) * k), k);
      }
      write(`${label}: ${n}`, left, line + 54, 42, 800);
    });
    box(line, 8, LINE);
  });

  const foot = top + 3 * tall;
  box(foot, HEIGHT - foot, LINE);
  write('What would you guess?', EDGE, foot + 56, 42, 800, PAPER);
  write(siteAddress, EDGE, foot + 96, 30, 500, PAPER);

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
