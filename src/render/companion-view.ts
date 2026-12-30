// The ascent companions as the player sees them (ILLUMINATION.md §3): the deities in their own model and colours, every
// other friend's own model, with no tier, lit from inside in white. They float round the player, face them, and sway
// slowly. Seen, never touched.

import * as THREE from 'three';
import { pal, type PalToken } from '../content/palette';
import { ENEMY_BY_ID } from '../content/enemies';
import { CREATURE_BY_ID } from '../content/creatures';
import { buildModel } from '../entities/enemies';
import { prismaDesign } from '../content/prisma';
import { finishPrismaView } from './prisma-conversion';
import { prefersReducedMotion } from '../game/settings';
import type { EnemyDef } from '../enemies/types';
import { DEITIES } from '../sky/creatures/deities';
import { WON } from '../sky/creatures/deity';
import { HOLDER } from '../sky/render/creature-view';
import { buildCreature } from '../sky/render/plush';
import type { Animal, DeityShow, SkyActor } from '../sky/types';
import type { AllyKind } from '../game/ally-tally';
import type { Companion } from '../game/ascent-companions';

/**
 * The ending's friends are white (owner, 2026-11-26), except the deities (owner, 2026-12-28): every other friend drawn in the light's core white
 * (`light.core`), lit from inside by the same white, with no tier and no ally yellow (that colour is for the allies in
 * play, not for the ending). They are becoming the light the screen turns into.
 */
export const FRIEND_WHITE: PalToken = 'light.core';
/** The share of the white each friend gives off from inside, so it reads bright against the dusk of the strata. */
const FRIEND_GLOW_SHARE = 0.55;
const DEITY_BRIGHTNESS = 1.2;
/** Sizes round the player: a boss and a deity are made smaller so the ring holds them. */
const SCALE: Readonly<Record<AllyKind, number>> = { deity: 0.6, projection: 1, mended: 1, creature: 1, boss: 0.5 };
/** The slow sway: radians a second (well under 3 Hz) and blocks of rise and fall. */
const SWAY_RATE = 0.9, SWAY = 0.3;

interface Item { group: THREE.Group; mats: THREE.Material[]; pose?: (time: number, dt: number) => void; cleanup?: () => void }

export class CompanionView {
  private readonly items = new Map<number, Item>();
  private clock = 0;

  constructor(private readonly root: THREE.Object3D) {}

  /** Draws every companion at its place, adding the newcomers' models, facing `eye`. */
  update(dt: number, companions: readonly Companion[], eye: { x: number; z: number }) {
    this.clock += dt;
    for (const c of companions) {
      let it = this.items.get(c.slot);
      if (!it) { it = this.build(c); this.items.set(c.slot, it); }
      it.group.position.set(c.x, c.y + Math.sin(this.clock * SWAY_RATE + c.slot) * SWAY, c.z);
      it.group.rotation.y = Math.atan2(eye.x - c.x, eye.z - c.z);
      it.pose?.(this.clock + c.slot, dt);
    }
  }

  set visible(on: boolean) { for (const it of this.items.values()) it.group.visible = on; }

  private build(c: Companion): Item {
    if (c.kind === 'deity') return this.buildDeity(c.def as Animal);
    const def = ENEMY_BY_ID.get(c.def);
    const design = def && prismaDesign(c.def);
    if (def && design) {
      const view = buildModel({ ...def, model: design.model }, 'black', false, true, c.slot, true);
      const finish = finishPrismaView(view, { value: 1 }, design.tint, def.size[0], def.size[1], def.kind === 'boss');
      const group = new THREE.Group();
      group.add(view.group);
      group.scale.setScalar(SCALE[c.kind]);
      this.root.add(group);
      const mats: THREE.Material[] = [];
      group.traverse(o => { const m = (o as THREE.Mesh).material; if (m) mats.push(...(Array.isArray(m) ? m : [m])); });
      return { group, mats: mats.filter(m => m !== finish.sparks.material), cleanup: finish.dispose, pose: (time, dt) => {
        finish.time.value = time;
        finish.sparks.visible = !prefersReducedMotion();
        view.rig?.play(def.motion, { dt, state: 'move', stage: 0, move: -1, act: 0, pulse: 0, speed: 0, health: 1,
          flash: 0, allied: true, kin: 'friend', prismaJoy: 1 }, null);
      } };
    }
    const parts = (def ?? CREATURE_BY_ID.get(c.def))?.model;
    const view = buildModel({ model: [...(parts ?? [])] } as unknown as EnemyDef);
    const white = new THREE.Color(pal(FRIEND_WHITE));
    const emissive = white.clone().multiplyScalar(FRIEND_GLOW_SHARE);
    for (const m of view.mats) m.emissive.copy(emissive);
    // every part, the glowing ones too: the whole friend is white
    view.group.traverse(o => { const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined; m?.color?.copy(white); });
    const group = new THREE.Group();
    group.add(view.group);
    group.scale.setScalar(SCALE[c.kind]);
    this.root.add(group);
    const mats: THREE.Material[] = [];
    group.traverse(o => { const m = (o as THREE.Mesh).material; if (m) mats.push(...(Array.isArray(m) ? m : [m])); });
    return { group, mats };
  }

  private buildDeity(animal: Animal): Item {
    const { model } = DEITIES[animal];
    const view = buildCreature([...model.body, ...model.head]);
    view.group.traverse(o => { o.userData.roomLight = false; });
    for (const m of view.mats) m.color.multiplyScalar(DEITY_BRIGHTNESS);
    const group = new THREE.Group();
    group.add(view.group);
    group.scale.setScalar(SCALE.deity);
    this.root.add(group);
    const parts = new Map<string, THREE.Object3D>();
    for (const [name, objects] of view.parts) if (objects[0]) parts.set(name, objects[0]);
    parts.set(HOLDER, group);
    const zero = { x: 0, y: 0, z: 0 };
    const rest: Omit<DeityShow, 'time'> = {
      actor: { state: WON, body: zero } as unknown as SkyActor, telegraphing: null, smile: 0, block: 0,
      blockFrom: zero, blockPoint: zero, warning: null, warn: 0, strike: 0, yaw: 0,
    };
    return { group, mats: [...view.mats], pose: time => model.progress(parts, 1, { ...rest, time }) };
  }

  dispose() {
    for (const it of this.items.values()) {
      this.root.remove(it.group);
      it.cleanup?.();
      it.group.traverse(o => (o as THREE.Mesh).geometry?.dispose());
      for (const m of it.mats) m.dispose();
    }
    this.items.clear();
  }
}
