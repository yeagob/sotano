import * as THREE from 'three';
import { buildAtlas, prepareBakedAtlas } from '../../../src/render/atlas';
import { CREATURE_BY_ID } from '../../../src/content/creatures';
import { BOSS_BY_ID } from '../../../src/content/bosses';
import { pal } from '../../../src/content/palette';
import { Being } from './being';
import { Flora, PETALS } from './flora';
import { BASE, BIG, Land, RIVER, START, TREE, W, spine } from './land';
import { NUEZ } from './nuez-model';
import { makeGlow, makeSky } from './sky';
import { Sound, replay, type Player } from './sound';
import { Sparks } from './sparks';
import script from './lines.json';

type LineId = keyof typeof script;
type Spot = { x: number; z: number };

const query = new URLSearchParams(location.search);
const lang: 'es' | 'en' = (query.get('lang') ?? navigator.language).startsWith('es') ? 'es' : 'en';
const capture = query.has('capture');
document.documentElement.lang = lang;

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const words = document.querySelector<HTMLDivElement>('#words')!;
const ear = document.querySelector<HTMLButtonElement>('#ear')!;
ear.setAttribute('aria-label', lang === 'es' ? 'Subtítulos' : 'Subtitles');

const clips = new Map<string, AudioBuffer>();
const shapes = new Map<string, Float32Array>();
const decoder = new OfflineAudioContext(1, 1, 44100);
const SLICE = 0.04;

async function loadVoice(id: string) {
  try {
    const clip = await decoder.decodeAudioData(await (await fetch(`./voice/${lang}/${id}.mp3`)).arrayBuffer());
    const d = clip.getChannelData(0), n = Math.floor(clip.sampleRate * SLICE), shape = new Float32Array(Math.ceil(d.length / n));
    let peak = 0.02;
    for (let i = 0; i < shape.length; i++) {
      let sum = 0;
      for (let k = i * n; k < Math.min(d.length, (i + 1) * n); k++) sum += d[k]! * d[k]!;
      shape[i] = Math.sqrt(sum / n);
      peak = Math.max(peak, shape[i]!);
    }
    clips.set(id, clip);
    shapes.set(id, shape.map(v => Math.min(1, v / peak * 1.25)));
  } catch { shapes.delete(id); }
}

await Promise.all([prepareBakedAtlas(), ...Object.keys(script).map(loadVoice)]);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: capture });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 700);
const land = new Land(buildAtlas());
const flora = new Flora(land);
const sparks = new Sparks();
const sky = makeSky(land);
const hemi = new THREE.HemisphereLight(0xfff2dc, 0x6a6f9a, 1.9), sun = new THREE.DirectionalLight(0xffe3b0, 1.1);
sun.position.set(-4, 9, 7);
scene.add(sky, land.group, flora.group, sparks.mesh, hemi, sun);

const hero = new Being(NUEZ, 1.5, 'none', 3);
hero.place(START.x, land.top(START.x, START.z), START.z, 0.25);
const lamp = makeGlow(pal('light.gold'), 4.2, 0), ember = makeGlow(pal('light.core'), 1.1, 0);
scene.add(hero.group, lamp, ember);

interface Friend { being: Being; id: Player; home: Spot; place: number; fly: number }
const friends: Friend[] = ([
  ['mossling', -2.6, 73, 0.95], ['chirper', 4.5, 65, 1], ['huddler', -8.5, 60.5, 1.05],
  ['bubbler', 4.5, 47, 0.95], ['leafling', -8, 43.5, 1.15], ['star-mite', 9.5, 39, 0.95], ['cinderwalker', -12, 19, 1.05],
] as const).map(([id, dx, z, tall], i) => {
  const def = CREATURE_BY_ID.get(id)!, being = new Being(def, tall / Math.max(def.size[1], 0.3), 'creature', i + 5), x = spine(z) + dx;
  being.place(x, land.top(x, z), z, 0.4 - i * 0.25);
  scene.add(being.group);
  return { being, id, home: { x, z }, place: -1, fly: i * 0.37 };
});
const bigDef = BOSS_BY_ID.get('inertia')!;
const big = new Being(bigDef, 4.3 / bigDef.size[1], 'big', 40);
big.place(BIG.x, land.top(BIG.x, BIG.z), BIG.z, 0);
scene.add(big.group);

const LIGHTS = 16;
const flies = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: pal('light.hot'), toneMapped: false }), LIGHTS);
flies.frustumCulled = false;
scene.add(flies);

const GOLD = [pal('light.gold'), pal('light.hot'), pal('light.core')], FLOWERS = PETALS.map(p => pal(p));
let sound: Sound | null = null;
let T = 0;
let started = false;
let charge = 0;
let holding = false;
let rest = 0;
let spentFull = 0;
let breaths = 0;
let walked = 0;
let quiet = 0;
let free = false;
let dawn = 0;
let dawnTo = 0;
let calm = 0;
let crown = 0;
let bridge = 0;
let bridgeTo = 0;
let wide = 0;
let wideTo = 0;
let shine = 0;
let heroAir = false;
let bounces = 0;
let stepClock = 0;
let lastCell = -1;
let path: Spot[] = [];
const line: Friend[] = [];
const trail: { x: number; y: number; z: number }[] = [];
const waves: { x: number; z: number; r: number; max: number; slow: number }[] = [];
const waiting: { test: () => boolean; go: () => void }[] = [];
const until = (test: () => boolean) => new Promise<void>(go => waiting.push({ test, go }));
const wait = (s: number) => { const end = T + s; return until(() => T >= end); };

const now = () => capture ? T : (live?.currentTime ?? 0);
let live: AudioContext | null = null;

let speaking: { id: LineId; from: number; until: number } | null = null;
function utter(id: LineId) {
  const clip = clips.get(id), text = script[id][lang];
  speaking = { id, from: T, until: T + (clip?.duration ?? 1 + text.length * 0.06) };
  sound?.say(now(), id);
  words.textContent = text;
  words.classList.toggle('on', ear.getAttribute('aria-pressed') === 'true');
}
async function say(id: LineId) {
  await until(() => !speaking);
  utter(id);
  await until(() => speaking?.id !== id);
  await wait(0.25);
}
const chat = (id: LineId) => { if (!speaking) utter(id); };
const talkOf = (who: string) => {
  if (!speaking || script[speaking.id].who !== who) return 0;
  return shapes.get(speaking.id)?.[Math.floor((T - speaking.from) / SLICE)] ?? 0;
};

function wake(f: Friend) {
  if (f.being.awake) return;
  f.being.awake = true;
  f.being.joy = 4;
  f.being.kick(1);
  f.being.face(hero.x, hero.z);
  sound?.join(now(), f.id);
  sparks.burst(f.being.x, f.being.y + 0.8, f.being.z, 26, 3, [...GOLD, ...FLOWERS], 0.13);
  f.place = T + 1.3;
  line.push(f);
  const n = Math.min(6, line.length);
  if (n > 1) chat(`friend${n}` as LineId);
}

function exhale() {
  const power = Math.min(1, charge), r = 3.2 + 5.6 * power + 0.35 * line.length;
  sound?.exhale(now(), power, line.length + (big.awake ? 2 : 0));
  waves.push({ x: hero.x, z: hero.z, r: 0.4, max: r, slow: 1 });
  if (waves.length > 4) waves.shift();
  sparks.burst(hero.x, hero.y + 1, hero.z, Math.round(18 + 46 * power), 3 + 5 * power, [...GOLD, ...FLOWERS], 0.13);
  hero.kick(0.7 + power);
  hero.joy = 0.9;
  for (const f of line) { f.being.joy = 1.2; f.being.kick(0.6); sparks.burst(f.being.x, f.being.y + 0.6, f.being.z, 5, 2, FLOWERS, 0.1); }
  breaths++;
  charge = 0;
  rest = 0.45;
  spentFull = 0;
  for (const f of friends) if (!f.being.awake && Math.hypot(f.being.x - hero.x, f.being.z - hero.z) < r + 0.5) {
    const d = Math.hypot(f.being.x - hero.x, f.being.z - hero.z);
    void wait(d / 9).then(() => wake(f));
  }
  if (!bridgeTo && hero.z < RIVER.z1 + 7.5) void growBridge();
  if (met && !big.awake && Math.hypot(big.x - hero.x, big.z - hero.z) < 11) {
    calm += 0.2 + 0.24 * power;
    big.kick(0.5);
    sound?.calm(now() + 0.5, Math.min(3, Math.round(calm * 3)));
  }
  if (atTree && dawnTo === 0 && Math.hypot(TREE.x - hero.x, TREE.z - hero.z) < 15) crown += 0.2 + 0.24 * power;
}

let met = false, atTree = false, crownNow = 0;

async function growBridge() {
  bridgeTo = 1;
  sound?.grow(now() + 0.3);
  await wait(1.7);
  land.openBridge();
  await say('bridge');
}

const nextPlace = (): Spot | null => {
  if (dawnTo) return null;
  const first = friends.slice(0, 2).find(f => !f.being.awake);
  if (!bridgeTo) return first?.home ?? { x: spine(RIVER.z1 + 3), z: RIVER.z1 + 3 };
  if (!friends[3]!.being.awake && hero.z > 42) return friends[3]!.home;
  if (!big.awake) return { x: BIG.x, z: BIG.z + 5 };
  return { x: TREE.x, z: TREE.z + 7 };
};

async function story() {
  await until(() => started);
  sound?.spark(now());
  sound?.begin(now() + 0.6);
  hero.awake = true;
  hero.joy = 1.6;
  shine = 1;
  sparks.burst(hero.x, hero.y + 1, hero.z, 24, 2, GOLD, 0.1);
  await wait(0.9);
  await say('hello');
  if (walked < 2) await say('dark');
  await until(() => walked > 2.5);
  chat('walk');
  await wait(2.2);
  if (!breaths) await say('breathe');
  let again = T + 12;
  while (!breaths) {
    await until(() => breaths > 0 || T > again);
    if (!breaths) { await say('breathe_again'); again = T + 14; }
  }
  await wait(0.7);
  await say('bloom');
  if (!line.length) await say('sleeper');
  await until(() => line.length > 0);
  if (line.length === 1) await say('friend1');
  await until(() => hero.z < RIVER.z1 + 7 || bridgeTo > 0);
  if (!bridgeTo) await say('river');
  await until(() => hero.z < BIG.z + 13.5);
  met = true;
  if (!big.awake) {
    sound?.growl(now());
    big.kick(1);
    await wait(0.5);
    await say('big');
    await say('big_fear');
    if (calm === 0) await say('big_near');
  }
  await until(() => calm > 0);
  if (calm < 0.95) { await wait(1.2); await say('big_listen'); }
  await until(() => calm > 0.45);
  if (calm < 0.95) { await wait(1); await say('big_last'); }
  await until(() => calm >= 0.95);
  await wait(0.9);
  big.awake = true;
  big.joy = 5;
  sound?.join(now(), 'inertia');
  waves.push({ x: big.x, z: big.z, r: 0.5, max: 16, slow: 0.7 });
  sparks.burst(big.x, big.y + 3, big.z, 90, 6, [...GOLD, ...FLOWERS], 0.17);
  await wait(2.4);
  await say('big_thanks');
  land.gated = false;
  line.push({ being: big, id: 'inertia', home: BIG, place: T, fly: 0 });
  await say('big_join');
  await until(() => hero.z < TREE.z + 13);
  atTree = true;
  await say('tree');
  await until(() => crown > 0);
  if (crown < 0.95) { await wait(1); await say('tree_more'); }
  await until(() => crown >= 0.95);
  await wait(0.5);
  dawnTo = 1;
  wideTo = 1;
  crown = 1;
  path = [];
  sound?.sunrise(now());
  sound?.swell(now(), 1);
  waves.push({ x: TREE.x, z: TREE.z, r: 2, max: 92, slow: 1.1 });
  for (const f of friends) void wait(1 + Math.hypot(f.being.x - TREE.x, f.being.z - TREE.z) / 9).then(() => wake(f));
  await wait(5.5);
  await say('tree_speaks');
  hero.joy = 3;
  await wait(1.2);
  await say('together');
  await wait(1.6);
  await say('hug');
  await wait(3);
  free = true;
}
void story();

async function company() {
  await until(() => started);
  let told = 0;
  for (;;) {
    await until(() => quiet > 9 + told * 7 && !speaking && walked > 2.5 && breaths > 0 && !dawnTo && charge === 0);
    utter(told % 2 ? 'idle_calm' : 'idle_follow');
    told++;
    await until(() => quiet < 2 || quiet > 9 + told * 12);
  }
}
void company();
void (async () => { await until(() => started); await until(() => walked < 1 && quiet > 21); if (walked < 1) chat('idle_go'); })();

const ray = new THREE.Raycaster(), spot = new THREE.Vector3(), screen = new THREE.Vector2();
const pointer = { down: false, self: false, x: 0, y: 0, at: 0, id: -1 };
let goal: Spot | null = null;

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
function onHero(px: number, py: number) {
  spot.set(hero.x, hero.y + 0.75, hero.z).project(camera);
  return Math.hypot((spot.x + 1) / 2 * innerWidth - px, (1 - spot.y) / 2 * innerHeight - py) < Math.max(52, Math.min(innerWidth, innerHeight) * 0.085);
}
function walkTo(to: Spot) {
  goal = to;
  path = land.route(hero.x, hero.z, to.x, to.z);
}
function press(px: number, py: number) {
  if (!started) { begin(); return; }
  quiet = 0;
  if (free && wideTo) wideTo = 0;
  Object.assign(pointer, { down: true, x: px, y: py, at: T, self: onHero(px, py) });
  lastCell = -1;
  if (pointer.self) path = [];
}
function drag(px: number, py: number) { pointer.x = px; pointer.y = py; }
function lift() {
  if (!pointer.down) return;
  pointer.down = false;
  if (charge > 0.07) exhale();
  else if (pointer.self && T - pointer.at < 0.3) { hero.kick(0.9); hero.joy = 1; sound?.petal(now(), 4); chat('tickle'); }
  charge = 0;
}

function begin() {
  started = true;
  if (!capture) {
    live = new AudioContext();
    void live.resume();
    sound = new Sound(live, clips);
    void navigator.wakeLock?.request('screen').catch(() => undefined);
  } else {
    sound = new Sound(new OfflineAudioContext(2, 1, 44100), clips);
    sound.log = true;
  }
}

canvas.addEventListener('pointerdown', e => {
  if (pointer.down) return;
  pointer.id = e.pointerId;
  canvas.setPointerCapture?.(e.pointerId);
  press(e.clientX, e.clientY);
});
canvas.addEventListener('pointermove', e => { if (pointer.down && e.pointerId === pointer.id) drag(e.clientX, e.clientY); });
for (const end of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(end, e => { if (e.pointerId === pointer.id) lift(); });
addEventListener('contextmenu', e => e.preventDefault());

const keys = new Set<string>();
const MOVES: Record<string, [number, number]> = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.target === ear || (!MOVES[e.code] && e.code !== 'Space')) return;
  e.preventDefault();
  if (!started) { begin(); return; }
  quiet = 0;
  if (free && wideTo) wideTo = 0;
  keys.add(e.code);
});
addEventListener('keyup', e => { if (keys.delete(e.code) && e.code === 'Space') { if (charge > 0.07) exhale(); charge = 0; } });
addEventListener('blur', () => { keys.clear(); lift(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) void live?.suspend(); else void live?.resume(); });
ear.addEventListener('click', () => {
  const on = ear.getAttribute('aria-pressed') !== 'true';
  ear.setAttribute('aria-pressed', String(on));
  words.classList.toggle('on', on && !!speaking);
  ear.blur();
});

function size() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 900 ? 2 : 1.5));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', size);
size();

function moveHero(dt: number) {
  const locked = dawnTo > 0 && !free;
  const k = [...keys].map(c => MOVES[c]).filter(Boolean) as [number, number][];
  if (k.length && !locked && charge === 0) {
    const dx = k.reduce((s, v) => s + v[0], 0), dz = k.reduce((s, v) => s + v[1], 0), n = Math.hypot(dx, dz);
    if (n) for (const [u, v] of [[dx / n, dz / n], [Math.sign(dx), 0], [0, Math.sign(dz)]] as const) {
      const to = { x: hero.x + u * 0.55, z: hero.z + v * 0.55 };
      if ((u || v) && land.clear(hero, to)) { path = [to]; break; }
    }
    quiet = 0;
  }
  if (pointer.down) quiet = 0;
  if (pointer.down && !pointer.self && !locked && charge === 0) {
    const g = ground(pointer.x, pointer.y), cell = Math.floor(g.x * 2) + 999 * Math.floor(g.z * 2);
    if (cell !== lastCell) { lastCell = cell; walkTo(g); }
  }
  let speed = 0;
  if (!path.length && quiet < 3.2 && hero.signs.walk! < 0.2) hero.turn = 0.3 * Math.sin(T * 0.4);
  if (path.length && charge === 0) {
    const to = path[0]!, d = Math.hypot(to.x - hero.x, to.z - hero.z), step = 5 * dt;
    speed = 1;
    hero.face(to.x, to.z);
    if (d <= step) { hero.x = to.x; hero.z = to.z; path.shift(); }
    else { hero.x += (to.x - hero.x) / d * step; hero.z += (to.z - hero.z) / d * step; }
    walked += Math.min(d, step);
    stepClock += dt;
    if (stepClock > 0.3 && !heroAir) { stepClock = 0; sound?.step(now()); }
    const cell = Math.floor(hero.x) + W * Math.floor(hero.z), n = flora.notes.get(cell);
    if (n !== undefined && cell !== notedCell && land.lifeOf(hero.x, hero.z) > 0.5) { sound?.petal(now(), n); sparks.burst(hero.x, hero.y + 0.5, hero.z, 2, 1, [FLOWERS[n]!], 0.09); }
    notedCell = cell;
  }
  const floor = land.top(hero.x, hero.z);
  if (!heroAir && flora.trampoline(hero.x, hero.z)) {
    heroAir = true; hero.vy = 9.5; hero.joy = 1.2; sound?.boing(now());
    if (++bounces <= 2) chat(bounces === 1 ? 'boing' : 'boing2');
  }
  if (heroAir) {
    hero.vy -= 19 * dt; hero.y += hero.vy * dt;
    if (hero.y <= floor && hero.vy < 0) { hero.y = floor; hero.vy = 0; heroAir = false; hero.kick(-0.9); sound?.land(now()); sparks.burst(hero.x, hero.y + 0.1, hero.z, 8, 2, FLOWERS, 0.09); }
  } else hero.y += (floor - hero.y) * (1 - Math.exp(-dt * 15));
  hero.signs.walk = THREE.MathUtils.damp(hero.signs.walk!, speed, 12, dt);

  const held = (pointer.down && (pointer.self || (!path.length && T - pointer.at > 0.35))) || keys.has('Space');
  holding = held && rest <= 0 && !locked && !heroAir;
  rest -= dt;
  if (holding) {
    if (charge === 0) sound?.inhale(now());
    const before = charge;
    charge = Math.min(1, charge + dt / 2.7);
    if (charge === 1 && before < 1) sound?.ready(now());
    if (charge === 1 && (spentFull += dt) > 1.3) { exhale(); rest = 1.3; }
    if (Math.random() < dt * (14 + 40 * charge)) {
      const a = Math.random() * 7, r = 2.2 + Math.random() * 2.4;
      spot.set(hero.x, hero.y + 0.8, hero.z);
      sparks.add(hero.x + Math.cos(a) * r, hero.y + 0.2 + Math.random() * 2, hero.z + Math.sin(a) * r, [0, 0, 0], GOLD[Math.floor(Math.random() * 3)]!, 0.1, 0.8, 0, spot.clone());
    }
  } else if (charge > 0 && locked) charge = 0;
  const last = trail[trail.length - 1];
  if (!last || Math.hypot(last.x - hero.x, last.z - hero.z) > 0.2) trail.push({ x: hero.x, y: hero.y, z: hero.z });
  if (trail.length > 400) trail.shift();
}
let notedCell = -1;

let still = 0;
const SEATS = [-150, -30, -195, 15, -115, -65, -90, 30, -210];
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
  still = hero.signs.walk! < 0.15 ? still + dt : 0;
  line.forEach((f, n) => {
    const b = f.being, wideBody = b === big;
    back += wideBody ? 15 : 7;
    f.fly += dt;
    b.signs.walk = THREE.MathUtils.damp(b.signs.walk!, 0, 8, dt);
    let floor = land.top(b.x, b.z);
    if (T > f.place) {
      const gather = still > 0.45 ? ring(n, wideBody) : null, t = gather ?? trail[trail.length - 1 - back] ?? trail[0]!;
      const d = Math.hypot(t.x - b.x, t.z - b.z), slack = !gather && trail.length - 1 - back < 0 ? 1.2 + back * 0.15 : 0.25;
      if (d > slack) {
        const step = Math.min(d, (d > 3 ? 7.5 : 5.2) * dt);
        b.face(t.x, t.z);
        b.x += (t.x - b.x) / d * step; b.z += (t.z - b.z) / d * step;
        b.signs.walk = 1;
      } else if (charge > 0 || quiet > 1) b.face(hero.x, hero.z);
      floor = land.top(b.x, b.z);
    }
    const hop = b.signs.walk! > 0.5 || b.joy > 0 ? Math.abs(Math.sin(f.fly * 9)) * (wideBody ? 0.22 : 0.36) : 0;
    b.y += (floor + hop - b.y) * (1 - Math.exp(-dt * 16));
  });
}

const eye = new THREE.Vector3(), look = new THREE.Vector3(), eyeTo = new THREE.Vector3(), lookTo = new THREE.Vector3();
let close = 1;
function aim(dt: number, snap = false) {
  close = THREE.MathUtils.damp(close, started ? 0 : 1, 0.7, dt);
  wide = THREE.MathUtils.damp(wide, wideTo, 0.75, dt);
  const tall = camera.aspect < 1, fit = tall ? 1.32 : 1, near = met && !big.awake ? 1.22 : 1;
  const away = (1 - 0.52 * close) * fit * (near + 0.12 * Math.min(1, line.length / 5) + (atTree ? 0.35 : 0)) * (1 - 0.14 * charge);
  lookTo.set(hero.x, hero.y + 0.6 + 0.3 * close, hero.z - (1.6 + (atTree ? 2.5 : 0) + (met && !big.awake ? 1.8 : 0)) * (1 - close));
  eyeTo.set(hero.x * 0.92 + spine(hero.z) * 0.08, hero.y + (11 - 1.2 * close) * away, hero.z + 12.2 * away);
  if (wide > 0.001) {
    const a = 0.24 * Math.sin(T * 0.12), r = tall ? 76 : 47, h = land.top(TREE.x, TREE.z + 8);
    const w = wide * wide * (3 - 2 * wide);
    lookTo.lerp(spot.set(TREE.x, h + (tall ? 9 : 9.5), TREE.z + 3), w);
    eyeTo.lerp(spot.set(TREE.x + Math.sin(a) * r, h + 11, TREE.z + Math.cos(a) * r), w);
  }
  const k = snap ? 1 : 1 - Math.exp(-dt * 3.4);
  eye.lerp(eyeTo, k); look.lerp(lookTo, k);
  camera.position.copy(eye);
  camera.lookAt(look);
}

const fly = { on: 0, t: 0, o: new THREE.Object3D() };
function guide(dt: number) {
  const to = nextPlace(), show = started && breaths > 0 && !!to && quiet > 3.2 && charge === 0;
  fly.on = THREE.MathUtils.damp(fly.on, show ? 1 : 0, 2.5, dt);
  fly.t += dt;
  if (show && to && quiet > 3.5 && !speaking) hero.face(to.x, to.z);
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

function tick(dt: number) {
  T += dt;
  quiet += dt;
  if (speaking && T >= speaking.until) { speaking = null; words.classList.remove('on'); }
  for (let i = waiting.length - 1; i >= 0; i--) if (waiting[i]!.test()) waiting.splice(i, 1)[0]!.go();
  if (started) { moveHero(dt); moveFriends(dt); }
  for (let i = waves.length - 1; i >= 0; i--) {
    const w = waves[i]!;
    w.r += dt * 11.5 * w.slow * (1 - 0.55 * Math.min(1, w.r / w.max));
    land.paint(w.x, w.z, Math.min(w.r, w.max));
    if (w.r > w.max * 1.02) waves.splice(i, 1);
  }
  land.uniforms.uWaves.value.forEach((v, i) => {
    const w = waves[i];
    if (w) v.set(w.x, w.z, w.r, Math.min(1, (w.max * 1.02 - w.r) / (w.max * 0.45)));
    else v.set(0, 0, -99, 0);
  });
  bridge = Math.min(bridgeTo, bridge + dt / 1.9);
  crownNow = THREE.MathUtils.damp(crownNow, Math.min(1, crown) * (dawnTo ? 1 : 0.45), dawnTo ? 0.9 : 1.6, dt);
  dawn = Math.min(dawnTo, dawn + dt / 9);
  if (dawnTo && dawn < 1 && Math.random() < dt * 26) {
    const a = Math.random() * 7, r = Math.random() * 11;
    sparks.add(TREE.x + Math.cos(a) * r, land.top(TREE.x, TREE.z) + 15 + Math.random() * 7, TREE.z + Math.sin(a) * r, [1 - Math.random() * 2, -0.5, 1 - Math.random() * 2], [...FLOWERS, ...GOLD][Math.floor(Math.random() * 8)]!, 0.28, 4, 0.5);
  }
  const u = land.uniforms;
  u.uEye.value.copy(camera.position);
  const talk = talkOf('nuez');
  const light = started ? shine * (5.2 + 3.2 * charge + 0.7 * talk) : 2.6 + 0.8 * Math.sin(T * 1.9);
  u.uTime.value = T;
  u.uHero.value.set(hero.x, hero.y + 0.5, hero.z, THREE.MathUtils.damp(u.uHero.value.w, light, started ? 3 : 20, dt));
  u.uDawn.value = dawn * dawn * (3 - 2 * dawn);
  u.uBridge.value = bridge * 1.05;
  u.uCrown.value = crownNow * 1.05;
  hemi.intensity = 1.9 + 1.2 * dawn;
  sun.intensity = 1.1 + 1.5 * dawn;
  hero.signs.talk = talk;
  hero.update(dt, charge, started ? 1 : 0.42 + 0.16 * Math.sin(T * 1.9));
  for (const f of friends) f.being.update(dt, charge, 0.1);
  big.signs.talk = talkOf('big');
  const scared = met && !big.awake ? 1 - calm : 0;
  if (!big.awake) big.x = BIG.x + Math.sin(T * 31) * 0.035 * scared;
  if (big.signs.talk > 0.4) big.kick(0.08);
  big.update(dt, big.awake ? charge : 0, 0.14 + 0.34 * Math.min(1, calm) + (waves.some(w => Math.abs(Math.hypot(w.x - big.x, w.z - big.z) - w.r) < 2) ? 0.4 : 0));
  lamp.position.set(hero.x, hero.y + 0.8 + charge * 0.3, hero.z);
  lamp.scale.setScalar((started ? 3.6 : 3.1 + 0.9 * Math.sin(T * 1.9)) * (1 + 1.1 * charge + 0.18 * talk));
  (lamp.material as THREE.SpriteMaterial).opacity = (started ? 0.2 + 0.4 * charge + 0.08 * talk : 0.62 + 0.26 * Math.sin(T * 1.9)) * (1 - 0.6 * dawn);
  ember.position.set(hero.x, hero.y + 1.72 * (1 + 0.2 * charge), hero.z);
  (ember.material as THREE.SpriteMaterial).opacity = started ? 0.55 * (1 - 0.5 * dawn) : 0.75 + 0.25 * Math.sin(T * 1.9);
  flora.update(dt);
  land.update(dt);
  sparks.update(dt);
  guide(dt);
  aim(dt);
  sky.position.copy(camera.position);
  if (!capture) sound?.advance(now());
}

aim(0, true);
document.body.classList.add('ready');
if (capture) {
  const project = (x: number, z: number, lift = 0) => { spot.set(x, land.top(x, z) + lift, z).project(camera); return [(spot.x + 1) / 2 * innerWidth, (1 - spot.y) / 2 * innerHeight] as const; };
  Object.assign(window, { N: {
    step: async (dt: number, draw = true) => { tick(dt); for (let i = 0; i < 6; i++) await Promise.resolve(); if (draw) renderer.render(scene, camera); },
    press, drag, lift, project, land, friends, hero, big, line, nextPlace,
    at: () => ({ T, x: hero.x, z: hero.z, y: hero.y, charge, breaths, line: line.length, bridge: land.bridged, met, calm, crown, atTree, dawn, free, speaking: speaking?.id ?? null, path: path.length, goal, painted: land.painted() }),
    calls: () => sound?.calls ?? [],
    film: async (seconds: number) => {
      const mix = await replay(sound!.calls, clips, seconds), out = new Int16Array(mix.length * 2);
      for (let c = 0; c < 2; c++) { const d = mix.getChannelData(c); for (let i = 0; i < d.length; i++) out[i * 2 + c] = Math.max(-1, Math.min(1, d[i]!)) * 32767; }
      let text = '';
      const bytes = new Uint8Array(out.buffer);
      for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return btoa(text);
    },
  } });
  renderer.render(scene, camera);
} else {
  let then = performance.now();
  renderer.setAnimationLoop(() => {
    const t = performance.now(), dt = Math.min(0.05, (t - then) / 1000);
    then = t;
    tick(dt);
    renderer.render(scene, camera);
  });
}
