// The Friend remains in world space. Convert a few peripheral camera landmarks to world offsets;
// the spring and collision checks still decide how the companion actually reaches them.
export class FriendshipFrame {
  private s = 0; private c = 1;
  private w = 1; private h = 1;
  update(pitch: number, fovDegrees: number, aspect: number) {
    this.s = Math.sin(pitch); this.c = Math.cos(pitch);
    this.h = Math.tan(fovDegrees * Math.PI / 360);
    this.w = this.h * Math.max(0.1, aspect);
    return this;
  }

  // First: about halfway between the former shoulder position and the corner. Alternatives hug
  // the left or top, never the right shoulder. Reserve room for the sprite and its small drift.
  offset(i: number, out: Float64Array) {
    const d = 1.5, w = d * this.w, h = d * this.h;
    const left = -Math.min(w * .73, Math.max(0, w - .32));
    const top = Math.min(h * .6, Math.max(0, h - .32));
    const x = i === 2 ? -.16 * w : left, y = i === 1 ? 0 : top;
    this.cameraOffset(x, y, d, out);
  }

  // Try the same altitudes/sideways offsets as the chosen destination. The *entire* sprite and halo
  // start beyond an edge (or behind the eye); do not rely on the projected centre alone.
  entry(i: number, edge: number, out: Float64Array) {
    this.offset(i, out);
    const x = out[0], y = this.c * out[1] - this.s * out[2], d = 1.5;
    this.cameraOffset(edge === 0 ? -d * this.w - .48 : x, edge === 1 ? d * this.h + .48 : y, d, out);
  }

  private cameraOffset(x: number, y: number, d: number, out: Float64Array) {
    out[0] = x; out[1] = this.c * y + this.s * d; out[2] = this.c * d - this.s * y;
  }

  visibility(right: number, up: number, ahead: number) {
    const d = this.c * ahead + this.s * up;
    if (d <= .3) return 0;
    const x = right / (this.w * d), y = (this.c * up - this.s * ahead) / (this.h * d);
    // Allow a soft fade before the sprite itself reaches the middle; under no circumstances
    // should a teleported or lingering sprite sweep across the player's line of sight.
    const inset = .17 / d;
    const clearance = Math.max(-x - inset / this.w, y - inset / this.h);
    return Math.max(0, Math.min(1, (clearance - .16) / .16));
  }
}
