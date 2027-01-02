import * as THREE from 'three';
import { pal } from '../../../src/content/palette';
import type { Being } from './being';
import { GOLD, NAME, TINT, makeBig, makeCreature, makeHero, tintOf } from './cast';
import { Flora, PETALS } from './flora';
import type { Kit, Mode } from './kit';
import { BASE, BIG, Land, RIVER, START, TREE, W, spine } from './land';
import { Waves } from './life';
import { makeGlow, makeSky } from './sky';
import type { Player } from './sound';

type Spot = { x: number; z: number };
interface Friend { being: Being; id: Player; home: Spot; place: number; fly: number; tint: THREE.Color }
const FLOWERS = PETALS.map(p => pal(p));
const LIGHTS = 16;
const SEATS = [-150, -30, -195, 15, -115, -65, -90, 30, -210];

export function makeStory(kit: Kit, atlas: THREE.Texture): Mode {
const { sparks, breath, hud } = kit;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 0.1, 700);
const land = new Land(atlas), flora = new Flora(land), sky = makeSky(land), waves = new Waves();
const hemi = new THREE.HemisphereLight(0xfff2dc, 0x6a6f9a, 1.9), sun = new THREE.DirectionalLight(0xffe3b0, 1.1);
sun.position.set(-4, 9, 7);
scene.add(sky, land.group, flora.group, sparks.mesh, hemi, sun);

const hero = makeHero(1.3), gold = tintOf('nuez');
hero.place(START.x, land.top(START.x, START.z), START.z, 0.25);
const lamp = makeGlow(pal('light.gold'), 4.2, 0);
scene.add(hero.group, lamp);

const friends: Friend[] = ([
  ['mossling', -2.6, 73, 0.95], ['chirper', 4.5, 65, 1], ['huddler', -8.5, 60.5, 1.05],
  ['bubbler', 4.5, 47, 0.95], ['leafling', -8, 43.5, 1.15], ['star-mite', 9.5, 39, 0.95], ['cinderwalker', -12, 19, 1.05],
] as const).map(([id, dx, z, tall], i) => {
  const being = makeCreature(id, tall, i + 5), x = spine(z) + dx;
  being.place(x, land.top(x, z), z, 0.4 - i * 0.25);
  scene.add(being.group);
  return { being, id, home: { x, z }, place: -1, fly: i * 0.37, tint: tintOf(id) };
});
const big = makeBig(4.3);
big.place(BIG.x, land.top(BIG.x, BIG.z), BIG.z, 0);
scene.add(big.group);

const flies = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: pal('light.hot'), toneMapped: false }), LIGHTS);
flies.frustumCulled = false;
scene.add(flies);

let started = false, awake = false, walked = 0, quiet = 0, free = false, leaving = false;
let dawn = 0, dawnTo = 0, calm = 0, crown = 0, crownNow = 0, bridge = 0, bridgeTo = 0, bridgeGrow = 0, wide = 0, wideTo = 0;
let glow = 1, told = false, pace = 0, heroAir = false, lastCell = -1, notedCell = -1, still = 0;
let met = false, atTree = false, shown = false;
let path: Spot[] = [];
let star: { being: Being; from: number; until: number; side: number } | null = null, starry = 0;
const line: Friend[] = [];
const trail: { x: number; y: number; z: number }[] = [];
const queue: { at: number; f: Friend; power: number; n: number }[] = [];
const { until, wait, say } = { until: (t: () => boolean) => kit.until(t), wait: (n: number) => kit.wait(n), say: kit.say.bind(kit) };
const sfx = () => kit.sound;

function wake(f: Friend) {
  if (f.being.awake) return;
  f.being.awake = true;
  f.being.joy = 4.5;
  f.being.kick(1);
  f.being.face(hero.x, hero.z);
  f.place = kit.T + 3;
  line.push(f);
  hud.friends(line.map(l => TINT[l.id]));
  sfx()?.join(kit.now(), f.id);
  sfx()?.bloom(kit.now() + 0.2);
  kit.buzz([20, 60, 20, 60, 50]);
  for (const c of [[f.tint.getHex()], GOLD]) sparks.burst(f.being.x, f.being.y + 0.8, f.being.z, 26, 3.4, c, 0.12);
  waves.add(f.being.x, f.being.z, 5, f.tint, 0.5);
  if (dawnTo) return;
  star = { being: f.being, from: kit.T, until: kit.T + 2.9, side: f.being.x > hero.x ? -1 : 1 };
  hud.reward(`<svg viewBox="-12 -12 24 24"><circle r="4" fill="currentColor"/><circle r="9" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`, NAME[f.id][kit.hud.lang], '', TINT[f.id], 2.6);
}

breath.out = power => {
  const size = Math.min(1, power), near = (x: number, z: number) => Math.hypot(x - hero.x, z - hero.z);
  sfx()?.exhale(kit.now(), size, line.length);
  const r = 3.4 + 5.6 * size;
  waves.add(hero.x, hero.z, r, gold);
  sparks.burst(hero.x, hero.y + 1, hero.z, Math.round(14 + 40 * size), 3 + 5 * size, GOLD, 0.11);
  hero.kick(0.5 + 0.6 * size);
  hero.joy = 0.9;
  glow = Math.min(1, glow + 0.35 + 0.9 * size);
  line.forEach((f, n) => queue.push({ at: kit.T + 0.32 * (n + 1), f, power: size, n }));
  if (!awake) { if (size > 0.3) awake = true; return; }
  if (!bridgeTo && hero.z < RIVER.z1 + 7.5) {
    bridgeGrow = Math.min(1, bridgeGrow + (0.24 + 0.2 * line.length) * size);
    sfx()?.grow(kit.now() + 0.3);
    if (bridgeGrow > 0.97) { bridgeTo = 1; void wait(1.4).then(() => land.openBridge()); }
  }
  if (met && !big.awake && near(big.x, big.z) < 12) {
    calm += (0.14 + 0.2 * size) * (0.6 + 0.12 * line.length);
    big.kick(0.5);
    sfx()?.calm(kit.now() + 0.5, Math.min(3, Math.round(calm * 3)));
  }
  if (atTree && !dawnTo && near(TREE.x, TREE.z) < 19) crown += (0.12 + 0.2 * size) * (0.5 + 0.1 * line.length);
  if (free && size > 0.8 && !leaving) {
    leaving = true;
    wideTo = 1;
    void wait(1.2).then(async () => { hud.cover(true); await wait(1.3); kit.save.awake = true; kit.keep(); kit.go('planet'); });
  }
};

const nextPlace = (): Spot | null => {
  if (dawnTo) return null;
  const first = friends.slice(0, 2).find(f => !f.being.awake);
  if (!bridgeTo) return first?.home ?? { x: spine(RIVER.z1 + 3), z: RIVER.z1 + 3 };
  if (!friends[3]!.being.awake && hero.z > 42) return friends[3]!.home;
  if (!big.awake) return { x: BIG.x, z: BIG.z + 5 };
  return { x: TREE.x, z: TREE.z + 10 };
};

async function story() {
  hud.hint = true;
  await until(() => awake);
  hud.hint = false;
  started = true;
  hero.awake = true;
  hero.joy = 1.6;
  sfx()?.spark(kit.now());
  sfx()?.begin(kit.now() + 0.6);
  hud.shine(0.25);
  await wait(1.5);
  await say('hello');
  await say('power');
  await wait(0.5);
  if (walked < 2) await say('walk');
  void (async () => {
    await until(() => walked > 4 && glow < 0.42 || dawnTo > 0);
    if (dawnTo) return;
    told = true;
    hud.hint = true;
    await say('dark');
    await until(() => glow > 0.6);
    hud.hint = false;
  })();
  await until(() => line.length > 0 || bridgeTo > 0);
  if (line.length) { await wait(3); await say('friend'); }
  await until(() => hero.z < RIVER.z1 + 7 || bridgeTo > 0);
  if (!bridgeTo) { await say('river'); hud.hint = bridgeGrow === 0; await until(() => bridgeGrow > 0); hud.hint = false; }
  await until(() => hero.z < BIG.z + 13.5);
  met = true;
  if (!big.awake) {
    sfx()?.growl(kit.now());
    kit.buzz([60, 40, 120]);
    big.kick(1);
    await wait(0.8);
    breath.spoken = Math.max(breath.spoken, 2);
    await say('big');
  }
  await until(() => calm >= 0.95);
  await wait(0.9);
  big.awake = true;
  big.joy = 5;
  sfx()?.join(kit.now(), 'inertia');
  sfx()?.bloom(kit.now());
  kit.buzz([40, 60, 40, 60, 200]);
  hud.shine(0.3, TINT.inertia);
  waves.add(big.x, big.z, 18, tintOf('inertia'), 0.7);
  sparks.burst(big.x, big.y + 3, big.z, 90, 6, [...GOLD, tintOf('inertia').getHex()], 0.17);
  star = { being: big, from: kit.T, until: kit.T + 5.4, side: 1 };
  await wait(1.6);
  await say('big_thanks');
  land.gated = false;
  line.push({ being: big, id: 'inertia', home: BIG, place: kit.T, fly: 0, tint: tintOf('inertia') });
  hud.friends(line.map(l => TINT[l.id]));
  await until(() => hero.z < TREE.z + 15);
  atTree = true;
  breath.spoken = Math.max(breath.spoken, 1);
  await say('tree');
  await until(() => crown >= 0.95);
  await wait(0.5);
  dawnTo = wideTo = crown = 1;
  path = [];
  hud.shine(0.5);
  kit.buzz([80, 80, 80, 80, 400]);
  sfx()?.sunrise(kit.now());
  sfx()?.swell(kit.now(), 1);
  waves.add(TREE.x, TREE.z, 92, gold, 1.1, 2);
  for (const f of friends) void wait(1 + Math.hypot(f.being.x - TREE.x, f.being.z - TREE.z) / 9).then(() => wake(f));
  await wait(6.5);
  await say('tree_speaks');
  hero.joy = 3;
  await wait(1.2);
  await say('together');
  await wait(1.6);
  await say('hug');
  await wait(3);
  free = true;
  await say('onward');
  hud.hint = true;
  await until(() => leaving);
  hud.hint = false;
}
void story();

const ray = new THREE.Raycaster(), spot = new THREE.Vector3(), screen = new THREE.Vector2();
const pointer = { down: false, moved: false, x: 0, y: 0, sx: 0, sy: 0, at: 0 };
const keys = new Set<string>();
const MOVES: Record<string, [number, number]> = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
function ground(px: number, py: number): Spot {
  screen.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2);
  ray.setFromCamera(screen, camera);
  const { origin: o, direction: d } = ray.ray;
  for (let t = 2; t < 90; t += 0.2) {
    const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, h = land.heights[Math.floor(x) + W * Math.floor(z)];
    if (h !== undefined && x >= 0 && x < W && z >= 0 && h > 0 && y <= Math.max(h, BASE - 1)) return { x, z };
    if (y < BASE - 2) return { x, z };
  }
  return { x: hero.x, z: hero.z };
}
function walkTo(to: Spot) { path = land.route(hero.x, hero.z, to.x, to.z); }

function moveHero(dt: number) {
  const locked = dawnTo > 0 && !free || !started || leaving;
  const k = [...keys].map(c => MOVES[c]).filter(Boolean) as [number, number][];
  if (k.length && !locked) {
    const dx = k.reduce((s, v) => s + v[0], 0), dz = k.reduce((s, v) => s + v[1], 0), n = Math.hypot(dx, dz);
    if (n) for (const [u, v] of [[dx / n, dz / n], [Math.sign(dx), 0], [0, Math.sign(dz)]] as const) {
      const to = { x: hero.x + u * 1.2, z: hero.z + v * 1.2 };
      if ((u || v) && land.clear(hero, to)) { path = [to]; break; }
    }
  }
  if (pointer.down || k.length) quiet = 0;
  if (free && wideTo && !leaving && (pointer.moved || k.length)) wideTo = 0;
  if (pointer.down && pointer.moved && !locked) {
    const g = ground(pointer.x, pointer.y), cell = Math.floor(g.x * 2) + 999 * Math.floor(g.z * 2);
    if (cell !== lastCell) { lastCell = cell; walkTo(g); }
  }
  if (locked) path = [];
  let left = 0, from: Spot = hero;
  for (const p of path) { left += Math.hypot(p.x - from.x, p.z - from.z); from = p; }
  const top = (3.1 + 3.6 * glow) * (1 - 0.45 * breath.charge);
  pace = THREE.MathUtils.damp(pace, path.length ? Math.min(top, 0.9 + left * 2.6) : 0, path.length ? 3.2 : 7, dt);
  if (!path.length && quiet < 3.2 && pace < 0.3) hero.turn = 0.3 * Math.sin(kit.T * 0.4);
  let step = pace * dt;
  while (path.length && step > 0) {
    const to = path[0]!, d = Math.hypot(to.x - hero.x, to.z - hero.z);
    if (d > 0.15) hero.face(to.x, to.z);
    const go = Math.min(d, step);
    if (d <= step + 1e-4) { hero.x = to.x; hero.z = to.z; path.shift(); }
    else { hero.x += (to.x - hero.x) / d * go; hero.z += (to.z - hero.z) / d * go; }
    step -= Math.max(go, 1e-3);
    walked += go;
  }
  const lit = land.lifeOf(hero.x, hero.z) > 0.5;
  if (pace > 1) {
    if (Math.random() < dt * 9) sparks.add(hero.x, hero.y + 0.3, hero.z, [0, 0.5, 0], GOLD[Math.floor(Math.random() * 3)]!, 0.08, 0.9);
    const cell = Math.floor(hero.x) + W * Math.floor(hero.z), n = flora.notes.get(cell);
    if (n !== undefined && cell !== notedCell && lit) { sfx()?.petal(kit.now(), n); sparks.burst(hero.x, hero.y + 0.5, hero.z, 2, 1, [FLOWERS[n]!], 0.09); }
    notedCell = cell;
  }
  const floor = land.top(hero.x, hero.z);
  if (!heroAir && pace > 0.5 && flora.trampoline(hero.x, hero.z)) { heroAir = true; hero.vy = 9.5; hero.joy = 1.2; sfx()?.boing(kit.now()); kit.buzz(25); }
  if (heroAir) {
    hero.vy -= 19 * dt; hero.y += hero.vy * dt;
    if (hero.y <= floor && hero.vy < 0) { hero.y = floor; hero.vy = 0; heroAir = false; hero.kick(-0.6); sfx()?.land(kit.now()); sparks.burst(hero.x, hero.y + 0.1, hero.z, 8, 2, FLOWERS, 0.09); }
  } else hero.y += (floor - hero.y) * (1 - Math.exp(-dt * 11));
  hero.signs.walk = THREE.MathUtils.damp(hero.signs.walk!, Math.min(1, pace / 4), 8, dt);

  const holding = pointer.down && !pointer.moved && kit.T - pointer.at > 0.17 || keys.has('Space');
  breath.update(dt, holding && !heroAir && !leaving && (free || !dawnTo), met && !big.awake || atTree ? 3.6 : 3);
  if (breath.charge > 0 && Math.random() < dt * (14 + 40 * breath.charge)) {
    const a = Math.random() * 7, r = 2.2 + Math.random() * 2.4;
    sparks.add(hero.x + Math.cos(a) * r, hero.y + 0.2 + Math.random() * 2, hero.z + Math.sin(a) * r, [0, 0, 0], GOLD[Math.floor(Math.random() * 3)]!, 0.09, 0.8, 0, new THREE.Vector3(hero.x, hero.y + 0.6, hero.z));
  }
  if (started && !dawnTo) glow = Math.max(0.12, Math.min(1, glow + (lit ? dt * 0.3 : -dt / (8 + 2.6 * line.length))));
  const last = trail[trail.length - 1];
  if (!last || Math.hypot(last.x - hero.x, last.z - hero.z) > 0.2) trail.push({ x: hero.x, y: hero.y, z: hero.z });
  if (trail.length > 400) trail.shift();
}

const seats = new Map<string, Spot | null>();
function ring(n: number, wideBody: boolean): Spot | null {
  const key = `${n},${wideBody},${Math.round(hero.x * 3)},${Math.round(hero.z * 3)},${land.gated}`;
  let seat = seats.get(key);
  if (seat === undefined) {
    seat = null;
    const a = (wideBody ? -90 : SEATS[n % SEATS.length]!) * Math.PI / 180;
    for (const r of wideBody ? [5, 4.2] : [2.5, 2, 1.6]) {
      const to = { x: hero.x + Math.cos(a) * r, z: hero.z + Math.sin(a) * r * 0.9 };
      if (land.clear(hero, to)) { seat = to; break; }
    }
    if (seats.size > 200) seats.clear();
    seats.set(key, seat);
  }
  return seat;
}

function moveFriends(dt: number) {
  let back = 3;
  for (let i = queue.length - 1; i >= 0; i--) {
    const q = queue[i]!;
    if (kit.T < q.at) continue;
    queue.splice(i, 1);
    const b = q.f.being;
    waves.add(b.x, b.z, (q.f.id === 'inertia' ? 9 : 4.2) * (0.5 + 0.5 * q.power) + 1, q.f.tint, 0.9);
    b.kick(0.7); b.joy = Math.max(b.joy, 1);
    sfx()?.echo(kit.now(), q.n, q.power);
    sparks.burst(b.x, b.y + 0.7, b.z, 9, 2.6, [q.f.tint.getHex()], 0.1);
  }
  still = hero.signs.walk! < 0.15 ? still + dt : 0;
  line.forEach((f, n) => {
    const b = f.being, wideBody = b === big;
    back += wideBody ? 15 : 7;
    f.fly += dt;
    b.signs.walk = THREE.MathUtils.damp(b.signs.walk!, 0, 8, dt);
    let floor = land.top(b.x, b.z);
    if (kit.T > f.place) {
      const gather = still > 0.45 ? ring(n, wideBody) : null, t = gather ?? trail[trail.length - 1 - back] ?? trail[0]!;
      const d = Math.hypot(t.x - b.x, t.z - b.z), slack = !gather && trail.length - 1 - back < 0 ? 1.2 + back * 0.15 : 0.25;
      if (d > slack) {
        const step = Math.min(d, (d > 3 ? 7.5 : 5.2) * dt);
        b.face(t.x, t.z);
        b.x += (t.x - b.x) / d * step; b.z += (t.z - b.z) / d * step;
        b.signs.walk = 1;
      } else if (breath.charge > 0 || quiet > 1) b.face(hero.x, hero.z);
      const room = wideBody ? 3.2 : f.id === 'mossling' || f.id === 'huddler' ? 1.75 : 1.35;
      for (const g of [hero, ...line.slice(0, n).map(l => l.being)]) {
        const ax = b.x - g.x, az = b.z - g.z, gap = Math.hypot(ax, az), need = g === hero ? room : room * 0.75;
        if (gap >= need) continue;
        const out = { x: b.x + (gap > 0.05 ? ax / gap : 0.4) * (need - gap) * 6 * dt, z: b.z + ((gap > 0.05 ? az / gap : -1) - (g === hero ? 0.5 : 0)) * (need - gap) * 6 * dt };
        if (land.clear(b, out)) { b.x = out.x; b.z = out.z; }
      }
      floor = land.top(b.x, b.z);
    }
    const hop = b.signs.walk! > 0.5 || b.joy > 0 ? Math.abs(Math.sin(f.fly * 9)) * (wideBody ? 0.22 : 0.36) : 0;
    b.y += (floor + hop - b.y) * (1 - Math.exp(-dt * 16));
  });
}

const eye = new THREE.Vector3(), look = new THREE.Vector3(), eyeTo = new THREE.Vector3(), lookTo = new THREE.Vector3();
let close = 1;
function aim(dt: number, snap = false) {
  const charge = breath.charge, damp = THREE.MathUtils.damp;
  close = damp(close, started ? 0 : 1, 0.7, dt);
  wide = damp(wide, wideTo, 0.6, dt);
  if (star && kit.T > star.until) star = null;
  starry = damp(starry, star ? 1 : 0, star ? 2.6 : 2, dt);
  const tall = camera.aspect < 1, fit = tall ? 1.32 : 1, near = met && !big.awake ? 1.22 : 1;
  const away = (1 - 0.52 * close) * fit * (near + 0.12 * Math.min(1, line.length / 5) + (atTree ? 0.5 : 0)) * (1 - 0.2 * charge) * (0.86 + 0.14 * glow);
  lookTo.set(hero.x, hero.y + 0.6 + 0.3 * close, hero.z - (1.6 + (atTree ? 3 : 0) + (met && !big.awake ? 1.8 : 0)) * (1 - close));
  eyeTo.set(hero.x * 0.92 + spine(hero.z) * 0.08, hero.y + (11 - 1.2 * close) * away, hero.z + 12.2 * away);
  if (star) {
    const b = star.being, size = b === big ? 3.1 : 1, age = kit.T - star.from, a = star.side * (0.55 - age * 0.16);
    shot.set((b.x * 2 + hero.x) / 3, b.y + 0.75 * size, (b.z * 2 + hero.z) / 3);
    const r = (tall ? 8.2 : 5.6) * size * 0.9;
    cut.set(shot.x + Math.sin(a) * r, shot.y + r * 0.34, shot.z + Math.cos(a) * r);
  }
  if (starry > 0.002) { const w = starry * starry * (3 - 2 * starry); lookTo.lerp(shot, w); eyeTo.lerp(cut, w); }
  if (wide > 0.001) {
    const a = 0.24 * Math.sin(kit.T * 0.12), r = (tall ? 138 : 82) * (leaving ? 1.5 : 1), h = land.top(TREE.x, TREE.z + 8), w = wide * wide * (3 - 2 * wide);
    lookTo.lerp(spot.set(TREE.x, h + 18, TREE.z + 3), w);
    eyeTo.lerp(spot.set(TREE.x + Math.sin(a) * r, h + 19, TREE.z + Math.cos(a) * r), w);
  }
  const k = snap ? 1 : 1 - Math.exp(-dt * (star ? 5 : 3.4));
  eye.lerp(eyeTo, k); look.lerp(lookTo, k);
  camera.position.copy(eye);
  camera.lookAt(look);
}
const shot = new THREE.Vector3(), cut = new THREE.Vector3();

const fly = { on: 0, t: 0, o: new THREE.Object3D() };
function guide(dt: number) {
  const to = nextPlace(), show = started && walked > 1 && !star && !!to && quiet > 3.2 && breath.charge === 0;
  fly.on = THREE.MathUtils.damp(fly.on, show ? 1 : 0, 2.5, dt);
  fly.t += dt;
  if (show && to && quiet > 3.5 && !kit.speaking) hero.face(to.x, to.z);
  for (let i = 0; i < LIGHTS; i++) {
    const p = ((fly.t * 0.2 + i / LIGHTS) % 1), far = to ? Math.min(1, 15 / (1 + Math.hypot(to.x - hero.x, to.z - hero.z))) : 0;
    const x = hero.x + ((to?.x ?? hero.x) - hero.x) * p * Math.max(far, 0.25), z = hero.z + ((to?.z ?? hero.z) - hero.z) * p * Math.max(far, 0.25);
    fly.o.position.set(x + Math.sin(fly.t * 2 + i * 2.4) * 0.45, land.top(x, z) + 1.3 + Math.sin(fly.t * 3 + i) * 0.35, z + Math.cos(fly.t * 1.7 + i * 1.9) * 0.45);
    fly.o.scale.setScalar(fly.on * Math.sin(p * Math.PI) * 1.25);
    fly.o.updateMatrix();
    flies.setMatrixAt(i, fly.o.matrix);
  }
  flies.instanceMatrix.needsUpdate = true;
}

function tick(raw: number) {
  const dt = raw * (star && kit.T - star.from < 1.3 ? 0.55 : 1), T = kit.T, charge = breath.charge;
  quiet += dt;
  moveHero(dt);
  moveFriends(dt);
  waves.update(dt, land.life, land.uniforms);
  if (started) for (const f of friends) if (!f.being.awake && waves.list.some(w => Math.hypot(w.x - f.being.x, w.z - f.being.z) < w.r + 0.3)) wake(f);
  bridge = THREE.MathUtils.damp(bridge, bridgeTo ? 1 : bridgeGrow * 0.92, 1.8, dt);
  crownNow = THREE.MathUtils.damp(crownNow, Math.min(1, crown) * (dawnTo ? 1 : 0.45), dawnTo ? 0.9 : 1.6, dt);
  dawn = Math.min(dawnTo, dawn + dt / 9);
  if (dawnTo && Math.random() < dt * (dawn < 1 ? 30 : 9)) {
    const a = Math.random() * 7, r = Math.random() * 19;
    sparks.add(TREE.x + Math.cos(a) * r, land.top(TREE.x, TREE.z) + 30 + Math.random() * 9, TREE.z + Math.sin(a) * r, [1 - Math.random() * 2, -0.5, 1 - Math.random() * 2], [pal('bone.paper'), ...GOLD][Math.floor(Math.random() * 4)]!, 0.32, 6, 0.5);
  }
  const u = land.uniforms, talk = kit.talkOf('nuez'), day = dawn * dawn * (3 - 2 * dawn);
  u.uEye.value.copy(camera.position);
  u.uTime.value = T;
  const light = started ? (1.9 + 3.7 * glow) * (1 + 0.5 * charge) + 0.5 * talk : 2.1 + 0.5 * Math.sin(T * 1.2) + 3 * charge;
  u.uHero.value.set(hero.x, hero.y + 0.5, hero.z, THREE.MathUtils.damp(u.uHero.value.w, light, 4, dt));
  u.uDawn.value = day;
  u.uCold.value.setRGB(0.13 + 0.21 * day, 0.19 + 0.21 * day, 0.44 + 0.18 * day);
  u.uWarm.value.setRGB(1.12 + 0.5 * day, 1.08 + 0.34 * day, 1.02 + 0.14 * day);
  u.uBridge.value = bridge * 1.05;
  u.uCrown.value = crownNow * 1.05;
  hemi.intensity = 1.9 + 1.2 * dawn;
  sun.intensity = 1.1 + 1.5 * dawn;
  hero.signs.talk = talk;
  hero.update(dt, charge, started ? 1 : 0.5 + 0.1 * Math.sin(T * 1.2) + 0.5 * charge);
  for (const f of friends) f.being.update(dt, charge, 0.1);
  big.signs.talk = kit.talkOf('big');
  const scared = met && !big.awake ? 1 - calm : 0;
  if (!big.awake) big.x = BIG.x + Math.sin(T * 31) * 0.035 * scared;
  if (big.signs.talk > 0.4) big.kick(0.08);
  big.update(dt, big.awake ? charge : 0, 0.14 + 0.34 * Math.min(1, calm) + (waves.list.some(w => Math.abs(Math.hypot(w.x - big.x, w.z - big.z) - w.r) < 2) ? 0.4 : 0));
  lamp.position.set(hero.x, hero.y + 0.6 + charge * 0.3, hero.z);
  lamp.scale.setScalar((1.6 + 2.2 * glow) * (1 + 1.2 * charge + 0.2 * talk));
  (lamp.material as THREE.SpriteMaterial).opacity = (started ? 0.1 + 0.14 * glow + 0.4 * charge + 0.1 * talk : 0.34 + 0.12 * Math.sin(T * 1.2) + 0.4 * charge) * (1 - 0.5 * dawn);
  flora.update(dt);
  land.life.update(dt);
  guide(dt);
  aim(dt);
  sky.position.copy(camera.position);
  hud.dim = THREE.MathUtils.damp(hud.dim, dawnTo ? 0 : 1 - glow, 2, dt);
  if (Math.abs(glow - veiled) > 0.06) { veiled = glow; sfx()?.veil(kit.now(), glow); }
  spot.set(hero.x, hero.y + 0.75, hero.z).project(camera);
  hud.at((spot.x + 1) / 2 * innerWidth, (1 - spot.y) / 2 * innerHeight, Math.min(1.35, Math.max(0.8, Math.min(innerWidth, innerHeight) / 560)));
}
let veiled = 1;
aim(0, true);

return {
  scene, camera, tick,
  press(x, y) { quiet = 0; Object.assign(pointer, { down: true, moved: false, x, y, sx: x, sy: y, at: kit.T - (started ? 0 : 1) }); lastCell = -1; },
  drag(x, y) { pointer.x = x; pointer.y = y; if (started && !breath.charge && Math.hypot(x - pointer.sx, y - pointer.sy) > 16) pointer.moved = true; },
  lift() {
    if (!pointer.down) return;
    pointer.down = false;
    if (!pointer.moved && !breath.charge && kit.T - pointer.at < 0.3 && started && (!dawnTo || free)) {
      spot.set(hero.x, hero.y + 0.7, hero.z).project(camera);
      if (Math.hypot((spot.x + 1) / 2 * innerWidth - pointer.x, (1 - spot.y) / 2 * innerHeight - pointer.y) < 34) { hero.kick(0.7); hero.joy = 1; sfx()?.petal(kit.now(), 4); return; }
      if (wideTo) wideTo = 0;
      const g = ground(pointer.x, pointer.y);
      sparks.burst(g.x, land.top(g.x, g.z) + 0.1, g.z, 6, 1.2, GOLD, 0.07);
      walkTo(g);
    }
  },
  key(code, down) { if (down) { quiet = 0; keys.add(code); } else keys.delete(code); },
  close() { breath.out = () => undefined; },
  ...({ probe: { land, friends, hero, big, line, nextPlace, project: (x: number, z: number, lift = 0) => { spot.set(x, land.top(x, z) + lift, z).project(camera); return [(spot.x + 1) / 2 * innerWidth, (1 - spot.y) / 2 * innerHeight]; },
    at: () => ({ x: hero.x, z: hero.z, y: hero.y, glow, line: line.length, bridge: land.bridged, bridgeGrow, met, calm, crown, atTree, dawn, free, star: !!star, started, path: path.length, walked, told, shown }) } } as object),
};
}
