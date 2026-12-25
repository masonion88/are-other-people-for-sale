import { h } from '../dom';
import { isStill, onMotionChange } from '../motion';
import { H, POSES, W, pixels, poseAt, type Person, type Pose } from './person';

export const LINE = '#32241e';
export const PAPER = '#ffffff';
export const INKS = ['#ff6c2f', '#4a6fd0', '#ffd23f'];

export interface Spot {
  x: number;
  y: number;
}

export interface Plan {
  /** CSS pixels per drawn pixel. */
  scale: number;
  /** Where person `i` belongs: x is their middle, y is under their feet. */
  spot(i: number): Spot;
}

/** How people get onto the canvas. */
export interface Prints {
  /** The size changed: a drawn pixel is now `k` device pixels. */
  size(k: number): void;
  /** Draw person `i` with the top left of their grid at x, y. */
  stamp(ctx: CanvasRenderingContext2D, i: number, pose: Pose, x: number, y: number): void;
}

export interface Stage {
  el: HTMLCanvasElement;
  /** Ask everyone to go to their spot again. They walk there, unless motion is off or `jump` is set. */
  move(jump?: boolean): void;
  /** Resolves once nobody is walking. */
  settled(): Promise<void>;
  destroy(): void;
}

/** Sizes from big to small that land on whole device pixels, so the art stays crisp. */
export function sizes(max: number, min: number): number[] {
  const dpr = globalThis.devicePixelRatio || 1;
  const out: number[] = [];
  for (let k = Math.floor(max * dpr); k >= Math.max(1, Math.ceil(min * dpr)); k--) out.push(k / dpr);
  return out.length ? out : [Math.max(1, Math.round(min * dpr)) / dpr];
}

/** All poses of one person on a small sheet: paper shape, ink, then line, side by side. */
function sheet(p: Person): HTMLCanvasElement {
  const c = h('canvas', { width: W * 3, height: H * POSES.length });
  const ctx = c.getContext('2d')!;
  POSES.forEach((pose, row) => {
    const g = pixels(p, pose);
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : g[y * W + x]);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const v = at(x, y);
        const put = (col: number, color: string) => {
          ctx.fillStyle = color;
          ctx.fillRect(col * W + x, row * H + y, 1, 1);
        };
        if (v) put(0, PAPER);
        if (v > 1 && v < 5) put(1, INKS[v - 2]);
        if (v === 1 || (!v && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)))) put(2, LINE);
      }
  });
  return c;
}

/** A small sheet each, scaled up as it is drawn. Good for crowds of a hundred or so. */
function sheetEach(people: Person[]): Prints {
  const sheets = people.map(sheet);
  let size = 1;
  return {
    size: (k) => void (size = k),
    stamp(ctx, i, pose, x, y) {
      const row = POSES.indexOf(pose) * H;
      const slip = Math.max(1, Math.round((devicePixelRatio || 1) * 0.75)); // ink printed a hair off its line
      for (const [col, off] of [[0, 0], [1, slip], [2, 0]])
        ctx.drawImage(sheets[i], col * W, row, W, H, x + off, y + off, W * size, H * size);
    },
  };
}

/** Draws single people at rest, for a still picture. x, y is the top left of their grid. */
export function printer() {
  const sheets = new Map<Person, HTMLCanvasElement>();
  return (ctx: CanvasRenderingContext2D, who: Person, x: number, y: number, k: number) => {
    if (!sheets.has(who)) sheets.set(who, sheet(who));
    ctx.imageSmoothingEnabled = false;
    for (const [col, off] of [[0, 0], [1, 1], [2, 0]]) ctx.drawImage(sheets.get(who)!, col * W, 0, W, H, x + off, y + off, W * k, H * k);
  };
}

interface Actor extends Spot {
  who: Person;
  i: number;
  goal: Spot;
  walking: boolean;
}

/** A canvas full of people who each have a spot to stand on. */
export function pixelStage(people: Person[], plan: (w: number, h: number) => Plan, shared?: Prints): Stage {
  const el = h('canvas', { 'aria-hidden': 'true' });
  const ctx = el.getContext('2d');
  const prints = ctx && (shared ?? sheetEach(people));
  const actors: Actor[] = ctx ? people.map((who, i) => ({ who, i, x: 0, y: 0, goal: { x: 0, y: 0 }, walking: false })) : [];
  let now: Plan | null = null;
  let raf = 0;
  let last = 0;
  let waiting: (() => void)[] = [];

  const settle = () => {
    waiting.forEach((done) => done());
    waiting = [];
  };

  function draw(t: number) {
    if (!ctx || !prints || !now) return;
    const dpr = devicePixelRatio || 1;
    const k = Math.round(now.scale * dpr);
    const still = isStill();
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.imageSmoothingEnabled = false;
    for (const a of [...actors].sort((p, q) => p.y - q.y)) {
      const pose: Pose = still ? 'rest' : a.walking ? (Math.floor((t + a.who.phase) / 95) % 2 ? 'walk1' : 'walk2') : poseAt(a.who, t);
      prints.stamp(ctx, a.i, pose, Math.round(a.x * dpr - (W * k) / 2), Math.round(a.y * dpr) - (H - 1) * k);
    }
  }

  function step(dt: number): boolean {
    let busy = false;
    for (const a of actors) {
      const dx = a.goal.x - a.x;
      const dy = a.goal.y - a.y;
      const far = Math.hypot(dx, dy);
      const reach = dt * Math.max(0.12, far / 420);
      a.walking = far > Math.max(0.5, reach);
      if (a.walking) {
        a.x += (dx / far) * reach;
        a.y += (dy / far) * reach;
        busy = true;
      } else Object.assign(a, a.goal);
    }
    return busy;
  }

  function tick(t: number) {
    raf = 0;
    const dt = Math.min(250, t - last); // a slow phone drops frames; it doesn't walk slower
    const wasWalking = actors.some((a) => a.walking);
    // Idle habits need about ten frames a second; walking gets every frame.
    if (wasWalking || t - last > 90) {
      const busy = step(dt);
      last = t;
      draw(t);
      if (!busy) settle();
    }
    if (!isStill()) raf = requestAnimationFrame(tick);
  }

  function wake() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (!ctx || !now) return settle();
    if (isStill()) {
      for (const a of actors) Object.assign(a, a.goal, { walking: false });
      draw(0);
      settle();
    } else {
      draw(performance.now()); // never start on an empty field
      raf = requestAnimationFrame(tick);
    }
  }

  function move(jump = false) {
    if (!now) return;
    if (!actors.some((a) => a.walking)) last = performance.now();
    actors.forEach((a, i) => {
      a.goal = now!.spot(i);
      if (jump) Object.assign(a, a.goal, { walking: false });
      else a.walking = Math.hypot(a.goal.x - a.x, a.goal.y - a.y) > 0.5;
    });
    wake();
  }

  function fit() {
    const { clientWidth: w, clientHeight: hgt } = el;
    if (!w || !hgt || !ctx) return;
    const dpr = devicePixelRatio || 1;
    el.width = Math.round(w * dpr);
    el.height = Math.round(hgt * dpr);
    now = plan(w, hgt);
    prints!.size(Math.round(now.scale * dpr));
    move(true);
  }

  const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
  watch?.observe(el);
  const forget = onMotionChange(wake);

  return {
    el,
    move,
    settled: () => (actors.some((a) => a.walking) ? new Promise((done) => waiting.push(done)) : Promise.resolve()),
    destroy() {
      cancelAnimationFrame(raf);
      watch?.disconnect();
      forget();
      settle();
    },
  };
}
