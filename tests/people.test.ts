import { describe, expect, it } from 'vitest';
import { people } from '../src/crowd/crowd';
import { thousand } from '../src/crowd/thousand';
import { H, POSES, W, pixels, poseAt } from '../src/crowd/person';

const picture = (i: number, pose: (typeof POSES)[number] = 'rest') => pixels(people[i], pose).join('');

describe('the crowd', () => {
  it('is 100 people who all look different', () => {
    expect(people).toHaveLength(100);
    expect(new Set(people.map((_, i) => picture(i))).size).toBe(100);
  });

  it('grows to 1,000 for the last round, still all different, starting with the same 100', () => {
    expect(thousand).toHaveLength(1000);
    expect(thousand.slice(0, 100)).toEqual(people);
    const looks = new Map<string, number[]>();
    thousand.forEach((p, i) => {
      const look = pixels(p, 'rest').join('');
      looks.set(look, [...(looks.get(look) ?? []), i]);
    });
    expect([...looks.values()].filter((same) => same.length > 1)).toEqual([]);
  });

  it('gives everyone a habit you can see', () => {
    people.forEach((p, i) => {
      const seen = new Set<string>();
      for (let t = 0; t < 12_000; t += 50) seen.add(picture(i, poseAt(p, t)));
      expect(seen.size, `person ${i}`).toBeGreaterThan(1);
    });
  });

  it('keeps everyone inside their own grid', () => {
    for (const who of thousand)
      for (const pose of POSES) {
        const g = pixels(who, pose);
        let outside = 0;
        for (let y = 0; y < H; y++) outside += g[y * W] + g[y * W + W - 1];
        for (let x = 0; x < W; x++) outside += g[x];
        expect(outside).toBe(0);
      }
  });
});
