import { AIR, MAT, MATERIALS, sameMaterial } from '../../../src/content/materials';
import { ELEMENTS, EL_FIRE, EL_LAVA, EL_WATER, elemKind } from '../../../src/content/elements';
import type { VoxelWorld } from '../../../src/world/world';

const SIDE = 2, BELOW = 6, ABOVE = 3;

export class RoomBox {
  private constructor(
    readonly w: number, readonly d: number, readonly height: number, readonly open: Uint8Array,
    readonly blocks: Uint8Array, readonly elems: Uint8Array,
  ) {}

  static copy(world: VoxelWorld, r: { x0: number; y0: number; z0: number; w: number; d: number; height: number; open: Uint8Array }): RoomBox {
    const box = new RoomBox(r.w, r.d, r.height, r.open, new Uint8Array(RoomBox.size(r)), new Uint8Array(RoomBox.size(r)));
    for (let z = -SIDE; z < r.d + SIDE; z++) for (let y = -BELOW; y < r.height + ABOVE; y++) for (let x = -SIDE; x < r.w + SIDE; x++) {
      const i = box.index(x, y, z);
      box.blocks[i] = world.get(r.x0 + x, r.y0 + y, r.z0 + z);
      box.elems[i] = world.elemAt(r.x0 + x, r.y0 + y, r.z0 + z);
    }
    return box;
  }

  private static size(r: { w: number; d: number; height: number }) { return (r.w + 2 * SIDE) * (r.d + 2 * SIDE) * (r.height + BELOW + ABOVE); }

  clone(): RoomBox { return new RoomBox(this.w, this.d, this.height, this.open, this.blocks.slice(), this.elems.slice()); }

  opened(): RoomBox | null {
    const out = this.clone();
    let any = false;
    for (let i = 0; i < out.blocks.length; i++) if (sameMaterial(out.blocks[i], MAT.crate)) { out.blocks[i] = AIR; any = true; }
    return any ? out : null;
  }

  private index(x: number, y: number, z: number): number {
    if (x < -SIDE || z < -SIDE || y < -BELOW || x >= this.w + SIDE || z >= this.d + SIDE || y >= this.height + ABOVE) return -1;
    return x + SIDE + (this.w + 2 * SIDE) * (y + BELOW + (this.height + BELOW + ABOVE) * (z + SIDE));
  }

  inRoom(x: number, z: number) { return x >= 0 && z >= 0 && x < this.w && z < this.d && this.open[x + z * this.w] === 1; }
  get(x: number, y: number, z: number): number { const i = this.index(x, y, z); return i < 0 ? 1 : this.blocks[i]; }
  elem(x: number, y: number, z: number): number { const i = this.index(x, y, z); return i < 0 ? 0 : this.elems[i]; }
  solid = (x: number, y: number, z: number): boolean => !this.inRoom(x, z) || this.get(x, y, z) !== AIR;

  put(x: number, y: number, z: number, m: number) {
    const i = this.index(x, y, z);
    if (i < 0) return;
    this.blocks[i] = m;
    this.elems[i] = 0;
  }

  water(x: number, y: number, z: number) { return elemKind(this.elem(x, y, z)) === EL_WATER; }
  burns(x: number, y: number, z: number) { const k = elemKind(this.elem(x, y, z)); return k === EL_LAVA || k === EL_FIRE; }
  medium(x: number, y: number, z: number) { return ELEMENTS[elemKind(this.elem(Math.floor(x), Math.floor(y), Math.floor(z)))] ?? null; }
  slippery(x: number, y: number, z: number) { return !!MATERIALS[this.get(Math.floor(x), Math.floor(y), Math.floor(z))]?.slippery; }
  diggable(x: number, y: number, z: number) { const m = MATERIALS[this.get(x, y, z)]; return !!m && m.id !== AIR && m.tier <= 2 && Number.isFinite(m.hp); }
  shell(x: number, y: number, z: number) { return !this.inRoom(x, z) || y < 0 || y >= this.height; }

  changes(before: RoomBox): { blocks: number; elems: number; first: string } {
    let blocks = 0, elems = 0, first = '';
    for (let z = 0; z < this.d; z++) for (let x = 0; x < this.w; x++) {
      if (!this.inRoom(x, z)) continue;
      for (let y = -BELOW + 1; y < this.height; y++) {
        const i = this.index(x, y, z), block = this.blocks[i] !== before.blocks[i], elem = this.elems[i] !== before.elems[i];
        if (block) blocks++;
        if (elem) elems++;
        if ((block || elem) && !first) first = `${x},${z} h${y}`;
      }
    }
    return { blocks, elems, first };
  }
}
