import { describe, expect, it } from 'vitest';
import { DESK, LOOKS, SHEET, WALLET, YOU, lookOf, person, sheet } from '../src/world/art';
import { H, POSES, W, pixels, poseAt } from '../src/world/person';
import { CROWD } from '../src/world/places';

const everyone = Array.from({ length: LOOKS }, (_, i) => person(i));

describe('the people', () => {
  it('are 500 drawings that all look different', () => {
    expect(new Set(everyone.map((p) => pixels(p, 'rest').join(''))).size).toBe(500);
  });

  it('make 1,000 donors with no two alike: another color order for the second 500', () => {
    const looks = Array.from({ length: 1000 }, (_, i) => JSON.stringify(lookOf(i + 1)));
    expect(new Set(looks).size).toBe(1000);
  });

  it('never repeat within 6,000 people in the big crowd', () => {
    for (const from of [0, CROWD - 6000]) expect(new Set(Array.from({ length: 6000 }, (_, i) => JSON.stringify(lookOf(from + i)))).size).toBe(6000);
  });

  it('each have a habit you can see', () => {
    everyone.slice(0, 100).forEach((p, i) => {
      const seen = new Set<string>();
      for (let t = 0; t < 12_000; t += 50) seen.add(pixels(p, poseAt(p, t)).join(''));
      expect(seen.size, `person ${i}`).toBeGreaterThan(1);
    });
  });

  it('stay inside their own grid', () => {
    let outside = 0;
    for (const who of everyone)
      for (const pose of POSES) {
        const g = pixels(who, pose);
        for (let y = 0; y < H; y++) outside += g[y * W] + g[y * W + W - 1];
        for (let x = 0; x < W; x++) outside += g[x];
      }
    expect(outside).toBe(0);
  });
});

describe('the sheet of drawings', () => {
  const art = sheet();
  const drawn = (look: number) => {
    let n = 0;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) n += art[((Math.floor(look / SHEET.across) * H + y) * SHEET.w + (look % SHEET.across) * POSES.length * W + x) * 2] ? 1 : 0;
    return n;
  };
  it('has everyone, you, three wallets and a desk', () => {
    for (const look of [0, 1, LOOKS - 1, YOU, WALLET, WALLET + 1, WALLET + 2, DESK]) expect(drawn(look), `look ${look}`).toBeGreaterThan(40);
    expect(drawn(WALLET + 2)).toBeGreaterThan(drawn(WALLET + 1)); // more cash shows
    expect(art.every((v) => v <= 3)).toBe(true);
  });
});
