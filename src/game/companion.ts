import { Vector3 } from 'three';
import type { Intents } from '../combat/intents';
import type { ItemDef } from '../items/types';
import type { IntentSpec } from './events';

/** Blocks ahead of the eye where the echo from a flying companion crosses the player's aim (issue #994). */
export const ECHO_AIM_DISTANCE = 10;

/**
 * One response per successful ordinary cast, never per volley strand or child shot. With `origin` (the companion's place in
 * the world) the echo leaves from there and flies toward the point the player aims at, ECHO_AIM_DISTANCE ahead; without it
 * (no place yet) it leaves just beside the eye along the player's aim, as before.
 */
export function fireCompanion(def: ItemDef | undefined, intents: Pick<Intents, 'fire'>, shot: IntentSpec, eye: Vector3, direction: Vector3, right: Vector3,
  origin?: { x: number; y: number; z: number }) {
  const scale = def?.companion;
  if (!scale || !def) return;
  let from: Vector3, dir = direction;
  if (origin) {
    from = new Vector3(origin.x, origin.y, origin.z);
    dir = eye.clone().addScaledVector(direction, ECHO_AIM_DISTANCE).sub(from);
    if (dir.lengthSq() < 1e-6) dir = direction; else dir.normalize();
  } else {
    from = eye.clone().addScaledVector(right, -0.15).addScaledVector(direction, 0.25);
    from.y += 0.04;
  }
  // No inherited player velocity: it would dominate a slow companion's straight flight.
  const echo: IntentSpec = {
    speed: shot.speed * scale.speed, flight: shot.flight * scale.distance / scale.speed,
    damage: shot.damage * scale.force, mining: shot.mining * scale.force, knock: shot.knock * scale.force,
    gravity: shot.gravity, radius: shot.radius * 0.8, polarity: shot.polarity, color: shot.color,
    pierce: 0, pierceTier: 0, phase: 0, volley: 1, bounces: 0, homing: 0, homingTarget: 'block',
    tags: new Set([def.id]),
    ...(shot.resonance ? { resonance: shot.resonance } : {}),
  };
  intents.fire(echo, from, dir, new Vector3());
}
