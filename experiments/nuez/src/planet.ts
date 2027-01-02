import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { AIR, MAT } from '../../../src/content/materials';
import { meshChunk } from '../../../src/world/mesher';
import { pal, type PalToken } from '../../../src/content/palette';
import { Rng } from '../../../src/core/rng';
import type { Being } from './being';
import { CREATURES, GOLD, NAME, TINT, makeBig, makeCreature, makeHero, tintOf } from './cast';
import type { Kit, Mode } from './kit';
import { SEED, SUN, SkillTree, nextSkills, priceOf, short, type Skill } from './skills';
import { makeGlow } from './sky';
import type { Player } from './sound';

const R = 20, SEA = 19.3, HALF = 32, SIZE = HALF * 2, SITES = 24, LON = 256, LAT = 128, SCALE = 1.2, POP = 7, REACH = 0.5;
const V = THREE.Vector3;

interface Site { dir: THREE.Vector3; from: number; id: Player; being: Being | null; holder: THREE.Object3D; life: number; roots: [number, number] }

function spread() {
  const golden = Math.PI * (3 - Math.sqrt(5)), rng = new Rng(4), free = Array.from({ length: SITES }, (_, i) => {
    const y = 1 - 2 * i / (SITES - 1), r = Math.sqrt(Math.max(0, 1 - y * y)), a = golden * i;
    return new V(Math.cos(a) * r + (i ? rng.range(-0.08, 0.08) : 0), y, Math.sin(a) * r + (i ? rng.range(-0.08, 0.08) : 0)).normalize();
  });
  const out: { dir: THREE.Vector3; from: number }[] = [{ dir: free.shift()!, from: 0 }];
  while (free.length) {
    let best = 0, from = 0, near = 9;
    free.forEach((d, i) => out.forEach((o, k) => { const a = d.angleTo(o.dir) - 0.02 * k; if (a < near) { near = a; best = i; from = k; } }));
    out.push({ dir: free.splice(best, 1)[0]!, from });
  }
  return out;
}

export function makePlanet(kit: Kit, atlas: THREE.Texture): Mode {
  const { save, hud, breath, sparks } = kit;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 0.5, 900), world = new THREE.Group();
  scene.add(world);
  const seats = spread(), dirs = seats.map(s => s.dir);

  const bumps = (d: THREE.Vector3) => 1.5 * Math.sin(d.x * 5.1 + 1.7) * Math.cos(d.z * 4.3 - 0.6) + 1.1 * Math.sin(d.y * 7.3 + d.x * 3.1) + 0.6 * Math.sin(d.z * 12 + d.y * 9);
  const surface = (d: THREE.Vector3) => {
    let h = R - 0.1 + bumps(d);
    for (const s of dirs) { const c = d.dot(s); if (c > 0.93) { const k = Math.min(1, (c - 0.93) / 0.045); h += (R + 0.5 - h) * k * k * (3 - 2 * k); } }
    return h;
  };
  const cells = new Uint8Array(SIZE ** 3), wet = new Uint8Array(SIZE ** 3), p = new V(), q = new V();
  const at = (x: number, y: number, z: number, from = cells) => x < -HALF || y < -HALF || z < -HALF || x >= HALF || y >= HALF || z >= HALF ? AIR : from[x + HALF + SIZE * (y + HALF + SIZE * (z + HALF))]!;
  for (let z = -24; z < 24; z++) for (let y = -24; y < 24; y++) for (let x = -24; x < 24; x++) {
    p.set(x + 0.5, y + 0.5, z + 0.5);
    const r = p.length();
    if (r > 24) continue;
    const h = r < 15 ? 99 : surface(q.copy(p).normalize());
    let m = AIR;
    if (r <= h) {
      const top = h - r < 1.1, cold = Math.abs(q.y) > 0.9 && q.y < 0;
      m = !top ? (h - r < 2.5 ? MAT.dirt! : MAT.stone!) : h < SEA + 0.55 ? MAT.sand! : cold ? MAT.cloud! : h > R + 1.9 ? MAT.palestone! : (q.x * 3 + Math.sin(q.z * 5)) > 0.9 ? MAT.cavemoss! : MAT.moss!;
    } else if (r <= SEA) wet[x + HALF + SIZE * (y + HALF + SIZE * (z + HALF))] = MAT.ice!;
    cells[x + HALF + SIZE * (y + HALF + SIZE * (z + HALF))] = m;
  }

  const sites: Site[] = seats.map((s, i) => {
    const holder = new THREE.Object3D(), h = surface(s.dir);
    holder.position.copy(s.dir).multiplyScalar(h + 0.3);
    holder.quaternion.setFromUnitVectors(new V(0, 1, 0), s.dir);
    world.add(holder);
    return { ...s, id: i % 8 === 7 ? 'inertia' : CREATURES[(i * 3 + 4) % 7]!, being: null, holder, life: i < save.sites ? REACH : 0, roots: [0, 0] };
  });
  sites.forEach((s, i) => {
    if (!i) return;
    const b = s.being = s.id === 'inertia' ? makeBig(3.6) : makeCreature(s.id, 2.1, i + 20);
    b.place(0, 0, 0, i * 1.7);
    b.awake = i < save.sites;
    s.holder.add(b.group);
  });

  const field = new Uint8Array(LON * LAT * 4), nearest = new Uint8Array(LON * LAT), angle = new Float32Array(LON * LAT);
  const tex = new THREE.DataTexture(field, LON, LAT, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  const mapSites = () => {
    for (let b = 0; b < LAT; b++) for (let a = 0; a < LON; a++) {
      const lon = (a + 0.5) / LON * Math.PI * 2 - Math.PI, lat = (b + 0.5) / LAT * Math.PI - Math.PI / 2, i = a + LON * b;
      p.set(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
      let best = -2;
      for (let k = 0; k < save.sites; k++) { const c = p.dot(dirs[k]!); if (c > best) { best = c; nearest[i] = k; } }
      angle[i] = Math.acos(Math.min(1, best));
      field[i * 4 + 1] = Math.min(255, angle[i]! / SCALE * 255);
    }
  };
  let stale = true;
  const paint = () => {
    for (let i = 0; i < LON * LAT; i++) {
      const edge = sites[nearest[i]!]!.life - angle[i]! + 0.035 * Math.sin(i * 12.9898), v = Math.min(1, Math.max(0, edge * 14));
      field[i * 4] = Math.max(field[i * 4]!, v * 255);
    }
    tex.needsUpdate = true;
  };
  mapSites();
  paint();

  const uniforms = { uField: { value: tex }, uBreath: { value: new THREE.Vector4(0, 0, 0, 0) }, uSun: { value: new V(-0.5, 0.55, 0.7).normalize() }, uTime: { value: 0 }, uDay: { value: 0 } };
  const alive = <T extends THREE.Material>(material: T, sprout = -1, glow = 0) => {
    material.customProgramCacheKey = () => `planet-${sprout}-${glow}`;
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, uniforms);
      const head = `uniform sampler2D uField; uniform vec4 uBreath; uniform vec3 uSun; uniform float uTime, uDay; varying vec3 vSpot;
        vec2 fieldAt(vec3 v) { vec3 n = normalize(v); return texture2D(uField, vec2(atan(n.z, n.x) / 6.2831853 + 0.5, asin(clamp(n.y, -1.0, 1.0)) / 3.14159265 + 0.5)).rg; }\n`;
      shader.vertexShader = head + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        ${sprout >= 0 ? `float born = fieldAt(instanceMatrix[3].xyz).r; transformed *= mix(${sprout.toFixed(2)}, 1.0, born) * (1.0 + 0.6 * sin(born * 3.14159) + 0.10 * uBreath.z * born);` : ''}`)
        .replace('#include <project_vertex>', `#include <project_vertex>
          #ifdef USE_INSTANCING
            vSpot = (instanceMatrix * vec4(transformed, 1.0)).xyz;
          #else
            vSpot = transformed;
          #endif`);
      shader.fragmentShader = head + shader.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
        vec3 n = normalize(vSpot), flat3 = normalize(cross(dFdx(vSpot), dFdy(vSpot)));
        vec2 f = fieldAt(vSpot);
        float life = smoothstep(0.05, 0.9, f.r), ang = f.g * ${SCALE.toFixed(2)};
        vec3 pigment = gl_FragColor.rgb;
        float face = 0.62 + 0.38 * clamp(dot(flat3, n), 0.0, 1.0), sun = clamp(dot(flat3, uSun) * 0.6 + dot(n, uSun) * 0.5 + 0.35, 0.0, 1.3);
        float lum = dot(pigment, vec3(0.3, 0.55, 0.15));
        vec3 asleep = lum * vec3(0.30, 0.40, 0.80) * face * (0.45 + 0.6 * sun);
        vec3 awake = pigment * face * (mix(vec3(0.42, 0.46, 0.72), vec3(2.5, 2.2, 1.65), sun) + 0.25 * uDay);
        vec3 c = mix(asleep, awake, life);
        float d = (ang - uBreath.x) * 15.0;
        float ring = exp(-d * d) + 0.35 * exp(-max(0.0, -d) * 0.28) * step(d, 0.0);
        c += (pigment * 1.1 + 0.10) * vec3(1.5, 1.05, 0.5) * ring * uBreath.y;
        float pull = fract(ang * 5.0 + uTime * 0.9);
        c += pigment * vec3(1.3, 0.95, 0.5) * uBreath.z * life * (0.25 + 0.6 * smoothstep(0.75, 1.0, pull));
        gl_FragColor.rgb = c + pigment * ${glow.toFixed(2)} * life;`);
    };
    return material;
  };

  const P2 = 18, chunk = new Uint8Array(P2 ** 3);
  for (const [from, material] of [[cells, alive(new THREE.MeshBasicMaterial({ map: atlas }))], [wet, alive(new THREE.MeshBasicMaterial({ color: 0x2f7fa6 }), -1, 0.35)]] as const) for (let cz = -2; cz < 2; cz++) for (let cy = -2; cy < 2; cy++) for (let cx = -2; cx < 2; cx++) {
    for (let z = -1; z <= 16; z++) for (let y = -1; y <= 16; y++) for (let x = -1; x <= 16; x++) chunk[x + 1 + P2 * (y + 1 + P2 * (z + 1))] = at(cx * 16 + x, cy * 16 + y, cz * 16 + z, from);
    const m = meshChunk(chunk, 16);
    if (!m.indices.length) continue;
    for (let i = 0; i < m.positions.length; i += 3) { m.positions[i]! += cx * 16; m.positions[i + 1]! += cy * 16; m.positions[i + 2]! += cz * 16; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(m.uvs, 2));
    g.setIndex(new THREE.BufferAttribute(m.indices, 1));
    world.add(new THREE.Mesh(g, material));
  }

  const block = (x: number, y: number, z: number, w: number, h: number, d: number, t: PalToken) => {
    const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), c = new THREE.Color(pal(t)), n = g.getAttribute('position').count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  };
  const rng = new Rng(88), o = new THREE.Object3D(), up = new V(0, 1, 0), tint = new THREE.Color();
  const scatter = (geometry: THREE.BufferGeometry, n: number, sprout: number, size: [number, number], where: (d: THREE.Vector3, h: number) => boolean, colors?: PalToken[]) => {
    const mesh = new THREE.InstancedMesh(geometry, alive(new THREE.MeshBasicMaterial({ vertexColors: true }), sprout), n);
    let k = 0;
    for (let tries = 0; tries < n * 9 && k < n; tries++) {
      const y = rng.range(-1, 1), a = rng.range(0, Math.PI * 2), r = Math.sqrt(1 - y * y), d = new V(Math.cos(a) * r, y, Math.sin(a) * r), h = surface(d);
      if (h < SEA + 0.4 || !where(d, h)) continue;
      let top = h;
      for (let s = h + 1.6; s > h - 1.6; s -= 0.15) if (at(Math.floor(d.x * s), Math.floor(d.y * s), Math.floor(d.z * s)) !== AIR) { top = s; break; }
      o.position.copy(d).multiplyScalar(top);
      o.quaternion.setFromUnitVectors(up, d).multiply(new THREE.Quaternion().setFromAxisAngle(up, rng.range(0, 7)));
      o.scale.setScalar(rng.range(...size));
      o.updateMatrix();
      mesh.setMatrixAt(k, o.matrix);
      if (colors) mesh.setColorAt(k, tint.set(pal(rng.pick(colors))));
      k++;
    }
    mesh.count = k;
    mesh.frustumCulled = false;
    world.add(mesh);
  };
  const clear = (d: THREE.Vector3, k: number) => !dirs.some(s => s.dot(d) > k);
  scatter(mergeGeometries([block(0, 0.5, 0, 0.3, 1.2, 0.3, 'mat.bough.dark'), block(0, 1.6, 0, 1.4, 1, 1.4, 'mat.leaf.base'), block(0, 2.2, 0, 0.9, 0.8, 0.9, 'mat.leaf.hi')]), 330, 0.45, [0.7, 1.35], d => clear(d, 0.985) && Math.sin(d.x * 9) * Math.cos(d.z * 8) > -0.25);
  scatter(mergeGeometries([block(0, 0.5, 0, 0.26, 1.2, 0.26, 'mat.bough.dark'), block(0, 1.5, 0, 1.2, 1.1, 1.2, 'mat.youngleaf.base')]), 130, 0.4, [0.6, 1.1], d => clear(d, 0.985));
  scatter(block(0, 0.1, 0, 0.3, 0.3, 0.3, 'bone.paper'), 1100, 0, [0.6, 1.2], d => clear(d, 0.997), ['light.gold', 'bone.paper', 'light.hot', 'item.fury.heart.glint', 'path.mind.glow']);

  const logs: THREE.Matrix4[] = [], hues: THREE.Color[] = [];
  sites.forEach((s, i) => {
    s.roots[0] = logs.length;
    if (i) {
      const a = sites[s.from]!.dir, n = Math.ceil(a.angleTo(s.dir) * R / 0.34), side = new V().crossVectors(a, s.dir).normalize();
      for (let k = 0; k <= n; k++) for (const twin of [0, 1]) {
        const t = k / n, d = a.clone().lerp(s.dir, t).normalize().addScaledVector(side, 0.022 * Math.sin(t * 17 + twin * 3.1) + twin * 0.012).normalize();
        const r = Math.max(surface(d), SEA) + 0.12 + (twin ? 0 : 0.1);
        o.position.copy(d).multiplyScalar(r);
        o.up.copy(d);
        o.lookAt(s.dir.clone().multiplyScalar(r));
        o.scale.set(twin ? 0.28 : 0.46, twin ? 0.28 : 0.4, 0.62);
        o.updateMatrix();
        logs.push(o.matrix.clone());
        hues.push(new THREE.Color(pal((['mat.rootbark.hi', 'mat.bough.base', 'mat.bough.dark'] as const)[(k + twin) % 3]!)));
      }
    }
    s.roots[1] = logs.length;
  });
  const roots = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), alive(new THREE.MeshBasicMaterial(), -1, 0.35), logs.length);
  logs.forEach((m, i) => { roots.setMatrixAt(i, m); roots.setColorAt(i, hues[i]!); });
  roots.frustumCulled = false;
  roots.count = sites[save.sites - 1]!.roots[1];
  world.add(roots);

  const tree = new THREE.Group(), leaves: THREE.Object3D[] = [];
  sites[0]!.holder.add(tree);
  {
    const wood: THREE.BufferGeometry[] = [], rough = new Rng(12);
    for (let y = -1; y < 15; y++) { const w = y < 3 ? 3.4 - y * 0.45 : 2 - y * 0.045; wood.push(block(Math.sin(y * 0.4) * 0.25, y * 0.5, Math.cos(y * 0.5) * 0.2, w * 0.6, 0.52, w * 0.6, y % 4 ? 'mat.bough.dark' : 'mat.rootbark.hi')); }
    for (const a of [0.4, 2.2, 3.9, 5.3]) for (let s = 0; s < 7; s++) wood.push(block(Math.cos(a) * (0.5 + s * 0.5), 4.6 + s * 0.42, Math.sin(a) * (0.5 + s * 0.5), 0.6, 0.55, 0.6, 'mat.bough.dark'));
    tree.add(new THREE.Mesh(mergeGeometries(wood), alive(new THREE.MeshBasicMaterial({ vertexColors: true }))));
    for (const [bx, by, bz, r] of [[0, 9.4, 0, 3.1], [3, 7.9, 0.9, 2.2], [-2.8, 8.2, 1.5, 2.3], [0.6, 8, -3, 2.2], [-1, 8.6, 3, 2], [2, 9.4, -1.8, 1.9]] as const) {
      const bits: THREE.BufferGeometry[] = [];
      for (let x = -3.5; x <= 3.5; x += 0.7) for (let y = -2.8; y <= 2.8; y += 0.7) for (let z = -3.5; z <= 3.5; z += 0.7) {
        const d = Math.hypot(x, y * 1.35, z) + rough.range(-0.35, 0.3);
        if (d < r && d > r - 1.1) bits.push(block(x, y, z, 0.72, 0.72, 0.72, rough.next() < 0.07 ? 'light.core' : (['mat.leaf.base', 'mat.leaf.hi', 'mat.youngleaf.base'] as const)[Math.floor(rough.next() * 3)]!));
      }
      const mesh = new THREE.Mesh(mergeGeometries(bits), new THREE.MeshLambertMaterial({ vertexColors: true }));
      mesh.position.set(bx, by, bz);
      tree.add(mesh);
      leaves.push(mesh);
    }
  }

  const folk = new THREE.InstancedMesh(mergeGeometries([block(0, 0.22, 0, 0.4, 0.44, 0.36, 'bone.paper'), block(0, 0.5, 0, 0.16, 0.2, 0.16, 'light.core'), block(-0.1, 0.26, 0.19, 0.07, 0.12, 0.03, 'ink.void'), block(0.1, 0.26, 0.19, 0.07, 0.12, 0.03, 'ink.void')]), new THREE.MeshLambertMaterial({ vertexColors: true }), SITES * POP);
  folk.frustumCulled = false;
  for (let i = 0; i < SITES * POP; i++) folk.setColorAt(i, tint.set(TINT[sites[Math.floor(i / POP)]!.id]).lerp(new THREE.Color(1, 1, 1), 0.15));
  world.add(folk);

  const hero = makeHero(1.9);
  hero.awake = true;
  hero.place(2.6, 0, 3.4, 0.5);
  sites[0]!.holder.add(hero.group);
  const halo = makeGlow(0x6f9fd8, 74, 0.16), spark = makeGlow(pal('light.gold'), 3.4, 0), spark2 = makeGlow(pal('light.gold'), 3.4, 0);
  halo.renderOrder = -5;
  scene.add(halo, sparks.mesh);
  world.add(spark, spark2);
  const hemi = new THREE.HemisphereLight(0xfff2dc, 0x53608f, 2.3), key = new THREE.DirectionalLight(0xffe3b0, 1.9);
  key.position.copy(uniforms.uSun.value).multiplyScalar(40);
  scene.add(hemi, key);
  const night = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); }',
    fragmentShader: `varying vec3 d; uniform float uTime, uDay; uniform vec3 uSun;
      float h(vec3 c){ return fract(sin(dot(c, vec3(12.98, 78.23, 37.7))) * 43758.5); }
      void main(){ vec3 n = normalize(d); vec3 c = floor(n * 230.); float s = h(c);
        vec3 sky = mix(vec3(.006,.008,.026), vec3(.022,.026,.075), smoothstep(-.7, .7, dot(n, vec3(.3,.8,-.4))));
        sky += vec3(.05,.03,.08) * pow(max(0., 1. - abs(dot(n, normalize(vec3(.5,.7,.3))))), 7.);
        sky += vec3(.9,.92,1.) * step(.9982, s) * (.4 + .6 * sin(uTime * (.5 + s * 2.) + s * 900.) * .5 + .3);
        sky += uDay * (vec3(.30,.17,.10) * smoothstep(-.6, 1., dot(n, uSun)) + vec3(.03,.06,.10));
        gl_FragColor = vec4(sky, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  night.renderOrder = -10;
  night.frustumCulled = false;
  scene.add(night);

  const fills = [save.filled, 0], has = (s: Skill) => save.skills.includes(s);
  const cost = (i: number) => 12 * 1.42 ** (i - 1);
  const worth = (power: number, held: number) => (3 + 2.2 * save.sites ** 1.2) * (0.2 + 0.8 * power) * (has('air') ? 1.5 : 1) * (has('hold') && held > 0.5 ? 1.5 : 1) * (has('forest') ? 1 + 0.05 * save.sites : 1) * (has('ocean') ? 2 : 1);
  const shove = () => (has('wide') ? 1.5 : 1) * (has('echo') ? 1.5 : 1) * (has('tide') ? 2 : 1);
  const own = () => has('one') ? 1 : has('chorus') ? 0.6 : has('own') ? 0.3 : 0;
  let wave = 9, force = 0, auto = 0, busy = false, done = save.sites >= SITES, day = done ? 1 : 0, pulse = 0, idle = 0, shownLight = save.light, began = false, grow = 0.8 + 0.7 * save.skills.length / 12;
  const gaze = new V(0.15, 0.62, 1).normalize(), want = gaze.clone(), eye = new V(), look = new V();
  let star: { site: number; until: number; from: number } | null = null, starry = 0, zoom = 1.5;
  const pointer = { down: false, moved: false, x: 0, y: 0, sx: 0, sy: 0, at: 0 }, keys = new Set<string>();
  const sfx = () => kit.sound;
  const spotOf = (i: number, lift = 1) => sites[i]!.holder.position.clone().addScaledVector(dirs[i]!, lift);
  const crownAt = () => dirs[0]!.clone().multiplyScalar(R + 8.5 * grow);

  function earn(amount: number, power: number) {
    save.light += amount;
    const n = Math.min(26, 4 + save.sites);
    for (let k = 0; k < n; k++) {
      const s = spotOf(Math.floor(Math.random() * save.sites), 1.4);
      sparks.add(s.x, s.y, s.z, [Math.random() * 3 - 1.5, Math.random() * 3 - 1.5, Math.random() * 3 - 1.5], GOLD[k % 3]!, 0.16 + 0.14 * power, 1.5 + Math.random() * 0.6, 0, crownAt());
    }
  }
  function push(amount: number) {
    if (save.sites >= SITES) return;
    fills[0]! += amount * shove();
    if (has('two')) fills[1]! += amount * shove() * 0.6;
    save.filled = fills[0]!;
    kit.keep();
  }
  function exhale(power: number, held: number, self: boolean) {
    const got = worth(power, held) * (self ? 1 : own());
    wave = 0;
    force = self ? 0.45 + 0.55 * power : 0.28;
    earn(got, self ? power : 0.2);
    push(got);
    sites.forEach((s, i) => { if (i < save.sites && s.being) { s.being.kick(self ? 0.6 * power : 0.25); if (self) s.being.joy = 1; } });
    hero.kick(self ? 0.8 : 0.3);
  }
  breath.out = (power, held) => {
    idle = auto = 0;
    sfx()?.exhale(kit.now(), power, Math.min(4, save.sites));
    for (let i = 0; i < Math.min(5, save.sites - 1); i++) sfx()?.echo(kit.now() + 0.3 + i * 0.16, i, power * 0.8);
    exhale(power, held, true);
  };

  function awaken() {
    const i = save.sites, s = sites[i]!;
    save.sites++;
    fills[0] = Math.min(fills[1]!, cost(i + 1) * 0.8);
    fills[1] = 0;
    save.filled = fills[0];
    busy = true;
    void (async () => {
      sfx()?.grow(kit.now());
      star = { site: i, from: kit.T, until: kit.T + 4.6 };
      lean(s.dir);
      const [a, b] = s.roots, t0 = kit.T;
      growing = () => { const k = Math.min(1, (kit.T - t0) / 1.5); roots.count = Math.round(a + (b - a) * k); };
      await kit.wait(1.5);
      growing = null;
      roots.count = b;
      mapSites();
      stale = true;
      const being = s.being!;
      being.awake = true;
      being.joy = 5;
      being.kick(1);
      const at = spotOf(i, 1.5), t = tintOf(s.id).getHex();
      sparks.burst(at.x, at.y, at.z, 46, 4, [t, ...GOLD], 0.2);
      sfx()?.join(kit.now(), s.id);
      sfx()?.bloom(kit.now() + 0.1);
      kit.buzz([30, 60, 30, 60, 90]);
      hud.shine(0.18, TINT[s.id]);
      hud.reward(SEED, NAME[s.id][hud.lang], `${save.sites} / ${SITES}`, TINT[s.id], 2.9);
      if (i === 8 || i === 16) sfx()?.mood(kit.now(), i / 8);
      kit.keep();
      await kit.wait(3.2);
      busy = false;
      if (save.sites === SITES / 2) await kit.once('planet_half');
      if (save.sites === SITES) await finale();
    })();
  }
  let growing: (() => void) | null = null;

  async function finale() {
    done = stale = true;
    await kit.wait(1);
    hud.shine(0.7);
    kit.buzz([80, 80, 80, 80, 500]);
    sfx()?.sunrise(kit.now());
    sfx()?.swell(kit.now(), 1);
    wave = 0; force = 1;
    for (const s of sites) if (s.being) s.being.joy = 12;
    await kit.wait(5);
    await kit.say('planet_end');
    await kit.say('hug');
  }

  const skills = new SkillTree(hud, () => save.skills, () => save.light, id => {
    const price = priceOf(id);
    if (price > save.light || save.skills.includes(id)) return;
    save.light -= price;
    save.skills.push(id);
    sfx()?.grow(kit.now());
    sfx()?.bloom(kit.now() + 0.3);
    kit.buzz([20, 40, 60]);
    hud.shine(0.2);
    const c = crownAt();
    sparks.burst(c.x, c.y, c.z, 50, 4, GOLD, 0.2);
    kit.keep();
  });

  async function guide() {
    await kit.until(() => began);
    sfx()?.begin(kit.now() + 0.2);
    for (let i = 1; i < save.sites; i++) sfx()?.seat(kit.now(), sites[i]!.id);
    if (save.skills.includes('dream') && save.seen) {
      const away = Math.min(8 * 3600, (Date.now() - save.seen) / 1000), got = worth(1, 0) * own() * away / 30;
      if (got > 1) { save.light += got; hud.reward(SUN, `+${short(got)}`, '', '#ffd77a', 3.4); }
    }
    await kit.wait(0.6);
    await kit.once('planet');
    hud.hint = breath.count === 0 || save.sites === 1;
    await kit.until(() => save.sites > 1);
    hud.hint = false;
    await kit.until(() => !save.skills.length && nextSkills(save.skills).some(s => priceOf(s) <= save.light) && !busy);
    await kit.once('planet_tree');
  }
  void guide();

  const side = new V(), tan = new V(), low = new V(), high = new V(0, 1, 0), turnQ = new THREE.Quaternion();
  function lean(d: THREE.Vector3) {
    low.copy(d).multiplyScalar(d.y).negate().add(up).normalize();
    want.copy(d).addScaledVector(low, d.y > -0.35 ? -0.5 : 0.5).normalize();
    spin(0, 0);
  }
  function spin(dx: number, dy: number) {
    side.set(0, 1, 0).cross(want).normalize();
    want.applyAxisAngle(up, -dx);
    const lat = Math.asin(want.y) + dy, c = Math.cos(Math.max(-1.25, Math.min(1.1, lat))), flat = Math.hypot(want.x, want.z) || 1;
    want.set(want.x / flat * c, Math.sin(Math.max(-1.25, Math.min(1.1, lat))), want.z / flat * c);
  }

  function tick(dt: number) {
    const T = kit.T, charge = breath.charge;
    idle += dt;
    uniforms.uTime.value = T;
    const holding = began && !busy && !skills.open && (pointer.down && !pointer.moved && T - pointer.at > 0.17 || keys.has('Space'));
    breath.update(dt, holding, 3);
    if (keys.size) spin((+keys.has('ArrowRight') - +keys.has('ArrowLeft') + +keys.has('KeyD') - +keys.has('KeyA')) * -dt * 1.3, (+keys.has('ArrowUp') - +keys.has('ArrowDown') + +keys.has('KeyW') - +keys.has('KeyS')) * dt);
    if (own() > 0 && !charge && !busy && began && (auto += dt) > 6.5) { auto = 0; exhale(1, 0, false); }
    if (!busy && began && save.sites < SITES && !charge && fills[0]! >= cost(save.sites) && wave > 0.3) awaken();
    growing?.();
    if (stale) {
      stale = false;
      const cap = done ? 1.2 : REACH;
      for (let i = 0; i < save.sites; i++) if (sites[i]!.life < cap) { sites[i]!.life = Math.min(cap, sites[i]!.life + dt * 0.3); stale = true; }
      paint();
    }
    wave += dt * 0.42 * Math.max(0.4, 1 - wave * 0.6);
    day = THREE.MathUtils.damp(day, done ? 1 : 0, 0.4, dt);
    uniforms.uDay.value = day;
    uniforms.uBreath.value.set(wave, wave < 1.1 ? force * Math.max(0, 1 - wave / 1.1) : 0, charge, 0);
    world.scale.setScalar(1 + 0.018 * charge + 0.006 * Math.sin(T * 0.7));

    grow = THREE.MathUtils.damp(grow, 0.8 + 0.7 * save.skills.length / 12, 1.4, dt);
    tree.scale.setScalar(grow * (1 + 0.05 * charge));
    leaves.forEach((l, i) => { l.scale.setScalar(Math.min(1, 0.35 + Math.max(0, save.skills.length + 3 - i * 1.6) * 0.3) * (1 + 0.1 * charge)); l.rotation.y = 0.05 * Math.sin(T * 0.6 + i); });

    sites.forEach((s, i) => {
      if (!s.being) return;
      const front = s.dir.dot(gaze) > -0.1, next = i === save.sites || i === save.sites + 1 && has('two');
      s.holder.visible = front || !i;
      const f = next ? Math.min(1, fills[i - save.sites]! / cost(i)) : 0;
      if (front) { turnQ.copy(s.holder.quaternion).invert(); tan.copy(gaze).applyQuaternion(turnQ); s.being.turn = Math.atan2(tan.x, tan.z) + 0.35 * Math.sin(i * 2.7); s.being.x = f > 0.7 ? 0.05 * Math.sin(T * 27) * (f - 0.7) : 0; s.being.update(dt, i < save.sites ? charge : 0, next ? 0.16 + 0.5 * f : 0.05); }
    });
    hero.signs.talk = kit.talkOf('nuez');
    hero.update(dt, charge, 1);
    [spark, spark2].forEach((g, k) => {
      const i = save.sites + k, show = i < SITES && !busy && (!k || has('two')), f = show ? Math.min(1, fills[k]! / cost(i)) : 0;
      if (show) g.position.copy(spotOf(i, 1.2));
      g.scale.setScalar(3.2 + 5.5 * f + 0.5 * Math.sin(T * 2.4));
      (g.material as THREE.SpriteMaterial).opacity = THREE.MathUtils.damp((g.material as THREE.SpriteMaterial).opacity, show && dirs[i]!.dot(gaze) > 0 ? 0.22 + 0.4 * f + 0.1 * Math.sin(T * 2.4) : 0, 5, dt);
    });
    let k = 0;
    for (let i = 1; i < save.sites; i++) {
      const s = sites[i]!;
      if (s.life < 0.1 || s.dir.dot(gaze) < -0.15) continue;
      for (let j = 0; j < POP; j++) {
        const a = j * 2.4 + i + T * 0.12 * (j % 2 ? 1 : -1), r = Math.min(s.life * 9, 2 + (j * 0.7) % 2.2), hop = Math.abs(Math.sin(T * 2.2 + j * 1.3)) * 0.18 + charge * 0.5;
        o.position.set(Math.cos(a) * r, hop, Math.sin(a) * r);
        o.rotation.set(0, -a + (j % 2 ? 0 : Math.PI), 0);
        o.scale.setScalar(1.15 * (1 + 0.3 * charge));
        o.updateMatrix();
        folk.setMatrixAt(k, m4.multiplyMatrices(s.holder.matrixWorld, o.matrix).premultiply(back));
        folk.setColorAt(k++, hue[i]!);
      }
    }
    folk.count = k;
    folk.instanceMatrix.needsUpdate = true;
    folk.instanceColor!.needsUpdate = true;

    if (star && T > star.until) star = null;
    starry = THREE.MathUtils.damp(starry, star ? 1 : 0, star ? 2.2 : 1.8, dt);
    if (idle > 7 && !pointer.down && !star && !skills.open) spin(dt * 0.05, 0);
    gaze.lerp(want, 1 - Math.exp(-dt * (star ? 1.8 : 5))).normalize();
    zoom = THREE.MathUtils.damp(zoom, skills.open ? 0.8 : 1, 1.1, dt);
    const tall = camera.aspect < 1, far = Math.max(76, 47 / Math.tan(0.314) / 2 / Math.min(1, camera.aspect) * 0.95) * zoom * (1 - 0.1 * charge);
    const w = starry * starry * (3 - 2 * starry);
    eye.copy(gaze).multiplyScalar(far);
    look.set(0, 0, 0);
    look.y += (1 - w) * 2.2;
    high.set(0, 1, 0);
    if (w > 0.002) {
      const d = dirs[focus]!, sizeOf = sites[focus]!.id === 'inertia' ? 1.5 : 1, age = T - seenAt;
      tan.copy(gaze).addScaledVector(d, -gaze.dot(d)).normalize().applyAxisAngle(d, 0.5 - age * 0.13);
      low.copy(dirs[focus]!).multiplyScalar(R + 2.2 * sizeOf);
      look.copy(gaze).multiplyScalar(0).lerp(low, w);
      low.addScaledVector(tan, (tall ? 17 : 12.5) * sizeOf).addScaledVector(d, 5 * sizeOf);
      eye.copy(gaze).multiplyScalar(far).lerp(low, w);
      high.lerp(d, w).normalize();
    }
    if (star) { focus = star.site; seenAt = star.from; }
    camera.position.copy(eye);
    camera.up.copy(high);
    camera.lookAt(look);
    side.set(0, 1, 0).cross(gaze).normalize();
    uniforms.uSun.value.copy(gaze).addScaledVector(side, -0.75).addScaledVector(up, 0.5).normalize();
    key.position.copy(uniforms.uSun.value).multiplyScalar(40);
    night.position.copy(camera.position);
    halo.position.copy(gaze).multiplyScalar(-18);
    halo.scale.setScalar(78 * (1 + 0.1 * charge));
    (halo.material as THREE.SpriteMaterial).opacity = 0.13 + 0.16 * save.sites / SITES + 0.12 * charge;
    hemi.intensity = 2.1 + 0.6 * day;
    const ready = nextSkills(save.skills).some(s => priceOf(s) <= save.light);
    callTree.classList.toggle('call', ready && !skills.open && !save.skills.length);
    pulse += dt;
    shownLight += (save.light - shownLight) * (1 - Math.exp(-dt * 3));
    if (began) hud.tally(`<span style="color:#ffd77a">${SUN}${short(Math.round(shownLight))}</span><span>${SEED}${save.sites}/${SITES}</span>`);
    hud.at(innerWidth / 2, innerHeight * (tall ? 0.74 : 0.72), Math.min(1.25, Math.max(0.85, Math.min(innerWidth, innerHeight) / 620)));
    save.seen = Date.now();
  }
  let focus = 0, seenAt = 0;
  const m4 = new THREE.Matrix4(), back = new THREE.Matrix4(), hue = sites.map(s => tintOf(s.id).lerp(new THREE.Color(1, 1, 1), 0.15));
  const callTree = document.querySelector<HTMLElement>('#dock [data-go=tree]')!;
  scene.updateMatrixWorld(true);

  return {
    scene, camera, tick,
    press(x, y) { began = true; idle = 0; Object.assign(pointer, { down: true, moved: false, x, y, sx: x, sy: y, at: kit.T }); },
    drag(x, y) {
      if (!pointer.moved && !breath.charge && Math.hypot(x - pointer.sx, y - pointer.sy) > 12) pointer.moved = true;
      if (pointer.moved && !star) { const k = 2.4 / Math.min(innerWidth, innerHeight); spin((x - pointer.x) * k, (y - pointer.y) * k * 0.8); idle = 0; }
      pointer.x = x; pointer.y = y;
    },
    lift() {
      if (!pointer.down) return;
      pointer.down = false;
      if (pointer.moved || breath.charge || kit.T - pointer.at > 0.3 || star) return;
      const c = crownAt().project(camera);
      if (gaze.y > -0.2 && Math.hypot((c.x + 1) / 2 * innerWidth - pointer.x, (1 - c.y) / 2 * innerHeight - pointer.y) < 70) { skills.show(true); return; }
    },
    key(code, down) { began = true; if (down) { idle = 0; keys.add(code); if (code === 'Space' && skills.open) skills.show(false); } else keys.delete(code); },
    tap(name) { if (name === 'tree') { began = true; skills.show(!skills.open); } },
    close() { skills.show(false); breath.out = () => undefined; callTree.classList.remove('call'); kit.keep(); },
    ...({ probe: { save, sites, skills, fills, cost, buy: (id: Skill) => { if (priceOf(id) <= save.light) { skills.show(true); } }, at: () => ({ sites: save.sites, light: save.light, filled: fills[0], need: cost(save.sites), busy, done, began, skills: save.skills.length }) } } as object),
  };
}
