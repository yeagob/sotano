import { Vector3 } from 'three';
import { pal } from '../content/palette';
import { HALF_HEART } from '../entities/actors';
import { BLAST_ACTOR_DAMAGE } from '../game/bomb';
import type { HostApi } from '../items/types';
import { CLONE_COLOR, CLONE_SOURCE, type Clone } from './clone';

export function cloneApi(c: Clone): HostApi {
  const h = c.host;
  const within = (x: number, y: number, z: number, radius: number) => h.foes()
    .map(a => ({ a, d: Math.hypot(a.body.x - x, a.body.y + a.body.h / 2 - y, a.body.z - z) }))
    .filter(f => f.d <= radius)
    .sort((a, b) => a.d - b.d);
  const ring = (x: number, y: number, z: number, radius: number, damage: number, knock: number, source: string) => {
    for (const { a } of within(x, y, z, radius)) {
      const dx = a.body.x - x, dz = a.body.z - z, l = Math.hypot(dx, dz) || 1;
      if (damage > 0) c.hit(a, damage, 'item', source, dx / l, dz / l);
      if (knock > 0) h.shove(a.id, dx / l, dz / l, knock);
    }
    h.cue('ring', x, y, z);
  };
  return {
    get bus() { return c.bus; },
    stats: () => c.stats.all,
    has: id => c.inventory.has(id),
    hasTag: tag => c.inventory.hasTag(tag),
    held: () => c.player.hand.filter((i): i is number => typeof i === 'number'),
    rng: () => c.rng,
    time: () => h.time(),
    runTime: () => h.time(),
    projectionRoom: () => null,
    memory: () => ({}),
    materialAt: (x, y, z) => h.material(x, y, z),
    damageBlock: (x, y, z, amount, kind) => c.damageBlock(x, y, z, amount, kind),
    repairBlock: () => false,
    explode: (x, y, z, radius, damage, _source, multiplier = 1) => h.explode(x, y, z, radius, damage, BLAST_ACTOR_DAMAGE * multiplier),
    symbolicBomb: (x, y, z, radius, damage, multiplier) => h.explode(x, y, z, radius, damage, BLAST_ACTOR_DAMAGE * multiplier),
    furyBlast: (x, y, z) => {
      const radius = c.stats.get('bombRadius');
      ring(x, y, z, radius, BLAST_ACTOR_DAMAGE, 3, 'kindling');
      h.fx(x, y, z, CLONE_COLOR, 30, radius * 2, 0.1);
    },
    spawnDebris: (material, x, y, z, vx, vy, vz) => { h.debris().owner.set(h.debris().spawn(material, x, y, z, vx, vy, vz), c.self.id); },
    message: () => {},
    defer: fn => c.bus.defer(fn),
    heal: half => c.heal(half * HALF_HEART),
    damagePlayer: half => h.hurtSelf(half * HALF_HEART, CLONE_SOURCE),
    player: () => c.self.id,
    isPlayer: owner => owner === c.self.id,
    isAlliedProjection: () => false,
    collect: (kind, n) => {
      if (kind === 'bomb') c.player.bombs += n;
      else if (kind === 'key') c.player.keys += n;
      else c.heal(n * HALF_HEART);
      return true;
    },
    counts: () => ({ keys: c.player.keys, bombs: c.player.bombs, hp: c.life * c.points, maxHp: c.points }),
    spawnPickup: () => {},
    pulse: (x, y, z, radius, damage, knock, _color, source) => {
      ring(x, y, z, radius, damage, knock, source);
      h.fx(x, y, z, CLONE_COLOR, 24, radius * 2, 0.07);
      c.bus.emit('burst', { x, y, z, radius, damage, source });
    },
    arc: (x, y, z, to, damage, source, polarity) => {
      const t = h.foes().find(a => a.id === to);
      if (!t) return;
      const b = t.body, dx = b.x - x, dz = b.z - z, l = Math.hypot(dx, dz) || 1;
      h.ray(source, x, y, z, b.x, b.y + b.h / 2, b.z, polarity);
      c.hit(t, damage, 'item', source, dx / l, dz / l);
    },
    insightFan: () => {},
    nearestProjection: (x, y, z, radius, except) => {
      const f = within(x, y, z, radius).find(o => !except.includes(o.a.id))?.a;
      return f ? { id: f.id, x: f.body.x, y: f.body.y + f.body.h / 2, z: f.body.z } : null;
    },
    actorAt: id => {
      const b = id === c.self.id ? c.self.body : h.foes().find(a => a.id === id)?.body;
      return b ? { x: b.x, y: b.y + b.h / 2, z: b.z } : null;
    },
    shove: (id, dx, dz, speed) => h.shove(id, dx, dz, speed),
    freeze: (id, seconds) => h.freeze(id, seconds),
    frighten: () => {},
    igniteArea: (x, y, z, radius) => h.ignite(x, y, z, radius, false),
    igniteFireRing: (x, y, z, radius) => h.ignite(x, y, z, radius, true),
    shieldFire: () => {},
    convertFluid: () => 0,
    tempWater: () => false,
    launch: (spec, x, y, z, dx, dy, dz) => {
      c.intents.fire({ ...spec, polarity: 'negative', color: CLONE_COLOR }, new Vector3(x, y, z), new Vector3(dx, dy, dz), new Vector3());
    },
    intentsHere: () => c.intents.count,
    tagCube: (cube, tag) => {
      const d = h.debris();
      (d.tags[cube] ??= new Set()).add(tag);
    },
    placeBlock: (x, y, z, material) => h.placeBlock(x, y, z, material),
    consumeCopy: () => {},
    playerFeet: () => ({ x: c.self.body.x, y: c.self.body.y, z: c.self.body.z }),
    checkpoint: () => null,
    setCheckpoint: () => {},
    teleportPlayer: () => {},
    invulnerable: seconds => { c.player.invulnT = Math.max(c.player.invulnT, seconds); },
    grantStatus: () => {},
    burst: (x, y, z, _color, count) => h.fx(x, y, z, pal('cold.body'), count, 2.2, 0.07),
    chime: () => {},
  };
}
