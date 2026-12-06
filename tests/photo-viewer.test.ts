// The full-screen photo's zoom and pan (issue #529, PHOTOS §5): pure functions, no DOM.
import { describe, expect, it } from 'vitest';
import { VIEW_START, ZOOM_MAX, ZOOM_MIN, clampPan, clampZoom, panBy, toggleZoom, zoomAbout, type View } from '../src/game/photo-viewer';

const FRAME = { w: 400, h: 400 };

describe('the full-screen photo zooms from 1 to 3 and pans only over its overhang (issue #529)', () => {
  it('the zoom clamps to [1, 3]; a photo opened starts at 1 with no pan', () => {
    expect(ZOOM_MIN).toBe(1);
    expect(ZOOM_MAX).toBe(3);
    expect(clampZoom(0.2)).toBe(1);
    expect(clampZoom(9)).toBe(3);
    expect(clampZoom(2.5)).toBe(2.5);
    expect(clampZoom(Number.NaN)).toBe(1);
    expect(VIEW_START).toEqual({ zoom: 1, panX: 0, panY: 0 });
  });

  it('at zoom 1 the pan is always 0', () => {
    expect(clampPan({ zoom: 1, panX: 80, panY: -60 }, FRAME)).toEqual({ zoom: 1, panX: 0, panY: 0 });
    expect(panBy(VIEW_START, 50, 50, FRAME)).toEqual({ zoom: 1, panX: 0, panY: 0 });
  });

  it('a pan is clamped so the image never leaves an empty edge: at most half its overhang each way', () => {
    // at zoom 2 the image is 800 px in a 400 px window: 200 px of overhang on each side
    expect(clampPan({ zoom: 2, panX: 900, panY: -900 }, FRAME)).toEqual({ zoom: 2, panX: 200, panY: -200 });
    expect(panBy({ zoom: 2, panX: 150, panY: 0 }, 100, 30, FRAME)).toEqual({ zoom: 2, panX: 200, panY: 30 });
  });

  it('a zoom about a point keeps the image point under it where it was', () => {
    const v: View = { zoom: 1.5, panX: 40, panY: -20 };
    const px = 70, py = -30;
    // the image point under (px, py) before the zoom, in the image's own frame from its centre
    const qx = (px - v.panX) / v.zoom, qy = (py - v.panY) / v.zoom;
    const next = zoomAbout(v, 1.6, px, py);
    expect(next.zoom).toBeCloseTo(2.4, 9);
    expect(next.panX + next.zoom * qx).toBeCloseTo(px, 9);
    expect(next.panY + next.zoom * qy).toBeCloseTo(py, 9);
  });

  it('a zoom about the centre keeps the pan proportional, and a zoom past the limits stops at them', () => {
    expect(zoomAbout(VIEW_START, 2, 0, 0)).toEqual({ zoom: 2, panX: 0, panY: 0 });
    expect(zoomAbout({ zoom: 2.5, panX: 0, panY: 0 }, 2, 0, 0)).toEqual({ zoom: 3, panX: 0, panY: 0 });
    // already at the limit: nothing changes
    const top = { zoom: 3, panX: 10, panY: 5 };
    expect(zoomAbout(top, 1.15, 100, 100)).toBe(top);
  });

  it('a zoom with a frame keeps the pan inside it', () => {
    const v = zoomAbout(VIEW_START, 3, 180, 180, FRAME);
    expect(Math.abs(v.panX)).toBeLessThanOrEqual(400 * (v.zoom - 1) / 2 + 1e-9);
    expect(Math.abs(v.panY)).toBeLessThanOrEqual(400 * (v.zoom - 1) / 2 + 1e-9);
  });

  it('a double click or tap toggles 1 and 2 about the point, and back to the start from above 1', () => {
    const z2 = toggleZoom(VIEW_START, 0, 0, FRAME);
    expect(z2.zoom).toBe(2);
    expect(toggleZoom(z2, 0, 0, FRAME)).toEqual(VIEW_START);
    // a point off the centre keeps that point under it when it zooms to 2
    const off = toggleZoom(VIEW_START, 60, 0, { w: 4000, h: 4000 });
    expect(off.zoom).toBe(2);
    expect(off.panX).toBeCloseTo(60 - 60 * 2, 9);
  });
});
