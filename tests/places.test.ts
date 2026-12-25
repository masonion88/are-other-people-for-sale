import { describe, expect, it } from 'vitest';
import { fitWords } from '../src/scenes/lettering';
import { closeGaps } from '../src/scenes/parts';
import { CROWD, blocks, columns, fill, order, stepOut } from '../src/world/places';

const views = [[320, 568, 2], [360, 740, 3], [740, 360, 3], [1280, 800, 1], [2560, 1300, 1]].map(([w, h, dpr]) => ({ w, h, dpr }));

describe('where everyone stands', () => {
  it.each(views)('fills a $w by $h screen with one person per wallet, clear of the words', (view) => {
    const holes = [{ x: 10, y: 60, w: 250, h: 120 }, { x: 10, y: 200, w: 180, h: 60 }];
    const { zoom, slots } = fill(view, holes);
    expect(slots).toHaveLength(17_303);
    expect(CROWD).toBe(17_303);
    // 2 is how far someone may be nudged off their spot.
    const hit = slots.filter((s) => holes.some((b) => s.x > b.x + 2 * zoom && s.x < b.x + b.w - 2 * zoom && s.y > b.y + 2 * zoom && s.y < b.y + b.h));
    expect(hit).toEqual([]);
    expect(slots.filter((s) => s.x < -9 * zoom || s.x > view.w + 9 * zoom || s.y < 0 || s.y > view.h + 9 * zoom)).toEqual([]);
  });

  it.each([[3, 100], [2, 100], [1, 1000]])('stands %i columns of %i, in full rows, from the bottom up', (count, n) => {
    const boxes = Array.from({ length: count }, (_, i) => ({ x: i * 110, y: 50, w: 100, h: 300 }));
    const { slots, zoom } = columns(boxes, n, 2);
    expect(slots).toHaveLength(count * n);
    boxes.forEach((b, g) => {
      const mine = slots.filter((s) => s.group === g);
      expect(mine.map((s) => s.rank)).toEqual(Array.from({ length: n }, (_, i) => i + 0.5));
      expect(mine.every((s) => s.x > b.x - zoom && s.x < b.x + b.w + zoom && s.y > b.y && s.y <= b.y + b.h)).toBe(true);
      // Someone 20 ranks up never stands lower.
      expect(mine.every((s, i) => !mine[i + n / 5] || mine[i + n / 5].y < s.y + 2 * zoom)).toBe(true);
    });
  });

  it('puts the 13 in front of the 987, larger', () => {
    const { slots } = stepOut({ x: 0, y: 0, w: 320, h: 340 }, 13, 1000);
    const [few, rest] = [slots.slice(0, 13), slots.slice(13)];
    expect(rest).toHaveLength(987);
    expect(Math.max(...few.map((s) => s.y))).toBeLessThan(Math.min(...rest.map((s) => s.y)));
    expect(Math.min(...few.map((s) => s.scale!))).toBeGreaterThan(1.5);
  });

  it('shares everyone out over 40 blocks', () => {
    const { slots } = blocks({ x: 0, y: 0, w: 320, h: 460 }, 40);
    const size = Array.from({ length: 40 }, (_, g) => slots.filter((s) => s.group === g).length);
    expect(slots).toHaveLength(17_303);
    expect([Math.min(...size), Math.max(...size)]).toEqual([432, 433]);
    expect(slots.every((s) => s.rank >= 0 && s.rank < 100)).toBe(true);
  });

  it('gives you the spot nearest the middle, and keeps everyone', () => {
    const slots = Array.from({ length: 500 }, (_, i) => ({ x: i % 25, y: Math.floor(i / 25) }));
    const out = order(slots, { x: 12, y: 10 });
    expect(out[0]).toEqual({ x: 12, y: 10 });
    expect(new Set(out).size).toBe(500);
  });
});

describe('the clearings around words', () => {
  const line = (y: number, w: number) => ({ x: 10, y, w, h: 30 });
  const widths = (...ws: number[]) => closeGaps(ws.map((w, i) => line(i * 24, w))).map((b) => b.w);
  it('close a short line between two longer ones, and leave the rest', () => {
    expect(widths(200, 90, 240)).toEqual([200, 200, 240]);
    expect(widths(200, 240, 90)).toEqual([200, 240, 90]);
    expect(closeGaps([line(0, 200), line(100, 90), line(200, 240)])[1].w).toBe(90); // far apart
  });
});

describe('spelling it out', () => {
  const measure = (line: string) => line.length * 0.65;
  it('breaks the title to suit the screen', () => {
    expect(fitWords('Are other people for sale?', 340, 560, measure).lines).toEqual(['ARE', 'OTHER', 'PEOPLE', 'FOR', 'SALE?']);
    expect(fitWords('Are other people for sale?', 1200, 560, measure).lines).toEqual(['ARE OTHER', 'PEOPLE', 'FOR SALE?']);
  });
});
