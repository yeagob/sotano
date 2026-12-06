import { WALK } from '../physics/jump';
import { flicker } from './dressing-plan';

export interface TorchPasser { x: number; y: number; z: number; vx: number; vz: number }

/** The two wind components retain the passing body's direction as its wake dies away. */
export class TorchMotion {
  windX = 0;
  windZ = 0;
  height = 1;
  energy = 1;
  heat = 1;

  constructor(readonly x: number, readonly y: number, readonly z: number, private readonly phase: number) {}

  step(time: number, dt: number, body?: TorchPasser) {
    let targetX = 0, targetZ = 0;
    if (body) {
      const speed = Math.hypot(body.vx, body.vz);
      const rush = Math.max(0, Math.min(1, (speed - WALK) / 2));
      const dx = this.x - body.x, dz = this.z - body.z, dy = this.y - body.y - 1.4;
      const near = Math.max(0, 1 - (dx * dx + dz * dz + dy * dy * 0.55) / 8);
      if (rush * near > 0) {
        targetX = body.vx / speed * rush * near;
        targetZ = body.vz / speed * rush * near;
      }
    }
    // Short, soft attack followed by a longer recovery. Neither an input press nor a teleport makes a gust.
    const blend = 1 - Math.exp(-dt * (targetX || targetZ ? 8 : 4));
    this.windX += (targetX - this.windX) * blend;
    this.windZ += (targetZ - this.windZ) * blend;
    const gust = Math.hypot(this.windX, this.windZ);
    const breath = flicker(time + this.phase);
    this.height = 1 + 0.10 * breath - 0.22 * gust;
    this.energy = 1 + 0.065 * breath - 0.19 * gust;
    this.heat = 0.6 + 0.22 * breath - 0.36 * gust;
  }
}
