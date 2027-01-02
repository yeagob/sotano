// Enemies are projections: patterns that block intention, given a body of cubes
// (docs/design/built/projections/README.md). Like items, they are data plus code: a definition with stats,
// a cube model and a behaviour built by a factory (see behaviours.ts). One file per enemy
// in src/content/enemies/.

import type { PickupKind } from '../game/events';
import type { Actor } from '../entities/actors';
import type { ElementAffinity, ElementKey } from '../content/elements';
import type { Strike } from './attacks';
import type { Polarity } from '../combat/polarity';
import type { Tier } from './tiers';

/** How a projection lives with one element: its affinity (content/elements.ts DEFAULT_AFFINITY
 *  fills what is left out) and an optional reaction when its body goes in. */
export type ElementSense = Partial<ElementAffinity> & {
  /** Called once when the projection's body enters the element. */
  enter?(e: Enemy): void;
};

/** One texel: creature boxes are whole texels (docs/art/DECISIONS.md §8.2). */
export const TX = 1 / 16;

/** One box of an enemy's cube model, relative to its feet. */
export interface ModelPart {
  size: [number, number, number];
  pos: [number, number, number];
  color: number;
  /** Unlit and bright (eyes, glows). */
  glow?: boolean;
  /** Lies flush on a face of another part (a dark socket on a top). Drawn with a depth offset so it
   *  wins that shared face instead of flickering against it; the geometry is unchanged. */
  inlay?: boolean;
  /** Tilt around X in radians (a hunched head, a pointing arm). */
  tilt?: number;
  /** Full rotation [x, y, z] in radians (overrides `tilt`). */
  rot?: [number, number, number];
  /** Attach to the first part with this name: `pos` and rotation become relative to it (eyes on a tilted head). */
  parent?: string;
  /** Named parts can be animated: legL/legR/armL/armR (walk), head; 'tell' and 'core' glow brighter as
   *  it winds up or swells (the telegraph, docs/art/DECISIONS.md §8.5). */
  name?: string;
  joint?: string;
  eye?: boolean;
}

export type BeingKind = 'projection' | 'creature' | 'boss';

export interface EnemyDef {
  id: string;
  kind?: BeingKind;
  responds?: Polarity;
  /** Its bolts and strikes are intentions of this polarity (the Shadow's are cold): one that reaches an ally of the
   *  player turns it hostile at once and harms it (friendly fire, POLARITY.md). Its touch and its bombs are plain harm. */
  intends?: Polarity;
  name: string;
  /** The pattern it stands for (shown in the inventory's bestiary later). */
  pattern: string;
  /** Life at birth, for a projection or a creature. A boss has none: its life comes from its floor and the run's seed (`bossLife`, content/bosses). */
  hp?: number;
  /** Bosses only: its life from your health in points as it materialises, instead of the boss life of its
   *  floor (`bossLife`), and no practice changes it at spawn (the Shadow: the same hearts as yours, SHADOW.md). */
  life?(points: number): number;
  speed: number;
  /** Half-width and height of its box. */
  size: [number, number];
  /** Damage points dealt on touch (4 = half a heart to the player). */
  contactDamage: number;
  /** Extra visual clearance for tall horns or a crest; never changes the hitbox. */
  barOffset?: number;
  model: ModelPart[];
  /** Opt in to baked facets, seated inlays and fixed, paired eye lights. */
  surface?: '01L';
  presence?: true;
  joints?: Readonly<Record<string, readonly [number, number, number]>>;
  motion?: import('../render/rig').Motion;
  face?: import('../render/face').FaceStyle;
  behaviour: Behaviour;
  /** Chance of each drop when it dissolves. */
  drops?: Partial<Record<PickupKind, number>>;
  cost: number;
  minFloor: number;
  maxFloor?: number;
  /** How it reacts to, avoids or lives in each element (docs/architecture/ELEMENTS.md §9.3).
   *  Its meaning comes from the pattern: Panic calms in water and goes off in fire. */
  elements?: Partial<Record<ElementKey, ElementSense>>;
  asleep?: boolean;
  armor?: number;
  split?: string[];
  splitOnHit?: boolean;
  /** A shell of plates in front of the core: hits break plates first, and the core takes none until they are gone. */
  shell?: { plates: number; plateHp: number };
  breaks?: { tier: number; power: number };
  /** False: the body never swells before a shot. Its wind-up is its light alone (the Boundary). Default true. */
  swells?: boolean;
  /** On the player's side it steps up and lets itself down two blocks instead of one (issue #327, MOVEMENT.md "Climbers"). A hostile ignores it. */
  climber?: boolean;
  /** Bosses only: this boss's design needs a small room (its design doc must say why). Without it,
   *  a boss on floor 0 and below always fights in a large room (`bossRoomIsLarge`, issue #131). */
  smallRoom?: boolean;
  /** Optional extra reaction on death (e.g. splitting). */
  onDeath?(e: Enemy, ctx: EnemyCtx): void;
}

/** A projection: an actor with a definition, a behaviour and spawn-time numbers. */
export interface Enemy extends Actor {
  readonly kind: 'projection';
  /** Persistent aid history, assigned only by ordinary projection conversion. */
  allyGifts?: import('../game/ally-gifts').AllyGiftMemory;
  /** The definition (`Actor.def` holds its id). */
  spec: EnemyDef;
  /** Its life. While hostile, `hp` is its place on the bar from 0 to 2 × maxHp, starting at maxHp: harm drains
   *  it (0 releases it), love fills it (the top turns it to your side). As an ally, `hp` is plain health up to
   *  maxHp (combat/polarity.ts). */
  maxHp: number;
  scale: number;
  speed: number;
  contactDamage: number;
  /** The actor it is after (−1: none) and seconds until it looks again (retargets at 4 Hz). */
  targetId: number;
  retarget: number;
  /** Behaviour state machine slot and timer, free for the behaviour to use. */
  state: string;
  /** False while it can't hurt by touch (Doubt before its reach telegraph ends). */
  armed: boolean;
  timer: number;
  /** Desired horizontal direction this frame (set by the behaviour). */
  wishX: number; wishZ: number;
  /** Speed multiplier from the element it stands in (1 on dry ground). */
  elemSpeed: number;
  /** The element its body is in now (null on dry ground), and seconds until the element can hurt it again. */
  inElement: ElementKey | null;
  elemT: number;
  /** Optional roomless swimming animation, authored by the controller rather than its physics velocity. */
  swimTail?: number;
  /** Ephemeral Mossling rest animation; budget is stored separately in tags. */
  mossRest?: { elapsed: number; ending: number; notified: boolean };
  mossRestActive?: boolean;
  /** Visual-only: hit flash and scale pulse. */
  flash: number;
  /** Whether the current impact flash is a positive intention. */
  flashWarm?: boolean;
  signs?: Record<string, number>;
  pulse: number;
  hidden: boolean;
  stage: number;
  hold: number;
  frozen: number;
  thaw: number;
  fear: number;
  fearRest: number;
  aimX: number; aimZ: number;
  /** The heading it faces while it has no target (a habitat's life sets it, enemies/life.ts); drawing only. */
  face?: number;
  flyY: number;
  /** Hover height over the surface below it, in blocks, or -1: a flyer that follows the terrain, keeps clear of the ceiling and steers round walls (Enemies.steerFlier). It sets flyY itself. */
  hover: number;
  ghost: boolean;
  /** A finite, committed body dash, never stored in saved games. */
  dash?: import('./vault').Dash;
  driven?: boolean;
  /** Seconds its body has spent inside solid blocks at the start of a frame (Enemies.smother, issue #480). Resets when it is free. */
  choke: number;
  /** Behaviour counter: a sequence index (a route's step, the cell of a circuit the Wanderer walks to). */
  seq: number;
  clock: number;
  /** The boss move in progress (index into its moveset, -1 none) and seconds since it acted (enemies/moves.ts). */
  move: number;
  act: number;
  volley: number;
  /** Its colour tier (tiers.ts); absent means Black. */
  tier?: Tier;
  /** The tier's extra climb in blocks (its tallest step and its leap's height), and its damage multiplier
   *  for strikes, shots and bursts. A converted or mended ally keeps both. */
  climb?: number;
  power?: number;
  joined?: number;
}

/** Where a target is (a snapshot for this frame). */
export interface TargetView { id: number; x: number; y: number; z: number; vx?: number; vz?: number }

export interface CloneDriver {
  readonly acts: Readonly<Record<string, number>>;
  readonly player: { readonly bombs: number };
  update(dt: number, yieldTo?: { x: number; z: number } | null): void;
}

/** What a behaviour can see and do. Behaviours never look for the player: they ask for their
 *  target, the nearest actor hostile to them (docs/architecture/ACTORS.md §4). */
export interface EnemyCtx {
  dt: number;
  /** A uniform draw in [0, 1) from the run's enemy decisions stream (`stream('ai')`, RNG.md): the only randomness a
   *  behaviour may use. */
  draw(): number;
  /** The nearest loose prize in its room, as a point to walk to. */
  prize(e: Enemy): TargetView | null;
  /** Takes the nearest loose prize within reach of the enemy; it carries it. True if one was taken. */
  steal(e: Enemy): boolean;
  /** How many prizes the enemy carries. */
  carried(e: Enemy): number;
  strike(e: Enemy, s: Strike): void;
  /** A straight bolt along (dx, dy, dz). `radius` (blocks, default 0.12) is how close it must pass to hit, and its size. */
  bolt(e: Enemy, dx: number, dy: number, dz: number, speed: number, damage: number, radius?: number): void;
  /** Read-only voxel access for surface traversal. */
  solid?(x: number, y: number, z: number): boolean;
  safe(e: Enemy, x: number, y: number, z: number): boolean;
  centre(e: Enemy): [number, number];
  quiet(e: Enemy): boolean;
  gather?(e: Enemy): void;
  patients?(e: Enemy): Enemy[];
  others(e: Enemy, radius: number, ids: string[]): Enemy[];
  bounds(e: Enemy): [number, number, number, number];
  cue(e: Enemy, kind: string): void;
  hide(e: Enemy, hidden: boolean): void;
  arena(e: Enemy, what: string): void;
  summon(e: Enemy, defIds: string[]): void;
  /** The beings the player befriended in this run that can be summoned, one entry per friend, in the order of the
   *  run's ally tally (game/ally-tally.ts): projections, mended allies and creatures. Deities and bosses never come.
   *  Read only: the Shadow takes them once, when its fight starts. Absent in a stand-in: no friends. */
  allies?(): readonly string[];
  /** Announces one being of `defId` near `e` (an omen on a standable cell 1.5 to 4 blocks from it), hostile, through
   *  the game's one spawn path, so it rolls its own tier. False when nothing could be announced. */
  summonNear?(e: Enemy, defId: string): boolean;
  /** How many beings `e` summoned are alive and hostile, or still in their omen. */
  summoned?(e: Enemy): number;
  /** The enemy's current target, or null (then it idles). */
  target(e: Enemy): TargetView | null;
  /** The loop this enemy walks, in world cells (x, z) in order, or null when its room has none (the Wanderer's circuit). */
  circuit(e: Enemy): readonly (readonly [number, number])[] | null;
  /** The nearest actor of the self (the player, its allies), whatever the enemy's side: peaceful
   *  creatures use it to keep you company. */
  near(e: Enemy): TargetView | null;
  /** The ids of the practices the player holds now, in the order gained. Read only: the Shadow takes them once,
   *  when its fight starts, and mirrors them (content/bosses/mirror.ts). With `health` and `bombs`, the only
   *  things of the player a behaviour can read. */
  practices(): readonly string[];
  /** The player's health now, in points (hearts and layers). Read only: the Shadow scores its choices on it. */
  health(): number;
  /** The bombs the player carries now. Read only: the Shadow takes as many when its fight starts. */
  bombs(): number;
  /** Drops the player's own bomb at its feet (game/bomb.ts: the same cube, look and fuse), cold, with its own blast:
   *  radius in blocks, block damage at the centre, and points to every actor it reaches. */
  placeBomb(e: Enemy, blast: { radius: number; blocks: number; damage: number }): void;
  clone?(e: Enemy): CloneDriver | null;
  /** Horizontal distance to a target. */
  dist(e: Enemy, t: TargetView): number;
  /** Direction to walk towards a target inside the room (flow field), or straight at it. */
  toward(e: Enemy, t: TargetView): [number, number];
  /** Lob a projectile from the enemy towards a point. */
  shootAt(e: Enemy, x: number, y: number, z: number): void;
  /** Explode at the enemy (Panic). */
  burst(e: Enemy, radius: number): void;
  /** A heavy impact at a point: the screen shakes by distance and the floor there spits chips. */
  quake(e: Enemy, x: number, y: number, z: number, power: number): void;
  /** Smashes the breakable blocks (up to its `breaks` tier) in a slab in front of it, along (dx, dz). */
  crash(e: Enemy, dx: number, dz: number): void;
  /** A lob that lands on the point: its landing is marked on the floor while it flies, and it splashes there. */
  rain(e: Enemy, x: number, y: number, z: number, damage: number): void;
  /** A stone falls from the ceiling on (x, z): its shadow is marked for `lead` seconds, then it lands. */
  rockfall(e: Enemy, x: number, y: number, z: number, lead: number, damage: number): void;
  /** Cosmetic cube particles (telegraphs, trails). */
  fx(x: number, y: number, z: number, color: number, n: number, speed: number, size: number): void;
  kill(e: Enemy): void;
}

export interface Behaviour {
  name: string;
  update(e: Enemy, ctx: EnemyCtx): void;
}

export const defineEnemy = (d: EnemyDef) => d;

/** A projection's or creature's life at birth (`EnemyDef.hp`). Throws for a boss, whose life is set at its spawn. */
export const birthHp = (def: Pick<EnemyDef, 'id' | 'hp'>): number => {
  if (def.hp === undefined) throw new Error(`${def.id}: no birth health (a boss's life comes from bossLife)`);
  return def.hp;
};
