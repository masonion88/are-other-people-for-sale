/**
 * The people. Each one is a handful of choices (shape, hair, clothes, a small
 * habit) turned into a 19 by 27 grid of pixels. All drawn here, in code.
 *
 * They are printed in riso ink colors, so nobody has a real skin tone, and
 * nobody has a name or a story.
 */

export const W = 19;
export const H = 27;
const CX = 9;

/** What a pixel is. 1 is the ink line; 2 to 5 are the color inks and bare paper. */
export type Ink = 0 | 1 | 2 | 3 | 4 | 5;
const INKS: Ink[] = [2, 3, 4, 5];
const LINE: Ink = 1;
const PAPER: Ink = 5;

const HAIR = 16;
type Habit = 'breathe' | 'look' | 'tap' | 'hop' | 'nod';
const HABITS: Habit[] = ['breathe', 'look', 'tap', 'hop', 'nod'];

export interface Person {
  skin: Ink;
  top: Ink;
  hair: Ink;
  legs: Ink;
  headW: number;
  headH: number;
  bodyW: number;
  bodyH: number;
  legH: number;
  headShape: number;
  hairStyle: number;
  pattern: number;
  dress: boolean;
  glasses: boolean;
  beard: boolean;
  scarf: boolean;
  bag: boolean;
  chair: boolean;
  eyes: number;
  mouth: number;
  side: 1 | -1;
  habit: Habit;
  period: number;
  phase: number;
  blink: number;
}

export type Pose = 'rest' | 'blink' | 'a' | 'b' | 'walk1' | 'walk2';
export const POSES: Pose[] = ['rest', 'blink', 'a', 'b', 'walk1', 'walk2'];

/** Repeatable randomness, so it is the same crowd every time. */
export function seeded(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makePerson(seed: number): Person {
  const r = seeded(seed * 7919 + 101);
  const pick = <T>(from: T[]) => from[Math.floor(r() * from.length)];
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const skin = pick(INKS);
  const top = pick(INKS.filter((c) => c !== skin));
  const hair = pick([LINE, LINE, ...INKS.filter((c) => c !== skin)]);
  return {
    skin,
    top,
    hair,
    legs: pick([LINE, LINE, top, hair]),
    headW: int(5, 6),
    headH: int(4, 5),
    bodyW: int(4, 6),
    bodyH: int(3, 4),
    legH: int(1, 2),
    headShape: int(0, 3),
    hairStyle: int(0, HAIR - 1),
    pattern: int(0, 5),
    dress: r() < 0.2,
    glasses: r() < 0.16,
    beard: r() < 0.14,
    scarf: r() < 0.12,
    bag: r() < 0.12,
    chair: r() < 0.04,
    eyes: int(1, 2),
    mouth: int(0, 3),
    side: r() < 0.5 ? 1 : -1,
    habit: pick(HABITS),
    period: 900 + r() * 1500,
    phase: r() * 5000,
    blink: 2600 + r() * 3000,
  };
}

/** You, on the first two screens: not printed yet. */
export const you: Person = {
  ...makePerson(1),
  skin: PAPER, top: PAPER, hair: PAPER, legs: PAPER,
  headW: 6, headH: 5, bodyW: 6, bodyH: 4, legH: 2, headShape: 0, hairStyle: 0, pattern: 0,
  dress: false, glasses: false, beard: false, scarf: false, bag: false, chair: false,
  eyes: 1, mouth: 0, side: 1, habit: 'breathe', period: 1100, phase: 0, blink: 3100,
};

interface Moves {
  squash?: number;
  look?: number;
  lift?: 0 | 1 | 2;
  hop?: number;
  shut?: boolean;
}

function movesFor(p: Person, pose: Pose): Moves {
  if (pose === 'rest') return {};
  if (pose === 'blink') return { shut: true };
  if (pose === 'walk1') return { lift: 1, hop: 1 };
  if (pose === 'walk2') return { lift: 2 };
  const first = pose === 'a';
  switch (p.habit) {
    case 'breathe': return first ? { squash: 1 } : {};
    case 'look': return { look: first ? -1 : 1 };
    case 'tap': return first ? { lift: p.side === 1 ? 1 : 2 } : {};
    case 'hop': return first ? { hop: 1 } : {};
    case 'nod': return first ? { squash: 1, look: p.side } : { look: p.side };
  }
}

/** Which pose someone is in, `t` milliseconds in. Everyone keeps their own time. */
export function poseAt(p: Person, t: number): Pose {
  if ((t + p.phase) % p.blink < 130) return 'blink';
  const beat = ((t + p.phase) / p.period) % 2;
  switch (p.habit) {
    case 'breathe': return beat > 1 ? 'a' : 'rest';
    case 'look': return beat < 0.6 ? 'a' : beat > 1.4 ? 'b' : 'rest';
    case 'tap': return beat > 1 && Math.floor(beat * 6) % 2 ? 'a' : 'rest';
    case 'hop': return beat > 1.85 ? 'a' : 'rest';
    case 'nod': return beat > 1.7 ? 'a' : beat < 0.5 ? 'b' : 'rest';
  }
}

export function pixels(p: Person, pose: Pose): Uint8Array {
  const m = movesFor(p, pose);
  const g = new Uint8Array(W * H);
  const dot = (x: number, y: number, c: Ink) => {
    if (x >= 0 && x < W && y >= 0 && y < H) g[y * W + x] = c;
  };
  const box = (x: number, y: number, w: number, h: number, c: Ink) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, c);
  };

  const { side, hair, headW, headH, bodyW, bodyH } = p;
  const floor = H - 2 - (m.hop ?? 0);
  const legH = p.chair ? 3 : p.legH;
  const left = CX - (bodyW >> 1);
  const right = left + bodyW - 1;
  const hip = floor - legH;
  const shoulder = hip - bodyH + 1 + (m.squash ?? 0);

  // Legs, or a wheelchair.
  if (p.chair) {
    box(left, hip + 1, bodyW, 1, p.legs);
    for (const [x, y] of [[1, 0], [2, 0], [0, 1], [3, 1], [0, 2], [3, 2], [1, 3], [2, 3]]) dot(CX - 2 + x, floor - 3 + y, LINE);
    dot(CX + 3, floor, LINE);
    dot(CX + 4, floor - 1, p.legs);
  } else {
    const inset = bodyW > 5 ? 1 : 0;
    box(left + inset, hip + 1, 1, legH - (m.lift === 1 ? 1 : 0), p.legs);
    box(right - inset, hip + 1, 1, legH - (m.lift === 2 ? 1 : 0), p.legs);
  }

  // Body and clothes.
  for (let y = shoulder; y <= hip; y++) {
    const row = y - shoulder;
    const flare = p.dress && row >= hip - shoulder - 1 ? 1 : 0;
    for (let x = left - flare; x <= right + flare; x++) {
      let c = p.top;
      if (p.pattern === 1 && row % 2) c = hair === p.top ? PAPER : hair;
      if (p.pattern === 2 && (x + row) % 3 === 0) c = p.skin;
      if (p.pattern === 3 && row > 1 && x > left && x < right) c = p.legs;
      if (p.pattern === 4 && x === CX) c = LINE;
      dot(x, y, c);
    }
  }

  // Arms.
  for (const x of [left - 1, right + 1]) {
    box(x, shoulder + 1, 1, Math.min(3, bodyH - 1), p.top);
    dot(x, shoulder + Math.min(4, bodyH), p.skin);
  }

  // Head.
  const hl = CX - (headW >> 1);
  const hr = hl + headW - 1;
  const crown = shoulder - headH;
  const chin = shoulder - 1;
  for (let y = crown; y <= chin; y++)
    for (let x = hl; x <= hr; x++) {
      const edge = x === hl || x === hr;
      const rounded = (y === crown && p.headShape !== 1) || (y === chin && (p.headShape === 0 || p.headShape === 2));
      if (!(edge && rounded)) dot(x, y, p.skin);
    }

  // Hair and hats.
  const fringe = (rows: number) => {
    box(hl + 1, crown, headW - 2, 1, hair);
    if (rows > 1) box(hl, crown + 1, headW, rows - 1, hair);
  };
  switch (p.hairStyle) {
    case 0: break;
    case 1: fringe(2); break;
    case 2: fringe(2); box(hl, crown + 1, 1, 3, hair); box(hr, crown + 1, 1, 3, hair); break;
    case 3: fringe(2); box(hl - 1, crown + 1, 1, headH + 1, hair); box(hr + 1, crown + 1, 1, headH + 1, hair); break;
    case 4: fringe(1); for (let x = hl; x <= hr; x += 2) dot(x, crown - 1, hair); break;
    case 5: fringe(2); box(CX - 1, crown - 2, 2, 2, hair); break;
    case 6:
      box(hl - 1, crown - 1, headW + 2, 3, hair); box(hl, crown - 2, headW, 1, hair);
      box(hl - 1, crown + 2, 1, 2, hair); box(hr + 1, crown + 2, 1, 2, hair); break;
    case 7: box(CX - 1, crown - 2, 2, 3, hair); break;
    case 8: box(hl, crown - 1, headW, 2, hair); box(hl - 1, crown + 1, headW + 2, 1, hair === LINE ? p.top : LINE); break;
    case 9: box(hl + 1, crown - 2, headW - 2, 2, hair); box(hl - 2, crown, headW + 4, 1, hair); break;
    case 10: fringe(2); box(hl - 2, crown + 1, 2, 2, hair); box(hr + 1, crown + 1, 2, 2, hair); break;
    case 11: fringe(1); box(hl, crown + 1, headW >> 1, 1, hair); break;
    case 12: for (let x = hl - 1; x <= hr + 1; x++) { dot(x, crown + (x % 2), hair); dot(x, crown - (x % 2), hair); } break;
    case 13: box(hl, crown - 1, headW, 2, hair); box(side > 0 ? hr + 1 : hl - 2, crown, 2, 1, hair); break;
    case 14:
      box(hl - 1, crown, 1, headH + 1, hair); box(hr + 1, crown, 1, headH + 1, hair);
      box(hl, crown - 1, headW, 2, hair); box(hl, chin, headW, 2, hair); break;
    case 15: box(hl - 1, crown - 1, headW + 2, 2, hair); box(hl, crown - 2, headW, 1, hair); dot(CX, crown - 1, p.top); break;
  }

  // Face.
  const odd = headW % 2 === 1;
  const look = m.look ?? 0;
  const brow = crown + 2;
  const eyeL = CX - 1 - p.eyes + look;
  const eyeR = CX + p.eyes - (odd ? 0 : 1) + look;
  const bearded = p.beard && p.hairStyle !== 14;
  if (bearded) {
    box(hl, chin - 1, headW, 2, hair);
    dot(CX - (odd ? 0 : 1), chin - 1, p.skin);
  }
  if (!m.shut) {
    dot(eyeL, brow, LINE);
    dot(eyeR, brow, LINE);
  }
  if (p.glasses) {
    box(eyeL - 1, brow - 1, 3, 1, LINE);
    box(eyeR - 1, brow - 1, 3, 1, LINE);
  }
  if (p.mouth && !bearded && headH > 4) {
    const y = Math.min(brow + 2, chin);
    if (p.mouth > 1) dot(CX - 1 + look, y, LINE);
    dot(CX + look - (odd ? 0 : 1), y, LINE);
  }

  // Extras.
  if (p.scarf) box(left, shoulder, bodyW, 1, hair === p.top ? p.skin : hair);
  if (p.bag) box(side < 0 ? right + 2 : left - 3, hip - 1, 2, 2, hair === PAPER ? 2 : hair);
  return g;
}
