import type { Scene } from 'three';
import type { Polarity } from '../combat/polarity';
import type { DamageKind } from '../core/damage';
import type { Rng } from '../core/rng';
import type { StatMod } from '../core/stats';
import type { Actor } from '../entities/actors';
import type { Carried, PlayerMedium } from '../entities/player';
import type { SavedItem } from '../items/inventory';
import type { ItemDef } from '../items/types';
import type { DebrisSystem } from '../physics/debris';
import type { Body } from '../physics/voxel-collide';
import type { Loot, Point, Threat } from './brain';

export interface CloneSnapshot {
  catalog: ReadonlyMap<string, ItemDef>;
  items: readonly SavedItem[];
  memory: Readonly<Record<string, Readonly<Record<string, number>>>>;
  mods: readonly StatMod[];
  hand: readonly Carried[];
  bombs: number;
  profile(id: string): boolean;
}

export interface CloneSelf { readonly id: number; hp: number; maxHp: number; body: Body; room: number }

export interface CloneLoot extends Loot { take(): void }

export interface CloneHost {
  scene: Scene;
  rng: Rng;
  itemRng(id: string, copy: number): Rng;
  debris(): DebrisSystem;
  solid(x: number, y: number, z: number): boolean;
  spectralPass(x: number, y: number, z: number): boolean;
  spectralBoundary(x: number, y: number, z: number): boolean;
  harm(x: number, y: number, z: number): boolean;
  material(x: number, y: number, z: number): number;
  element(x: number, y: number, z: number): 'water' | 'lava' | 'fire' | null;
  medium(body: Body, eye: number): PlayerMedium;
  foes(): readonly Actor[];
  hurt(target: Actor, amount: number, kind: DamageKind, source: string, kx: number, kz: number): boolean;
  reflects(target: Actor, x: number, y: number, z: number): boolean;
  hurtSelf(amount: number, source: string): void;
  damageBlock(x: number, y: number, z: number, amount: number, debris: boolean): boolean;
  placeBlock(x: number, y: number, z: number, material: number): boolean;
  explode(x: number, y: number, z: number, radius: number, blocks: number, damage: number): void;
  lightBomb(x: number, y: number, z: number, vx: number, vz: number, fuse: number, blast: { radius: number; blocks: number; damage: number }): void;
  hitCube(cube: number, vx: number, vy: number, vz: number, charge: () => boolean): void;
  freeze(target: number, seconds: number): void;
  shove(target: number, dx: number, dz: number, speed: number): void;
  ignite(x: number, y: number, z: number, radius: number, ring: boolean): void;
  loot(): readonly CloneLoot[];
  threats(): readonly Threat[];
  bombRadius(cube: number): number;
  notice(shot: Point & { vx: number; vy: number; vz: number; gravity: number; r: number; damage: number }): void;
  clearShots(inside: (x: number, y: number, z: number) => boolean): void;
  astray(): boolean;
  comeBack(): void;
  path(to: Point): readonly [number, number];
  time(): number;
  fx(x: number, y: number, z: number, color: number, n: number, speed: number, size: number): void;
  ray(source: string, x: number, y: number, z: number, tx: number, ty: number, tz: number, polarity: Polarity): void;
  cue(kind: string, x: number, y: number, z: number): void;
  sound(name: 'shoot' | 'swish' | 'charged' | 'beam' | 'greatcut' | 'dash' | 'kick' | 'pickup' | 'launch' | 'fuse' | 'heal' | 'jump' | 'place'): void;
}
