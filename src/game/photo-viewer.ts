// The full-screen photo viewer's zoom and pan (issue #529, PHOTOS §5). Pure: no DOM, no game state.
// A view is the zoom and the pan of the photo inside its square window. The pan is in CSS pixels from the window's centre,
// so a point of the window is the same point at every zoom. At zoom 1 the pan is 0.

export const ZOOM_MIN = 1;
export const ZOOM_MAX = 3;
/** One notch of the wheel, and the step of the + and - keys is 0.5 (the caller passes the factor). */
export const WHEEL_ZOOM = 1.15;
/** An arrow press pans this share of the window. */
export const PAN_STEP = 0.1;
/** A held zoom key (or pad trigger) steps again every this many seconds. */
export const VIEW_ZOOM_REPEAT_S = 0.15;

export interface View { zoom: number; panX: number; panY: number }
export interface Frame { w: number; h: number }

export const VIEW_START: View = { zoom: ZOOM_MIN, panX: 0, panY: 0 };

export function clampZoom(z: number): number {
  if (!Number.isFinite(z)) return ZOOM_MIN;
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));
}

/** The pan that keeps the image's edge off the inside of its window: at most half the image's overhang on each side. */
export function clampPan(view: View, frame: Frame): View {
  const mx = frame.w * (view.zoom - ZOOM_MIN) / 2;
  const my = frame.h * (view.zoom - ZOOM_MIN) / 2;
  // + 0 turns a negative zero into 0, so a pan of 0 is always the same value
  return { zoom: view.zoom, panX: Math.min(mx, Math.max(-mx, view.panX)) + 0, panY: Math.min(my, Math.max(-my, view.panY)) + 0 };
}

/**
 * The view after a zoom by `factor` about a point (px, py) from the window's centre: the image point under the point
 * stays under it. The zoom is clamped to [1, 3]; a frame, when given, clamps the pan too.
 */
export function zoomAbout(view: View, factor: number, px: number, py: number, frame?: Frame): View {
  const zoom = clampZoom(view.zoom * factor);
  if (zoom === view.zoom) return view;
  const k = zoom / view.zoom;
  const next: View = { zoom, panX: px - (px - view.panX) * k, panY: py - (py - view.panY) * k };
  return frame ? clampPan(next, frame) : next;
}

/** A pan by (dx, dy) CSS pixels, clamped to the frame. At zoom 1 it does nothing. */
export function panBy(view: View, dx: number, dy: number, frame: Frame): View {
  return clampPan({ zoom: view.zoom, panX: view.panX + dx, panY: view.panY + dy }, frame);
}

/** Double click or double tap: from zoom 1 to 2 about the point, from anything above 1 back to the start. */
export function toggleZoom(view: View, px: number, py: number, frame: Frame): View {
  if (view.zoom >= 1.5) return { ...VIEW_START };
  return zoomAbout(view, 2 / view.zoom, px, py, frame);
}
