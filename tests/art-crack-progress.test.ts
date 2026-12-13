import { describe, expect, it } from 'vitest';
import { palCss } from '../src/content/palette';
import { CRACK_STAGES, TILE_PX } from '../src/content/tiles';
import { paintCracks } from '../src/render/atlas';

const ink = palCss('ink.line'), gold = palCss('light.gold'), hot = palCss('light.hot');
function mask(stage: number) {
  const pixels = new Map<number, string>();
  const canvas = {
    globalAlpha: 1,
    fillStyle: '',
    fillRect(x: number, y: number, w: number, h: number) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(TILE_PX);
      expect(y + h).toBeLessThanOrEqual(TILE_PX);
      for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) pixels.set(x + dx + TILE_PX * (y + dy), this.fillStyle);
    },
  };
  paintCracks(canvas as unknown as CanvasRenderingContext2D, 0, 0, stage);
  expect(canvas.globalAlpha).toBe(1);
  expect([...pixels.values()].every(value => [ink, gold, hot].includes(value))).toBe(true);
  return new Set([...pixels].filter(([, color]) => color === gold || color === hot).map(([key]) => key));
}

describe('the damage stages grow as one fracture', () => {
  it('each core is connected, expands in place, and fits the existing 16px tiles', () => {
    let previous = new Set<number>();
    for (let s = 0; s < CRACK_STAGES; s++) {
      const current = mask(s);
      expect([...previous].every(point => current.has(point)), 'the crack must not jump to a new shape').toBe(true);
      expect(current.size).toBeGreaterThan(previous.size);
      const connected = new Set<number>(), todo = [current.values().next().value!];
      while (todo.length) {
        const p = todo.pop()!;
        if (!current.has(p) || connected.has(p)) continue;
        connected.add(p);
        if (p % TILE_PX > 0) todo.push(p - 1);
        if (p % TILE_PX < TILE_PX - 1) todo.push(p + 1);
        todo.push(p + TILE_PX, p - TILE_PX);
      }
      expect(connected.size).toBe(current.size);
      previous = current;
    }
  });
});
