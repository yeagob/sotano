import { Vector3 } from 'three';
import type { Intents } from '../combat/intents';
import type { ItemDef } from '../items/types';
import type { IntentSpec } from './events';

/** One response per successful ordinary cast, never per volley strand or child shot. */
export function fireCompanion(def: ItemDef | undefined, intents: Pick<Intents, 'fire'>, shot: IntentSpec, eye: Vector3, direction: Vector3, right: Vector3) {
  const scale = def?.companion;
  if (!scale || !def) return;
  const from = eye.clone().addScaledVector(right, -0.15).addScaledVector(direction, 0.25);
  from.y += 0.04;
  // No inherited player velocity: it would dominate a slow companion's straight flight.
  const echo: IntentSpec = {
    speed: shot.speed * scale.speed, flight: shot.flight * scale.distance / scale.speed,
    damage: shot.damage * scale.force, mining: shot.mining * scale.force, knock: shot.knock * scale.force,
    gravity: shot.gravity, radius: shot.radius * 0.8, polarity: shot.polarity, color: shot.color,
    pierce: 0, pierceTier: 0, phase: 0, volley: 1, bounces: 0, homing: 0, homingTarget: 'block',
    tags: new Set([def.id]),
  };
  intents.fire(echo, from, direction, new Vector3());
}
