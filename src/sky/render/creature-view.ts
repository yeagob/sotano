// The plush models of sky creatures, built from ModelPart through buildModel (docs/architecture/SKY.md §5.1).
// Each creature hangs in a holder group at its body's feet; the holder follows the body, and is hidden while
// the creature is parked (another floor). The holder is also a named part, so marks ride with the body.

import * as THREE from 'three';
import { paintAllied, type View } from '../../entities/enemies';
import { FROST_GLOW } from '../../render/frost-tint';
import { pal } from '../../content/palette';
import type { Polarity } from '../../combat/polarity';
import { buildCreature } from './plush';
import type { VictoryEnvelope } from '../creatures/victory-pose';
import type { CreatureViewApi, DeityModel, MinionModel, Parts, SkyActor } from '../types';

/** The part name of a creature's holder (its feet are the holder's origin). */
export const HOLDER = '@holder';

interface Item { holder: THREE.Group; parts: Map<string, THREE.Object3D>; flash: number; emissive: Map<THREE.MeshLambertMaterial, THREE.Color>; view: View }

const NO_GLOW = new THREE.Color(0, 0, 0);

export class CreatureView implements CreatureViewApi {
  private items = new Map<number, Item>();

  constructor(private root: THREE.Object3D) {}

  add(a: SkyActor, model: DeityModel | MinionModel) {
    const built = buildCreature('parts' in model ? model.parts : [...model.body, ...model.head]);
    const holder = new THREE.Group();
    holder.add(built.group);
    built.group.traverse(o => { o.userData.roomLight = false; });
    this.root.add(holder);
    const parts = new Map<string, THREE.Object3D>();
    for (const [name, objs] of built.parts) if (objs[0]) parts.set(name, objs[0]);
    parts.set(HOLDER, holder);
    this.items.set(a.id, { holder, parts, flash: 0, emissive: new Map(), view: built });
  }

  remove(id: number) {
    const it = this.items.get(id);
    if (!it) return;
    this.root.remove(it.holder);
    disposeTree(it.holder);
    this.items.delete(id);
  }

  parts(id: number): Parts | null {
    return this.items.get(id)?.parts ?? null;
  }

  envelope(id: number): VictoryEnvelope | null {
    const it = this.items.get(id);
    if (!it) return null;
    const box = new THREE.Box3().setFromObject(it.view.group);
    if (box.isEmpty()) return null;
    const origin = it.holder.getWorldPosition(new THREE.Vector3());
    box.translate(origin.negate());
    return {
      radius: Math.hypot(Math.max(Math.abs(box.min.x),Math.abs(box.max.x)),Math.max(Math.abs(box.min.z),Math.abs(box.max.z)))+.25,
      bottom:box.min.y-.18,top:box.max.y+.25,
    };
  }

  visualScale(id: number, scale: number) {
    this.items.get(id)?.holder.scale.setScalar(scale);
  }

  /** A brief polarity-colored impact, restoring each part's own emissive color afterwards. */
  flash(id: number, polarity: Polarity) {
    const it = this.items.get(id);
    if (!it) return;
    it.holder.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const mat of materials) {
        if (!(mat instanceof THREE.MeshLambertMaterial)) continue;
        if (!it.emissive.has(mat)) it.emissive.set(mat, mat.emissive.clone());
        mat.emissive.setHex(pal(polarity === 'positive' ? 'light.gold' : 'cold.body'));
      }
    });
    it.flash = 0.15;
  }

  /** `frosted` says which creatures are frozen now: their view takes the shared frost coat (render/frost-tint.ts,
   *  issue #674), the same rule as every being of the dungeon. */
  update(dt: number, actors: readonly SkyActor[], frosted?: (id: number) => boolean) {
    for (const a of actors) {
      const it = this.items.get(a.id);
      if (!it) continue;
      const b = a.body;
      if (it.flash > 0) {
        it.flash = Math.max(0, it.flash - dt);
        if (it.flash === 0) {
          for (const [material, color] of it.emissive) material.emissive.copy(color);
          it.emissive.clear();
        }
      }
      const frost = !!frosted?.(a.id);
      if (frost !== it.view.frost) {
        paintAllied(it.view, false, frost);
        // the lift goes under a running flash: the flash restores it when it ends
        const glow = frost ? FROST_GLOW : NO_GLOW;
        for (const m of it.view.coat) {
          const mat = m as THREE.MeshLambertMaterial;
          if (it.emissive.has(mat)) it.emissive.set(mat, glow.clone());
          else mat.emissive.copy(glow);
        }
      }
      it.holder.position.set(b.x, b.y, b.z);
      it.holder.scale.setScalar(a.scale ?? 1);
      it.holder.visible = !a.parked;
    }
  }

  dispose() {
    for (const id of [...this.items.keys()]) this.remove(id);
  }
}

/** Frees the geometry and the materials of a built model. */
function disposeTree(o: THREE.Object3D) {
  o.traverse(c => {
    const m = c as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry.dispose();
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) mat.dispose();
  });
}
