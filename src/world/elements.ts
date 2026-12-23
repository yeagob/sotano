// The element simulation: water and lava flow, fire burns and spreads, elements react
// (docs/architecture/ELEMENTS.md §9.2, review in docs/reviews/elements.md). Only active cells are
// ticked (the Noita lesson): any change to a block or an element wakes the cell and its six
// neighbours; a cell that didn't change drops out. Fixed 10 Hz tick with a per-tick budget.
//
// Each tick reads the old state and writes a list of changes, applied afterwards in a fixed
// order (flows, then reactions, then fires catching), so the result never depends on the order
// cells were woken in.
//
// Flow is Minecraft-style and bounded: sources never change; a flowing cell takes its level from
// its neighbours, so it recedes when its source goes. A falling column keeps the level that fed it
// (it never refills), and fluids spread sideways only from cells resting on something solid or on
// a source of their own kind: a pool can never flood more than a source's reach, however far it falls.

import {
  BURNING_MAX, BURN_TICKS, BURN_TICK_S, CATCH_LEVEL, EL_FIRE, EL_LAVA, EL_NONE, EL_WATER, ELEMENTS, FIRE_DECAY,
  GREEN_EMBER_LEVEL, GREEN_FLAME_FACTOR, GREEN_SPREAD_FACTOR, IGNITE_CHANCE, IGNITE_PER_TICK, LAVA_BURN_TICK_S, SOURCE, SPREAD_CROWD, SPREAD_MAX, SPREAD_TICK,
  elemByte, elemKind, elemLevel, isFalling, isSource, type ElementKey,
} from '../content/elements';
import { AIR, MAT, mat } from '../content/materials';
import { REACTIONS, type ReactionDef } from '../content/reactions';
import { hash3 } from '../core/rng';
import type { VoxelSpace } from './space';

export const ELEMENT_TICK = 0.1;
/** Cells processed per tick at most; the rest wait for the next tick. */
export const ELEMENT_BUDGET = 3000;
/** Ticks per frame at most (a long frame never runs a burst of ticks). */
const MAX_TICKS_PER_FRAME = 3;
const FIRE_DECAY_TICKS = Math.round(FIRE_DECAY / ELEMENT_TICK);
/** Element ticks between two burn ticks of a burning block, and next to lava. */
const BURN_INTERVAL = Math.round(BURN_TICK_S / ELEMENT_TICK);
const LAVA_BURN_INTERVAL = Math.max(1, Math.round(LAVA_BURN_TICK_S / ELEMENT_TICK));

const N6: [number, number, number][] = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]];
const SIDE4 = N6.slice(0, 4);
const KEY: (ElementKey | null)[] = [null, 'water', 'lava', 'fire'];
const GREEN_FUEL = new Set([MAT.root, MAT.rootbark, MAT.log, MAT.bough, MAT.oldbark, MAT.leaves, MAT.youngleaf]);

/**
 * Chance per burn tick that a burning block lights one flammable neighbour (constants in content/elements.ts).
 * `ticksLeft` is the burn ticks the block has left (BURN_TICKS down to 1), `fires` the burning blocks in the
 * world. Near its end the block is up to 1.5 times as likely to spread; each other active fire doubles it at most.
 */
export function spreadChance(ticksLeft: number, fires: number): number {
  const late = 1 - Math.min(BURN_TICKS, Math.max(0, ticksLeft)) / BURN_TICKS;
  const crowd = Math.min(Math.max(fires - 1, 0), SPREAD_CROWD) / SPREAD_CROWD;
  return Math.min(SPREAD_MAX, SPREAD_TICK * (0.5 + late) * (1 + crowd));
}

/** What the simulation asks the game (events, damage pipeline, effects). */
export interface ElementHost {
  /** Seed for spread rolls (`fork('elements')`): each roll is a hash of (seed, cell, tick), so
   *  one fire never changes another's luck. */
  seed: number;
  /** Optional authored water volume: visible/swimmable but isolated from fluid propagation. */
  heldWater?(x:number,y:number,z:number):boolean;
  /** Solid for fluids: blocks and closed doors. */
  blocked(x: number, y: number, z: number): boolean;
  /** A flammable block is about to catch (fire or lava). Return false if an item stopped it.
   *  On true the block starts to burn in place; it is removed by `burnOut` when its wood is used up,
   *  or by the player's break before that (the simulation then drops the fire). */
  ignite(x: number, y: number, z: number, material: number, by: 'fire' | 'lava'): boolean;
  /** A burning block has used up its wood: the game removes it through its break path. Return false
   *  if an item stopped the removal; the block then keeps burning and is offered again on the next burn tick. */
  burnOut(x: number, y: number, z: number, material: number, by: 'fire' | 'lava'): boolean;
  /** A reaction is about to happen at (x, y, z). Return the material it leaves (AIR for "gone"),
   *  or null if an item stopped it. */
  react(x: number, y: number, z: number, r: ReactionDef, result: number): number | null;
  /** Effects for a reaction, a catch, a burn tick or a flame going out (particles, sound). */
  fx(kind: 'steam' | 'hiss' | 'catch' | 'out' | 'burn', x: number, y: number, z: number): void;
}

interface Change { x: number; y: number; z: number; v: number; hiss?: boolean }
interface Reaction { x: number; y: number; z: number; r: ReactionDef; source: boolean }
interface Catch { x: number; y: number; z: number; m: number; by: 'fire' | 'lava' }
/** A flammable block that is burning: it keeps its material until it burns out or is broken. */
interface Burn { x: number; y: number; z: number; m: number; by: 'fire' | 'lava'; left: number; next: number }

export const BOMB_FIRE_RING_WIDTH = 2;

/**
 * Lay a two-block annulus of ordinary, decaying fire over solid ground just outside a blast.
 * Search a small vertical band for steps and avoid replacing fluids or closed doors. Only the
 * stored VoxelSpace accepts element writes; outer streamed terrain currently cannot store fire.
 */
export function igniteFireRing(
  w: VoxelSpace, blocked: (x: number, y: number, z: number) => boolean,
  x: number, y: number, z: number, radius: number,
): number {
  if (![x, y, z, radius].every(Number.isFinite) || radius < 0 || radius > 16) return 0;
  const outer = radius + BOMB_FIRE_RING_WIDTH, bx = Math.floor(x), by = Math.floor(y), bz = Math.floor(z);
  const reach = Math.ceil(outer) + 1;
  let lit = 0;
  for (let dz = -reach; dz <= reach; dz++) for (let dx = -reach; dx <= reach; dx++) {
    const cx = bx + dx, cz = bz + dz;
    const dist = Math.hypot(cx + 0.5 - x, cz + 0.5 - z);
    if (dist <= radius || dist > outer) continue;
    // Prefer the nearest supporting surface, rather than a nearby ceiling above the blast.
    for (const dy of [0, -1, 1, -2, 2, -3, 3]) {
      const cy = by + dy;
      if (!w.inside(cx, cy, cz) || !w.inside(cx, cy - 1, cz)) continue;
      if (w.get(cx, cy, cz) !== AIR || blocked(cx, cy, cz) || !blocked(cx, cy - 1, cz)) continue;
      // Do not extinguish or displace existing fire, water, or lava.
      if (w.elemAt(cx, cy, cz)) break;
      w.setElem(cx, cy, cz, EL_FIRE, CATCH_LEVEL);
      if (elemKind(w.elemAt(cx, cy, cz)) === EL_FIRE) lit++;
      break;
    }
  }
  return lit;
}

export class ElementSim {
  private active = new Set<number>();
  /** Burning blocks by cell index. They are solid, so they are not in `active`; every tick looks at them. */
  private burning = new Map<number, Burn>();
  private acc = 0;
  private tick = 0;
  /** Cells processed on the last tick (debug HUD). */
  lastWork = 0;

  constructor(private world: VoxelSpace, private host: ElementHost) {
    world.onChange = (x, y, z) => this.wakeAround(x, y, z);
  }

  get pending() { return this.active.size; }

  /** Blocks burning now. */
  get burns() { return this.burning.size; }

  isBurning(x: number, y: number, z: number): boolean {
    return this.world.inside(x, y, z) && this.burning.has(this.world.idx(x, y, z));
  }

  /**
   * Sets a flammable block alight. It stays where it is and burns for BURN_TICKS burn ticks (faster beside lava),
   * then the host removes it and a flame is left in its cell. Returns false when the block is not flammable, is
   * already burning, the burning budget is full, or the host stopped it.
   */
  kindle(x: number, y: number, z: number, by: 'fire' | 'lava'): boolean {
    const w = this.world;
    if (!w.inside(x, y, z)) return false;
    const i = w.idx(x, y, z), m = w.getAt(i);
    if (m === AIR || !mat(m).flammable || this.burning.has(i) || this.burning.size >= BURNING_MAX) return false;
    if (!this.host.ignite(x, y, z, m, by) || w.getAt(i) !== m) return false;
    this.burning.set(i, { x, y, z, m, by, left: BURN_TICKS, next: this.tick + this.burnInterval(x, y, z) });
    this.host.fx('catch', x, y, z);
    return true;
  }

  wake(x: number, y: number, z: number) {
    if (this.world.inside(x, y, z)) this.active.add(this.world.idx(x, y, z));
  }

  wakeAround(x: number, y: number, z: number) {
    this.wake(x, y, z);
    for (const [dx, dy, dz] of N6) this.wake(x + dx, y + dy, z + dz);
  }

  /** Wakes every element cell in a box (a room that was just carved). */
  wakeBox(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
    const w = this.world;
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++)
      if (w.inside(x, y, z) && w.elemAtIndex(w.idx(x, y, z))) this.active.add(w.idx(x, y, z));
  }

  update(dt: number) {
    this.acc = Math.min(this.acc + dt, ELEMENT_TICK * MAX_TICKS_PER_FRAME);
    while (this.acc >= ELEMENT_TICK) {
      this.acc -= ELEMENT_TICK;
      this.step();
    }
  }

  /** One tick: read a sorted slice of the active set, then apply its changes. */
  step() {
    this.tick++;
    const w = this.world;
    const batch: number[] = [];
    for (const i of this.active) {
      if (batch.length >= ELEMENT_BUDGET) break;
      batch.push(i);
    }
    for (const i of batch) this.active.delete(i);
    batch.sort((a, b) => a - b);
    this.lastWork = batch.length;
    const changes: Change[] = [], reactions: Reaction[] = [], catches: Catch[] = [], burnouts: Burn[] = [];
    const sx = w.sx, sxy = w.sx * w.sy;
    for (const i of batch) {
      const x = i % sx, y = Math.floor(i / sx) % w.sy, z = Math.floor(i / sxy);
      this.read(x, y, z, i, changes, reactions, catches);
    }
    this.burnPass(catches, burnouts);
    // apply: flows, then reactions (they win over a flow into the same cell), then burn-outs, then catches
    for (const c of changes) {
      if (c.hiss) this.host.fx('hiss', c.x, c.y, c.z);
      w.setElemByte(c.x, c.y, c.z, c.v);
    }
    const reacted = new Set<number>();
    for (const r of reactions) {
      const i = w.idx(r.x, r.y, r.z);
      if (reacted.has(i) || !w.elemAtIndex(i)) continue;
      reacted.add(i);
      const key = r.source ? r.r.source : r.r.flow;
      const result = this.host.react(r.x, r.y, r.z, r.r, key ? MAT[key] : AIR);
      if (result === null) continue;
      w.setElemByte(r.x, r.y, r.z, 0);
      if (result !== AIR) w.set(r.x, r.y, r.z, result);
      this.host.fx(r.r.fx, r.x, r.y, r.z);
    }
    for (const b of burnouts) this.consume(b);
    let caught = 0;
    for (const c of catches) {
      if (caught >= IGNITE_PER_TICK) { this.wakeAround(c.x, c.y, c.z); continue; }
      if (w.get(c.x, c.y, c.z) !== c.m || this.burning.has(w.idx(c.x, c.y, c.z))) continue;
      if (this.kindle(c.x, c.y, c.z, c.by)) caught++;
    }
  }

  /**
   * Every burning block, in cell order: a block the player broke is forgotten (its fire goes with it); a block whose
   * burn tick is due loses one tick, gives off smoke and embers, and either burns out or rolls to light each flammable
   * neighbour (`spreadChance`, seeded per cell and tick, so one fire never changes another's luck).
   */
  private burnPass(catches: Catch[], burnouts: Burn[]) {
    const w = this.world;
    for (const i of [...this.burning.keys()].sort((a, b) => a - b)) {
      const b = this.burning.get(i)!;
      if (w.getAt(i) !== b.m) { this.burning.delete(i); continue; }
      if (this.tick < b.next) continue;
      b.left--;
      this.host.fx('burn', b.x, b.y, b.z);
      if (b.left <= 0) { burnouts.push(b); continue; }
      b.next = this.tick + this.burnInterval(b.x, b.y, b.z);
      const chance = spreadChance(b.left, this.burning.size);
      for (let n = 0; n < 6; n++) {
        const [dx, dy, dz] = N6[n];
        const nx = b.x + dx, ny = b.y + dy, nz = b.z + dz, m = w.get(nx, ny, nz);
        if (m === AIR || !mat(m).flammable || this.burning.has(w.idx(nx, ny, nz))) continue;
        const green = GREEN_FUEL.has(m);
        if (hash3(this.host.seed, i, this.tick, 8 + n) >= chance * (green ? GREEN_SPREAD_FACTOR : 1)) continue;
        // A spread roll cannot conduct heat through solid timber buried in rock or wood.
        if (green && !this.hasOpenFace(nx, ny, nz)) continue;
        catches.push({ x: nx, y: ny, z: nz, m, by: 'fire' });
      }
    }
  }

  /** A block whose wood is used up: the host removes it; a flame is left where it stood (it burns down, `FIRE_DECAY`). */
  private consume(b: Burn) {
    const w = this.world, i = w.idx(b.x, b.y, b.z);
    if (w.getAt(i) !== b.m) { this.burning.delete(i); return; }
    this.burning.delete(i);
    if (!this.host.burnOut(b.x, b.y, b.z, b.m, b.by)) {
      // an item kept the block: it is still burning, and the next burn tick offers it again
      b.left = 1;
      b.next = this.tick + this.burnInterval(b.x, b.y, b.z);
      this.burning.set(i, b);
      return;
    }
    if (w.get(b.x, b.y, b.z) === AIR && !w.elemAt(b.x, b.y, b.z)) {
      w.setElem(b.x, b.y, b.z, EL_FIRE, GREEN_FUEL.has(b.m) ? GREEN_EMBER_LEVEL : CATCH_LEVEL);
      this.host.fx('catch', b.x, b.y, b.z);
    }
  }

  private hasOpenFace(x: number, y: number, z: number): boolean {
    const w = this.world;
    return N6.some(([dx, dy, dz]) => {
      const fx = x + dx, fy = y + dy, fz = z + dz;
      return w.inside(fx, fy, fz) && w.get(fx, fy, fz) === AIR && !w.elemAt(fx, fy, fz) && !this.blocked(fx, fy, fz);
    });
  }

  /** Element ticks between two burn ticks of a block at (x, y, z): faster while it touches lava. */
  private burnInterval(x: number, y: number, z: number): number {
    for (const [dx, dy, dz] of N6) if (elemKind(this.world.elemAt(x + dx, y + dy, z + dz)) === EL_LAVA) return LAVA_BURN_INTERVAL;
    return BURN_INTERVAL;
  }

  private read(x: number, y: number, z: number, i: number, changes: Change[], reactions: Reaction[], catches: Catch[]) {
    const w = this.world;
    if (w.getAt(i) !== AIR || this.host.heldWater?.(x,y,z)) return;
    const b = w.elemAtIndex(i), kind = elemKind(b), level = elemLevel(b);
    if (this.host.blocked(x, y, z) && !b) return; // a closed door holds fluids back
    // 1. flow: anything but a fluid source takes its state from its neighbours
    if (!(isSource(b) && (kind === EL_WATER || kind === EL_LAVA))) {
      const want = this.blocked(x, y, z) ? 0 : this.flowAt(x, y, z);
      // a fluid flowing into a flame takes its place; a flame never turns into "nothing" by flow
      const changesHere = kind === EL_FIRE ? want !== 0 : want !== b;
      if (changesHere) {
        // lava only moves on its own slower beat
        if ((elemKind(want) === EL_LAVA || kind === EL_LAVA) && this.tick % ELEMENTS[EL_LAVA]!.fluid!.every !== 0) {
          this.active.add(i);
          return;
        }
        changes.push({ x, y, z, v: want, hiss: kind === EL_FIRE });
        return;
      }
    }
    if (!kind) return;
    // 2. reactions with the six neighbours, always seen from the acting element's side
    if (kind === EL_WATER || kind === EL_LAVA) {
      for (const [dx, dy, dz] of N6) {
        const nx = x + dx, ny = y + dy, nz = z + dz, nb = w.elemAt(nx, ny, nz), nk = elemKind(nb);
        if (!nk || nk === kind) continue;
        let r = REACTIONS.find(q => q.a === KEY[kind] && q.b === KEY[nk]);
        if (r) { reactions.push({ x: nx, y: ny, z: nz, r, source: isSource(nb) }); continue; }
        r = REACTIONS.find(q => q.a === KEY[nk] && q.b === KEY[kind]);
        if (r) reactions.push({ x, y, z, r, source: isSource(b) });
      }
    }
    // 3. a flame needs something under it: break its block (a brazier's pillar, the crate it burns on) and it goes out
    if (kind === EL_FIRE && !this.blocked(x, y - 1, z)) {
      changes.push({ x, y, z, v: 0 });
      this.host.fx('out', x, y, z);
      return;
    }
    // 4. fire and lava light flammable neighbours; fire burns out
    if (kind === EL_FIRE || kind === EL_LAVA) {
      const by = kind === EL_FIRE ? 'fire' : 'lava';
      let fuel = false;
      for (let n = 0; n < 6; n++) {
        const [dx, dy, dz] = N6[n];
        const nx = x + dx, ny = y + dy, nz = z + dz, m = w.get(nx, ny, nz);
        if (m === AIR || !mat(m).flammable) continue;
        const green = kind === EL_FIRE && GREEN_FUEL.has(m);
        if (green && level <= GREEN_EMBER_LEVEL) continue;
        fuel = true;
        const chance = IGNITE_CHANCE[by] * (green ? GREEN_FLAME_FACTOR : 1);
        if (hash3(this.host.seed, i, this.tick, n) < chance) catches.push({ x: nx, y: ny, z: nz, m, by });
      }
      if (kind === EL_FIRE && level !== SOURCE) {
        this.active.add(i); // keeps burning down
        if (this.tick % FIRE_DECAY_TICKS === 0) {
          changes.push({ x, y, z, v: level <= 1 ? 0 : elemByte(EL_FIRE, level - 1) });
          if (level <= 1) this.host.fx('out', x, y, z);
        }
      } else if (fuel) this.active.add(i); // keeps rolling for its neighbours
    }
  }

  private blocked(x: number, y: number, z: number) {
    return this.host.blocked(x, y, z);
  }

  /** The fluid byte the empty or flowing cell (x, y, z) should hold, from its neighbours (0 = none). */
  private flowAt(x: number, y: number, z: number): number {
    const w = this.world;
    // falling: the same column keeps the level that fed it
    const above = this.host.heldWater?.(x,y+1,z) ? 0 : w.elemAt(x, y + 1, z), ak = elemKind(above);
    let water = 0, lava = 0;
    if ((ak === EL_WATER || ak === EL_LAVA) && !this.blocked(x, y + 1, z)) {
      if (ak === EL_WATER) water = elemLevel(above); else lava = elemLevel(above);
      // a falling cell reports "falling" with the level that fed it
      return elemByte(ak, ak === EL_WATER ? water : lava, true);
    }
    for (const [dx, , dz] of SIDE4) {
      const nx = x + dx, nz = z + dz, nb = this.host.heldWater?.(nx,y,nz) ? 0 : w.elemAt(nx, y, nz), nk = elemKind(nb);
      if (nk !== EL_WATER && nk !== EL_LAVA) continue;
      if (!this.rests(nx, y, nz, nk)) continue;
      const lv = elemLevel(nb) - ELEMENTS[nk]!.fluid!.drop;
      if (nk === EL_WATER) water = Math.max(water, lv); else lava = Math.max(lava, lv);
    }
    if (water <= 0 && lava <= 0) return 0;
    return water >= lava ? elemByte(EL_WATER, water) : elemByte(EL_LAVA, lava);
  }

  /** Can this fluid cell spread sideways? Only when it rests on something solid or on a source of its kind. */
  private rests(x: number, y: number, z: number, kind: number): boolean {
    if (this.blocked(x, y - 1, z)) return true;
    const below = this.world.elemAt(x, y - 1, z);
    return elemKind(below) === kind && isSource(below);
  }
}

/** True if a fluid cell is falling (for meshing and tests). */
export { isFalling, EL_NONE };
