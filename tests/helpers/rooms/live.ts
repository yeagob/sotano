import { vi } from 'vitest';
import { ENEMY_BUDGET } from '../../../src/content/enemies';
import { doorApproach, flipped, ROOM_TEMPLATES, type RoomTemplate } from '../../../src/content/rooms';
import { Rng } from '../../../src/core/rng';
import { splitWaves } from '../../../src/game/omens';
import { stub } from '../stub';
import { RoomBox } from './box';
import { checkRoom } from './check';
import { Explorer, type Spot } from './explorer';
import { Likeness } from './likeness';
import { CHOSEN, FILLER, versionsOn } from './sample';

type Any = any;
const DT = 1 / 60, FIGHT = 15, CLEAR = 45, SEEDS = 40, FOES = 3;

export interface LiveReport {
  id: string; floor: number; seed: number; roster: string[]; met: number; still: string[]; lost: string[];
  blocks: number; elems: number; cleared: number; walked: number; fails: string[]; notes: string[];
}

export class RoomMatch {
  private readonly move = { x: 0, y: 0 };
  private jump = false;

  constructor(private readonly game: Any) {
    const base: Any = {
      move: this.move, hit: (a: string) => a === 'jump' && this.jump, held: (a: string) => a === 'jump' && this.jump,
      dashDir: null, lookDX: 0, lookDY: 0, endFrame() {}, suppress() {}, resume() {}, unlockFor() {}, modal: false, locked: false, engaged: false,
    };
    game.input = new Proxy(base, { get: (t, k) => (k in t ? t[k] as Any : stub()), set: (t, k, v) => { t[k as string] = v; return true; } });
  }

  playFloor(floor: number, only: ReadonlySet<string>): { reports: LiveReport[]; missing: string[] } {
    const left = new Map(versionsOn(floor, only).map(t => [t.id, t])), reports: LiveReport[] = [], all = [...ROOM_TEMPLATES];
    try {
      for (let seed = 1; seed <= SEEDS && left.size; seed++) {
        const plain = [...left.values()].map(t => ({ ...t, family: undefined, weight: 1 }));
        ROOM_TEMPLATES.splice(0, ROOM_TEMPLATES.length, ...plain, FILLER, ...all.filter(t => !t.types.some(type => CHOSEN.includes(type))));
        this.game.newRun(seed * 7717);
        if (!this.game.floors.has(floor)) this.game.carve(floor);
        this.game.activate(floor);
        for (const room of this.game.floors.get(floor).rooms) {
          const template = left.get(room.template);
          if (!template || room.presence) continue;
          left.delete(room.template);
          reports.push(this.play(template, room, floor, seed * 7717));
        }
      }
    } finally { ROOM_TEMPLATES.splice(0, ROOM_TEMPLATES.length, ...all); }
    return { reports, missing: [...left.keys()] };
  }

  private play(template: RoomTemplate, room: Any, floor: number, seed: number): LiveReport {
    const g = this.game, world = g.dw, state = g.roomState.get(room.id), fails: string[] = [], notes: string[] = [];
    if (room.enemies.length < FOES) {
      const rng = new Rng(seed + room.id);
      while (room.enemies.length < FOES) room.enemies.push(...ENEMY_BUDGET.pick(rng, floor, 1, 0));
      state.waves = splitWaves(room.enemies);
      state.cleared = false;
    }
    const before = RoomBox.copy(world, room), walk = new Explorer(before);
    const side = Object.keys(room.doors)[0] as 'N', [c, r] = doorApproach(flipped(template, room.flipX, room.flipZ))[side]![1];
    const door = walk.spots.get(`${c},0,${r}`)!, reached = [...walk.reach([door])].map(k => walk.spots.get(k)!).filter(s => !s.swim);
    const errors: string[] = [], log = vi.spyOn(console, 'error').mockImplementation((...a) => { if (errors.length < 3) errors.push(a.map(q => String(q?.stack ?? q)).join(' ').slice(0, 300)); });
    g.teleportPlayer(room.x0 + door.x + 0.5, room.y0 + 0.01, room.z0 + door.z + 0.5);
    const seen = new Map<number, { def: string; x: number; z: number; moved: number; near: number; gone: boolean }>();
    const rng = new Rng(seed);
    let goal: Spot = door, held = 0, walked = 0, cleared = -1;
    const live = () => g.enemies.list.filter((e: Any) => e.room === room.id && e.alive && e.faction === 'projection');
    const step = () => {
      const p = g.player, b = p.body;
      p.invulnT = 1e9; p.hp = g.maxHp; p.breath = 8; p.dead = false;
      g.step(DT);
      walked = Math.max(walked, Math.hypot(b.x - room.x0 - door.x, b.z - room.z0 - door.z));
    };
    const roam = (t: number) => {
      const b = g.player.body, dx = room.x0 + goal.x + 0.5 - b.x, dz = room.z0 + goal.z + 0.5 - b.z, d = Math.hypot(dx, dz);
      held += DT;
      if (d < 0.5 || held > 3) { goal = reached[rng.int(0, reached.length - 1)]; held = 0; }
      g.player.yaw = Math.atan2(-dx, -dz);
      this.move.y = 1;
      this.jump = Math.hypot(b.vx, b.vz) < 0.8 && Math.floor(t * 4) % 2 === 0;
    };
    for (let t = 0; t < FIGHT; t += DT) {
      roam(t);
      step();
      const now = new Set<number>();
      for (const e of live()) {
        now.add(e.id);
        const s = seen.get(e.id) ?? { def: e.def, x: e.body.x, z: e.body.z, moved: 0, near: Infinity, gone: false };
        s.moved = Math.max(s.moved, Math.hypot(e.body.x - s.x, e.body.z - s.z));
        s.near = Math.min(s.near, Math.hypot(e.body.x - g.player.body.x, e.body.y - g.player.body.y, e.body.z - g.player.body.z));
        seen.set(e.id, s);
      }
      for (const [id, s] of seen) if (!now.has(id)) s.gone = true;
    }
    const after = RoomBox.copy(world, room), changed = after.changes(before);
    const again = checkRoom({ template, floor, seed, room, carved: after, settled: after, lit: 0, faces: 0, props: 0 }, new Likeness([]), true);
    for (const f of again.fails) fails.push(`after the fight, ${f}`);
    for (let t = 0; t < CLEAR; t += DT) {
      if (g.player.body.y < room.y0 - 0.5) g.teleportPlayer(room.x0 + door.x + 0.5, room.y0 + 0.01, room.z0 + door.z + 0.5);
      for (const e of live()) if (e.spawning <= 0) g.enemies.kill(e);
      roam(t);
      if (held === 0) g.teleportPlayer(room.x0 + goal.x + 0.5, room.y0 + goal.y + 0.01, room.z0 + goal.z + 0.5);
      step();
      if (state.cleared) { cleared = Math.round(t); break; }
    }
    if (cleared < 0) fails.push(`with every projection gone the room does not open (${live().length} left; wave ${state.wave + 1} of ${state.waves.length}, ${state.queue.length} queued, ${g.omensIn(room.id)} announced, ${g.enemies.blockingIn(room.id)} holding it, ${g.blasts.pending} blasts, player at ${[g.player.body.x - room.x0, g.player.body.y - room.y0, g.player.body.z - room.z0].map(v => v.toFixed(1)).join()} in ${g.room})`);
    this.move.y = 0; this.jump = false;
    log.mockRestore();
    for (const e of errors) fails.push(`error: ${e}`);
    const beings = [...seen.values()], lost = beings.filter(s => s.gone).map(s => s.def), still = beings.filter(s => !s.gone && s.moved < 0.5).map(s => s.def);
    if (!beings.length) fails.push('no projection came out');
    if (lost.length) notes.push(`lost without a shot: ${lost.join(', ')}`);
    if (still.length) notes.push(`never moved: ${still.join(', ')}`);
    if (changed.elems || changed.blocks) notes.push(`the fight changed ${changed.elems} liquid or fire cells and ${changed.blocks} blocks (first at ${changed.first})`);
    return {
      id: template.id, floor, seed, roster: [...room.enemies], met: beings.length, still, lost, blocks: changed.blocks, elems: changed.elems,
      cleared, walked: Math.round(walked * 10) / 10, fails, notes,
    };
  }
}

