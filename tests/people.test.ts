import { describe, expect, it } from 'vitest';
import { people } from '../src/crowd/crowd';
import { H, POSES, W, pixels, poseAt } from '../src/crowd/person';

const picture = (i: number, pose: (typeof POSES)[number] = 'rest') => pixels(people[i], pose).join('');

describe('the crowd', () => {
  it('is 100 people who all look different', () => {
    expect(people).toHaveLength(100);
    expect(new Set(people.map((_, i) => picture(i))).size).toBe(100);
  });

  it('gives everyone a habit you can see', () => {
    people.forEach((p, i) => {
      const seen = new Set<string>();
      for (let t = 0; t < 12_000; t += 50) seen.add(picture(i, poseAt(p, t)));
      expect(seen.size, `person ${i}`).toBeGreaterThan(1);
    });
  });

  it('keeps everyone inside their own grid', () => {
    for (let i = 0; i < 100; i++)
      for (const pose of POSES) {
        const g = pixels(people[i], pose);
        for (let y = 0; y < H; y++) expect(g[y * W] + g[y * W + W - 1]).toBe(0);
        for (let x = 0; x < W; x++) expect(g[x]).toBe(0);
      }
  });
});
