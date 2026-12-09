import { describe, it, expect, vi } from 'vitest';
import { IceGiants, WARDEN_CELLS, WARDEN_CORE_HALF_WIDTH, WARDEN_HEIGHT, type Point3 } from '../src/entities/ice-giants';
import { IceGiantsView } from '../src/render/ice-giants-view';
import { Group, InstancedMesh, Scene, Vector3 } from 'three';
import { BASE_STATS } from '../src/core/stats';
import { Intents, intentFromStats } from '../src/combat/intents';
function setup(seed?: number) {
  const world = { ground: () => 30, solid: (_x: number, y: number, _z: number) => y < 30, step: vi.fn(), strike: vi.fn(), shatter: vi.fn() };
  const squad = new IceGiants(0, 0, world, seed), guard = squad.guards[0];
  const player = { x: guard.x, y: 30, z: guard.z + 1 };
  squad.tick(.016, player);
  return { world, squad, guard, player };
}
function at(p: Point3, s: IceGiants, mine: boolean) { return s.touch(p.x, p.y, p.z, mine ? 1000 : 0); }
describe('ice castle wardens', () => {
  it.each([[0, 10], [1, 20], [2, 50]] as const)('rank %i takes exactly %i normal negative shots per distinct load-bearing cube', (rank, hits) => {
    const { squad, world } = setup(318), guard = squad.guards.find(g => g.variant === rank)!;
    const knee = guard.cells.flatMap((c, i) => c.part === 'left' && c.y === 3 ? [i] : []);
    const dir = new Vector3(Math.cos(guard.yaw), 0, -Math.sin(guard.yaw)), zero = new Vector3();
    const scene = new Scene(), projectiles = new Intents(scene, {
      solid: world.solid, hitBlock: () => false, tier: () => 1,
      absorbAt: () => 0, debrisAt: () => -1, hitDebris: () => undefined, enemyAt: () => -1,
      nearestEnemy: () => null, nearestBlock: () => null, hitEnemy: () => undefined, hit: () => undefined, splash: () => undefined,
      touched: (x, y, z, polarity, mining) => squad.touch(x, y, z, polarity === 'negative' ? mining : 0),
    });
    const fire = (i: number, polarity: 'negative' | 'positive' = 'negative', scale = 1) => {
      const { x, y, z } = guard.cell(i), from = new Vector3(x, y, z).addScaledVector(dir, -2);
      const spec = intentFromStats({ ...BASE_STATS, damage: 300, mining: BASE_STATS.mining * scale }, polarity);
      projectiles.fire(spec, from, dir, zero);
      for (let frame = 0; frame < 13; frame++) projectiles.update(1 / 60);
    };
    let last = 0;
    for (let n = 1; n < hits; n++) {
      fire(knee[0]);
      const crack = guard.crackAt(knee[0]);
      expect(crack).toBeGreaterThanOrEqual(Math.max(1, last));
      last = crack;
    }
    expect(last).toBe(4);
    expect(guard.gone.has(knee[0])).toBe(false);
    expect(guard.damageOn(knee[0])).toBe((hits - 1) * BASE_STATS.mining);
    expect(guard.damageOn(knee[1])).toBe(0);
    const group = new Group(), view = new IceGiantsView(group);
    view.update(squad);
    const offset = squad.guards.slice(0, guard.id).reduce((sum, g) => sum + g.cells.length, 0);
    const materialStages = (group.children[0] as InstancedMesh).geometry.getAttribute('wardenDamage');
    expect(materialStages.getX(offset + knee[0])).toBe(4);
    expect(materialStages.getX(offset + knee[1])).toBe(0);
    view.dispose();
    fire(knee[0], 'positive');
    expect(guard.damageOn(knee[0])).toBe((hits - 1) * BASE_STATS.mining);
    expect(guard.gone.has(knee[0])).toBe(false);
    fire(knee[0]);
    expect(guard.gone.has(knee[0])).toBe(true);
    expect(guard.damageOn(knee[0])).toBe(0);
    expect(guard.state).toBe('standing');
    // Mine twice as hard with a practice, not twice as hard by modifying the separate combat-damage stat.
    for (let n = 1; n < hits / 2; n++) fire(knee[1], 'negative', 2);
    expect(guard.state).toBe('standing');
    fire(knee[1], 'negative', 2);
    expect(guard.state).toBe('falling');
  });
  it('places three seed-stable, distinctly proportioned anatomies in open snow, from lanky to nearly twice the former height', () => {
    const { squad, player } = setup(318), again = setup(318), shifted = setup(1701);
    expect(squad.guards.map(g => g.desired)).toEqual(again.squad.guards.map(g => g.desired));
    expect(squad.guards.map(g => g.cells)).toEqual(again.squad.guards.map(g => g.cells));
    expect(squad.guards.map(g => g.cells)).not.toEqual(shifted.squad.guards.map(g => g.cells));
    expect(squad.guards.map(g => g.variant).sort()).toEqual([0, 1, 2]);
    const tallest = squad.guards.find(g => g.variant === 2)!;
    expect(tallest.height).toBeGreaterThan(WARDEN_HEIGHT * 1.94);
    expect(tallest.height).toBeLessThan(WARDEN_HEIGHT * 2.02);
    expect(tallest.coreHalf).toBeLessThan(WARDEN_CORE_HALF_WIDTH * 1.25);
    expect(tallest.cells.length).toBeGreaterThan(WARDEN_CELLS.length + 80);
    expect(tallest.cells.slice(0, WARDEN_CELLS.length).map(c => c.part)).toEqual(WARDEN_CELLS.map(c => c.part));
    const top = tallest.cells.findIndex(c => c.part === 'head' && c.y >= 28);
    expect(at(tallest.cell(top), squad, true)).toBe(true);
    expect(tallest.gone.has(top)).toBe(true);
    expect(tallest.state).toBe('standing');
    const scene = new Group(), view = new IceGiantsView(scene);
    view.update(squad);
    expect((scene.children[0] as InstancedMesh).count).toBe(squad.guards.reduce((n, g) => n + g.cells.length - g.gone.size, 0));
    // Legacy leg IDs still control defeat on the largest anatomy regardless of how much ice is above them.
    for (const [i, c] of tallest.cells.entries()) if (c.part === 'left' && c.y === 3) tallest.hit(i, tallest.legHardness);
    expect(tallest.state).toBe('falling');
    for (let i = 0; i < 53; i++) squad.tick(1 / 60, player);
    expect(tallest.state).toBe('shattered');
    view.dispose();
  });
  it('fits a newborn giant to a low cave but never shrinks an existing specimen after two obstructed Continues', () => {
    const original = setup(318), newest = original.squad.guards.find(g => g.variant === 2)!;
    const appended = newest.cells.length - 1, knee = newest.cells.findIndex(c => c.part === 'left' && c.y === 3);
    newest.hit(appended, BASE_STATS.mining);
    newest.hit(knee, 3 * BASE_STATS.mining);
    let saved = original.squad.save();
    const make = () => new IceGiants(0, 0, { ...original.world, solid: (_x, y) => y < 30 || y === 50 }, 318);
    const fresh = make();
    fresh.tick(1 / 60, original.player);
    expect(fresh.guards[newest.id].positioned).toBe(true);
    expect(fresh.guards[newest.id].variant).toBe(0);
    for (let i = 0; i < 2; i++) {
      const loaded = make();
      loaded.restore(JSON.parse(JSON.stringify(saved)));
      const g = loaded.guards[newest.id];
      expect(g.variant).toBe(2);
      expect(g.positioned).toBe(false);
      expect(g.gone.has(appended)).toBe(true);
      expect(g.damageOn(knee)).toBe(3 * BASE_STATS.mining);
      saved = loaded.save();
    }
    const restored = setup(318);
    restored.squad.restore(saved);
    const g = restored.squad.guards[newest.id];
    expect(g.positioned).toBe(true);
    expect(g.cells).toEqual(newest.cells);
    expect(g.gone.has(appended)).toBe(true);
    expect(g.damageOn(knee)).toBe(3 * BASE_STATS.mining);
    // Previous canonical snapshots lacked a rank: never reinterpret their IDs as a tall variant.
    const prior = setup();
    restored.squad.restore(prior.squad.save());
    expect(restored.squad.guards[newest.id].variant).toBeUndefined();
    expect(restored.squad.guards[newest.id].height).toBeCloseTo(WARDEN_HEIGHT);
    expect(restored.squad.guards[newest.id].damageOn(knee)).toBe(0);
  });
  it('checks the modern maul and the extended crown outside the former collision envelope', () => {
    const { squad, world } = setup(318), giant = squad.guards.find(g => g.variant === 2)!;
    const x = giant.x, z = giant.z, record = squad.save();
    // Above the old crown, only around the restored pose: relocate but never shrink or clip.
    world.solid = (ix, y, iz) => y < 30 || (Math.abs(ix - x) <= 3 && Math.abs(iz - z) <= 3 && y === 51);
    squad.restore(record);
    expect(giant.variant).toBe(2);
    expect(Math.hypot(giant.x - x, giant.z - z) > 3 || !giant.positioned).toBe(true);
    world.solid = (_x, y) => y < 30;
    squad.restore(record);
    const head = giant.cells.findIndex(c => c.detail === 'club' && c.x > 5.5), pos = giant.cell(head);
    expect(Math.hypot(pos.x - x, pos.z - z)).toBeGreaterThan(4);
    world.solid = (ix, y, iz) => y < 30 || (ix === Math.floor(pos.x) && y === Math.floor(pos.y) && iz === Math.floor(pos.z));
    squad.restore(record);
    expect(Math.hypot(giant.x - x, giant.z - z) > 0 || !giant.positioned).toBe(true);
  });
  it('only a broken load path will topple the giant; hits use its actual posed cubes, not an HP pool', () => {
    const { guard, squad, world, player } = setup();
    const scene = new Group(), view = new IceGiantsView(scene);
    view.update(squad);
    const mesh = scene.children[0] as InstancedMesh;
    expect(mesh.count).toBe(3 * WARDEN_CELLS.length);
    for (const [i, c] of WARDEN_CELLS.entries())
      if (!guard.gone.has(i) && (c.part === 'head' || c.part === 'torso' || c.part === 'arm'))
        expect(at(guard.cell(i), squad, true)).toBe(true);
    expect(guard.state).toBe('standing');
    const ankles = WARDEN_CELLS.flatMap((c, i) => c.part === 'left' && c.y === 2 ? [i] : []);
    expect(at(guard.cell(ankles[0]), squad, false)).toBe(true);
    expect(guard.gone.has(ankles[0])).toBe(false);
    expect(at(guard.cell(ankles[0]), squad, true)).toBe(true);
    expect(guard.state).toBe('standing');
    expect(at(guard.cell(ankles[1]), squad, true)).toBe(true);
    expect(guard.state).toBe('falling');
    for (let i = 0; i < 65; i++)
      squad.tick(1 / 60, player);
    expect(guard.state).toBe('shattered');
    expect(world.shatter).toHaveBeenCalledTimes(1);
    view.update(squad);
    expect(mesh.count).toBe(2 * WARDEN_CELLS.length);
    view.dispose();
    expect(scene.children).toHaveLength(0);
  });
  it('preserves lost cubes, falling state and permanent defeat; loading never mutates terrain', () => {
    const { squad, guard, player } = setup();
    for (const [i, c] of WARDEN_CELLS.entries())
      if (c.part === 'right' && c.y === 3)
        guard.hit(i, guard.legHardness);
    const next = setup();
    next.squad.restore(JSON.parse(JSON.stringify(squad.save())));
    expect(next.guard.state).toBe('falling');
    expect(next.guard.gone).toEqual(guard.gone);
    expect(next.world.step).not.toHaveBeenCalled();
    for (let i = 0; i < 65; i++)
      next.squad.tick(1 / 60, player);
    const third = setup();
    third.squad.restore(next.squad.save());
    expect(third.guard.state).toBe('shattered');
  });
  it('lays footprints only while walking near the castle; live defenders separate even during combat', () => {
    const { squad, guard, world, player } = setup();
    const other = squad.guards[1];
    other.x = guard.x = -12; other.z = guard.z = -1588; // inside both guards' permitted patrol area
    player.x = guard.x; player.z = guard.z + 1;
    squad.tick(.016, player);
    expect(Math.hypot(guard.x - other.x, guard.z - other.z)).toBeCloseTo(3.6);
    player.z += 11;
    for (let i = 0; i < 100; i++)
      squad.tick(1 / 60, player);
    expect(world.step).toHaveBeenCalled();
    const n = world.step.mock.calls.length;
    player.z += 300;
    for (let i = 0; i < 60; i++)
      squad.tick(1 / 60, player);
    expect(world.step.mock.calls).toHaveLength(n);
  });
  it('cannot damage a player behind a wall or cross the wall while chasing them', () => {
    const { guard, squad, world, player } = setup();
    const barrier = guard.x + 2;
    world.solid = (x, y) => y < 30 || (x === barrier && y < 47);
    player.x = barrier + 1;
    player.z = guard.z;
    for (let i = 0; i < 330; i++)
      squad.tick(1 / 60, player);
    expect(world.strike).not.toHaveBeenCalled();
    expect(guard.x).toBeLessThan(barrier);
    player.x = barrier + 10;
    for (let i = 0; i < 500; i++)
      squad.tick(1 / 60, player);
    expect(guard.x + WARDEN_CORE_HALF_WIDTH - .01).toBeLessThan(barrier);
  });
  it('does not pass through a high overhang or an off-centre wall missed by probing the terrain height', () => {
    const { guard, squad, world, player } = setup(), edge = guard.z + 4;
    world.solid = (x, y, z) => y < 30 || (z >= edge && x === guard.homeX + 1 && y === 35);
    player.z += 30;
    for (let i = 0; i < 380; i++)
      squad.tick(1 / 60, player);
    // It may steer around the column, but can never occupy its square at torso height.
    if (guard.z >= edge)
      expect(Math.abs(guard.x - (guard.homeX + 1.5))).toBeGreaterThan(WARDEN_CORE_HALF_WIDTH - .01);
    world.solid = (_x, y, z) => y < 30 || (z >= edge && y === 35);
    const before = guard.z;
    for (let i = 0; i < 250; i++)
      squad.tick(1 / 60, player);
    expect(guard.z).toBeLessThanOrEqual(Math.max(before, edge - WARDEN_CORE_HALF_WIDTH + .01) + .1);
  });
  it('accepts a one-block ramp with solid footing; a missing sole is not a bridge', () => {
    const { guard, squad, world, player } = setup(), edge = guard.z + 3;
    const ground = (_x: number, z: number) => Math.floor(z) >= edge ? 31 : 30;
    world.solid = (x, y, z) => y < ground(x, z);
    squad.world.ground = ground;
    player.z += 13;
    for (let i = 0; i < 260; i++)
      squad.tick(1 / 60, player);
    expect(guard.z).toBeGreaterThan(edge);
    expect(guard.y).toBe(31);
    const stop = guard.z + 3;
    world.solid = (x, y, z) => Math.floor(z) < stop && y < ground(x, z);
    player.z += 14;
    for (let i = 0; i < 250; i++)
      squad.tick(1 / 60, player);
    expect(guard.z).toBeLessThan(stop + 1);
  });
  it('checks the tall crown against overhead ice, and the elongated upper legs really carry the hips', () => {
    const { guard, squad, world, player } = setup(), edge = guard.z + 4;
    expect(WARDEN_HEIGHT).toBeCloseTo(13.68);
    expect(WARDEN_CORE_HALF_WIDTH).toBeCloseTo(1.44);
    world.solid = (_x, y, z) => y < 30 || (z >= edge && y === 42); // this cleared the former 10.4-block model
    player.z += 30;
    for (let i = 0; i < 350; i++)
      squad.tick(1 / 60, player);
    expect(guard.z).toBeLessThan(edge - 1);
    for (const [i, c] of WARDEN_CELLS.entries())
      if (c.y === 7 && c.part === 'right')
        guard.hit(i, guard.legHardness);
    expect(guard.state).toBe('falling');
  });
  it('Continue never materialises a restored body through edited ice or loses removed limbs when all nearby stances are blocked', () => {
    const { guard, squad } = setup(), hole = WARDEN_CELLS.findIndex(c => c.part === 'head');
    guard.hit(hole, BASE_STATS.mining);
    const saved = squad.save(), next = setup(), oldX = guard.x, oldZ = guard.z;
    next.world.solid = (x, y, z) => y < 30 || (Math.abs(x - oldX) < 2 && Math.abs(z - oldZ) < 2 && y === 41);
    next.squad.restore(saved);
    expect(next.guard.positioned).toBe(true);
    expect(Math.hypot(next.guard.x - oldX, next.guard.z - oldZ)).toBeGreaterThan(2);
    expect(next.guard.gone.has(hole)).toBe(true);
    expect(next.world.step).not.toHaveBeenCalled();
    next.world.solid = (_x, y) => y < 30 || y === 40;
    next.squad.restore(saved);
    expect(next.guard.positioned).toBe(false);
    expect(next.squad.save()[0].missing).toContain(hole);
    next.world.solid = (_x, y) => y < 30;
    next.squad.tick(1 / 60, next.player);
    expect(next.guard.positioned).toBe(true);
    expect(next.guard.gone.has(hole)).toBe(true);
  });
  it('two successive Continues at the patrol boundary preserve missing cubes even if the only nearby clear cell is outside the leash',()=>{
    const first=setup(),hole=WARDEN_CELLS.findIndex(c=>c.part==='head');
    first.guard.hit(hole, BASE_STATS.mining); first.guard.x=first.guard.homeX+69;
    let snapshot=first.squad.save();
    for(let i=0;i<2;i++){
      const load=setup(),hx=load.guard.homeX,hz=load.guard.homeZ;
      // Only clear positions found by the unbounded search would be >70 blocks from home.
      load.world.solid=(x,y)=>y<30 || (x>=hx+52 && x<=hx+72 && y===41);
      load.squad.restore(snapshot);expect(load.guard.positioned).toBe(false);expect(load.guard.pendingPose).toBe(true);
      expect(Math.hypot(load.guard.x-hx,load.guard.z-hz)).toBeLessThanOrEqual(70);
      snapshot=JSON.parse(JSON.stringify(load.squad.save()));expect(snapshot[0].missing).toContain(hole);
    }
    const next=setup();next.squad.restore(snapshot);expect(next.guard.positioned).toBe(true);expect(next.guard.gone.has(hole)).toBe(true);
    snapshot[0].x=first.guard.homeX+85;next.squad.restore(snapshot);expect(next.guard.gone.has(hole)).toBe(true);expect(next.guard.x).toBe(next.guard.homeX);
  });
  it('the weapon and shoulders have destructible cubes, not a second health pool', () => {
    const { guard, squad } = setup(), grip = WARDEN_CELLS.findIndex(c => c.detail === 'grip');
    expect(at(guard.cell(grip), squad, true)).toBe(true);
    expect(guard.gone.has(grip)).toBe(true);
    expect(guard.state).toBe('standing');
    expect(at(guard.cell(grip), squad, true)).toBe(false);
  });
  it('telegraphs then lands a stomp and hand, but not from across the map', () => {
    const { squad, world, guard, player } = setup();
    for (let i = 0; i < 6 * 60; i++)
      squad.tick(1 / 60, player);
    expect(world.strike).toHaveBeenCalledWith(8);
    expect(world.strike).toHaveBeenCalledWith(6);
    const before = world.strike.mock.calls.length;
    player.x = guard.x + 40;
    for (let i = 0; i < 120; i++)
      squad.tick(1 / 60, player);
    expect(world.strike.mock.calls).toHaveLength(before);
  });
});
