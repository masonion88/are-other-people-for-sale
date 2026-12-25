import { h } from '../dom';
import { fill, type Box } from '../world/places';
import { tween, type World } from '../world/world';
import { clearings } from './parts';

/** The crowd spells something out: whoever stands inside a letter lights up. */

export const FACE = "'Schibsted Grotesk Variable', system-ui, sans-serif";

/** The line breaks that let the words be largest in this box. */
export function fitWords(text: string, w: number, tall: number, measure: (line: string) => number) {
  const words = text.toUpperCase().split(' ');
  let best = { size: 0, lines: [text] };
  for (let mask = 0; mask < 1 << (words.length - 1); mask++) {
    const lines = [words[0]];
    for (let i = 1; i < words.length; i++) {
      if (mask & (1 << (i - 1))) lines.push(words[i]);
      else lines[lines.length - 1] += ` ${words[i]}`;
    }
    const size = Math.min(w / Math.max(...lines.map(measure)), tall / (lines.length * 0.84));
    if (size > best.size) best = { size, lines };
  }
  return best;
}

/** Tells whether a point on the screen is inside a letter. */
export function stencil(text: string, box: Box): (x: number, y: number) => boolean {
  const canvas = h('canvas', { width: Math.max(1, Math.round(box.w)), height: Math.max(1, Math.round(box.h)) });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return () => false;
  ctx.font = `900 100px ${FACE}`;
  const { size, lines } = fitWords(text, box.w, box.h, (line) => ctx.measureText(line).width / 100);
  ctx.font = `900 ${size}px ${FACE}`;
  // Tall poster letters: stretched to use the height there is.
  const step = size * 0.84;
  const tall = Math.min(1.45, Math.max(1, box.h / (step * lines.length)));
  const top = (box.h / tall - step * lines.length) / 2;
  ctx.scale(1, tall);
  lines.forEach((line, i) => ctx.fillText(line, (box.w - ctx.measureText(line).width) / 2, top + step * i + size * 0.77));
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return (x, y) => {
    const px = Math.round(x - box.x);
    const py = Math.round(y - box.y);
    return px >= 0 && py >= 0 && px < canvas.width && py < canvas.height && data[(py * canvas.width + px) * 4 + 3] > 127;
  };
}

/** Spells `text` across `box`, sweeping from the left. */
export function spell(world: World, text: string, box: () => Box, ms: number) {
  let sweep: ReturnType<typeof tween> | null = null;
  let live = true;
  const place = () => {
    const view = world.view();
    const all = fill(view, clearings(world));
    const b = box();
    const inLetter = stencil(text, { x: b.x + 14, y: b.y, w: b.w - 28, h: b.h });
    for (const s of all.slots) {
      const lit = inLetter(s.x, s.y - 7 * all.zoom);
      s.group = lit ? 0 : 1;
      s.rank = lit ? (s.x / view.w) * 100 : 0;
    }
    return { ...all, first: 0 };
  };
  const ready = document.fonts?.load(`900 40px ${FACE}`) ?? Promise.resolve();
  void ready.catch(() => {}).then(async () => {
    if (!live) return;
    const there = world.show(place, ms);
    world.wave = 9;
    world.orange = true;
    world.ripple = true;
    world.level(0, 0);
    world.level(1, 0);
    await there;
    if (!live) return;
    sweep = tween(1500, (t) => world.level(0, 112 * t));
  });
  return () => {
    live = false;
    sweep?.stop();
  };
}
