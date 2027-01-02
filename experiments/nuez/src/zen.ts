import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { AIR, MAT } from '../../../src/content/materials';
import { meshChunk } from '../../../src/world/mesher';
import { pal, type PalToken } from '../../../src/content/palette';
import { Rng } from '../../../src/core/rng';
import type { Being } from './being';
import { CREATURES, GOLD, NAME, TINT, makeCreature, makeHero, tintOf } from './cast';
import { plantKit, plantMaterial } from './flora';
import type { Kit, LineId, Mode } from './kit';
import { LifeMap, Waves, alive, makeUniforms } from './life';
import { SEED, SUN, short } from './skills';
import { makeGlow } from './sky';
import type { Player } from './sound';
import { BASE, Track } from './track';

const LANE = 30, DEPTH = 46, TALL = 96, STRIP = 16;
interface Look { top: string; rock: string; leaf: [string, string]; wood: string; petals: PalToken[]; grass: PalToken }
const LOOKS: Look[] = [
  { top: 'grass', rock: 'stone', leaf: ['leaves', 'youngleaf'], wood: 'log', petals: ['bone.paper', 'light.gold', 'path.mind.glow'], grass: 'bone.paper' },
  { top: 'loam', rock: 'rubble', leaf: ['dryleaf', 'dryleaf'], wood: 'bough', petals: ['light.ember', 'light.gold', 'item.fury.heart.glint'], grass: 'light.ember' },
  { top: 'cloud', rock: 'palestone', leaf: ['skyleaf', 'breathleaf'], wood: 'palebough', petals: ['bone.paper', 'path.emotion.glow', 'cold.body'], grass: 'cold.body' },
  { top: 'cavemoss', rock: 'deepstone', leaf: ['breathleaf', 'leaves'], wood: 'shadebough', petals: ['path.mind.glow', 'helix.positive.first', 'light.core'], grass: 'helix.positive.first' },
];
const PHASE = [
  { top: '#54719c', mid: '#e0a98a', low: '#f9d9b0', warm: [1.55, 1.32, 1.08], cold: [0.74, 0.66, 0.84], star: 0, sun: 0.1 },
  { top: '#3f86b8', mid: '#9fd0dc', low: '#f0ecd0', warm: [1.5, 1.42, 1.25], cold: [0.80, 0.90, 1.02], star: 0, sun: 0.34 },
  { top: '#3a2f62', mid: '#c25f62', low: '#f7a964', warm: [1.6, 1.12, 0.86], cold: [0.70, 0.50, 0.70], star: 0.25, sun: 0.07 },
  { top: '#050818', mid: '#16224c', low: '#36587c', warm: [0.95, 1.05, 1.3], cold: [0.22, 0.30, 0.60], star: 1, sun: 0.3 },
].map(p => ({ ...p, top: new THREE.Color(p.top), mid: new THREE.Color(p.mid), low: new THREE.Color(p.low), warm: new THREE.Color(...p.warm as [number, number, number]), cold: new THREE.Color(...p.cold as [number, number, number]) }));

interface Light { x: number; y: number; n: number; hill: number; taken: number }
interface Rider { being: Being; id: Player; state: 'free' | 'asleep' | 'riding' | 'home'; x: number; since: number; tint: THREE.Color }
const hash = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

export function makeZen(kit: Kit, atlas: THREE.Texture): Mode {
  const { save, hud, breath, sparks } = kit;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 0.5, 900);
  const track = new Track(), life = new LifeMap(256, DEPTH, true), uniforms = makeUniforms(life, [BASE - 14, BASE - 4]), waves = new Waves();
  const reach = (save.skills.includes('wide') ? 1.25 : 1) * (save.skills.includes('tide') ? 1.25 : 1);

  const sectionOf = (x: number) => { let k = 0; for (const t of trees) if (x > t.x) k = t.k; return k; };
  const trees: { x: number; k: number; awake: boolean; asked: boolean }[] = [];
  const lights: Light[] = [], pads: { x: number; mesh: THREE.Object3D; spring: number }[] = [];
  let seeded = 1;

  const noise = (x: number, z: number) => Math.sin(x * 0.17 + 1.1) * Math.cos(z * 0.23) + 0.6 * Math.sin(x * 0.39 + z * 0.31);
  const ground = (x: number, z: number) => {
    const dz = z + 0.5 - LANE, y = track.y(x + 0.5);
    const back = Math.max(0, -dz - 3.5), front = Math.max(0, dz - 2);
    const hill = track.hill(x).rest ? 0.35 : 1;
    return y - 0.9 + (back > 0 ? Math.min(1, back / 12) * (3 + 3.2 * noise(x, z)) * hill : 0) - front * 0.42 - (dz > 1 ? 0.9 : 0) + (Math.abs(dz) > 2 ? 0.55 * noise(x * 2.1, z * 1.7) : 0);
  };
  const edges = (x: number): [number, number] => [3.5 + 2.2 * Math.sin(x * 0.21) + 1.3 * Math.sin(x * 0.57), LANE + 8.5 + 1.6 * Math.sin(x * 0.27 + 2) + Math.sin(x * 0.71)];
  const treeAt = (i: number, row: number) => {
    const x = i * 6 + Math.floor(hash(i, row) * 5), z = [7, 14, 20][row]! + Math.floor(hash(i, row + 9) * 4), r = track.hill(x);
    if (hash(i, row + 3) < 0.38 || track.gap(x, -4) || r.rest && Math.abs(x - r.xm) < 24) return null;
    return { x, z, tall: 4 + Math.floor(hash(i, row + 5) * 4) + (row ? 0 : 2), wide: 2.3 + hash(i, row + 7) * 1.5, tone: hash(i, row + 11) < 0.6 ? 0 : 1 };
  };

  const shared = {
    ground: alive(uniforms, new THREE.MeshBasicMaterial({ map: atlas, vertexColors: true })),
    root: alive(uniforms, new THREE.MeshBasicMaterial(), '', 0.12),
    vein: alive(uniforms, new THREE.MeshBasicMaterial({ color: pal('light.gold') }), '', 1.1),
    tuft: plantMaterial(uniforms, 0.4), flower: plantMaterial(uniforms, 0),
    petal: alive(uniforms, new THREE.MeshBasicMaterial(), 'transformed *= lifeAt(vec2(instanceMatrix[3].x, 22.0)) * (1.0 + 0.1 * sin(uTime * 2.0 + instanceMatrix[3].z * 3.0));', 0.2),
    cap: alive(uniforms, new THREE.MeshBasicMaterial({ vertexColors: true }), '', 0.25),
  };
  const kitted = plantKit(), cube = new THREE.BoxGeometry(1, 1, 1);

  interface Strip { i: number; group: THREE.Group; jobs: (() => void)[] }
  const strips: Strip[] = [];
  let made = -4;
  const o = new THREE.Object3D(), c = new THREE.Color();

  function strip(i: number): Strip {
    const x0 = i * STRIP, W = STRIP + 2, D = DEPTH + 2, cells = new Uint8Array(W * D * TALL), group = new THREE.Group(), look = LOOKS[sectionOf(x0 + 8) % 4]!, rng = new Rng(i + 9001);
    const put = (x: number, y: number, z: number, m: number) => { const a = x - x0 + 1, b = z + 1; if (a >= 0 && a < W && b >= 0 && b < D && y >= 0 && y < TALL) cells[a + W * (b + D * y)] = m; };
    const tops = new Int16Array(W * D).fill(-1), top = MAT[look.top]!, rock = MAT[look.rock]!;
    life.clear(x0, x0 + STRIP);
    for (let a = 0; a < W; a++) {
      const x = x0 + a - 1, [za, zb] = edges(x);
      for (let z = 0; z < DEPTH; z++) {
        if (z < za || z > zb || track.gap(x + 0.7 * Math.sin(z * 0.9), 0.5 + 1.4 * Math.sin(z * 0.37) ** 2)) continue;
        const h = Math.round(ground(x, z)), rim = Math.min(z - za, zb - z), g = track.hill(x).gap, cliff = g ? Math.min(Math.abs(x - g[0]), Math.abs(x - g[1])) : 99;
        const thick = Math.round(Math.min(13, 2 + rim * 1.1 + cliff * 0.9) + 1.5 * Math.sin(x * 0.8) * Math.cos(z * 0.9));
        for (let y = h - thick; y < h; y++) put(x, y, z, y === h - 1 ? top : y > h - 4 ? MAT.dirt! : (x * 7 + z * 3 + y * 5) % 11 < 2 ? MAT.rootbark! : rock);
        tops[a + W * (z + 1)] = h;
      }
    }
    for (let k = Math.floor((x0 - 8) / 6); k * 6 < x0 + STRIP + 8; k++) for (let row = 0; row < 3; row++) {
      const t = treeAt(k, row);
      if (!t || t.z < edges(t.x)[0] + 2) continue;
      const h = Math.round(ground(t.x, t.z)), leaf = MAT[look.leaf[t.tone]!]!, wood = MAT[look.wood]!;
      for (let y = 0; y < t.tall; y++) put(t.x, h + y, t.z, wood);
      for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) for (let y = -2; y <= 4; y++) if (Math.hypot(a, b, y * 1.15) + 0.7 * hash(t.x + a * 3 + y, t.z + b * 7) < t.wide) put(t.x + a, h + t.tall + y, t.z + b, leaf);
    }
    const blossoms: THREE.Matrix4[] = [];
    for (const t of trees) {
      if (Math.abs(t.x - x0 - 8) > 40) continue;
      const tz = LANE - 11, h = Math.round(ground(t.x, tz)), wood = MAT[look.wood]!;
      for (let y = -2; y < 33; y++) for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) {
        const an = Math.atan2(b, a), r = (y < 6 ? 6 - y * 0.35 : 3.9 - y * 0.035) + (y < 6 ? 2.6 * Math.max(0, Math.cos(an * 5 + 1)) * (6 - y) / 6 : 0) + 0.45 * Math.cos(an * 3 + y * 0.2);
        if (Math.hypot(a, b) < r) put(t.x + a, h + y, tz + b, y < 7 || Math.cos(an * 3 + y * 0.2) > 0.7 ? MAT.rootbark! : wood);
      }
      const blobs = [[0, 36, 0, 11], [12, 31, 2, 8], [-12, 32, 3, 8.4], [3, 33, 9, 7.5], [-5, 34, -8, 8], [18, 28, -2, 5.5], [-19, 29, 0, 5.6]] as const;
      for (const [bx, by, bz, r] of blobs) for (let a = -Math.ceil(r); a <= r; a++) for (let b = -Math.ceil(r); b <= r; b++) for (let y = -Math.ceil(r); y <= r; y++) {
        const x = t.x + bx + a;
        if (x < x0 - 1 || x > x0 + STRIP) continue;
        const d = Math.hypot(a, b, y * 1.35) + 1.1 * hash(x + y * 5, b * 3 + by);
        if (d < r) put(x, h + by + y, tz + bz + b, MAT[look.leaf[hash(x * 3, y + b * 11) < 0.8 ? 0 : 1]!]!);
        else if (d < r + 0.5 && x >= x0 && x < x0 + STRIP && hash(x * 7 + y, b) < 0.3) { o.position.set(x + 0.5, h + by + y + 0.3, tz + bz + b + 0.5); o.rotation.set(0, 0, 0); o.scale.setScalar(0.5 + 0.5 * hash(x, b)); o.updateMatrix(); blossoms.push(o.matrix.clone()); }
      }
    }
    const jobs: (() => void)[] = [], P = STRIP + 2;
    for (let cz = 0; cz * STRIP < DEPTH; cz++) for (let cy = 0; cy * STRIP < TALL; cy++) jobs.push(() => {
      const pad = new Uint8Array(P ** 3);
      let any = 0;
      for (let z = -1; z <= STRIP; z++) { const b = cz * STRIP + z + 1; if (b < 0 || b >= D) continue; for (let y = -1; y <= STRIP; y++) { const h = cy * STRIP + y; if (h < 0 || h >= TALL) continue; for (let x = 0; x < W; x++) any |= pad[x + P * (y + 1 + P * (z + 1))] = cells[x + W * (b + D * h)]!; } }
      if (!any) return;
      const m = meshChunk(pad, STRIP);
      if (!m.indices.length) return;
      for (let k = 0; k < m.positions.length; k += 3) { m.positions[k]! += x0; m.positions[k + 1]! += cy * STRIP; m.positions[k + 2]! += cz * STRIP; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(m.uvs, 2));
      g.setAttribute('color', new THREE.BufferAttribute(m.colors, 3));
      g.setIndex(new THREE.BufferAttribute(m.indices, 1));
      g.computeBoundingSphere();
      group.add(new THREE.Mesh(g, shared.ground));
    });
    jobs.push(() => {
      const field = (geometry: THREE.BufferGeometry, material: THREE.Material, list: THREE.Matrix4[], colors: PalToken[]) => {
        if (!list.length) return;
        const mesh = new THREE.InstancedMesh(geometry, material, list.length);
        list.forEach((m, k) => { mesh.setMatrixAt(k, m); mesh.setColorAt(k, c.set(pal(colors[k % colors.length]!))); });
        mesh.frustumCulled = false;
        group.add(mesh);
      };
      const tufts: THREE.Matrix4[] = [], flowers: THREE.Matrix4[] = [], talls: THREE.Matrix4[] = [];
      for (let a = 1; a <= STRIP; a++) for (let z = 3; z < DEPTH; z++) {
        const h = tops[a + W * (z + 1)]!, x = x0 + a - 1;
        if (h < 0 || Math.abs(z + 0.5 - LANE) < 1.6 || cells[a + W * (z + 1 + D * h)] !== AIR) continue;
        const roll = rng.next(), patch = Math.max(0, Math.sin(x * 0.4 + z * 0.2) * Math.cos(z * 0.5 - x * 0.13)), list = roll < 0.2 ? tufts : roll < 0.25 + 0.3 * patch ? flowers : roll > 0.985 - 0.1 * patch ? talls : null;
        if (!list) continue;
        o.position.set(x + rng.range(0.2, 0.8), h, z + rng.range(0.2, 0.8));
        o.rotation.set(0, rng.range(0, 6), 0);
        o.scale.setScalar(rng.range(1.1, 1.9));
        o.updateMatrix();
        list.push(o.matrix.clone());
      }
      field(kitted.tuft, shared.tuft, tufts, [look.grass]);
      field(kitted.flower, shared.flower, flowers, look.petals);
      field(kitted.tall, shared.flower, talls, look.petals);
      field(cube, shared.petal, blossoms, look.petals);
      const bark: THREE.Matrix4[] = [], veins: THREE.Matrix4[] = [];
      for (let x = x0; x < x0 + STRIP; x += 0.5) {
        const y = track.y(x + 0.25), tilt = Math.atan(track.slope(x + 0.25)), fat = 0.9 + 0.16 * Math.sin(x * 0.9) + 0.1 * Math.sin(x * 2.3);
        if (track.gap(x, 0.5)) continue;
        const log = (dy: number, z: number, w: number, t: number, list = bark) => { o.position.set(x + 0.25, y + dy, LANE + z); o.rotation.set(0, 0, tilt); o.scale.set(0.62, t, w); o.updateMatrix(); list.push(o.matrix.clone()); };
        log(-0.42, 0.06 * Math.sin(x * 0.7), 2 * fat, 0.84);
        log(-0.75, 0, 2.6 * fat, 0.6);
        log(-0.3 + 0.25 * Math.sin(x * 0.55), 1.25 + 0.3 * Math.sin(x * 0.4), 0.5, 0.5);
        log(-0.35 + 0.25 * Math.cos(x * 0.48), -1.3 - 0.35 * Math.sin(x * 0.33), 0.55, 0.55);
        log(0.005, 0.25 * Math.sin(x * 0.5), 0.14, 0.05, veins);
      }
      field(cube, shared.root, bark, ['mat.rootbark.hi', 'mat.bough.dark', 'mat.bough.dark', 'mat.rootbark.hi', 'mat.bough.base']);
      field(cube, shared.vein, veins, ['light.hot']);
    });
    scene.add(group);
    return { i, group, jobs };
  }
  const drop = (s: Strip) => { scene.remove(s.group); s.group.traverse(m => { if (m instanceof THREE.InstancedMesh) m.dispose(); else if (m instanceof THREE.Mesh) m.geometry.dispose(); }); };

  const box = (x: number, y: number, z: number, w: number, h: number, d: number, t: PalToken) => {
    const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), q = new THREE.Color(pal(t)), n = g.getAttribute('position').count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const k = i >= 8 && i < 12 ? 1 : 0.72; a.set([q.r * k, q.g * k, q.b * k], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  };
  const capShape = mergeGeometries([box(0, 0.35, 0, 0.7, 0.9, 0.7, 'bone.dim'), box(0, 0.85, 0, 2.5, 0.35, 2.3, 'copper.base'), box(0, 1.1, 0, 1.7, 0.3, 1.6, 'copper.hi'), box(0.5, 1.28, 0.3, 0.4, 0.1, 0.4, 'bone.paper')]);

  function plan(x: number) {
    track.ensure(x + 60);
    for (; seeded < track.hills[track.hills.length - 1]!.x1; ) {
      const h = track.hill(seeded + 0.01), id = Math.round(h.x0);
      if (h.rest) trees.push({ x: Math.round(h.xm), k: trees.length + 1, awake: false, asked: false });
      let n = 0;
      for (let k = h.x0 + 5; k < h.x1 - 5; k += 2.5) lights.push({ x: k, y: track.arc(h, k), n: n++, hill: id, taken: 0 });
      if (h.bounce) { const mesh = new THREE.Mesh(capShape, shared.cap); mesh.position.set(h.x0 + 1, track.y(h.x0 + 1) - 0.2, LANE); scene.add(mesh); pads.push({ x: h.x0 + 1, mesh, spring: 0 }); }
      seeded = h.x1;
    }
  }

  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uStar: { value: 0 }, uSunY: { value: 0.1 }, uTime: uniforms.uTime, uX: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 uTop, uMid, uLow; uniform float uStar, uSunY, uTime, uX;
      float h(vec3 c){ return fract(sin(dot(c, vec3(12.98, 78.23, 37.7))) * 43758.5); }
      float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(fract(sin(i*91.7)*4375.5), fract(sin((i+1.)*91.7)*4375.5), f); }
      float ridge(float x){ return n1(x) * .6 + n1(x * 2.7 + 5.) * .28 + n1(x * 7.1) * .12; }
      void main(){
        vec3 n = normalize(d);
        float y = n.y;
        vec3 sky = mix(uLow, uMid, smoothstep(-.05, .16, y));
        sky = mix(sky, uTop, smoothstep(.12, .55, y));
        vec3 c = floor(n * 250.); float s = h(c);
        sky += vec3(.9,.92,1.) * step(.9975, s) * uStar * (.4 + .6 * sin(uTime * (.5 + s * 2.) + s * 900.) * .5 + .3);
        vec3 sunAt = normalize(vec3(.22, uSunY, -1.));
        float east = dot(n, sunAt);
        sky += mix(uLow, vec3(1.,.9,.7), .5) * (pow(max(0., east), 40.) * .45 + smoothstep(.9975, .9981, east) * mix(1.1, .75, uStar));
        float a = n.x / max(.2, -n.z);
        for (int i = 0; i < 4; i++) {
          float f = float(i), px = a * (3.2 - f * .55) + uX * (.0022 + .0022 * f) + f * 17.;
          float top = -.26 - f * .055 + ridge(px) * (.42 - f * .05);
          float step1 = floor(top * 90.) / 90.;
          float k = smoothstep(.0, .004, step1 - y);
          vec3 tone = mix(mix(uLow, uMid, .35 + .1 * f), uTop * .55, .16 + .2 * f);
          sky = mix(sky, mix(tone, uLow, smoothstep(.0, .34, step1 - y) * .6), k);
        }
        gl_FragColor = vec4(sky, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  const hemi = new THREE.HemisphereLight(0xfff2dc, 0x6a6f9a, 2.4), sun = new THREE.DirectionalLight(0xffe3b0, 1.6);
  sun.position.set(6, 12, 14);
  const motes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.24), new THREE.MeshBasicMaterial({ color: pal('light.core'), toneMapped: false }), 160);
  motes.frustumCulled = false;
  const hero = makeHero(1.7), lamp = makeGlow(pal('light.gold'), 4, 0);
  hero.awake = true;
  scene.add(sky, hemi, sun, motes, hero.group, lamp, sparks.mesh);

  const riders: Rider[] = CREATURES.map((id, i) => {
    const being = makeCreature(id, id === 'mossling' || id === 'huddler' ? 1 : 1.3, i + 60);
    scene.add(being.group);
    being.group.visible = false;
    return { being, id, state: 'free', x: 0, since: 0, tint: tintOf(id) };
  });
  const line: Rider[] = [];

  let x = 4, y = track.y(4), vy = 0, v = 0, grounded = true, began = false, glow = 1, veiled = 1, petals = 0, combo = { hill: 0, n: 0 }, gathered = 0, sleepAt = 150, freed = 0, caught = 0, wind = 0, wideTree = 0;
  let star: { r: Rider; until: number; from: number } | null = null, starry = 0;
  const past: { x: number; y: number }[] = [], queue: { at: number; r: Rider; n: number; power: number }[] = [], keys = new Set<string>();
  let down = false;
  const gold = tintOf('nuez'), sfx = () => kit.sound, perMote = 0.16 * (3 + 2.2 * save.sites ** 1.2) * (save.skills.includes('ocean') ? 2 : 1);
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), eyeTo = new THREE.Vector3(), lookTo = new THREE.Vector3(), spot = new THREE.Vector3();

  breath.out = power => {
    sfx()?.exhale(kit.now(), power, line.length);
    waves.add(x + 6 * power, LANE - 3, (7 + 16 * power) * reach, gold, 1.9);
    sparks.burst(x, y + 0.9, LANE, Math.round(12 + 34 * power), 3 + 4 * power, GOLD, 0.12);
    hero.kick(0.5 + 0.5 * power);
    glow = Math.min(1, glow + 0.3 + 0.8 * power);
    v += 2.2 * power;
    line.forEach((r, n) => queue.push({ at: kit.T + 0.26 * (n + 1), r, n, power }));
    if (power > 0.85) {
      hud.setPetals(++petals);
      if (petals >= 6) {
        petals = 0;
        void kit.wait(0.7).then(() => {
          hud.word('calm', 3.4);
          hud.shine(0.35);
          hud.setPetals(0);
          sfx()?.bloom(kit.now());
          kit.buzz([40, 80, 40, 80, 160]);
          waves.add(x + 8, LANE, 44, gold, 1.8);
          for (const r of line) r.being.joy = 4;
          hero.joy = 3;
          earn(18);
        });
      }
    }
    const t = trees.find(t => !t.awake && Math.abs(t.x - x) < 34);
    if (t) bloom(t);
  };
  const earn = (n: number) => { gathered += n * perMote; save.light += n * perMote; };

  function bloom(t: typeof trees[number]) {
    t.awake = true;
    save.trees++;
    wideTree = 1;
    waves.add(t.x, LANE - 11, 46, gold, 1.5, 2);
    void kit.wait(0.6).then(() => { sfx()?.bloom(kit.now()); sfx()?.sunrise(kit.now() + 0.2); hud.shine(0.3); kit.buzz([60, 60, 60, 60, 260]); });
    earn(30);
    kit.keep();
    for (const r of [...line]) if (line.length > 1) { line.splice(line.indexOf(r), 1); r.state = 'home'; r.since = kit.T; r.x = t.x - 9 + 4.5 * riders.indexOf(r) % 20; r.being.joy = 9; }
    tell();
    sfx()?.mood(kit.now(), t.k);
    void kit.wait(3).then(() => kit.say(`zen_tree${[1, 4, 2, 3][(save.trees - 1) % 4]}` as LineId));
  }
  const tell = () => hud.friends(line.map(r => TINT[r.id]));

  function wakeRider(r: Rider) {
    r.state = 'riding';
    r.since = kit.T;
    r.being.awake = true;
    r.being.joy = 3.5;
    r.being.kick(1);
    line.push(r);
    tell();
    sfx()?.join(kit.now(), r.id);
    sfx()?.bloom(kit.now() + 0.1);
    kit.buzz([20, 60, 50]);
    earn(10);
    sparks.burst(r.being.x, r.being.y + 0.8, r.being.z, 30, 4, [r.tint.getHex(), ...GOLD], 0.14);
    waves.add(r.being.x, r.being.z, 8, r.tint, 0.9);
    star = { r, from: kit.T, until: kit.T + 2.2 };
    hud.reward(SEED, NAME[r.id][hud.lang], '', TINT[r.id], 2);
  }

  async function guide() {
    hud.hint = true;
    await kit.until(() => began);
    sfx()?.begin(kit.now() + 0.2);
    await kit.wait(0.8);
    await kit.say('zen');
    await kit.until(() => breath.count > 2 || x > 200);
    hud.hint = false;
  }
  breath.count = 0;
  void guide();

  plan(140);
  while (made * STRIP < 110) { const s = strip(made++); s.jobs.forEach(j => j()); s.jobs.length = 0; strips.push(s); }
  life.paint(4, LANE, 13);

  function tick(dt: number) {
    const T = kit.T, charge = breath.charge, h = track.hill(x), slow = star && T - star.from < 1.1 ? 0.6 : 1;
    dt *= slow;
    plan(x + 130);
    if (made * STRIP < x + 118) strips.push(strip(made++));
    const job = strips.find(s => s.jobs.length);
    if (job) job.jobs.shift()!();
    while (strips.length && (strips[0]!.i + 1) * STRIP < x - 62) drop(strips.shift()!);
    while (lights.length && lights[0]!.x < x - 30) lights.shift();
    while (pads.length && pads[0]!.x < x - 40) scene.remove(pads.shift()!.mesh);

    const holding = began && (down || keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW'));
    breath.update(dt, holding, h.up);
    const top = track.y(x), slope = track.slope(x), pit = track.gap(x, 0.5);
    const pace = began ? (7.5 + 3.6 * glow) * (h.rest ? 0.72 : 1) : 0;
    v = THREE.MathUtils.damp(v, pace - (grounded ? slope * 4 : 0), 0.9, dt);
    x += v * dt;
    if (charge > 0) { grounded = false; vy = THREE.MathUtils.damp(vy, slope * v + (y > top + 9.5 ? 0 : charge === 1 ? 0 : 3.3 * (1 - 0.45 * charge)), 3.4, dt); }
    else if (!grounded) vy = THREE.MathUtils.damp(vy, slope * v - (8.2 / h.down) * 1.25 - (breath.count ? 0 : 1), 1.7, dt);
    else if (pit) { grounded = false; vy = 0; }
    if (!grounded) {
      y += vy * dt;
      const floor = track.y(x);
      if (!track.gap(x, 0.5) && y <= floor && y > floor - 2.5 && charge === 0) {
        y = floor; grounded = true;
        if (vy - slope * v < -2) { sfx()?.land(kit.now()); hero.kick(-0.5); kit.buzz(10); sparks.burst(x, y + 0.1, LANE, 7, 2, GOLD, 0.08); }
        vy = 0;
      } else if (y < floor - 5) {
        vy = 15; caught++;
        sfx()?.boing(kit.now());
        kit.buzz(30);
        sparks.burst(x, y, LANE, 40, 4, [pal('cold.white'), pal('light.core')], 0.24);
        waves.add(x, LANE, 9, tintOf('bubbler'), 1.2);
      }
    } else y = track.y(x);
    for (const p of pads) {
      p.spring = THREE.MathUtils.damp(p.spring, 0, 5, dt);
      p.mesh.scale.set(1 + 0.3 * p.spring, 1 - 0.55 * p.spring, 1 + 0.3 * p.spring);
      if (grounded && Math.abs(p.x - x) < 0.5 && p.spring < 0.1) { p.spring = 1; grounded = false; vy = slope * v + 9; y += 0.3; sfx()?.boing(kit.now()); kit.buzz(25); hero.joy = 0.8; }
    }

    glow = began ? Math.max(0.15, glow - dt / (13 + 3 * line.length)) : 1;
    if (Math.abs(glow - veiled) > 0.06) { veiled = glow; sfx()?.veil(kit.now(), glow); }
    if (began && Math.abs(v / 14 - wind) > 0.07) { wind = v / 14; sfx()?.wind(kit.now(), wind); }
    life.paint(x, LANE, 1.5);

    const pull = 2.5 + (line.some(r => r.id === 'chirper') ? 1.3 : 0) + charge;
    for (const l of lights) {
      if (l.taken || l.x > x + 5) continue;
      if (Math.hypot(l.x - x, l.y - y - 0.8) > pull) continue;
      l.taken = T;
      combo = combo.hill === l.hill ? { hill: l.hill, n: combo.n + 1 } : { hill: l.hill, n: 0 };
      sfx()?.glint(kit.now(), combo.n % 14);
      earn(1);
      if (combo.n % 4 === 3) kit.buzz(6);
    }
    if (x > sleepAt - 90 && line.length < 6 && !track.hill(sleepAt).rest) {
      const r = riders.find(r => r.state === 'free') ?? riders.find(r => r.state === 'home' && r.x < x - 60);
      if (r && !track.gap(sleepAt, -3)) {
        r.state = 'asleep'; r.x = sleepAt; r.being.awake = false; r.being.group.visible = true;
        r.being.place(sleepAt, Math.round(ground(Math.floor(sleepAt), LANE - 5)), LANE - 4.5, 0.2);
        sleepAt += 95 + 30 * line.length;
      } else sleepAt += 9;
    } else if (track.hill(sleepAt).rest) sleepAt += 9;
    for (const r of riders) {
      const b = r.being;
      if (r.state === 'asleep') {
        if (waves.list.some(w => Math.hypot(w.x - b.x, w.z - b.z) < w.r + 0.5)) wakeRider(r);
        else if (b.x < x - 45) { r.state = 'free'; b.group.visible = false; sleepAt = Math.max(sleepAt, x + 70); }
      }
      if (r.state === 'home') {
        const k = Math.min(1, (T - r.since) / 1.6), ty = ground(Math.floor(r.x), LANE - 5) + Math.abs(Math.sin(T * 3 + r.x)) * 0.5 * +(b.joy > 0);
        b.x += (r.x - b.x) * k * 0.1; b.z += (LANE - 4.6 - b.z) * k * 0.1; b.y += (ty - b.y) * 0.1;
        b.face(b.x, b.z + 1);
      }
    }
    past.unshift({ x, y });
    if (past.length > 500) past.pop();
    line.forEach((r, n) => {
      const b = r.being, goal = x - 1.9 - 1.75 * n, at = past.find(p => p.x <= goal) ?? { x: goal, y: track.y(goal) }, k = Math.min(1, (T - r.since) / 1.5), e = k * k;
      b.x = THREE.MathUtils.lerp(b.x, goal, k < 1 ? e : 1);
      b.y = THREE.MathUtils.lerp(b.y, Math.max(at.y, track.gap(goal, 0.5) ? at.y : track.y(goal)) + 0.14 * Math.sin(T * 3 + n * 1.3) + 0.14, k < 1 ? e * 0.3 : 1) + (k < 1 ? Math.sin(k * 3.14) * 0.3 : 0);
      b.z = THREE.MathUtils.lerp(b.z, LANE + 0.35 * Math.sin(n * 2.1), k < 1 ? e : 1);
      b.turn = 0.95;
      b.signs.walk = 0.3;
    });
    for (let i = queue.length - 1; i >= 0; i--) {
      const q = queue[i]!;
      if (T < q.at) continue;
      queue.splice(i, 1);
      waves.add(q.r.being.x, q.r.being.z, (4 + 8 * q.power) * reach, q.r.tint, 1.4);
      q.r.being.kick(0.7);
      sfx()?.echo(kit.now(), q.n, q.power);
      sparks.burst(q.r.being.x, q.r.being.y + 0.7, q.r.being.z, 7, 2.4, [q.r.tint.getHex()], 0.1);
    }
    for (const t of trees) if (!t.awake && !t.asked && x > t.x - 24) { t.asked = true; hud.hint = true; void kit.until(() => t.awake || x > t.x + 30).then(() => { hud.hint = false; }); }
    if (!trees.some(t => Math.abs(t.x - x) < 34)) wideTree = 0;
    waves.update(dt, life, uniforms);
    life.update(dt);

    const phase = x / 430 + 0.15, i0 = Math.floor(phase) % 4, f = THREE.MathUtils.smoothstep(phase % 1, 0.35, 1), A = PHASE[i0]!, B = PHASE[(i0 + 1) % 4]!, su = (sky.material as THREE.ShaderMaterial).uniforms;
    su.uTop!.value.lerpColors(A.top, B.top, f); su.uMid!.value.lerpColors(A.mid, B.mid, f); su.uLow!.value.lerpColors(A.low, B.low, f);
    su.uStar!.value = A.star + (B.star - A.star) * f; su.uSunY!.value = A.sun + (B.sun - A.sun) * f; su.uX!.value = x;
    uniforms.uWarm.value.lerpColors(A.warm, B.warm, f); uniforms.uCold.value.lerpColors(A.cold, B.cold, f);
    uniforms.uAir.value.copy(su.uLow!.value).lerp(su.uMid!.value, 0.5).multiplyScalar(0.9);
    uniforms.uFog.value.set(camera.aspect < 1 ? 62 : 46, 0.011);
    hemi.color.copy(uniforms.uWarm.value).multiplyScalar(0.7);
    uniforms.uTime.value = T;
    uniforms.uHero.value.set(x, y + 0.6, LANE, (2.2 + 3.4 * glow) * (1 + 0.5 * charge));
    uniforms.uEye.value.copy(camera.position);

    hero.x = x; hero.y = y + (grounded ? 0 : 0.1); hero.z = LANE;
    hero.turn = 0.95;
    hero.signs.walk = THREE.MathUtils.damp(hero.signs.walk!, v / 11, 4, dt);
    hero.signs.talk = kit.talkOf('nuez');
    hero.update(dt, charge, 1);
    hero.group.rotation.z = THREE.MathUtils.damp(hero.group.rotation.z, 0, 6, dt);
    for (const r of riders) if (r.state !== 'free') r.being.update(dt, r.state === 'asleep' ? 0 : charge, 0.22);
    if (v > 3 && Math.random() < dt * (16 + 40 * charge)) sparks.add(x - 0.6, y + 0.3 + Math.random(), LANE + Math.random() - 0.5, [v * 0.3, 0.3, 0], GOLD[Math.floor(Math.random() * 3)]!, 0.1, 1.1);
    lamp.position.set(x, y + 0.75, LANE + 0.2);
    lamp.scale.setScalar(2.4 + 1.6 * glow + 3.4 * charge);
    (lamp.material as THREE.SpriteMaterial).opacity = 0.16 + 0.16 * glow + 0.35 * charge;
    let k = 0;
    for (const l of lights) {
      if (k >= 160 || l.x > x + 90) break;
      const age = l.taken ? T - l.taken : 0;
      if (age > 0.4) continue;
      const g = l.taken ? age / 0.4 : 0;
      o.position.set(THREE.MathUtils.lerp(l.x, x, g), THREE.MathUtils.lerp(l.y, y + 0.8, g) + 0.12 * Math.sin(T * 2 + l.n * 0.6), LANE);
      o.rotation.set(0, T * 1.5 + l.n, 0);
      o.scale.setScalar((l.taken ? 1.6 * (1 - g) : 1) * (0.9 + 0.25 * Math.sin(T * 2.4 - l.n * 0.5)));
      o.updateMatrix();
      motes.setMatrixAt(k++, o.matrix);
    }
    motes.count = k;
    motes.instanceMatrix.needsUpdate = true;

    if (star && T > star.until) star = null;
    starry = THREE.MathUtils.damp(starry, star ? 1 : 0, star ? 3.2 : 2, dt);
    wideNow = THREE.MathUtils.damp(wideNow, wideTree || trees.some(t => Math.abs(t.x - x) < 30) ? 1 : 0, 0.9, dt);
    const tall = camera.aspect < 1, far = (tall ? 47 : 29) * (1 - 0.13 * charge) * (1 + (tall ? 0.45 : 0.75) * wideNow), lead = tall ? 2.6 : 6.5, mid = y * 0.62 + track.y(x + 6) * 0.38;
    lookTo.set(x + lead, mid + (tall ? 2.2 : 1.6) + 9 * wideNow, LANE - 3);
    eyeTo.set(x + lead * 0.55, mid + far * 0.2 + 3 * wideNow, LANE + far);
    if (star) { const b = star.r.being; cut.set((b.x + x) / 2, (b.y + y) / 2 + 0.8, LANE - 1.5); }
    if (starry > 0.002) { const w = starry * 0.72, z = tall ? 24 : 14; lookTo.lerp(cut, w); eyeTo.lerp(spot.set(cut.x + 2.5, cut.y + 3.2, LANE + z), w); }
    const s = 1 - Math.exp(-dt * 4);
    if (!placed) { eye.copy(eyeTo); look.copy(lookTo); placed = true; }
    eye.x += v * dt; look.x += v * dt;
    eye.lerp(eyeTo, s); look.lerp(lookTo, s);
    camera.position.copy(eye);
    camera.lookAt(look);
    sky.position.copy(camera.position);
    spot.set(x, y + 0.85, LANE).project(camera);
    hud.at((spot.x + 1) / 2 * innerWidth, (1 - spot.y) / 2 * innerHeight, Math.min(1.1, Math.max(0.72, Math.min(innerWidth, innerHeight) / 680)));
    hud.dim = THREE.MathUtils.damp(hud.dim, 0.7 * (1 - glow), 2, dt);
    if (began) hud.tally(`<span style="color:#ffd77a">${SUN}${short(save.light)}</span>${save.trees ? `<span>${SEED}${save.trees}</span>` : ''}`);
    void freed; void gathered;
  }
  const cut = new THREE.Vector3();
  let wideNow = 0, placed = false;

  return {
    scene, camera, tick,
    press() { began = true; down = true; },
    drag() { return; },
    lift() { down = false; },
    key(code, on) { began = true; if (on) keys.add(code); else keys.delete(code); },
    close() { breath.out = () => undefined; kit.sound?.wind(kit.now(), 0); kit.keep(); for (const s of strips) drop(s); },
    ...({ probe: { track, lights, trees, riders, line, set: (to: number) => { x = to; }, at: () => ({ x, y, v, top: track.y(x), grounded, glow, line: line.length, petals, caught, took: lights.filter(l => l.taken).length, trees: save.trees, light: save.light, strips: strips.length }) } } as object),
  };
}
