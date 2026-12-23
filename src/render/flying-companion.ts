// The Friendship or Teachers companion as the player sees it in the world (issue #994): the practice's own icon, facing
// the eye, with a soft halo of its path's glow behind it. Unlit like every sprite; its light is the halo, not a lamp.

import * as THREE from 'three';
import type { ItemDef } from '../items/types';
import { glowTexture, iconTexture } from './icons';

// PROVISIONAL ART (#994): the icon size, the halo size and the halo strength below are the agent's first choice. They have
// not passed the gallery gate (greyscale and colour-blind captures) and are not recorded in docs/art/DECISIONS.md yet.
/** Side of the icon and of its halo, in blocks. */
const ICON_SIZE = 0.34, HALO_SIZE = 0.75;
/** The halo's strength: present, never a flash. */
const HALO_OPACITY = 0.45;
/** Closer to the eye than this the companion rides with the player and is not drawn (it would fill the screen). */
export const HIDE_NEAR_EYE = 0.5;

export class FlyingCompanionView {
  private readonly group = new THREE.Group();
  private readonly icon = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
  private readonly halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: HALO_OPACITY,
  }));
  private shown?: string;

  constructor(private readonly root: THREE.Object3D) {
    this.icon.scale.set(ICON_SIZE, ICON_SIZE, 1);
    this.halo.scale.set(HALO_SIZE, HALO_SIZE, 1);
    this.halo.renderOrder = -1;
    this.group.add(this.halo, this.icon);
    this.group.visible = false;
    root.add(this.group);
  }

  /** Draws `def`'s companion at (x, y, z), or hides it when there is none or it rides at the eye. */
  update(def: ItemDef | undefined, x: number, y: number, z: number, eye: { x: number; y: number; z: number }, opacity = 1) {
    if (!def || opacity <= 0 || Math.hypot(x - eye.x, y - eye.y, z - eye.z) < HIDE_NEAR_EYE) { this.group.visible = false; return; }
    if (this.shown !== def.id) {
      this.shown = def.id;
      this.icon.material.map = iconTexture(def);
      this.icon.material.needsUpdate = true;
      this.halo.material.color.setHex(def.color);
    }
    this.icon.material.opacity = opacity;
    this.halo.material.opacity = HALO_OPACITY * (def.id === 'friendship' ? .5 : 1) * opacity;
    this.group.position.set(x, y, z);
    this.group.visible = true;
  }

  hide() { this.group.visible = false; }

  dispose() {
    this.root.remove(this.group);
    this.icon.material.dispose();
    this.halo.material.dispose();
  }
}
