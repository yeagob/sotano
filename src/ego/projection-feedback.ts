import type { Scene } from 'three';
import { pal } from '../content/palette';
import type { Enemy } from '../enemies/types';
import type { Enemies } from '../entities/enemies';
import { Particles } from '../render/particles';

/** Keep the projection feedback in the isolated cave, not the dungeon scene.
 * The native Enemies hurt/kill path still owns flash, armour, release chips and lifetime. */
export class EgoProjectionFeedback {
  readonly particles: Particles;
  constructor(scene: Scene) { this.particles = new Particles(scene, 640, 1); }

  hit(enemies: Pick<Enemies, 'hurt'>, e: Enemy, amount: number, x: number, z: number, impulse = 3): boolean {
    if (!e.alive || e.hidden || e.spawning > 0 || !Number.isFinite(amount) || amount <= 0 ||
        !Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(impulse)) return false;
    const length = Math.hypot(x, z) || 1;
    const push = Math.max(0, impulse) / length;
    enemies.hurt(e, amount, x * push, z * push, true);
    if (e.alive) {
      const b = e.body;
      this.particles.burst(b.x, b.y + b.h * 0.6, b.z, pal('cold.body'), 5, 1.7, 0.075);
    }
    return true;
  }

  update(dt: number) { this.particles.update(dt); }
  dispose() { this.particles.dispose(); }
}
