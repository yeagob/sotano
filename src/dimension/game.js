// The dimension (docs/design/built/levels/DIMENSION.md): the owner's statue game (Joel, branch payaso-silson, commit
// e546ebf), brought in as it was written, with these changes only: every word goes through the game's catalogs (English
// and Spanish), the fireworks phrase is the owner's new one, it tells the run it came from when it is ready, when its
// post-it is complete and when the player flies into the return portal (./bridge.ts), a gamepad drives it too, and the
// fonts are the Roots' own. Its names, colours and look are its own world's, not the Roots' (DECISIONS §10.9).
import * as THREE from 'three';
import { t } from '../i18n';
import { postToHost } from './bridge';
import { crazyGamesBuild } from '../game/distribution';

// =====================================================================
//  Utilidades
// =====================================================================
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
function hash3(x, y, z) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash3(xi, 0, zi), b = hash3(xi + 1, 0, zi), c = hash3(xi, 0, zi + 1), d = hash3(xi + 1, 0, zi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function fbm(x, z) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { s += a * vnoise(x * f, z * f); f *= 2.03; a *= 0.5; } return s / 0.9375; }
const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

const isTouch = matchMedia('(pointer: coarse)').matches || (('ontouchstart' in window) && !matchMedia('(pointer: fine)').matches);
if (isTouch) document.body.classList.add('touch');

// =====================================================================
//  Render / escena
// =====================================================================
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let PR = Math.min(window.devicePixelRatio || 1, isTouch ? 1.75 : 2);
renderer.setPixelRatio(PR);
renderer.setSize(innerWidth, innerHeight, false);

const scene = new THREE.Scene();
const FOG = new THREE.Color(0xf2a47c);
scene.fog = new THREE.Fog(FOG, 150, 480);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.3, 1600);
camera.rotation.order = 'YXZ';

const SUN = new THREE.Vector3(0.55, 0.2, 0.81).normalize();
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(1100, 32, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sunDir: { value: SUN } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 sunDir; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir); float h = d.y;
        vec3 horizon = vec3(0.949,0.643,0.486);
        vec3 mid = vec3(0.86,0.48,0.56);
        vec3 top = vec3(0.13,0.15,0.40);
        vec3 c = mix(horizon, mid, smoothstep(0.0,0.22,h));
        c = mix(c, top, smoothstep(0.18,0.85,h));
        float s = max(dot(d,sunDir),0.0);
        c += vec3(1.0,0.72,0.42)*pow(s,7.0)*0.4 + vec3(1.0,0.93,0.75)*smoothstep(0.9990,0.9996,s);
        if(h>0.2){ vec3 q=floor(d*190.0); float r=fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453);
          c += step(0.9972,r)*smoothstep(0.25,0.75,h)*0.75; }
        gl_FragColor = vec4(c,1.0);
      }`,
  })
);
sky.renderOrder = -10;
scene.add(sky);

scene.add(new THREE.HemisphereLight(0xffe0c8, 0x5e4c70, 1.05));
const sunLight = new THREE.DirectionalLight(0xffd2a0, 1.9);
sunLight.position.copy(SUN).multiplyScalar(100);
scene.add(sunLight);
const fwLight = new THREE.PointLight(0xffffff, 0, 420, 0);
scene.add(fwLight);
const hitLight = new THREE.PointLight(0xff2a10, 0, 90, 0);
scene.add(hitLight);

const voxMat = new THREE.MeshLambertMaterial({ vertexColors: true });

// =====================================================================
//  Mallador de vóxeles (caras visibles + oclusión ambiental por vértice)
// =====================================================================
const FACES = [
  { n: [1, 0, 0], v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { n: [-1, 0, 0], v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { n: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { n: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { n: [0, 0, -1], v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];
for (const f of FACES) {
  const ax = f.n.findIndex((v) => v !== 0);
  const [a, b] = [0, 1, 2].filter((i) => i !== ax);
  f.ao = f.v.map((c) => {
    const s = [0, 0, 0], t = [0, 0, 0];
    s[a] = c[a] ? 1 : -1; t[b] = c[b] ? 1 : -1;
    return [
      [f.n[0] + s[0], f.n[1] + s[1], f.n[2] + s[2]],
      [f.n[0] + t[0], f.n[1] + t[1], f.n[2] + t[2]],
      [f.n[0] + s[0] + t[0], f.n[1] + s[1] + t[1], f.n[2] + s[2] + t[2]],
    ];
  });
}
const AO_CURVE = [0.56, 0.72, 0.87, 1];
function meshVoxels(each, solid, color, scale, off) {
  const P = [], N = [], C = [], I = [];
  const tmp = [0, 0, 0], ao = [0, 0, 0, 0];
  each((x, y, z, c) => {
    for (let fi = 0; fi < 6; fi++) {
      const f = FACES[fi];
      if (solid(x + f.n[0], y + f.n[1], z + f.n[2])) continue;
      const base = P.length / 3;
      for (let vi = 0; vi < 4; vi++) {
        const o = f.ao[vi];
        const s1 = solid(x + o[0][0], y + o[0][1], z + o[0][2]) ? 1 : 0;
        const s2 = solid(x + o[1][0], y + o[1][1], z + o[1][2]) ? 1 : 0;
        const cr = solid(x + o[2][0], y + o[2][1], z + o[2][2]) ? 1 : 0;
        const a = s1 && s2 ? 0 : 3 - (s1 + s2 + cr);
        ao[vi] = a;
        const cv = f.v[vi];
        P.push((x + cv[0]) * scale + off[0], (y + cv[1]) * scale + off[1], (z + cv[2]) * scale + off[2]);
        N.push(f.n[0], f.n[1], f.n[2]);
        color(tmp, x, y, z, c, fi, cv[1]);
        const k = AO_CURVE[a];
        C.push(tmp[0] * k, tmp[1] * k, tmp[2] * k);
      }
      if (ao[0] + ao[2] > ao[1] + ao[3]) I.push(base, base + 1, base + 2, base, base + 2, base + 3);
      else I.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
    }
  });
  if (!P.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1));
  g.computeBoundingSphere();
  return g;
}

// =====================================================================
//  La estatua (rejilla de vóxeles de 1 unidad)
// =====================================================================
const P = { stone: 1, stoneD: 2, gold: 3, skin: 4, skinD: 5, hair: 6, hairL: 7, eyeW: 8, iris: 9, pupil: 10, brow: 11, lips: 12,
  navy: 13, white: 14, black: 15, boot: 16, blade: 17, stick: 18, blush: 19, trim: 20, tape: 21, clownRed: 24, orange: 25, yellow: 26, green: 27, blue: 28, purple: 29 };
const PAL_HEX = { 1: 0xa9a6a2, 2: 0x6f6c6a, 3: 0xf0b92a, 4: 0xecb596, 5: 0xc98b6e, 6: 0x3b2416, 7: 0x5f3b22, 8: 0xf6f2ea, 9: 0x6b4226,
  10: 0x170e09, 11: 0x2b1a10, 12: 0xbf6f63, 13: 0x203f95, 14: 0xf3f3f3, 15: 0x1b1b20, 16: 0x131316, 17: 0xd5dde4, 18: 0x27272c,
  19: 0xe0957f, 20: 0x86828a, 21: 0xdadada,
  22: 0x4b3a2e, 23: 0x33271f, 24: 0xe0231c, 25: 0xff8a1e, 26: 0xffe23a, 27: 0x3fae3f, 28: 0x2a7bd6, 29: 0x8d3fc4 }; // paredes y suelo de la sala secreta, colores del payaso
const PAL = [];
for (const k in PAL_HEX) PAL[k] = lin(PAL_HEX[k]);

const S = { x0: -62, nx: 114, ny: 152, z0: -34, nz: 78 };
const vox = new Uint8Array(S.nx * S.ny * S.nz);
function sget(x, y, z) {
  x -= S.x0; z -= S.z0;
  if (x < 0 || y < 0 || z < 0 || x >= S.nx || y >= S.ny || z >= S.nz) return 0;
  return vox[x + S.nx * (y + S.ny * z)];
}
function sset(x, y, z, c) {
  x -= S.x0; z -= S.z0;
  if (x < 0 || y < 0 || z < 0 || x >= S.nx || y >= S.ny || z >= S.nz) return;
  vox[x + S.nx * (y + S.ny * z)] = c;
}

const FY = 20; // altura del pedestal: la figura se construye en coordenadas locales con los pies en y=0
// sala secreta dentro del pedestal (caja exterior, paredes incluidas)
const ROOM = { x0: -19, x1: 7, y0: 2, y1: 15, z0: -9, z1: 17 };
const inRoomBox = (x, y, z) => x >= ROOM.x0 && x <= ROOM.x1 && y >= ROOM.y0 && y <= ROOM.y1 && z >= ROOM.z0 && z <= ROOM.z1;
function fill(x0, y0, z0, x1, y1, z1, test, color) {
  x0 = Math.floor(x0); y0 = Math.floor(y0); z0 = Math.floor(z0);
  x1 = Math.ceil(x1); y1 = Math.ceil(y1); z1 = Math.ceil(z1);
  for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const r = test(x, y, z);
    if (r === null) continue;
    const c = typeof color === 'function' ? color(x, y, z, r) : color;
    if (c) sset(x, y + FY, z, c);
  }
}
const box = (x0, y0, z0, x1, y1, z1, color) => fill(x0, y0, z0, x1, y1, z1, () => 0, color);
function ellipsoid(cx, cy, cz, rx, ry, rz, color, rough = 0) {
  fill(cx - rx, cy - ry, cz - rz, cx + rx, cy + ry, cz + rz, (x, y, z) => {
    const dx = (x - cx) / rx, dy = (y - cy) / ry, dz = (z - cz) / rz;
    let d = dx * dx + dy * dy + dz * dz;
    if (rough) d += (hash3(x, y, z) - 0.5) * rough;
    return d <= 1 ? d : null;
  }, color);
}
function sbox(cx, cy, cz, hx, hy, hz, p, color) {
  fill(cx - hx, cy - hy, cz - hz, cx + hx, cy + hy, cz + hz, (x, y, z) => {
    const v = Math.pow(Math.abs(x - cx) / hx, p) + Math.pow(Math.abs(y - cy) / hy, p) + Math.pow(Math.abs(z - cz) / hz, p);
    return v <= 1 ? v : null;
  }, color);
}
function capsule(a, b, ra, rb, color) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L2 = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2];
  const r = Math.max(ra, rb);
  fill(Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.min(a[2], b[2]) - r,
    Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + r, Math.max(a[2], b[2]) + r, (x, y, z) => {
      let t = ((x - a[0]) * ab[0] + (y - a[1]) * ab[1] + (z - a[2]) * ab[2]) / L2;
      t = clamp(t, 0, 1);
      const px = a[0] + ab[0] * t - x, py = a[1] + ab[1] * t - y, pz = a[2] + ab[2] * t - z;
      const rr = lerp(ra, rb, t);
      return px * px + py * py + pz * pz <= rr * rr ? t : null;
    }, color);
}
const v3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; },
};

const GLYPH = {
  C: ['111', '100', '100', '100', '111'], A: ['010', '101', '111', '101', '101'], R: ['110', '101', '110', '101', '101'],
  P: ['110', '101', '110', '100', '100'], D: ['110', '101', '101', '101', '110'], I: ['111', '010', '010', '010', '111'],
  M: ['101', '111', '111', '101', '101'], N: ['101', '111', '111', '111', '101'], T: ['111', '010', '010', '010', '010'],
  J: ['111', '001', '001', '101', '111'], O: ['111', '101', '101', '101', '111'], E: ['111', '100', '110', '100', '111'],
  L: ['100', '100', '100', '100', '111'], 1: ['010', '110', '010', '010', '111'], 0: ['111', '101', '101', '101', '111'],
};
function drawText(str, scale, x0, yTop, plot) {
  let cx = x0;
  for (const ch of str) {
    const g = GLYPH[ch];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r][c] === '1')
      for (let sx = 0; sx < scale; sx++) for (let sy = 0; sy < scale; sy++) plot(cx + c * scale + sx, yTop - r * scale - sy);
    cx += 3 * scale + scale;
  }
}
function frontZ(x, yg) { for (let z = S.z0 + S.nz - 1; z >= S.z0; z--) if (sget(x, yg, z)) return z; return null; }
function backZ(x, yg) { for (let z = S.z0; z < S.z0 + S.nz; z++) if (sget(x, yg, z)) return z; return null; }

function buildStatue() {
  // ---------- plataforma ----------
  for (let z = -30; z <= 38; z++) for (let y = 0; y <= 19; y++) for (let x = -58; x <= 46; x++) {
    const edge = x === -58 || x === 46 || z === -30 || z === 38;
    if (y <= 2 || y >= 17) {
      sset(x, y, z, y === 19 && edge ? P.gold : y === 2 || y === 17 ? P.trim : P.stoneD);
    } else if (x >= -56 && x <= 44 && z >= -28 && z <= 36) {
      const row = Math.floor((y - 3) / 4), off = (row & 1) * 4;
      let mortar = (y - 3) % 4 === 3;
      if ((z === 36 || z === -28) && ((x + off) & 7) === 0) mortar = true;
      if ((x === -56 || x === 44) && ((z + off) & 7) === 0) mortar = true;
      sset(x, y, z, mortar ? P.stoneD : P.stone);
    }
  }
  // una palabra en cada pared, leída desde fuera: CARPE (delante), DIEM (derecha), MEMENTO (detrás), MORI (izquierda)
  const wallWord = (word, side) => {
    const half = Math.floor((8 * (word.length - 1) + 6) / 2); // ancho del texto a escala 2, para centrarlo
    drawText(word, 2, 0, 14, (u, y) => {
      const k = u - half;
      if (side === 'front') sset(-6 + k, y, 37, P.gold);
      else if (side === 'back') sset(-6 - k, y, -29, P.gold);
      else if (side === 'right') sset(45, y, 4 - k, P.gold);
      else sset(-57, y, 4 + k, P.gold);
    });
  };
  wallWord('CARPE', 'front'); wallWord('DIEM', 'right'); wallWord('MEMENTO', 'back'); wallWord('MORI', 'left');
  // sala secreta escondida dentro de la plataforma (hueca, con paredes de sótano)
  for (let z = ROOM.z0; z <= ROOM.z1; z++) for (let y = ROOM.y0; y <= ROOM.y1; y++) for (let x = ROOM.x0; x <= ROOM.x1; x++) {
    const inner = x > ROOM.x0 && x < ROOM.x1 && y > ROOM.y0 && y < ROOM.y1 && z > ROOM.z0 && z < ROOM.z1;
    sset(x, y, z, inner ? 0 : y === ROOM.y0 ? 23 : 22);
  }

  // ---------- banco de hierro forjado (antes el palo de hockey) ----------
  // Recreación del banco del meme: asiento de listones con borde redondeado, respaldo calado de volutas
  // y corazones, remates en espiral arriba, patas con el pie curvado hacia fuera y volutas en los costados.
  // Todo P.stick (la zona del Hockey Stick se cuenta por ese color) y nada por encima de HEAD_Y.
  const IRON = P.stick;
  const ring = (dx, dy, r0, r1) => { const r = Math.hypot(dx, dy); return r >= r0 && r <= r1; };
  // asiento: listones a lo largo con rendijas, y un borde delantero redondeado
  fill(-42, 29, -13, 42, 31, 8, (x, y, z) => ((z + 13) % 4 === 3 && y === 31 && Math.abs(x) < 41 ? null : 0), IRON);
  capsule([-42, 30, 9], [42, 30, 9], 1.6, 1.6, IRON);
  // faldón bajo el asiento: barra con una fila de lazos pequeños
  fill(-38, 24, 8, 38, 28, 8, (x, y) => {
    if (y === 28 || y === 24) return 0;
    const u = ((x + 38) % 8) - 4;
    return ring(u, y - 26, 1.2, 2.2) ? 0 : null;
  }, IRON);
  // respaldo: marco + calado (dos filas de motivos: volutas con corazón arriba, lazos abajo)
  fill(-40, 32, -13, 40, 63, -12, (x, y) => {
    const ax = Math.abs(x);
    if (ax >= 38 || y <= 33 || y >= 61) return 0; // marco
    if (y === 41) return 0; // travesaño entre las dos filas
    const u = ((x + 36) % 12 + 12) % 12 - 6; // celda de 12 de ancho, centrada en u=0
    if (u === -6) return 0; // barrotes verticales entre celdas
    const au = Math.abs(u);
    if (y < 41) return ring(u, y - 37.5, 1.4, 2.6) || (au <= 0.5 && Math.abs(y - 37.5) < 0.6) ? 0 : null;
    // fila alta: dos volutas espalda con espalda que bajan en corazón
    const v = y - 42; // 0..18
    if (ring(au - 3, v - 12.5, 1.6, 3.1) && !(au < 3 && v < 12.5)) return 0; // espirales abiertas por dentro-abajo
    if (Math.hypot(au - 3, v - 12.5) <= 0.8) return 0; // ojo de la voluta
    if (v >= 2 && v <= 11 && Math.abs(au - (v - 2) * 0.62) <= 0.65) return 0; // lados del corazón
    if (v <= 1 && au <= 0.5) return 0; // punta del corazón
    if (v >= 15.5 && Math.abs(au - 6 + (v - 15.5) * 0.5) <= 0.6) return 0; // arco que une las volutas con el barrote
    return null;
  }, IRON);
  // remates en espiral de las esquinas del respaldo (hacia fuera, sin pasar de y=63)
  for (const s of [-1, 1]) {
    fill(s * 43 - 3.6, 56, -13, s * 43 + 3.6, 63, -12, (x, y) => (ring(x - s * 43, y - 59.5, 1.7, 3.1) || Math.hypot(x - s * 43, y - 59.5) < 0.8 ? 0 : null), IRON);
    // patas: traseras rectas (siguen como poste del respaldo) y delanteras; todas acaban en un pie curvado hacia fuera
    for (const z of [-12, 6]) {
      capsule([s * 38.5, 29, z], [s * 39.5, 5, z], 1.4, 1.3, IRON);
      capsule([s * 39.5, 5, z], [s * 42, 2, z], 1.3, 1.2, IRON);
      capsule([s * 42, 2, z], [s * 44, 1, z], 1.2, 1.1, IRON);
      sset(s * 44, FY + 2, z, IRON); // la puntita del pie se levanta
    }
    // volutas laterales bajo el asiento (en el plano yz) y un travesaño entre patas
    fill(s * 39, 14, -12, s * 39, 28, 6, (x, y, z) => (ring(z + 6.5, y - 22.5, 2.3, 3.6) || ring(z - 1, y - 18.5, 1.6, 2.8) ? 0 : null), IRON);
    capsule([s * 39, 12, -11], [s * 39, 12, 5], 0.9, 0.9, IRON);
  }

  // ---------- el Knight: capa a rayas y patitas colgando del borde del asiento ----------
  // capa: forma de "V" redondeada (ancha bajo la cabeza, estrecha al llegar al asiento), con rayas claras que
  // convergen hacia abajo como los pliegues del meme
  fill(-13, 31, -8, 13, 63, 7, (x, y, z) => {
    const t = (y - 31) / 32; // 0 en el asiento, 1 bajo la barbilla
    const hw = 6 + 6.5 * Math.sqrt(t), hd = 4.6 + 2 * t;
    const v = Math.pow(Math.abs(x) / hw, 2.6) + Math.pow(Math.abs(z + 0.5) / hd, 2.2);
    return v <= 1 ? x / hw : null;
  }, (x, y, z, u) => {
    const f = ((u * 3.2 + 0.5) % 1 + 1) % 1;
    return f < 0.2 ? P.white : P.navy;
  });
  // patas cortas (oscuras) y pies (patines: botín negro con cuchilla)
  for (const s of [-1, 1]) {
    const cx = s * 3.2;
    capsule([cx, 33, 0], [cx, 31.5, 8.5], 2.4, 2.3, P.navy);
    capsule([cx, 31, 9.5], [cx * 1.15, 24, 11], 2.2, 2.0, P.navy);
    ellipsoid(cx * 1.15, 22.2, 12, 2.4, 2, 3.2, P.boot);
    box(cx * 1.15, 19.6, 9.5, cx * 1.15, 20, 14.5, P.blade);
  }

  // ---------- cabeza (máscara blanca del Knight) y afro arcoíris ----------
  // proporciones sacadas de la imagen: afro ~2,8 veces el ancho de la cara, bandas de color en abanico desde la cara
  // (rojo abajo a la izquierda ... morado abajo a la derecha). Todo queda por encima de HEAD_Y (y local >= 64).
  ellipsoid(0, 73.4, 1, 10, 9, 8.5, P.white);
  const HAIR = [P.clownRed, P.orange, P.yellow, P.green, P.blue, P.purple];
  fill(-31, 66, -20, 31, 112, 14, (x, y, z) => {
    const ang = Math.atan2(y - 88, x + 0.8);
    const lobe = 1 + 0.07 * Math.cos(ang * 11) + (hash3(x, y, z) - 0.5) * 0.08; // contorno de nube
    const dx = (x + 0.8) / (27.5 * lobe), dy = (y - 88.5) / (20.5 * lobe), dz = (z + 3) / (z > -3 ? 9.5 : 15.5); // por delante más plano: la cara sobresale
    const d = dx * dx + dy * dy + dz * dz;
    if (d > 1) return null;
    // hueco para la cara: el pelo la rodea pero no la tapa por delante
    const fx = x / 9.6, fy = (y - 73.4) / 8.6;
    if (fx * fx + fy * fy < 1 && z > -3) return null;
    return d;
  }, (x, y) => {
    const deg = Math.atan2(y - 73, x) * 180 / Math.PI;
    return HAIR[Math.min(5, Math.max(0, Math.floor((190 - (deg < -90 ? deg + 360 : deg)) / 34)))];
  });

  // ---------- cara: ojos negros grandes y nariz roja enorme (sin boca, como en el meme) ----------
  const Y = (y) => y + FY;
  const paintF = (x, y, c, only) => { const z = frontZ(x, Y(y)); if (z === null) return; if (only && !only(sget(x, Y(y), z))) return; sset(x, Y(y), z, c); };
  ellipsoid(-6, 73.5, 7.2, 2.7, 3.1, 2.4, P.black);
  ellipsoid(7, 73.5, 7, 2.7, 3.1, 2.4, P.black);
  ellipsoid(1.5, 68.6, 9.6, 4.2, 4.2, 3.6, P.clownRed); // nariz roja

  // ---------- escudo del pecho: el rombo navy es lo que hay que romper para que salga Pyro ----------
  const jerseyish = (c) => c === P.navy || c === P.white || c === P.gold;
  for (let y = 43; y <= 55; y++) for (let x = -6; x <= 6; x++) {
    const r = Math.hypot(x, y - 49);
    if (r <= 5.9) paintF(x, y, r > 4.7 ? P.gold : P.white, jerseyish);
  }
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    if (Math.abs(dx) + Math.abs(dy) > 4) continue;
    const x = dx, y = 49 + dy;
    paintF(x, y, P.navy, (c) => c === P.white);
    const z = frontZ(x, Y(y));
    if (z !== null && sget(x, Y(y), z) === P.navy) jVox.add((x - S.x0) + S.nx * (Y(y) + S.ny * (z - S.z0)));
  }
}

// trozos (chunks) de malla de la estatua
const CH = 16, NCX = Math.ceil(S.nx / CH), NCY = Math.ceil(S.ny / CH), NCZ = Math.ceil(S.nz / CH);
const statueGroup = new THREE.Group();
scene.add(statueGroup);
const chunkMeshes = new Map();
const dirty = new Set();
const ZERO3 = [0, 0, 0];
const statueSolid = (x, y, z) => sget(x, y, z) !== 0;
const GOLD_LIN = lin(0xffc928);
function statueColor(out, x, y, z, c) {
  const b = PAL[c];
  const v = c === P.skin ? 0.97 + 0.06 * hash3(x, y, z) : 0.92 + 0.15 * hash3(x, y, z);
  out[0] = b[0] * v; out[1] = b[1] * v; out[2] = b[2] * v;
  if (goldTint && y >= FY) { // Perfection: la estatua entera con un baño de oro
    const l = 0.35 + 0.65 * (out[0] * 0.3 + out[1] * 0.6 + out[2] * 0.1);
    out[0] = GOLD_LIN[0] * l * 1.3; out[1] = GOLD_LIN[1] * l * 1.3; out[2] = GOLD_LIN[2] * l * 1.3;
  }
}
function buildChunk(ci, cj, ck) {
  const key = ci + ',' + cj + ',' + ck;
  const old = chunkMeshes.get(key);
  if (old) { statueGroup.remove(old); old.geometry.dispose(); chunkMeshes.delete(key); }
  const lx0 = ci * CH, ly0 = cj * CH, lz0 = ck * CH;
  const lx1 = Math.min(lx0 + CH, S.nx), ly1 = Math.min(ly0 + CH, S.ny), lz1 = Math.min(lz0 + CH, S.nz);
  const geo = meshVoxels((cb) => {
    for (let lz = lz0; lz < lz1; lz++) for (let ly = ly0; ly < ly1; ly++) {
      const base = S.nx * (ly + S.ny * lz);
      for (let lx = lx0; lx < lx1; lx++) { const c = vox[base + lx]; if (c) cb(lx + S.x0, ly, lz + S.z0, c); }
    }
  }, statueSolid, statueColor, 1, ZERO3);
  if (geo) { const m = new THREE.Mesh(geo, voxMat); statueGroup.add(m); chunkMeshes.set(key, m); }
}
function markDirty(x, y, z) {
  figDirty = true;
  const lx = x - S.x0, lz = z - S.z0;
  for (const dx of [-1, 1]) for (const dy of [-1, 1]) for (const dz of [-1, 1]) {
    const ci = Math.floor((lx + dx) / CH), cj = Math.floor((y + dy) / CH), ck = Math.floor((lz + dz) / CH);
    if (ci < 0 || cj < 0 || ck < 0 || ci >= NCX || cj >= NCY || ck >= NCZ) continue;
    dirty.add(ci + ',' + cj + ',' + ck);
  }
}
function rebuildDirty() {
  let n = 0;
  for (const key of dirty) {
    const [a, b, c] = key.split(',').map(Number);
    buildChunk(a, b, c);
    dirty.delete(key);
    if (++n >= 14) break;
  }
  n = 0;
  for (const key of tDirty) {
    const [a, b] = key.split(',').map(Number);
    buildTChunk(a, b);
    tDirty.delete(key);
    if (++n >= 3) break;
  }
}

// =====================================================================
//  Terreno minecraftiano (bloques de 2 unidades, solo capa superior)
// =====================================================================
const TR = 100, HW = 2 * TR + 1;
const BEDROCK = -6; // el terreno no se puede excavar por debajo de esta altura (en bloques)
let sceneryTotal = 0, sceneryLeft = 0, achieved = false;
const HT = new Int16Array(HW * HW);
const PCX = -6, PCZ = 4; // centro del pedestal
function H(bx, bz) { bx = clamp(bx, -TR, TR); bz = clamp(bz, -TR, TR); return HT[bx + TR + HW * (bz + TR)]; }
function heightAt(x, z) { return H(Math.floor(x / 2), Math.floor(z / 2)) * 2; }
function computeH(bx, bz) {
  const wx = bx * 2 + 1, wz = bz * 2 + 1;
  const d = Math.hypot(wx - PCX, wz - PCZ);
  if (d < 78) return 0;
  const ramp = smooth(78, 150, d);
  const n = fbm(wx * 0.011 + 3.1, wz * 0.011 - 7.7);
  const m = fbm(wx * 0.04, wz * 0.04);
  return Math.round(ramp * (n * 27 - 7.5) + (m - 0.5) * 3 * ramp);
}
const TC = {
  plaza1: lin(0xb3aea8), plaza2: lin(0x9d9893), gravel: lin(0x8c857f), sand: lin(0xe3cf95), snow: lin(0xf6f7fb),
  stone: lin(0x8a8a8f), dirt: lin(0x8a5a36), grassSide: lin(0x6fae3f), g1: lin(0x6bb43c), g2: lin(0x4f9a35),
  bedrock: lin(0x3a3a3e), trunk: lin(0x6b4a2b), leaf1: lin(0x3f8f3a), leaf2: lin(0x2f7a30), cherry: lin(0xf3a6c6), cherry2: lin(0xe68ab3),
};
const nearWater = (x, z) => H(x + 1, z) < 0 || H(x - 1, z) < 0 || H(x, z + 1) < 0 || H(x, z - 1) < 0;
function terrainColor(out, x, y, z, c, fi, cy) {
  const h = H(x, z);
  const wx = x * 2 + 1, wz = z * 2 + 1;
  const d = Math.hypot(wx - PCX, wz - PCZ);
  const v = 0.9 + 0.2 * hash3(x, y * 3 + 1, z);
  let col;
  if (d < 68) col = (x + z) & 1 ? TC.plaza1 : TC.plaza2;
  else if (d < 76) col = TC.gravel;
  else if (h < 0 || (h === 0 && nearWater(x, z))) col = TC.sand;
  else if (h >= 12) col = fi === 2 || (y === h && cy === 1) ? TC.snow : TC.stone;
  else if (fi === 2) {
    const n = vnoise(wx * 0.045, wz * 0.045);
    out[0] = lerp(TC.g1[0], TC.g2[0], n) * v; out[1] = lerp(TC.g1[1], TC.g2[1], n) * v; out[2] = lerp(TC.g1[2], TC.g2[2], n) * v;
    return;
  } else if (y === h) col = cy === 1 ? TC.grassSide : TC.dirt;
  else col = h - y >= 3 ? TC.stone : TC.dirt;
  if (y <= BEDROCK) col = TC.bedrock;
  out[0] = col[0] * v; out[1] = col[1] * v; out[2] = col[2] * v;
}
// árboles en un mapa de bloques (clave numérica) y columnas que tienen árbol
const trees = new Map(), treeCols = new Set();
const tkey = (x, y, z) => ((x + 128) * 256 + (z + 128)) * 64 + (y + 16);
const ckey = (x, z) => (x + 128) * 256 + (z + 128);
const TREE_TOP = 46;
const terrainSolidB = (x, y, z) => y <= H(x, z) || trees.has(tkey(x, y, z));
// sólido del escenario en coordenadas de mundo (terreno, árboles o agua)
function sceneSolid(x, y, z) {
  if (y <= -0.6) return true;
  return terrainSolidB(Math.floor(x / 2), Math.floor(y / 2) + 1, Math.floor(z / 2));
}
function sceneColor(out, x, y, z, c, fi, cy) {
  if (!c) return terrainColor(out, x, y, z, c, fi, cy);
  const v = 0.88 + 0.24 * hash3(x, y, z);
  const col = c === 1 ? TC.trunk : c === 3 ? (hash3(z, y, x) < 0.5 ? TC.cherry : TC.cherry2) : hash3(z, y, x) < 0.5 ? TC.leaf1 : TC.leaf2;
  out[0] = col[0] * v; out[1] = col[1] * v; out[2] = col[2] * v;
}
const TCS = 25;
const tChunks = new Map(), tDirty = new Set();
function buildTChunk(cx, cz) {
  const key = cx + ',' + cz;
  const old = tChunks.get(key);
  if (old) { scene.remove(old); old.geometry.dispose(); tChunks.delete(key); }
  const geo = meshVoxels((cb) => {
    for (let z = cz; z < cz + TCS; z++) for (let x = cx; x < cx + TCS; x++) {
      const h = H(x, z);
      const mn = Math.min(H(x + 1, z), H(x - 1, z), H(x, z + 1), H(x, z - 1));
      for (let y = Math.min(mn + 1, h); y <= h; y++) cb(x, y, z, 0);
      if (treeCols.has(ckey(x, z))) for (let y = h + 1; y <= TREE_TOP; y++) { const c = trees.get(tkey(x, y, z)); if (c) cb(x, y, z, c); }
    }
  }, terrainSolidB, sceneColor, 2, [0, -2, 0]);
  if (geo) { const m = new THREE.Mesh(geo, voxMat); scene.add(m); tChunks.set(key, m); }
}
function markTDirty(bx, bz) {
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
    const x = bx + dx, z = bz + dz;
    if (x < -TR || z < -TR || x >= TR || z >= TR) continue;
    tDirty.add((Math.floor((x + TR) / TCS) * TCS - TR) + ',' + (Math.floor((z + TR) / TCS) * TCS - TR));
  }
}
function buildTerrain() {
  for (let bz = -TR; bz <= TR; bz++) for (let bx = -TR; bx <= TR; bx++) HT[bx + TR + HW * (bz + TR)] = computeH(bx, bz);
  // árboles (algunos cerezos rosas, muy minecraft)
  const put = (x, y, z, c) => { trees.set(tkey(x, y, z), c); treeCols.add(ckey(x, z)); };
  for (let bz = -TR + 3; bz < TR - 3; bz++) for (let bx = -TR + 3; bx < TR - 3; bx++) {
    const h = H(bx, bz);
    const d = Math.hypot(bx * 2 - PCX, bz * 2 - PCZ);
    if (d < 96 || h < 1 || h > 10 || nearWater(bx, bz) || hash3(bx * 7, 3, bz * 13) > 0.016) continue;
    const cherry = hash3(bx, 9, bz) < 0.25;
    const th = 3 + ((hash3(bx, 1, bz) * 3) | 0);
    for (let y = 1; y <= th; y++) put(bx, h + y, bz, 1);
    for (let dy = -1; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      if (dx * dx + dz * dz + dy * dy * 1.4 > 5.2 + hash3(bx + dx, dy, bz + dz) * 2) continue;
      if (!trees.has(tkey(bx + dx, h + th + dy, bz + dz))) put(bx + dx, h + th + dy, bz + dz, cherry ? 3 : 2);
    }
  }
  HT0 = HT.slice();
  trees0 = new Map(trees);
  // bloques de escenario destruibles: columnas (hasta la roca madre) + árboles; los bordes del mapa no cuentan
  sceneryTotal = trees.size;
  for (let bz = -TR + 1; bz < TR; bz++) for (let bx = -TR + 1; bx < TR; bx++) sceneryTotal += H(bx, bz) - BEDROCK;
  sceneryLeft = sceneryTotal;
  for (let cz = -TR; cz < TR; cz += TCS) for (let cx = -TR; cx < TR; cx += TCS) buildTChunk(cx, cz);

  const water = new THREE.Mesh(new THREE.PlaneGeometry(420, 420),
    new THREE.MeshLambertMaterial({ color: 0x3f86d8, emissive: 0x0b2244, transparent: true, opacity: 0.78 }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.6;
  scene.add(water);
}

// nubes cúbicas
const CLOUDS = 46;
const clouds = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
  // sin depthWrite: así el cartel del cielo (renderOrder mayor) se pinta siempre por delante de las nubes
  new THREE.MeshLambertMaterial({ color: 0xfff0e6, emissive: 0x6a4050, transparent: true, opacity: 0.88, depthWrite: false }), CLOUDS);
const cloudData = [];
for (let i = 0; i < CLOUDS; i++) cloudData.push({ x: rand(-420, 420), y: rand(175, 230), z: rand(-420, 420), sx: rand(20, 60), sz: rand(14, 40), sy: rand(5, 9) });
scene.add(clouds);
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
function updateClouds(dt) {
  for (let i = 0; i < CLOUDS; i++) {
    const c = cloudData[i];
    c.x += dt * 2.2;
    if (c.x > 440) c.x = -440;
    _m4.compose(_v.set(c.x, c.y, c.z), _q.identity(), _s.set(c.sx, c.sy, c.sz));
    clouds.setMatrixAt(i, _m4);
  }
  clouds.instanceMatrix.needsUpdate = true;
}

// =====================================================================
//  Azazel
// =====================================================================
function wingGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.25);
  s.lineTo(1.1, 1.05);
  s.lineTo(2.75, 1.42);
  s.lineTo(2.35, 0.4);
  s.quadraticCurveTo(2.05, 0.5, 1.8, -0.25);
  s.quadraticCurveTo(1.45, 0.25, 1.0, -0.45);
  s.quadraticCurveTo(0.55, 0.12, 0.12, -0.2);
  s.lineTo(0, 0.25);
  return new THREE.ShapeGeometry(s, 10);
}
function bone(a, b, mat) {
  const A = new THREE.Vector3(a[0], a[1], 0.01), B = new THREE.Vector3(b[0], b[1], 0.01);
  const len = A.distanceTo(B);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, len, 5), mat);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return m;
}
function buildAzazel() {
  const g = new THREE.Group();
  const skin = new THREE.MeshLambertMaterial({ color: 0x2e2b33, emissive: 0x120709 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x0f0e12 });
  const body = new THREE.Group();
  g.add(body);
  const arms = [], horns = [];
  const head = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 22), skin);
  head.scale.set(1.08, 0.97, 1);
  head.position.y = 1.85;
  body.add(head);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.42, 6, 14), skin);
  torso.position.y = 0.78;
  body.add(torso);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.3, 4, 8), skin);
    leg.position.set(s * 0.2, 0.22, 0.05);
    body.add(leg);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.34, 4, 8), skin);
    arm.position.set(s * 0.52, 0.85, -0.05);
    arm.rotation.z = s * 0.55;
    arm.userData.side = s;
    arms.push(arm);
    body.add(arm);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.62, 10), dark);
    horn.position.set(s * 0.5, 2.62, 0.05);
    horn.rotation.z = -s * 0.42;
    horns.push(horn);
    body.add(horn);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), new THREE.MeshPhongMaterial({ color: 0x050505, shininess: 90, specular: 0x777777 }));
    eye.scale.set(1, 1.28, 0.55);
    eye.position.set(s * 0.38, 1.95, -0.9);
    body.add(eye);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    shine.position.set(s * 0.38 + 0.08, 2.08, -1.02);
    body.add(shine);
  }
  const mouthMat = new THREE.MeshBasicMaterial({ color: 0x3a0505 });
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), mouthMat);
  mouth.scale.set(1.6, 0.6, 0.5);
  mouth.position.set(0, 1.38, -0.94);
  body.add(mouth);
  const mouthPt = new THREE.Object3D();
  mouthPt.position.set(0, 1.38, -1.25);
  body.add(mouthPt);

  const memb = new THREE.MeshLambertMaterial({ color: 0x2b1c2c, emissive: 0x1c0509, side: THREE.DoubleSide });
  const wgeo = wingGeometry();
  const wings = [];
  for (const s of [1, -1]) {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.3, 1.05, 0.3);
    const w = new THREE.Group();
    w.add(new THREE.Mesh(wgeo, memb));
    for (const [a, b] of [[[0, 0.25], [1.1, 1.05]], [[1.1, 1.05], [2.75, 1.42]], [[1.1, 1.05], [2.35, 0.4]], [[1.1, 1.05], [1.8, -0.25]], [[1.1, 1.05], [1.0, -0.45]]])
      w.add(bone(a, b, dark));
    w.scale.set(s * 1.15, 1.15, 1.15);
    pivot.add(w);
    pivot.userData.side = s;
    body.add(pivot);
    wings.push(pivot);
  }
  return { g, body, head, wings, arms, horns, skin, mouthMat, mouthPt };
}
const az = buildAzazel();
scene.add(az.g);

// =====================================================================
//  Partículas (fuegos artificiales, chispas)
// =====================================================================
class Particles {
  constructor(N) {
    this.N = N; this.cur = 0;
    this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 3);
    this.size = new Float32Array(N); this.alpha = new Float32Array(N);
    this.vel = new Float32Array(N * 3); this.life = new Float32Array(N); this.max = new Float32Array(N);
    this.drag = new Float32Array(N); this.grav = new Float32Array(N); this.s0 = new Float32Array(N); this.flag = new Uint8Array(N);
    const g = new THREE.BufferGeometry();
    const mk = (arr, n) => new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', mk(this.pos, 3));
    g.setAttribute('pcolor', mk(this.col, 3));
    g.setAttribute('psize', mk(this.size, 1));
    g.setAttribute('palpha', mk(this.alpha, 1));
    this.geo = g;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 500 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float psize; attribute float palpha; attribute vec3 pcolor; uniform float uScale;
        varying vec3 vC; varying float vA;
        void main(){ vC=pcolor; vA=palpha; vec4 mv=modelViewMatrix*vec4(position,1.0);
          gl_PointSize = palpha<=0.0 ? 0.0 : clamp(psize*uScale/-mv.z, 1.5, 90.0);
          gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vC; varying float vA;
        void main(){ vec2 p=gl_PointCoord-0.5; float d=length(p)*2.0; if(d>1.0) discard;
          float core=exp(-d*d*4.0); vec3 c=vC*core*1.4+vec3(1.0)*pow(core,6.0)*0.7;
          gl_FragColor=vec4(c, vA*core); }`,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
  }
  spawn(x, y, z, vx, vy, vz, r, g, b, life, size, drag = 1, grav = 6, flag = 0) {
    const i = this.cur; this.cur = (i + 1) % this.N;
    const i3 = i * 3;
    this.pos[i3] = x; this.pos[i3 + 1] = y; this.pos[i3 + 2] = z;
    this.vel[i3] = vx; this.vel[i3 + 1] = vy; this.vel[i3 + 2] = vz;
    this.col[i3] = r; this.col[i3 + 1] = g; this.col[i3 + 2] = b;
    this.life[i] = this.max[i] = life; this.s0[i] = size; this.drag[i] = drag; this.grav[i] = grav; this.flag[i] = flag;
    this.alpha[i] = 1; this.size[i] = size;
  }
  update(dt) {
    const { pos, vel, life, max, alpha, size, s0, drag, grav, flag, col } = this;
    for (let i = 0; i < this.N; i++) {
      if (life[i] <= 0) { if (alpha[i] !== 0) { alpha[i] = 0; size[i] = 0; } continue; }
      life[i] -= dt;
      const i3 = i * 3;
      const k = Math.exp(-drag[i] * dt);
      vel[i3] *= k; vel[i3 + 1] = vel[i3 + 1] * k - grav[i] * dt; vel[i3 + 2] *= k;
      pos[i3] += vel[i3] * dt; pos[i3 + 1] += vel[i3 + 1] * dt; pos[i3 + 2] += vel[i3 + 2] * dt;
      const t = Math.max(life[i], 0) / max[i];
      let a = Math.min(1, t * 1.8);
      if (flag[i] & 1) a *= Math.random() < 0.45 ? 1 : 0.15;
      alpha[i] = life[i] <= 0 ? 0 : a;
      size[i] = s0[i] * (0.45 + 0.55 * t);
      if (flag[i] & 2 && Math.random() < 0.3)
        this.spawn(pos[i3], pos[i3 + 1], pos[i3 + 2], vel[i3] * 0.05, vel[i3 + 1] * 0.05, vel[i3 + 2] * 0.05,
          col[i3] * 0.8, col[i3 + 1] * 0.7, col[i3 + 2] * 0.6, 0.55, s0[i] * 0.55, 2, 2, 0);
    }
    for (const n of ['position', 'pcolor', 'psize', 'palpha']) this.geo.attributes[n].needsUpdate = true;
  }
}
const particles = new Particles(isTouch ? 9000 : 14000);
scene.add(particles.points);

// =====================================================================
//  Audio sintetizado (WebAudio, sin ficheros)
// =====================================================================
const sfx = {
  ctx: null,
  init() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.9;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5;
    this.master.connect(comp); comp.connect(c.destination);
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = (9 * x) / (1 + 8 * Math.abs(x)); }
    this.dist = curve;
    // viento de vuelo (depende de la velocidad)
    const wn = this.noise(); this.windF = c.createBiquadFilter(); this.windF.type = 'lowpass'; this.windF.frequency.value = 300;
    this.windG = c.createGain(); this.windG.gain.value = 0;
    wn.connect(this.windF).connect(this.windG).connect(this.master); wn.start();
    // colchón ambiental muy suave
    const pad = c.createGain(); pad.gain.value = 0.022;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    for (const [f, type] of [[110, 'triangle'], [164.8, 'sine'], [220.6, 'sine'], [277.2, 'sine']]) {
      const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = rand(-6, 6); o.connect(lp); o.start();
    }
    const lfo = c.createOscillator(); lfo.frequency.value = 0.08; const lg = c.createGain(); lg.gain.value = 0.012;
    lfo.connect(lg).connect(pad.gain); lfo.start();
    lp.connect(pad).connect(this.master);
  },
  noise() { const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; return s; },
  env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  },
  osc(type, f0, f1, t, dur, peak, a = 0.01, dest) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    this.env(g, t, a, peak, dur);
    o.connect(g).connect(dest || this.master); o.start(t); o.stop(t + a + dur + 0.05);
  },
  burst(t, type, freq, q, dur, peak, a = 0.005, freqEnd) {
    const c = this.ctx, n = this.noise(), f = c.createBiquadFilter(), g = c.createGain();
    f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    this.env(g, t, a, peak, dur);
    n.connect(f).connect(g).connect(this.master); n.start(t, Math.random() * 1.5); n.stop(t + a + dur + 0.05);
  },
  ok() { return this.ctx && this.ctx.state === 'running'; },
  setWind(k) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.windG.gain.setTargetAtTime(0.02 + k * 0.16, t, 0.2);
    this.windF.frequency.setTargetAtTime(260 + k * 900, t, 0.2);
  },
  flap(k) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.burst(t, 'bandpass', 420 + k * 220, 0.9, 0.2, 0.13 + k * 0.06, 0.03);
    this.osc('sine', 120, 55, t, 0.14, 0.07, 0.01);
  },
  chargeStart(T) {
    if (!this.ok()) return;
    this.chargeStop();
    const c = this.ctx, t = c.currentTime;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.12);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(2200, t + T);
    const o1 = c.createOscillator(); o1.type = 'sawtooth'; o1.frequency.setValueAtTime(70, t); o1.frequency.exponentialRampToValueAtTime(240, t + T);
    const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.setValueAtTime(240, t); o2.frequency.exponentialRampToValueAtTime(980, t + T);
    const vib = c.createOscillator(); vib.frequency.value = 9; const vg = c.createGain(); vg.gain.value = 18; vib.connect(vg).connect(o2.frequency);
    o1.connect(lp); o2.connect(lp); lp.connect(g).connect(this.master);
    o1.start(t); o2.start(t); vib.start(t);
    this.charge = { g, nodes: [o1, o2, vib] };
  },
  chargeStop() {
    if (!this.charge) return;
    const t = this.ctx.currentTime;
    this.charge.g.gain.cancelScheduledValues(t);
    this.charge.g.gain.setTargetAtTime(0.0001, t, 0.03);
    for (const n of this.charge.nodes) n.stop(t + 0.2);
    this.charge = null;
  },
  chargeFull() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.osc('sine', 1320, 1320, t, 0.45, 0.12);
    this.osc('sine', 1980, 1980, t + 0.05, 0.4, 0.07);
  },
  fizzle() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.burst(t, 'bandpass', 1500, 1.5, 0.25, 0.08, 0.01, 300);
  },
  beam(dur) {
    if (!this.ok()) return;
    const c = this.ctx, t = c.currentTime;
    const out = c.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.5, t + 0.05);
    out.gain.setValueAtTime(0.5, t + dur - 0.3);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.1);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3000, t); lp.frequency.exponentialRampToValueAtTime(800, t + dur);
    const ws = c.createWaveShaper(); ws.curve = this.dist;
    const amp = c.createGain(); amp.gain.value = 0.7;
    const trem = c.createOscillator(); trem.frequency.value = 23; const tg = c.createGain(); tg.gain.value = 0.3; trem.connect(tg).connect(amp.gain);
    const o1 = c.createOscillator(); o1.type = 'sawtooth'; o1.frequency.setValueAtTime(140, t); o1.frequency.exponentialRampToValueAtTime(46, t + 0.3);
    const o2 = c.createOscillator(); o2.type = 'square'; o2.frequency.setValueAtTime(101, t); o2.frequency.exponentialRampToValueAtTime(34, t + 0.35);
    const n = this.noise(); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 750; bp.Q.value = 0.6;
    const ng = c.createGain(); ng.gain.value = 1.1;
    o1.connect(ws); o2.connect(ws); n.connect(bp).connect(ng).connect(ws);
    ws.connect(lp).connect(amp).connect(out).connect(this.master);
    for (const s of [o1, o2, n, trem]) { s.start(t); s.stop(t + dur + 0.2); }
    this.osc('sine', 300, 40, t, 0.5, 0.35, 0.005); // golpe inicial
  },
  impact(k = 1) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.burst(t, 'lowpass', 1100, 0.7, 0.35, 0.3 * k, 0.003, 200);
    this.osc('sine', 95, 38, t, 0.3, 0.25 * k, 0.003);
  },
  tok(k = 1) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.osc('triangle', rand(260, 520), rand(140, 200), t, 0.08, 0.06 * k, 0.002);
  },
  launch(k = 1) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    if (Math.random() < 0.6) this.osc('sine', rand(500, 700), rand(1500, 2100), t, rand(0.8, 1.2), 0.035 * k, 0.05);
    this.burst(t, 'bandpass', 3500, 0.8, 0.7, 0.05 * k, 0.02, 1500);
  },
  boom(k = 1, crackle = false) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.burst(t, 'lowpass', 1600, 0.6, 1.1, 0.55 * k, 0.004, 180);
    this.osc('sine', 75, 32, t, 0.6, 0.45 * k, 0.004);
    const n = crackle ? 26 : 8;
    for (let i = 0; i < n; i++) this.burst(t + 0.25 + Math.random() * (crackle ? 1.3 : 0.7), 'highpass', 2500 + Math.random() * 3000, 0.7, 0.035, 0.13 * k, 0.002);
  },
  itemDrop() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 6; i++) { const f = 900 + i * 260; this.osc('sine', f, f * 1.02, t + i * 0.05, 0.25, 0.05, 0.005); }
  },
  scribble() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 4; i++) this.burst(t + i * 0.07, 'bandpass', rand(2500, 4500), 2, 0.05, 0.08, 0.005);
  },
  pickup(k) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime, f = k ? 1175 : 660;
    this.osc('square', f, f, t, 0.07, 0.06, 0.003);
    this.osc('square', f * 1.5, f * 1.5, t + 0.07, 0.12, 0.06, 0.003);
  },
  fuse() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.burst(t, 'highpass', 3000, 0.7, 1.7, 0.05, 0.05);
  },
  secret() {
    // jingle de "has encontrado algo secreto"
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    [659.3, 830.6, 987.8, 1318.5].forEach((f, i) => this.osc('triangle', f, f, t + i * 0.11, 0.35, 0.1, 0.01));
    for (const f of [659.3, 987.8, 1318.5]) this.osc('sine', f, f, t + 0.5, 1.2, 0.05, 0.05);
  },
  locked() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.osc('square', 140, 90, t, 0.12, 0.08, 0.003);
    this.burst(t, 'lowpass', 600, 1, 0.1, 0.12, 0.002);
  },
  chestOpen() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.osc('sawtooth', 180, 320, t, 0.4, 0.04, 0.02);
    for (let i = 0; i < 8; i++) { const f = 1200 + i * 180; this.osc('sine', f, f, t + 0.3 + i * 0.05, 0.25, 0.05, 0.005); }
  },
  transform() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.osc('sawtooth', 110, 45, t, 1.2, 0.18, 0.05);
    this.burst(t, 'lowpass', 900, 0.8, 1.2, 0.3, 0.05, 150);
    for (const f of [220, 261.6, 329.6, 440]) this.osc('triangle', f, f, t + 0.6, 1.3, 0.06, 0.05);
  },
  build(k) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime, f = [262, 294, 330, 392, 440, 523, 587, 659][k % 8];
    this.osc('square', f, f * 1.5, t, 0.08, 0.05, 0.003);
    this.osc('triangle', f * 2, f * 2, t + 0.03, 0.1, 0.04, 0.003);
  },
  itemGet() {
    // fanfarria corta "has conseguido un objeto": coro grave + campanitas
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    const seq = [[196, 0], [246.9, 0.16], [293.7, 0.32], [392, 0.5]];
    for (const [f, d] of seq) {
      this.osc('sawtooth', f, f, t + d, 0.5, 0.05, 0.03);
      this.osc('triangle', f * 2, f * 2, t + d, 0.6, 0.08, 0.02);
    }
    for (const f of [392, 493.9, 587.3, 784]) this.osc('triangle', f, f, t + 0.68, 1.4, 0.07, 0.04);
    for (let i = 0; i < 8; i++) { const f = rand(2000, 3400); this.osc('sine', f, f, t + 0.7 + i * 0.06, 0.15, 0.03, 0.005); }
  },
  celebrate() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => { this.osc('triangle', f, f, t + i * 0.09, 0.3, 0.13, 0.01); this.osc('square', f, f, t + i * 0.09, 0.12, 0.025, 0.01); });
    for (const f of [523.25, 659.25, 783.99, 1046.5, 1318.5]) this.osc('triangle', f, f, t + 0.42, 1.1, 0.08, 0.02);
    this.osc('sawtooth', 300, 900, t + 0.4, 0.5, 0.03, 0.02); // matasuegras
    for (let i = 0; i < 12; i++) { const f = rand(1800, 3600); this.osc('sine', f, f, t + 0.5 + i * 0.07, 0.12, 0.03, 0.005); }
  },
};

// =====================================================================
//  Cubos con físicas
// =====================================================================
const CUBE_MAX = isTouch ? 1100 : 1600;
const cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), CUBE_MAX);
cubes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
cubes.frustumCulled = false;
const cb = {
  p: new Float32Array(CUBE_MAX * 3), v: new Float32Array(CUBE_MAX * 3), q: [], ax: [], w: new Float32Array(CUBE_MAX),
  state: new Uint8Array(CUBE_MAX), landed: new Uint8Array(CUBE_MAX), timer: new Float32Array(CUBE_MAX), cur: 0,
  touched: new Uint8Array(CUBE_MAX), gen: new Uint8Array(CUBE_MAX), // para la reacción en cadena del Hockey Stick
  size: new Float32Array(CUBE_MAX), fx: new Uint8Array(CUBE_MAX),
};
const _zero = new THREE.Matrix4().makeScale(0, 0, 0);
const _col = new THREE.Color();
for (let i = 0; i < CUBE_MAX; i++) {
  cb.q.push(new THREE.Quaternion()); cb.ax.push(new THREE.Vector3(0, 1, 0));
  cubes.setMatrixAt(i, _zero); cubes.setColorAt(i, _col.setRGB(1, 1, 1));
}
scene.add(cubes);
// rgb: color lineal; size: lado del cubo; fx: si al tocar el suelo lanza fuegos y mensaje (solo la estatua)
function spawnCube(x, y, z, rgb, vx, vy, vz, size = 1, fx = true, gen = 0) {
  const i = cb.cur; cb.cur = (i + 1) % CUBE_MAX;
  const i3 = i * 3;
  cb.p[i3] = x; cb.p[i3 + 1] = y; cb.p[i3 + 2] = z;
  cb.v[i3] = vx; cb.v[i3 + 1] = vy; cb.v[i3 + 2] = vz;
  cb.q[i].identity(); cb.ax[i].set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(); cb.w[i] = rand(3, 10);
  cb.state[i] = 1; cb.landed[i] = 0; cb.timer[i] = 0; cb.size[i] = size; cb.fx[i] = fx ? 1 : 0;
  cb.touched[i] = 0; cb.gen[i] = gen;
  const k = 0.92 + 0.15 * Math.random();
  cubes.setColorAt(i, _col.setRGB(rgb[0] * k, rgb[1] * k, rgb[2] * k));
  cubes.instanceColor.needsUpdate = true;
}
const _dq = new THREE.Quaternion();
function supportTop(x, bottom, z) {
  // devuelve la y de la superficie que hay justo debajo (suelo, agua o vóxel de la estatua) o null
  let g = heightAt(x, z);
  if (g < -0.6) g = -1.1;
  if (bottom <= g) return g;
  const fy = Math.floor(bottom);
  if (sget(Math.floor(x), fy, Math.floor(z))) { const t = fy + 1; if (bottom > t - 0.7) return t; }
  return null;
}
function updateCubes(dt) {
  for (let i = 0; i < CUBE_MAX; i++) {
    const st = cb.state[i];
    if (!st) continue;
    const i3 = i * 3;
    let x = cb.p[i3], y = cb.p[i3 + 1], z = cb.p[i3 + 2];
    const hs = cb.size[i] * 0.5;
    let scale = cb.size[i];
    if (st === 1) {
      cb.v[i3 + 1] -= 30 * dt;
      const px = x, pz = z;
      x += cb.v[i3] * dt; y += cb.v[i3 + 1] * dt; z += cb.v[i3 + 2] * dt;
      if (sget(Math.floor(x), Math.floor(y), Math.floor(z))) {
        const t = supportTop(x, y - hs, z);
        if (t === null) {
          // choca de lado con la estatua; con el Hockey Stick ese bloque también se rompe
          if (canChain(i)) { cb.touched[i]++; chainBreak(Math.floor(x), Math.floor(y), Math.floor(z), cb.gen[i]); }
          x = px; z = pz; cb.v[i3] *= -0.4; cb.v[i3 + 2] *= -0.4;
        }
      }
      if (cb.v[i3 + 1] <= 0) {
        const t = supportTop(x, y - hs, z);
        if (t !== null) {
          y = t + hs;
          // Hockey Stick: rompe lo que tiene debajo, cae al hueco y vuelve a romper (hasta 4 bloques por cubo)
          if (canChain(i)) { cb.touched[i]++; cb.timer[i] = time; chainLand(x, t, z, cb.gen[i]); }
          if (!cb.landed[i]) {
            cb.landed[i] = 1;
            if (cb.fx[i]) onCubeLand(x, y, z);
            else if (time - lastTok > 0.06) { lastTok = time; sfx.tok(distVol(x, y, z) * 1.3); }
          }
          cb.v[i3 + 1] = -cb.v[i3 + 1] * 0.3; cb.v[i3] *= 0.7; cb.v[i3 + 2] *= 0.7; cb.w[i] *= 0.6;
          if (cb.v[i3 + 1] < 2.2) {
            cb.v[i3 + 1] = 0;
            if (cb.v[i3] * cb.v[i3] + cb.v[i3 + 2] * cb.v[i3 + 2] < 1.5) { cb.state[i] = 2; cb.timer[i] = rand(6, 10); }
          }
        }
      }
      _dq.setFromAxisAngle(cb.ax[i], cb.w[i] * dt);
      cb.q[i].multiply(_dq);
    } else {
      cb.timer[i] -= dt;
      if (supportTop(x, y - hs - 0.05, z) === null) cb.state[i] = 1; // le han quitado el apoyo
      if (cb.timer[i] < 1) scale *= Math.max(cb.timer[i], 0);
      if (cb.timer[i] <= 0) { cb.state[i] = 0; cubes.setMatrixAt(i, _zero); continue; }
    }
    cb.p[i3] = x; cb.p[i3 + 1] = y; cb.p[i3 + 2] = z;
    _m4.compose(_v.set(x, y, z), cb.q[i], _s.set(scale, scale, scale));
    cubes.setMatrixAt(i, _m4);
  }
  cubes.instanceMatrix.needsUpdate = true;
}

// =====================================================================
//  Fuegos artificiales
// =====================================================================
const FW_COLS = [[1, 0.25, 0.2], [1, 0.8, 0.2], [0.3, 0.8, 1], [1, 0.35, 0.85], [0.5, 1, 0.35], [1, 1, 1], [1, 0.55, 0.15], [0.7, 0.4, 1], [0.3, 0.5, 1]];
const GOLD = [1, 0.75, 0.3];
const FW_KINDS = ['sphere', 'double', 'ring', 'willow', 'glitter', 'palm', 'heart', 'star', 'J', 'sphere', 'double'];
const rockets = [];
let lastFw = -1;
function launchRocket(x, y, z, force = false) {
  if (!force && (time - lastFw < 0.2 || rockets.length >= 12)) return;
  lastFw = time;
  const ty = Math.max(y + 45, rand(95, 170));
  const sp = rand(62, 78);
  rockets.push({ p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(rand(-6, 6), sp, rand(-6, 6)), t: 0, life: (ty - y) / sp, kind: pick(FW_KINDS), c1: pick(FW_COLS), c2: pick(FW_COLS) });
  sfx.launch(distVol(x, y, z));
}
function distVol(x, y, z) { return clamp(1 / (1 + Math.hypot(x - player.pos.x, y - player.pos.y, z - player.pos.z) / 90), 0.15, 1); }
function updateRockets(dt) {
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i];
    r.t += dt;
    r.p.addScaledVector(r.v, dt);
    for (let k = 0; k < 2; k++)
      particles.spawn(r.p.x, r.p.y, r.p.z, rand(-1.5, 1.5), rand(-6, -2), rand(-1.5, 1.5), 1, 0.7, 0.35, rand(0.3, 0.6), 1.3, 2, 4, 0);
    if (r.t >= r.life) { explode(r.p, r.kind, r.c1, r.c2); rockets.splice(i, 1); }
  }
}
const _ra = new THREE.Vector3(), _rb = new THREE.Vector3(), _rc = new THREE.Vector3();
function explode(p, kind, c1, c2) {
  const sp = (dx, dy, dz, s, c, life, size, drag, grav, flag) => {
    const j = rand(0.97, 1.03);
    particles.spawn(p.x, p.y, p.z, dx * s * j, dy * s * j, dz * s * j, c[0], c[1], c[2], life * rand(0.85, 1.15), size, drag, grav, flag);
  };
  const sphere = (n, s, c, life, size, drag, grav, flag) => {
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), th = i * 2.39996 + rand(0, 0.1);
      sp(Math.cos(th) * r, y, Math.sin(th) * r, s, c, life, size, drag, grav, flag);
    }
  };
  // plano orientado hacia la cámara para formas reconocibles
  const right = _ra.set(1, 0, 0).applyQuaternion(camera.quaternion), up = _rb.set(0, 1, 0);
  const planar = (pts, s, c) => {
    for (const [a, b] of pts) sp(right.x * a, b + rand(-0.03, 0.03), right.z * a, s, c, 2.1, 2.6, 1.6, 2.5, 0);
    sphere(30, 8, GOLD, 1.2, 1.6, 2, 3, 1);
  };
  const n = isTouch ? 0.75 : 1;
  switch (kind) {
    case 'double': sphere(110 * n, 34, c1, 1.8, 2.3, 1.3, 7, 0); sphere(70 * n, 16, c2, 1.6, 2.6, 1.3, 7, 0); break;
    case 'ring': {
      _rc.set(rand(-1, 1), rand(0.2, 1), rand(-1, 1)).normalize();
      const a = new THREE.Vector3().crossVectors(_rc, up).normalize(), b = new THREE.Vector3().crossVectors(_rc, a);
      for (let i = 0; i < 100 * n; i++) { const t = (i / (100 * n)) * Math.PI * 2; sp(a.x * Math.cos(t) + b.x * Math.sin(t), a.y * Math.cos(t) + b.y * Math.sin(t), a.z * Math.cos(t) + b.z * Math.sin(t), 34, c1, 1.9, 2.6, 1.3, 6, 0); }
      sphere(40 * n, 10, c2, 1.4, 2, 1.5, 6, 1);
      break;
    }
    case 'willow': sphere(150 * n, 24, GOLD, 3.4, 2.1, 0.9, 10, 2); break;
    case 'glitter': sphere(150 * n, 28, [1, 1, 0.9], 2.3, 2.1, 1.4, 8, 1); sphere(40 * n, 14, c1, 1.6, 2.4, 1.4, 7, 0); break;
    case 'palm': for (let i = 0; i < 9; i++) { const t = (i / 9) * Math.PI * 2; sp(Math.cos(t) * 0.8, rand(0.3, 0.7), Math.sin(t) * 0.8, 34, c1, 2.3, 4, 1, 9, 2); } sphere(30, 12, GOLD, 1, 2, 2, 5, 1); break;
    case 'heart': {
      const pts = [];
      for (let i = 0; i < 70 * n; i++) { const t = (i / (70 * n)) * Math.PI * 2; pts.push([(16 * Math.sin(t) ** 3) / 16, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]); }
      planar(pts, 30, [1, 0.3, 0.55]);
      break;
    }
    case 'star': {
      const pts = [], V = [];
      for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.42 : 1; V.push([Math.cos(a) * r, Math.sin(a) * r]); }
      for (let i = 0; i < 10; i++) { const A = V[i], B = V[(i + 1) % 10]; for (let k = 0; k < 8; k++) pts.push([lerp(A[0], B[0], k / 8), lerp(A[1], B[1], k / 8)]); }
      planar(pts, 30, c1);
      break;
    }
    case 'J': {
      const pts = [];
      for (let k = 0; k <= 10; k++) pts.push([lerp(-0.25, 0.75, k / 10), 1]);
      for (let k = 0; k <= 14; k++) pts.push([0.35, lerp(1, -0.45, k / 14)]);
      for (let k = 0; k <= 14; k++) { const a = -(k / 14) * Math.PI; pts.push([0.35 * Math.cos(a), -0.45 + 0.4 * Math.sin(a)]); }
      planar(pts.map(([a, b]) => [a - 0.1, b * 0.9]), 28, [1, 0.85, 0.25]);
      break;
    }
    default: sphere(160 * n, 30, c1, 1.9, 2.4, 1.3, 7, 0);
  }
  fwLight.position.copy(p);
  fwLight.color.setRGB(c1[0], c1[1], c1[2]);
  fwLight.intensity = 6;
  sfx.boom(distVol(p.x, p.y, p.z), kind === 'glitter' || kind === 'willow' || kind === 'palm');
}

// =====================================================================
//  Mensaje "¡ERES UN CRACK, JOEL!"
// =====================================================================
const msgEl = document.getElementById('msg');
let msgActive = false;

// versión en world space: un cartel gigante en el cielo, sobre el horizonte
const skyMsg = (() => {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 512;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: 0 });
  const s = new THREE.Sprite(mat);
  s.visible = false;
  s.renderOrder = 5;
  scene.add(s);
  return { cv, tex, mat, s, t: -1, base: new THREE.Vector3() };
})();
function drawSkyMsg() {
  const g = skyMsg.cv.getContext('2d');
  g.clearRect(0, 0, 1024, 512);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const line = (txt, y, size, fill, stroke) => {
    g.font = `${size}px 'Pixelify Sans', sans-serif`;
    g.shadowColor = 'rgba(255,90,30,0.95)'; g.shadowBlur = 45;
    g.lineWidth = size * 0.16; g.strokeStyle = stroke; g.strokeText(txt, 512, y);
    g.shadowBlur = 0; g.fillStyle = fill; g.fillText(txt, 512, y);
  };
  const fit = (txt, max) => { let s = max; g.font = `${s}px 'Pixelify Sans', sans-serif`; while (g.measureText(txt).width > 940 && s > 30) { s -= 4; g.font = `${s}px 'Pixelify Sans', sans-serif`; } return s; };
  const r1 = t('dimension.phrase.1'), r2 = t('dimension.phrase.2');
  line(r1, 165, fit(r1, 150), '#ffe066', '#7a1a00');
  const grad = g.createLinearGradient(0, 250, 0, 430);
  grad.addColorStop(0, '#ffffff'); grad.addColorStop(1, '#ffc93a');
  line(r2, 350, fit(r2, 150), grad, '#b3330e');
  skyMsg.tex.needsUpdate = true;
}
drawSkyMsg();
if (document.fonts) document.fonts.load("100px 'Pixelify Sans'").then(drawSkyMsg).catch(() => {});
function showSkyMsg() {
  // delante de donde mira el jugador, muy lejos y algo elevado sobre el horizonte
  const yaw = player.yaw, el = clamp(player.pitch, 0.05, 0.3) + 0.12, D = 520;
  skyMsg.base.set(camera.position.x - Math.sin(yaw) * Math.cos(el) * D, camera.position.y + Math.sin(el) * D, camera.position.z - Math.cos(yaw) * Math.cos(el) * D);
  skyMsg.t = 0;
  skyMsg.s.visible = true;
}
function updateSkyMsg(dt) {
  if (skyMsg.t < 0) return;
  const t = (skyMsg.t += dt);
  if (t >= 10) { skyMsg.t = -1; skyMsg.s.visible = false; return; }
  const W = 330;
  let k = 1, a = 1, rise = 0;
  if (t < 0.9) { const x = t / 0.9, c = 2.2; k = 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); a = Math.min(1, x * 2); } // easeOutBack
  if (t > 9) { const x = t - 9; a = 1 - x; k = 1 + x * 0.35; rise = x * 60; }
  skyMsg.mat.opacity = a;
  skyMsg.mat.rotation = Math.sin(t * 1.3) * 0.03;
  skyMsg.s.scale.set(W * k, W * 0.5 * k, 1);
  skyMsg.s.position.copy(skyMsg.base).y += Math.sin(t * 1.6) * 6 + rise;
}
function letters(text, start) {
  const esc = (ch) => (ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '&' ? '&amp;' : ch);
  return [...text].map((ch, i) => (ch === ' ' ? '<span class="sp"></span>' : `<span class="l" style="--i:${start + i}">${esc(ch)}</span>`)).join('');
}
function showMessage() {
  // sale al conseguir una marca o un objeto; si ya está en pantalla no se repite
  if (msgActive) return;
  msgActive = true;
  msgEl.className = '';
  const r1 = t('dimension.phrase.1'), r2 = t('dimension.phrase.2');
  msgEl.innerHTML = `<div class="row r1">${letters(r1, 0)}</div><div class="row r2">${letters(r2, r1.length)}</div>`;
  void msgEl.offsetWidth;
  msgEl.className = 'show';
  showSkyMsg();
  sfx.celebrate();
  // salva de cohetes en sintonía con el mensaje
  for (let i = 0; i < 6; i++) setTimeout(() => {
    const a = rand(0, Math.PI * 2), r = rand(45, 75);
    launchRocket(PCX + Math.cos(a) * r, 0.5, PCZ + Math.sin(a) * r, true);
  }, i * 160);
  setTimeout(() => { msgEl.className = 'show out'; }, 9100);
  setTimeout(() => { msgEl.className = ''; msgEl.innerHTML = ''; msgActive = false; }, 10000);
}
let lastTok = 0;
function onCubeLand(x, y, z) {
  if (time - lastTok > 0.045) { lastTok = time; sfx.tok(distVol(x, y, z)); }
  launchRocket(x, y, z);
}

// =====================================================================
//  Jugador, cámara y controles
// =====================================================================
const player = { pos: new THREE.Vector3(0, 58, 128), vel: new THREE.Vector3(), yaw: 0, pitch: 0.24 };
const input = { keys: {}, fireHeld: false, joyX: 0, joyY: 0, vert: 0 };
let started = false, time = 0, flapPhase = 0, shake = 0;
const fwd = new THREE.Vector3(), right = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

function look(dx, dy, k) {
  player.yaw -= dx * k;
  player.pitch = clamp(player.pitch - dy * k, -1.35, 1.35);
}
function collides(p) {
  const cx = p.x, cy = p.y + 1.3, cz = p.z, r = 1.15;
  const pts = [[0, 0, 0], [r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0], [0, 0, r], [0, 0, -r]];
  for (const o of pts) {
    const x = cx + o[0], y = cy + o[1], z = cz + o[2];
    if (sget(Math.floor(x), Math.floor(y), Math.floor(z)) || trees.has(tkey(Math.floor(x / 2), Math.floor(y / 2) + 1, Math.floor(z / 2)))) return true;
  }
  return false;
}
let moveF = 0, moveS = 0;
function updatePlayer(dt) {
  const k = input.keys;
  if (k.ArrowLeft) player.yaw += 1.8 * dt;
  if (k.ArrowRight) player.yaw -= 1.8 * dt;
  const cp = Math.cos(player.pitch);
  fwd.set(-Math.sin(player.yaw) * cp, Math.sin(player.pitch), -Math.cos(player.yaw) * cp);
  right.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  moveF = clamp((k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + input.joyY, -1, 1);
  moveS = clamp((k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + input.joyX, -1, 1);
  const mv = clamp((k.Space || k.KeyE ? 1 : 0) - (k.ShiftLeft || k.ShiftRight || k.KeyC ? 1 : 0) + input.vert, -1, 1);
  const des = _v.set(0, 0, 0).addScaledVector(fwd, moveF).addScaledVector(right, moveS).addScaledVector(UP, mv);
  if (des.lengthSq() > 1) des.normalize();
  des.multiplyScalar(26 * speedMul);
  player.vel.lerp(des, 1 - Math.exp(-dt * 3.2));
  const p = player.pos;
  for (const ax of ['x', 'y', 'z']) {
    const old = p[ax];
    p[ax] += player.vel[ax] * dt;
    if (collides(p)) { p[ax] = old; player.vel[ax] = 0; }
  }
  const gy = Math.max(heightAt(p.x, p.z), -0.6) + 0.6;
  if (p.y < gy) { p.y = gy; player.vel.y = Math.max(0, player.vel.y); }
  p.x = clamp(p.x, -185, 185); p.z = clamp(p.z, -185, 185); p.y = Math.min(p.y, 290);
}
const camTarget = new THREE.Vector3(), camDes = new THREE.Vector3();
function updateCamera(dt, snap = false) {
  camTarget.copy(player.pos).y += 1.6;
  const D = isTouch && innerWidth < innerHeight ? 12 : 11;
  camDes.copy(player.pos).addScaledVector(fwd, -D).y += 4.6;
  // que la cámara no se meta dentro de la estatua ni del suelo
  const steps = 14;
  for (let i = 1; i <= steps; i++) {
    _v.lerpVectors(camTarget, camDes, i / steps);
    if (sget(Math.floor(_v.x), Math.floor(_v.y), Math.floor(_v.z)) || _v.y < heightAt(_v.x, _v.z) + 0.5) {
      camDes.lerpVectors(camTarget, camDes, Math.max(0, (i - 1.5) / steps));
      break;
    }
  }
  if (snap) camera.position.copy(camDes);
  else camera.position.lerp(camDes, 1 - Math.exp(-dt * 14));
  camera.rotation.set(player.pitch, player.yaw, 0);
  if (shake > 0) {
    camera.position.x += rand(-1, 1) * shake;
    camera.position.y += rand(-1, 1) * shake;
    camera.rotation.z += rand(-1, 1) * shake * 0.02;
  }
}
let prevFlapSin = 0;
function updateAzazel(dt) {
  const speed = player.vel.length();
  const freq = 2.6 + (speed / 26) * 2.2;
  flapPhase += dt * Math.PI * 2 * freq;
  const s = Math.sin(flapPhase);
  if (prevFlapSin > 0 && s <= 0) sfx.flap(speed / 26);
  prevFlapSin = s;
  az.g.position.copy(player.pos);
  az.g.position.y += -s * 0.14;
  az.g.rotation.y = player.yaw;
  const b = az.body.rotation;
  b.x = lerp(b.x, player.pitch * 0.35 - moveF * 0.28, 1 - Math.exp(-dt * 6));
  b.z = lerp(b.z, -moveS * 0.4, 1 - Math.exp(-dt * 6));
  for (const w of az.wings) {
    const side = w.userData.side;
    const flap = s * 0.8 + 0.12;
    w.rotation.set(0, side * -0.35, side * flap);
  }
  sfx.setWind(Math.min(1, speed / 26));
}

// =====================================================================
//  Brimstone
// =====================================================================
const CHARGE_T = 1.0, BEAM_DUR = 1.7, BEAM_N = 36, BEAM_L = 280;
const ringFg = document.querySelector('#ring .fg'), fireFg = document.querySelector('#fire .fg');
const beam = { state: 'idle', charge: 0, t: 0, dur: BEAM_DUR, carveT: 0, pts: Array.from({ length: BEAM_N + 1 }, () => new THREE.Vector3()), meshes: [] };
// capas: halo aditivo, cuerpo rojo sólido (se lee bien sobre el cielo claro) y núcleo brillante
for (const [color, op, r, blending, order] of [[0xff2a1a, 0.35, 2.4, THREE.AdditiveBlending, 1], [0xd8100a, 0.92, 1.15, THREE.NormalBlending, 2], [0xffe2d6, 1, 0.42, THREE.AdditiveBlending, 3]]) {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  m.userData.r = r; m.visible = false; m.frustumCulled = false; m.renderOrder = order;
  scene.add(m); beam.meshes.push(m);
}
const glowTex = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, 'rgba(255,200,170,0.85)');
  gr.addColorStop(0.55, 'rgba(255,50,20,0.3)'); gr.addColorStop(1, 'rgba(255,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const mkSprite = (color) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.visible = false; scene.add(s); return s; };
const orb = mkSprite(0xff3a22), impactS = mkSprite(0xff5a30);
const mouthW = new THREE.Vector3(), aimP = new THREE.Vector3(), beamDir = new THREE.Vector3();

function setChargeUI(k) {
  ringFg.style.strokeDashoffset = 150.8 * (1 - k);
  fireFg.style.strokeDashoffset = 276.5 * (1 - k);
  document.body.classList.toggle('full', k >= 1);
}
function solidAt(x, y, z) { return sget(Math.floor(x), Math.floor(y), Math.floor(z)) !== 0; }
function computeAim() {
  const o = camera.position;
  _rc.set(0, 0, -1).applyQuaternion(camera.quaternion);
  for (let d = 2; d < 420; d += 0.7) {
    const x = o.x + _rc.x * d, y = o.y + _rc.y * d, z = o.z + _rc.z * d;
    if (d > 9 && (solidAt(x, y, z) || sceneSolid(x, y, z))) return aimP.set(x, y, z);
  }
  return aimP.copy(o).addScaledVector(_rc, 420);
}
function trace(pts) {
  const p = new THREE.Vector3();
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], len = a.distanceTo(b), steps = Math.max(1, Math.ceil(len / 0.5));
    for (let s = 1; s <= steps; s++) {
      p.lerpVectors(a, b, s / steps);
      if (buildMode) return null; // con The Tower? el rayo no choca con nada: lo atraviesa todo (ver restoreAlong)
      if (solidAt(p.x, p.y, p.z)) return { i, p, kind: 'statue' };
      if (sceneSolid(p.x, p.y, p.z)) return { i, p, kind: 'ground' };
    }
  }
  return null;
}
let lastImpactSnd = 0;
function carve(c, dir, R = 3.4 * beamScale * needleMul) {
  const R2 = R * R, cx = Math.floor(c.x), cy = Math.floor(c.y), cz = Math.floor(c.z);
  const RI = Math.ceil(R) + 1;
  const removed = [];
  let roomHit = false;
  for (let dz = -RI; dz <= RI; dz++) for (let dy = -RI; dy <= RI; dy++) for (let dx = -RI; dx <= RI; dx++) {
    const x = cx + dx, y = cy + dy, z = cz + dz;
    if (dx * dx + dy * dy + dz * dz > R2 + (hash3(x, y, z) - 0.5) * 5) continue;
    const v = sget(x, y, z);
    if (!v) continue;
    sset(x, y, z, 0);
    markDirty(x, y, z);
    removed.push(x, y, z, v);
    zoneRemoved(y, v);
    if (y >= FY) {
      figureLeft--;
      if (y >= HEAD_Y) headLeft--;
      if (jVox.has(x - S.x0 + S.nx * (y + S.ny * (z - S.z0)))) jLeft--;
    }
    else {
      // la plataforma: a veces suelta bombas, y dentro esconde la sala secreta
      if (inRoomBox(x, y, z)) roomHit = true;
      if (Math.random() < BOMB_CHANCE) dropBomb(x + 0.5, y + 0.5, z + 0.5);
    }
  }
  if (roomHit && !roomOpen) openRoom();
  if (!keySpawned && headLeft < headTotal * 0.65) spawnKey(); // con un buen bocado a la cabeza cae la llave
  checkZones();
  checkJ();
  if (!towerSpawned && figureLeft <= figureTotal * 0.01) collapseFigure();
  const n = removed.length / 4;
  if (!n) return;
  const take = Math.min(n, isTouch ? 20 : 28), step = n / take;
  for (let k = 0; k < take; k++) {
    const j = Math.min(n - 1, Math.floor(k * step + Math.random() * step)) * 4;
    const x = removed[j] + 0.5, y = removed[j + 1] + 0.5, z = removed[j + 2] + 0.5;
    _rb.set(x - c.x, y - c.y, z - c.z).normalize().multiplyScalar(rand(5, 12)).addScaledVector(dir, rand(3, 9));
    spawnCube(x, y, z, PAL[removed[j + 3]], _rb.x, _rb.y + rand(3, 9), _rb.z);
  }
  if (time - lastImpactSnd > 0.13) { lastImpactSnd = time; sfx.impact(distVol(c.x, c.y, c.z) * 1.4); }
}

// el escenario también se rompe: baja la altura de las columnas dentro de la esfera y quita bloques de árbol
// el primer Mega Brimstone sale con 0,02% por bloque; luego 0,005% y 0,0025% (0,01% / multiplicador)
let itemChance = 0.0002;
function setH(bx, bz, v) { if (bx > -TR && bz > -TR && bx < TR && bz < TR) HT[bx + TR + HW * (bz + TR)] = v; }
function carveTerrain(c, dir, R = 4.2 * beamScale * needleMul) {
  const R2 = R * R;
  const removed = [], tmp = [0, 0, 0];
  const bx0 = Math.floor((c.x - R) / 2), bx1 = Math.floor((c.x + R) / 2);
  const bz0 = Math.floor((c.z - R) / 2), bz1 = Math.floor((c.z + R) / 2);
  const by0 = Math.floor((c.y - R) / 2), by1 = Math.floor((c.y + R) / 2) + 1;
  for (let bz = bz0; bz <= bz1; bz++) for (let bx = bx0; bx <= bx1; bx++) {
    if (bx <= -TR || bz <= -TR || bx >= TR || bz >= TR) continue;
    const d2 = (bx * 2 + 1 - c.x) ** 2 + (bz * 2 + 1 - c.z) ** 2;
    if (d2 > R2) continue;
    const yb = c.y - Math.sqrt(R2 - d2);
    const h = H(bx, bz), nh = Math.max(BEDROCK, Math.min(h, Math.floor(yb / 2)));
    let changed = false;
    if (nh < h) {
      for (let y = nh + 1; y <= h; y++) { terrainColor(tmp, bx, y, bz, 0, y === h ? 2 : 0, 1); removed.push([bx, y, bz, tmp.slice()]); }
      sceneryLeft -= h - nh;
      setH(bx, bz, nh);
      changed = true;
    }
    if (treeCols.has(ckey(bx, bz))) for (let y = by0; y <= by1; y++) {
      const k = tkey(bx, y, bz), tc = trees.get(k);
      if (!tc || d2 + (y * 2 - 1 - c.y) ** 2 > R2) continue;
      sceneColor(tmp, bx, y, bz, tc);
      removed.push([bx, y, bz, tmp.slice()]);
      trees.delete(k);
      sceneryLeft--;
      changed = true;
    }
    if (changed) markTDirty(bx, bz);
  }
  hitHatch(c, R);
  if (!removed.length) return;
  if (!achieved && sceneryLeft <= sceneryTotal * 0.01) finishScenery();
  for (const r of removed) if (!items.some((i) => i.kind === 'brim') && beamScale < 8 && Math.random() < itemChance) spawnItem(r[0] * 2 + 1, r[2] * 2 + 1);
  const take = Math.min(removed.length, isTouch ? 7 : 10);
  for (let k = 0; k < take; k++) {
    const r = removed[(Math.random() * removed.length) | 0];
    const x = r[0] * 2 + 1, y = r[1] * 2 - 1, z = r[2] * 2 + 1;
    _rb.set(x - c.x, Math.abs(y - c.y) + 1, z - c.z).normalize().multiplyScalar(rand(6, 13)).addScaledVector(dir, rand(2, 6));
    spawnCube(x, y + 1.5, z, r[3], _rb.x, _rb.y + rand(5, 11), _rb.z, 2, false);
  }
  if (time - lastImpactSnd > 0.13) { lastImpactSnd = time; sfx.impact(distVol(c.x, c.y, c.z) * 1.2); }
}

// con el 99% del escenario arrasado, lo que queda (rincones inalcanzables) cae solo y salta el logro
function finishScenery() {
  achieved = true;
  for (let bz = -TR + 1; bz < TR; bz++) for (let bx = -TR + 1; bx < TR; bx++) setH(bx, bz, BEDROCK);
  trees.clear();
  for (let cz = -TR; cz < TR; cz += TCS) for (let cx = -TR; cx < TR; cx += TCS) tDirty.add(cx + ',' + cz);
  sceneryLeft = 0;
  sfx.celebrate();
  for (let i = 0; i < 10; i++) setTimeout(() => { const a = rand(0, Math.PI * 2), r = rand(20, 90); launchRocket(player.pos.x + Math.cos(a) * r, -0.6, player.pos.z + Math.sin(a) * r, true); }, i * 180);
  mark('razed');
}
const achEl = document.getElementById('ach');
function showAchievement(title) {
  achEl.querySelector('.title').textContent = title;
  achEl.className = '';
  void achEl.offsetWidth;
  achEl.className = 'show';
  sfx.celebrate();
  setTimeout(() => sfx.itemGet(), 700);
  for (let i = 0; i < 14; i++) setTimeout(() => {
    const a = rand(0, Math.PI * 2), r = rand(20, 90);
    launchRocket(player.pos.x + Math.cos(a) * r, Math.max(heightAt(player.pos.x, player.pos.z), -0.6), player.pos.z + Math.sin(a) * r, true);
  }, i * 180);
}

// =====================================================================
//  Item: Mega Brimstone (guiño a los pedestales de Isaac)
// =====================================================================
let beamScale = 1;
let needleMul = 1; // Needle Strike: multiplica el radio del rayo (1 si no lo tienes)
// grosor visual exagerado: con el objeto el rayo se ve muchísimo más gordo que su radio de destrucción
const beamVis = () => (beamScale * needleMul > 1 ? beamScale * needleMul * 1.75 : 1);
const pixTex = (rows, pal) => {
  const cv = document.createElement('canvas'); cv.width = rows[0].length; cv.height = rows.length;
  const g = cv.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false;
  return t;
};
const itemTex = pixTex([
  '...K.......K...',
  '..KK.......KK..',
  '..KXXX...XXXK..',
  '.XRRRRX.XRRRRX.',
  'XRRWWRRXRRRRRDX',
  'XRWWRRRRRRRRRDX',
  'XRWRRRRRRRRRRDX',
  'XRRRRRRRRRRRDDX',
  '.XRRRRRRRRRDDX.',
  '..XRRRRRRRDDX..',
  '...XRRRRRDDX...',
  '....XRRRDDX....',
  '.....XRDDX.....',
  '......XDX......',
  '.......X.......',
], { X: '#1a0405', K: '#111', R: '#d01818', D: '#8a0b0b', W: '#ffb0a0' });
// carta "The Tower?" (la torre invertida): se dibuja derecha y se le dan la vuelta a las filas
const TOWER_ROWS = [
  'OOOOOOOOOOOO',
  'OCCCCCCCCCCO',
  'OCNNNNYNNNCO',
  'OCNNNYYNNNCO',
  'OCNNNNYNRNCO',
  'OCNNRGGGRNCO',
  'OCNNGDGDGNCO',
  'OCNNGGGGGNCO',
  'OCNNGKGGGNCO',
  'OCNNGGGKGNCO',
  'OCNNGGGGGNCO',
  'OCNGGGKGGGCO',
  'OCBBBBBBBBCO',
  'OCCCCCCCCCCO',
  'OCCYYCCYYCCO',
  'OOOOOOOOOOOO',
];
const TOWER_PAL = { O: '#2b1a12', C: '#f1e4c3', N: '#24204a', Y: '#ffd23f', G: '#a3a3a3', D: '#5a5a5a', R: '#ff5a1f', K: '#111', B: '#6b4a2b' };
const towerTex = pixTex([...TOWER_ROWS].reverse(), TOWER_PAL); // The Tower? (invertida)
const towerUpTex = pixTex(TOWER_ROWS, TOWER_PAL); // The Tower (derecha)
const bombTex = pixTex([
  '......Y.Y..',
  '.....Y.Y...',
  '.....KK....',
  '...KKKKKK..',
  '..KKGKKKKK.',
  '.KKGGKKKKKK',
  '.KKGKKKKKKK',
  '.KKKKKKKKKK',
  '.KKKKKKKKKK',
  '..KKKKKKKK.',
  '...KKKKKK..',
], { K: '#2a2a30', G: '#80808c', Y: '#ffcf40' });
const keyTex = pixTex([
  '.OOO........',
  'OYYYO.......',
  'OY.YOOOOOOOO',
  'OY.YYYYYYYYO',
  'OYYYOOOYOYOO',
  '.OOO..OYOYO.',
  '......OOOOO.',
], { O: '#5a3a00', Y: '#ffd23f' });
const chestTex = pixTex([
  'OOOOOOOOOOOO',
  'OYYYYYYYYYYO',
  'OYDDDDDDDDYO',
  'OOOOOOOOOOOO',
  'OYYYYKKYYYYO',
  'OYDDDKKDDDYO',
  'OYDDDDDDDDYO',
  'OYYYYYYYYYYO',
  'OOOOOOOOOOOO',
], { O: '#3a2400', Y: '#ffd23f', D: '#c8901c', K: '#222' });
const spoonTex = pixTex([
  '.......OOO..',
  '......OLLPO.',
  '......OLPPO.',
  '.......OPO..',
  '......OPO...',
  '.....OPO....',
  '....OPO.....',
  '...OPO......',
  '..OPO.......',
  '.OPO........',
  'OPO.........',
  'OO..........',
], { O: '#2a0b4a', P: '#8e44ff', L: '#e2c8ff' });
const ITEMS = {
  brim: { mat: new THREE.SpriteMaterial({ map: itemTex, transparent: true, fog: false }), sx: 3.2, sy: 3.2, glow: 0xff3020, pillar: 0xff5a3a },
  tower: { mat: new THREE.SpriteMaterial({ map: towerTex, transparent: true, fog: false }), sx: 2.7, sy: 3.6, glow: 0xffc030, pillar: 0xffd060 },
  towerUp: { mat: new THREE.SpriteMaterial({ map: towerUpTex, transparent: true, fog: false }), sx: 2.7, sy: 3.6, glow: 0xff5020, pillar: 0xff7040 },
  spoon: { mat: new THREE.SpriteMaterial({ map: spoonTex, transparent: true, fog: false }), sx: 2.8, sy: 2.8, glow: 0xa050ff, pillar: null },
};
const items = [];
let buildMode = false;
let towerBeam = false; // carta The Tower (derecha) cogida: el rayo dura el doble, sale recto y el Spoon Bender no actúa
function spawnItem(x, z, kind = 'brim', gy = Math.max(heightAt(x, z), -0.6)) {
  const def = ITEMS[kind];
  const g = new THREE.Group();
  g.position.set(x, gy, z);
  const stone = new THREE.MeshLambertMaterial({ color: 0x8d8780 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 3.2), stone); base.position.y = 0.8;
  const top = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.5, 3.8), new THREE.MeshLambertMaterial({ color: 0xa39d95 })); top.position.y = 1.85;
  const spr = new THREE.Sprite(def.mat); spr.scale.set(def.sx, def.sy, 1); spr.position.y = 4.2;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: def.glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  glow.scale.setScalar(7); glow.position.y = 4.2;
  const pillarMat = new THREE.MeshBasicMaterial({ color: def.pillar, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.2, 160, 12, 1, true), pillarMat); pillar.position.y = 82;
  pillar.visible = !!def.pillar; // el de la sala secreta no lleva columna de luz
  g.add(base, top, glow, spr, pillar);
  scene.add(g);
  const it = { kind, t: 0, group: g, spr, glow, pillar, pos: new THREE.Vector3(x, gy + 4.2, z) };
  items.push(it);
  sfx.itemDrop();
  return it;
}
const streakEl = document.getElementById('streak');
let holdT = 0;
const heldSpr = new THREE.Sprite(ITEMS.brim.mat);
heldSpr.position.y = 3.6; heldSpr.visible = false;
az.body.add(heldSpr);
function pickItem(it) {
  items.splice(items.indexOf(it), 1);
  it.spr.visible = it.glow.visible = it.pillar.visible = false; // el pedestal se queda vacío, como en Isaac
  let name, desc;
  if (it.kind === 'tower') {
    buildMode = true;
    upSpawned = false;
    towerPicked = true;
    name = t('dimension.item.tower.name');
    desc = t('dimension.item.tower.desc');
  } else if (it.kind === 'towerUp') {
    buildMode = false;
    towerSpawned = false; // el ciclo vuelve a empezar: destruir la figura otra vez da la torre invertida
    towerBeam = true;
    name = t('dimension.item.towerUp.name');
    desc = t('dimension.item.towerUp.desc');
  } else if (it.kind === 'skates') {
    speedMul = 1.7;
    mark('skates');
    name = t('dimension.item.skates.name');
    desc = t('dimension.item.skates.desc');
  } else if (it.kind === 'stick') {
    chainHits = true;
    mark('stick');
    name = t('dimension.item.stick.name');
    needleMul = 2; // radio del rayo x2 además de la reacción en cadena (el Mega Brimstone sigue siendo la sucesión de objetos)
    desc = t('dimension.item.stick.desc');
  } else if (it.kind === 'pyro') {
    bombsN = 99;
    pyroTaken = true;
    checkBombMark();
    name = t('dimension.item.pyro.name');
    desc = t('dimension.item.pyro.desc');
  } else if (it.kind === 'mrmega') {
    bombPower = 2.2;
    checkBombMark();
    name = t('dimension.item.mrmega.name');
    desc = t('dimension.item.mrmega.desc');
  } else if (it.kind === 'perfect') {
    goldStatue();
    mark('perfect');
    name = t('dimension.item.perfect.name');
    desc = t('dimension.item.perfect.desc');
  } else if (it.kind === 'spoon') {
    hasSpoon = true;
    mark('spoon');
    name = t('dimension.item.spoon.name');
    desc = t('dimension.item.spoon.desc');
  } else {
    beamScale = Math.min(8, beamScale * 2);
    itemChance = 0.0001 / beamScale;
    if (beamScale >= 8) mark('x8');
    name = t('dimension.item.brim.name');
    desc = t('dimension.item.brim.desc', { n: beamScale });
  }
  // 3 objetos cogidos → transformación
  if (++itemsPicked === 3) setTimeout(transformLeviathan, 3300);
  // los pedestales de las torres se retiran después (están en medio de la estatua o delante de ella)
  if (it.kind === 'tower' || it.kind === 'towerUp') setTimeout(() => scene.remove(it.group), 2500);
  const def = ITEMS[it.kind];
  heldSpr.material = def.mat;
  heldSpr.scale.set(def.sx * 0.5, def.sy * 0.5, 1);
  holdT = 2.2;
  if (it.kind === 'tower' || it.kind === 'towerUp') towerTaken = true;
  updateInv();
  showStreak(name, desc);
  showMessage();
  sfx.itemGet();
  for (let k = 0; k < 40; k++) particles.spawn(it.pos.x, it.pos.y, it.pos.z, rand(-10, 10), rand(0, 16), rand(-10, 10), 1, rand(0.6, 0.9), 0.3, rand(0.6, 1.2), 1.6, 1.5, 8, 1);
}
function showStreak(name, desc) {
  streakEl.querySelector('.name').textContent = name;
  streakEl.querySelector('.desc').textContent = desc;
  streakEl.className = '';
  void streakEl.offsetWidth;
  streakEl.className = 'show';
}
function updateItem(dt) {
  if (holdT > 0) {
    holdT -= dt;
    heldSpr.visible = holdT > 0;
    for (const a of az.arms) a.rotation.z = a.userData.side * (holdT > 0 ? 2.6 : 0.55);
  }
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    it.t += dt;
    it.spr.position.y = it.glow.position.y = 4.2 + Math.sin(it.t * 2.5) * 0.35;
    it.glow.scale.setScalar(7 + Math.sin(it.t * 5) * 0.8);
    if (it.pillar.visible) it.pillar.material.opacity = 0.18 + Math.sin(it.t * 3) * 0.07;
    if (Math.random() < 0.3) particles.spawn(it.pos.x + rand(-1.5, 1.5), it.pos.y - 1, it.pos.z + rand(-1.5, 1.5), 0, rand(3, 7), 0, 1, 0.4, 0.2, 1, 0.8, 0.5, 0, 0);
    _v.copy(player.pos); _v.y += 1.3;
    if (_v.distanceTo(it.pos) < 4.5) pickItem(it);
  }
}

// =====================================================================
//  Figura destruida → derrumbe final y aparece la torre invertida
// =====================================================================
let figureTotal = 0, figureLeft = 0, towerSpawned = false, upSpawned = false;
let towerPicked = false; // la torre invertida solo sale mientras no se haya cogido nunca (se reinicia al recargar)
const HEAD_Y = FY + 64; // de la barbilla para arriba (el afro cuenta como cabeza)
let headTotal = 0, headLeft = 0, keySpawned = false;
function countFigure() {
  let n = 0, hn = 0;
  for (let z = 0; z < S.nz; z++) for (let y = FY; y < S.ny; y++) {
    const base = S.nx * (y + S.ny * z);
    for (let x = 0; x < S.nx; x++) if (vox[base + x]) { n++; if (y >= HEAD_Y) hn++; }
  }
  figureTotal = figureLeft = n;
  headTotal = headLeft = hn;
}
function collapseFigure() {
  // con el 99% destruido, lo que queda (trocitos sueltos o escondidos) se derrumba solo
  towerSpawned = true;
  figDirty = true;
  headLeft = 0;
  if (!keySpawned) spawnKey();
  mark('destroy');
  const left = [];
  for (let z = 0; z < S.nz; z++) for (let y = FY; y < S.ny; y++) {
    const base = S.nx * (y + S.ny * z);
    for (let x = 0; x < S.nx; x++) {
      const c = vox[base + x];
      if (!c) continue;
      vox[base + x] = 0;
      left.push(x + S.x0, y, z + S.z0, c);
    }
  }
  figureLeft = 0;
  for (let ck = 0; ck < NCZ; ck++) for (let cj = Math.floor((FY - 1) / CH); cj < NCY; cj++) for (let ci = 0; ci < NCX; ci++) dirty.add(ci + ',' + cj + ',' + ck);
  const n = left.length / 4, take = Math.min(n, 350), step = n / Math.max(take, 1);
  for (let k = 0; k < take; k++) {
    const j = Math.min(n - 1, Math.floor(k * step)) * 4;
    spawnCube(left[j] + 0.5, left[j + 1] + 0.5, left[j + 2] + 0.5, PAL[left[j + 3]], rand(-6, 6), rand(2, 10), rand(-6, 6));
  }
  sfx.impact(1.5);
  setTimeout(() => {
    if (!towerPicked) spawnItem(PCX, PCZ, 'tower', 20); // ya cogida una vez: no vuelve a salir
    for (let i = 0; i < 8; i++) setTimeout(() => { const a = rand(0, Math.PI * 2), r = rand(30, 60); launchRocket(PCX + Math.cos(a) * r, 21, PCZ + Math.sin(a) * r, true); }, i * 200);
  }, 1800);
}

// =====================================================================
//  Rayo reconstructor (tras coger la torre): devuelve a su sitio los bloques originales
//  que había en la zona de impacto. Donde no se ha destruido nada no añade nada.
// =====================================================================
let vox0 = null, HT0 = null, trees0 = null; // copias del mundo original (se guardan en init)
let restoreK = 0, lastBuildSnd = 0;
// ¿falta aquí algo que había en el mundo original? (estatua, terreno o árbol): ahí se para el rayo reconstructor
function missingAt(x, y, z) {
  const lx = Math.floor(x) - S.x0, ly = Math.floor(y), lz = Math.floor(z) - S.z0;
  if (lx >= 0 && ly >= 0 && lz >= 0 && lx < S.nx && ly < S.ny && lz < S.nz) {
    const i = lx + S.nx * (ly + S.ny * lz);
    if (vox0[i] && !vox[i]) return true;
  }
  const bx = Math.floor(x / 2), by = Math.floor(y / 2) + 1, bz = Math.floor(z / 2);
  if (bx <= -TR || bz <= -TR || bx >= TR || bz >= TR) return false;
  if (by <= HT0[bx + TR + HW * (bz + TR)] && by > H(bx, bz)) return true;
  const k = tkey(bx, by, bz);
  return trees0.has(k) && !trees.has(k);
}
// The Tower?: el rayo atraviesa todo a lo largo y, por donde pasa, rellena cada hueco del mundo original
// con una cápsula del radio visible del rayo (como mucho 8 por tick para no cargar el frame)
const _ra2 = new THREE.Vector3(), _rd2 = new THREE.Vector3(), _last = new THREE.Vector3();
function restoreAlong(pts) {
  const R = Math.max(3.4, 1.15 * beamVis());
  let done = 0, added = 0;
  _last.set(1e9, 1e9, 1e9);
  outer: for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], len = a.distanceTo(b), steps = Math.max(1, Math.ceil(len / 0.7));
    _rd2.copy(b).sub(a).normalize();
    for (let s = 1; s <= steps; s++) {
      _ra2.lerpVectors(a, b, s / steps);
      if (_ra2.distanceTo(_last) < R * 0.8 || !missingAt(_ra2.x, _ra2.y, _ra2.z)) continue;
      const n = restoreCapsule(_ra2, _rb.copy(_ra2).addScaledVector(_rd2, R), R);
      added += n;
      _last.copy(_ra2);
      if (n) for (let k = 0; k < 5; k++)
        particles.spawn(_ra2.x, _ra2.y, _ra2.z, rand(-8, 8), rand(-2, 10), rand(-8, 8), 1, rand(0.75, 0.95), 0.4, rand(0.3, 0.7), rand(0.8, 1.6), 1.5, 15, 1);
      if (++done >= 8) break outer;
    }
  }
  if (added && time - lastBuildSnd > 0.09) { lastBuildSnd = time; sfx.build(restoreK++); }
  if (!upSpawned && figureLeft >= figureTotal * 0.9) completeFigure();
  // terminada al 100% a mano: Perfection (una vez por partida)
  if (!perfectDone && figureLeft >= figureTotal) { perfectDone = true; setTimeout(() => spawnItem(PCX - 22, PCZ + 52, 'perfect'), 1200); }
}
// con el 90% de la figura reconstruido vuelve a aparecer The Tower (el rayo vuelve a destruir)
function completeFigure() {
  upSpawned = true;
  figDirty = true;
  mark('rebuild');
  sfx.celebrate();
  for (let i = 0; i < 8; i++) setTimeout(() => { const a = rand(0, Math.PI * 2), r = rand(45, 70); launchRocket(PCX + Math.cos(a) * r, 0.5, PCZ + Math.sin(a) * r, true); }, i * 200);
  setTimeout(() => spawnItem(PCX, PCZ + 50, 'towerUp'), 1500); // en la plaza, delante de la estatua
}
// distancia² de un punto al segmento a-b (para el raycast en cápsula)
function segDist2(x, y, z, a, b) {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z;
  const L2 = abx * abx + aby * aby + abz * abz;
  let t = L2 > 0 ? ((x - a.x) * abx + (y - a.y) * aby + (z - a.z) * abz) / L2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const dx = a.x + abx * t - x, dy = a.y + aby * t - y, dz = a.z + abz * t - z;
  return dx * dx + dy * dy + dz * dz;
}
// reconstruye solo lo que cae dentro de la cápsula a-b de radio R
function restoreCapsule(a, b, R) {
  let added = 0;
  const R2 = R * R;
  // estatua y pedestal (vóxeles de 1 unidad); se respeta el hueco donde está Azazel para no encerrarlo
  {
    const x0 = Math.floor(Math.min(a.x, b.x) - R), x1 = Math.ceil(Math.max(a.x, b.x) + R);
    const y0 = Math.max(0, Math.floor(Math.min(a.y, b.y) - R)), y1 = Math.min(S.ny - 1, Math.ceil(Math.max(a.y, b.y) + R));
    const z0 = Math.floor(Math.min(a.z, b.z) - R), z1 = Math.ceil(Math.max(a.z, b.z) + R);
    const px = player.pos.x, py = player.pos.y + 1.3, pz = player.pos.z;
    for (let z = Math.max(z0, S.z0); z <= Math.min(z1, S.z0 + S.nz - 1); z++)
      for (let y = y0; y <= y1; y++)
        for (let x = Math.max(x0, S.x0); x <= Math.min(x1, S.x0 + S.nx - 1); x++) {
          const i = x - S.x0 + S.nx * (y + S.ny * (z - S.z0));
          if (vox[i] || !vox0[i]) continue;
          if (segDist2(x + 0.5, y + 0.5, z + 0.5, a, b) > R2) continue;
          if ((x + 0.5 - px) ** 2 + (y + 0.5 - py) ** 2 + (z + 0.5 - pz) ** 2 < 6.5) continue;
          vox[i] = vox0[i];
          markDirty(x, y, z);
          if (y >= FY) { figureLeft++; if (y >= HEAD_Y) headLeft++; }
          added++;
        }
  }
  // terreno y árboles (bloques de 2 unidades): solo los bloques cuyo centro está dentro de la cápsula
  {
    const bx0 = Math.floor((Math.min(a.x, b.x) - R) / 2), bx1 = Math.floor((Math.max(a.x, b.x) + R) / 2);
    const bz0 = Math.floor((Math.min(a.z, b.z) - R) / 2), bz1 = Math.floor((Math.max(a.z, b.z) + R) / 2);
    const by0 = Math.floor((Math.min(a.y, b.y) - R) / 2), by1 = Math.floor((Math.max(a.y, b.y) + R) / 2) + 1;
    for (let bz = bz0; bz <= bz1; bz++) for (let bx = bx0; bx <= bx1; bx++) {
      if (bx <= -TR || bz <= -TR || bx >= TR || bz >= TR) continue;
      const cx = bx * 2 + 1, cz = bz * 2 + 1;
      let changed = false;
      const h = H(bx, bz), h0 = HT0[bx + TR + HW * (bz + TR)];
      if (h < h0) {
        // la columna crece hasta el bloque más alto que toque la cápsula (sin pasar de la altura original)
        let nh = h;
        for (let by = Math.min(h0, by1); by > h; by--) if (segDist2(cx, by * 2 - 1, cz, a, b) <= R2) { nh = by; break; }
        if (nh > h) { setH(bx, bz, nh); added += nh - h; sceneryLeft += nh - h; changed = true; }
      }
      if (treeCols.has(ckey(bx, bz))) for (let by = by0; by <= by1; by++) {
        const k = tkey(bx, by, bz), c0 = trees0.get(k);
        if (!c0 || trees.has(k) || segDist2(cx, by * 2 - 1, cz, a, b) > R2) continue;
        trees.set(k, c0);
        sceneryLeft++;
        added++; changed = true;
      }
      if (changed) markTDirty(bx, bz);
    }
  }
  return added;
}
// =====================================================================
//  Post-it de marcas (como el de Isaac). Se abre con P o Esc; se guarda en el navegador
// =====================================================================
// cada marca tiene su sitio fijo en el post-it (x %, y %, giro), repartidas a mano alrededor de la cara de Joel
const MARKS = {
  destroy: [17, 16, -14], rebuild: [51, 13, 9], x8: [83, 18, -7],
  mrmega: [21, 40, 12], room: [53, 42, 7], key: [84, 38, -11],
  stick: [16, 63, -6], perfect: [48, 62, 4], skates: [82, 65, 14],
  spoon: [21, 86, -15], leviathan: [52, 87, 5], razed: [81, 85, -9],
};
let marks = {};
const POSTIT_KEY = 'sotano.dimension.postit';
try { marks = JSON.parse(localStorage.getItem(POSTIT_KEY) || '{}') || {}; } catch { marks = {}; }
const postEl = document.getElementById('postit'), postBtn = document.getElementById('postitBtn');
const demonTex = pixTex([
  '.K........K.',
  '.KK......KK.',
  '..KRRRRRRK..',
  '.RRRRRRRRRR.',
  'RRWKRRRRKWRR',
  'RRKKRRRRKKRR',
  'RRRRRRRRRRRR',
  '.RRRKKKKRRR.',
  '..RRKRRKRR..',
  '...RRRRRR...',
], { K: '#151012', R: '#8e1414', W: '#fff' });
const skullTex = pixTex([
  '...WWWWWW...',
  '..WWWWWWWW..',
  '.WWWWWWWWWW.',
  '.WKKWWWWKKW.',
  '.WKKWWWWKKW.',
  '.WWWWKKWWWW.',
  '..WWWWWWWW..',
  '...WKWKWKW..',
  '...WWWWWW...',
], { W: '#efe9da', K: '#2a2220' });
const megaBombTex = pixTex([
  '......Y.Y..',
  '.....Y.Y...',
  '.....KK....',
  '...KKKKKK..',
  '..KKKKKKKK.',
  '.SSSSKSSSSK',
  '.SLSSKSLSSK',
  '.KKKKKKKKKK',
  '.KKKRRRKKKK',
  '..KKKKKKKK.',
  '...KKKKKK..',
], { K: '#2a2a30', S: '#101010', L: '#9be7ff', Y: '#ffcf40', R: '#d23a3a' }); // bomba con gafas de sol
// Swift Step: bota con alas (las alas doradas son el "hermes" del meme)
const skateTex = pixTex([
  '.........KK.',
  '........KYYK',
  '.......KYYYK',
  '..KKKKKKYYK.',
  '.KWWWWWWWK..',
  'KWWWWWWWWK..',
  'KKKKKKKKKKK.',
  '.SSSSSSSSSS.',
], { K: '#16161a', W: '#f3f3f3', Y: '#ffcf40', S: '#6b4a2e' });
// Needle Strike: aguja de acero con su hilo de seda (el hilo es lo que lo hace "Silksong")
const stickTex = pixTex([
  '...........K',
  '..........KW',
  '.........KWK',
  '........KWK.',
  '.......KWK..',
  '......KWK...',
  '.....KWK....',
  '....KWK.....',
  '...KWK......',
  '.SKK........',
  'SSS.........',
], { K: '#1e1e22', W: '#dfe6ee', S: '#f2e6ff' });
const perfectTex = pixTex([
  '.....Y.....',
  '....YYY....',
  'YYYYYWYYYYY',
  '.YYYWWYYYY.',
  '..YYYYYYY..',
  '..YYYYYYY..',
  '.YYYY.YYYY.',
  '.YY.....YY.',
], { Y: '#ffc928', W: '#fff6c8' });
const joelTex = pixTex([
  '..HHHHHHHH..',
  '.HHHHHHHHHH.',
  'HHHHHHHHHHHH',
  'HHHSHHHHHSHH',
  'HSSSSHSSSSSH',
  '.SEISSSSIES.',
  '.SSSSSSSSSS.',
  '.SSSSNNSSSS.',
  '.SSSSSSSSSS.',
  '..SSLLLLSS..',
  '...SSSSSS...',
  '....SSSS....',
], { H: '#3b2416', S: '#ecb596', E: '#f6f2ea', I: '#6b4226', N: '#c98b6e', L: '#bf6f63' });
const MARK_ICON = { destroy: towerTex, rebuild: towerUpTex, x8: itemTex, mrmega: megaBombTex, room: chestTex, key: keyTex, spoon: spoonTex,
  leviathan: demonTex, razed: skullTex, stick: stickTex, skates: skateTex, perfect: perfectTex };
const iconSrc = {};
const srcOf = (tex) => tex.image.toDataURL();
function renderPostit() {
  let html = allMarks() ? bloodSVG() : ''; // en blanco al principio; la sangre va debajo de las marcas
  for (const id in MARKS) {
    if (!marks[id]) continue; // sin huecos ni pistas: solo aparecen las marcas conseguidas
    const [x, y, r] = MARKS[id];
    iconSrc[id] = iconSrc[id] || srcOf(MARK_ICON[id]);
    html += `<div class="mk" style="left:${x}%;top:${y}%;transform:translate(-50%,-50%) rotate(${r}deg)"><img src="${iconSrc[id]}" alt="">${id === 'x8' ? '<i>x8</i>' : ''}</div>`;
  }
  postEl.querySelector('.paper').innerHTML = html;
  postEl.classList.toggle('bloody', allMarks());
}
const allMarks = () => Object.keys(MARKS).every((id) => marks[id]);
// salpicaduras de sangre para el post-it completado: manchas irregulares, gotas alrededor, chorretones y un manchurrón
function bloodSVG() {
  let seed = 11;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let out = '';
  const splat = (cx, cy, R, drips) => {
    // contorno orgánico: puntos a radios irregulares unidos con curvas suaves (algún pico más largo)
    const n = 22, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, k = r() < 0.22 ? 1.35 + r() * 0.6 : 0.78 + r() * 0.3;
      pts.push([cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * k * 0.92]);
    }
    const mid = (p, q) => `${((p[0] + q[0]) / 2).toFixed(1)},${((p[1] + q[1]) / 2).toFixed(1)}`;
    let d = `M${mid(pts[n - 1], pts[0])}`;
    for (let i = 0; i < n; i++) d += `Q${pts[i][0].toFixed(1)},${pts[i][1].toFixed(1)} ${mid(pts[i], pts[(i + 1) % n])}`;
    out += `<path d="${d}Z" fill="url(#bl)"/>`;
    out += `<ellipse cx="${cx - R * 0.25}" cy="${cy - R * 0.3}" rx="${R * 0.35}" ry="${R * 0.2}" fill="#c01818" opacity=".35"/>`; // brillo húmedo
    for (let i = 0; i < 12; i++) { // gotas que salen disparadas
      const a = r() * Math.PI * 2, dd = R * (1.3 + r() * 1.6), s = 0.3 + r() * 1.2;
      out += `<circle cx="${(cx + Math.cos(a) * dd).toFixed(1)}" cy="${(cy + Math.sin(a) * dd).toFixed(1)}" r="${s.toFixed(2)}" fill="#7d0606"/>`;
    }
    for (let i = 0; i < drips; i++) { // chorretones que caen
      const x = cx + (r() - 0.5) * R * 1.3, len = 10 + r() * 26, w = 0.9 + r() * 1.6;
      out += `<path d="M${x - w / 2},${cy} L${x - w * 0.35},${cy + len} Q${x},${cy + len + w * 1.8} ${x + w * 0.35},${cy + len} L${x + w / 2},${cy} Z" fill="#6e0303"/>`;
    }
  };
  // manchurrón de un dedo arrastrado
  out += `<path d="M8,64 C20,58 34,70 52,63 S80,66 92,57" stroke="#6a0202" stroke-width="3.2" stroke-linecap="round" fill="none" opacity=".7"/>`;
  out += `<path d="M10,66 C24,62 36,73 54,66" stroke="#6a0202" stroke-width="1.4" stroke-linecap="round" fill="none" opacity=".5"/>`;
  splat(22, 24, 13, 4);
  splat(80, 64, 10, 3);
  splat(63, 10, 5, 2);
  splat(30, 84, 7, 1);
  splat(91, 30, 3.5, 1);
  return `<svg class="blood" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><radialGradient id="bl" cx=".45" cy=".4" r=".7">
    <stop offset="0" stop-color="#4a0000"/><stop offset=".7" stop-color="#7e0505"/><stop offset="1" stop-color="#a30d0d"/></radialGradient></defs>${out}</svg>`;
}
function mark(id) {
  if (marks[id]) return;
  marks[id] = 1;
  try { localStorage.setItem(POSTIT_KEY, JSON.stringify(marks)); } catch {}
  renderPostit();
  sfx.scribble();
  postBtn.classList.remove('wiggle'); void postBtn.offsetWidth; postBtn.classList.add('wiggle');
  showMessage(); // cada marca nueva: ¡ERES UN CRACK, JOEL!
  // el post-it completo de verdad: logro final y el post-it queda roto y ensangrentado
  if (allMarks()) { postToHost('complete'); setTimeout(() => { showAchievement(t('dimension.ach.postit')); postEl.classList.add('open'); }, 1200); }
}
const togglePostit = () => postEl.classList.toggle('open');
renderPostit();
const spriteMat = (map) => new THREE.SpriteMaterial({ map, transparent: true, fog: false });
const pyroTex = pixTex([ // montón de bombas
  '...Y.....Y....',
  '...KK....KK...',
  '..KKKK..KKKK..',
  '.KGKKKKKGKKKK.',
  '.KKKKKKKKKKKK.',
  '..KKKKYKKKKK..',
  '....KKKKKK....',
  '...KGKKKKKK...',
  '...KKKKKKKK...',
  '....KKKKKK....',
], { K: '#2a2a30', G: '#80808c', Y: '#ffcf40' });
// el rombo del pecho: al romperlo aparece Needle Strike, flotando en el centro del pecho. Marca de bombas = Pyro + Mr. Mega
const jVox = new Set();
let jTotal = 0, jLeft = 0, needleSpawned = false, pyroSpawned = false, pyroTaken = false;
function checkBombMark() { if (pyroTaken && bombPower > 1) mark('mrmega'); }
function checkJ() {
  if (needleSpawned || jLeft >= jTotal * 0.3) return; // hay que romper el 70% del rombo
  needleSpawned = true;
  spawnItem(0, 8, 'stick', FY + 45); // centro del pecho (la base queda bajo el sprite, a la altura del pecho)
}
Object.assign(ITEMS, {
  skates: { mat: spriteMat(skateTex), sx: 3.2, sy: 2.2, glow: 0x9ad8ff, pillar: 0x9ad8ff },
  stick: { mat: spriteMat(stickTex), sx: 3, sy: 2.6, glow: 0xffffff, pillar: 0xdfe8ff },
  mrmega: { mat: spriteMat(megaBombTex), sx: 3, sy: 3, glow: 0xff8a30, pillar: 0xff9a40 },
  perfect: { mat: spriteMat(perfectTex), sx: 3, sy: 2.2, glow: 0xffd040, pillar: 0xffe070 },
  pyro: { mat: spriteMat(pyroTex), sx: 3.2, sy: 2.6, glow: 0xff7020, pillar: 0xff8030 },
});

// =====================================================================
//  Inventario (bombas y llaves) y objetos sueltos que se recogen al tocarlos
// =====================================================================
let bombsN = 0, keysN = 0;
const invEl = document.getElementById('inv'), bombBtn = document.getElementById('bombBtn');
invEl.querySelector('.b img').src = bombTex.image.toDataURL();
invEl.querySelector('.k img').src = keyTex.image.toDataURL();
invEl.querySelector('.brim img').src = itemTex.image.toDataURL();
invEl.querySelector('.spoon img').src = spoonTex.image.toDataURL();
const CARD_SRC = { on: towerTex.image.toDataURL(), off: towerUpTex.image.toDataURL() };
for (const [cls, tex] of [['skates', skateTex], ['stick', stickTex], ['mrmega', megaBombTex], ['perfect', perfectTex]]) invEl.querySelector('.' + cls + ' img').src = tex.image.toDataURL();
// arriba a la izquierda: consumibles (bombas, llaves) y objetos que llevas encima
function updateInv() {
  invEl.querySelector('.b b').textContent = bombsN;
  invEl.querySelector('.k b').textContent = keysN;
  invEl.querySelector('.b').classList.toggle('on', bombsN > 0);
  invEl.querySelector('.k').classList.toggle('on', keysN > 0);
  invEl.querySelector('.brim b').textContent = 'x' + beamScale;
  invEl.querySelector('.brim').classList.toggle('on', beamScale > 1);
  invEl.querySelector('.spoon').classList.toggle('on', hasSpoon);
  invEl.querySelector('.skates').classList.toggle('on', speedMul > 1);
  invEl.querySelector('.stick').classList.toggle('on', chainHits);
  invEl.querySelector('.mrmega').classList.toggle('on', bombPower > 1);
  invEl.querySelector('.perfect').classList.toggle('on', goldTint);
  const card = invEl.querySelector('.card');
  card.classList.toggle('on', buildMode || towerTaken);
  card.querySelector('img').src = buildMode ? CARD_SRC.on : CARD_SRC.off; // carta que manda ahora mismo
  bombBtn.classList.toggle('on', bombsN > 0);
}
let towerTaken = false;
const PICK = {
  bomb: { mat: new THREE.SpriteMaterial({ map: bombTex, transparent: true }), sx: 2.2, sy: 2.2 },
  key: { mat: new THREE.SpriteMaterial({ map: keyTex, transparent: true }), sx: 2.8, sy: 1.6 },
};
const pickups = [];
function spawnPickup(kind, x, y, z) {
  const d = PICK[kind], s = new THREE.Sprite(d.mat);
  s.scale.set(d.sx, d.sy, 1);
  scene.add(s);
  pickups.push({ kind, s, p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(rand(-4, 4), rand(6, 11), rand(-4, 4)), t: 0, ground: false });
}
function updatePickups(dt) {
  for (let i = pickups.length - 1; i >= 0; i--) {
    const k = pickups[i];
    k.t += dt;
    if (!k.ground) {
      k.v.y -= 30 * dt;
      k.p.addScaledVector(k.v, dt);
      const top = supportTop(k.p.x, k.p.y - 1, k.p.z);
      if (k.v.y <= 0 && top !== null) { k.p.y = top + 1; k.ground = true; sfx.tok(distVol(k.p.x, k.p.y, k.p.z)); }
    } else if (supportTop(k.p.x, k.p.y - 1.05, k.p.z) === null) { k.ground = false; k.v.set(0, 0, 0); }
    k.s.position.copy(k.p);
    if (k.ground) k.s.position.y += 0.35 + Math.sin(k.t * 3) * 0.25;
    if (k.kind === 'key' && Math.random() < 0.25) particles.spawn(k.p.x + rand(-1, 1), k.p.y + rand(-0.5, 1), k.p.z + rand(-1, 1), 0, rand(1, 3), 0, 1, 0.85, 0.3, 0.6, 0.8, 1, 0, 1);
    _v.copy(player.pos); _v.y += 1.3;
    if (k.t > 0.6 && _v.distanceTo(k.p) < 4.2) {
      scene.remove(k.s);
      pickups.splice(i, 1);
      if (k.kind === 'bomb') { bombsN = Math.min(99, bombsN + 1); sfx.pickup(0); }
      else { keysN++; mark('key'); sfx.pickup(1); }
      updateInv();
    }
  }
}
const BOMB_CHANCE = 0.0005; // por vóxel de plataforma destruido
function dropBomb(x, y, z) {
  if (pickups.filter((p) => p.kind === 'bomb').length < 4) spawnPickup('bomb', x, y, z);
}
function spawnKey() {
  keySpawned = true;
  spawnPickup('key', 0, HEAD_Y + 13, 22); // cae delante de la cara y acaba en la plataforma
  pickups[pickups.length - 1].v.set(rand(-2, 2), 4, 6);
}

// =====================================================================
//  Bombas: B (o el botón de bomba en móvil) suelta una; revienta estatua y escenario
// =====================================================================
const liveBombs = [];
const bombGeo = new THREE.SphereGeometry(0.95, 14, 10), bombFuseGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.6, 6);
function throwBomb() {
  if (!bombsN || !started) return;
  bombsN--; updateInv();
  const mat = new THREE.MeshLambertMaterial({ color: 0x2a2a30, emissive: 0x000000 });
  const m = new THREE.Group();
  m.add(new THREE.Mesh(bombGeo, mat));
  const fuse = new THREE.Mesh(bombFuseGeo, new THREE.MeshBasicMaterial({ color: 0xffcf40 })); fuse.position.y = 1.05; m.add(fuse);
  scene.add(m);
  const p = player.pos.clone(); p.y += 0.6;
  liveBombs.push({ m, mat, p, v: new THREE.Vector3(fwd.x * 10, 3, fwd.z * 10).add(player.vel), t: 0 });
  sfx.fuse();
}
function updateBombs(dt) {
  for (let i = liveBombs.length - 1; i >= 0; i--) {
    const b = liveBombs[i];
    b.t += dt;
    b.v.y -= 30 * dt;
    b.p.addScaledVector(b.v, dt);
    const top = supportTop(b.p.x, b.p.y - 0.95, b.p.z);
    if (b.v.y <= 0 && top !== null) { b.p.y = top + 0.95; b.v.multiplyScalar(0.5); b.v.y = 0; }
    b.m.position.copy(b.p);
    const blink = Math.sin(b.t * (8 + b.t * 14)) > 0;
    b.mat.emissive.setHex(blink ? 0x991100 : 0x000000);
    b.m.scale.setScalar(1 + (blink ? 0.12 : 0));
    if (Math.random() < 0.5) particles.spawn(b.p.x, b.p.y + 1.4, b.p.z, rand(-1, 1), rand(1, 3), rand(-1, 1), 1, 0.7, 0.2, 0.3, 0.7, 1, 0, 0);
    if (b.t >= 1.8) { scene.remove(b.m); liveBombs.splice(i, 1); explodeBomb(b.p); }
  }
}
function explodeBomb(p) {
  carve(p, UP, 7 * bombPower);
  carveTerrain(p, UP, 8 * bombPower);
  for (let k = 0; k < 90 * bombPower; k++) {
    const c = Math.random() < 0.6 ? [1, rand(0.4, 0.8), 0.15] : [0.5, 0.5, 0.5];
    particles.spawn(p.x, p.y, p.z, rand(-22, 22) * bombPower, rand(-6, 24) * bombPower, rand(-22, 22) * bombPower, c[0], c[1], c[2], rand(0.4, 1.1), rand(1.6, 3) * bombPower, 2, 10, 0);
  }
  hitLight.position.copy(p); hitLight.color.setHex(0xffa040); hitLight.intensity = 9;
  setTimeout(() => hitLight.color.setHex(0xff2a10), 300);
  shake = 0.7 * Math.sqrt(bombPower);
  sfx.boom(Math.max(0.6, distVol(p.x, p.y, p.z) * 1.6), false);
}

// =====================================================================
//  Sala secreta dentro de la plataforma: cofre cerrado con llave → Spoon Bender
// =====================================================================
let roomOpen = false, chestOpen = false, lockedSnd = 0;
const roomLight = new THREE.PointLight(0xffa860, 0, 40, 0);
roomLight.position.set((ROOM.x0 + ROOM.x1) / 2, ROOM.y1 - 2, (ROOM.z0 + ROOM.z1) / 2);
scene.add(roomLight);
const CHEST = new THREE.Vector3((ROOM.x0 + ROOM.x1) / 2, ROOM.y0 + 1, (ROOM.z0 + ROOM.z1) / 2);
const chest = (() => {
  const g = new THREE.Group();
  const gold = new THREE.MeshLambertMaterial({ color: 0xd9a520, emissive: 0x2a1800 }), band = new THREE.MeshLambertMaterial({ color: 0x5a3a10 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(4, 2.2, 2.8), gold); body.position.y = 1.1; g.add(body);
  for (const x of [-1.3, 1.3]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.25, 2.85), band); b.position.set(x, 1.1, 0); g.add(b); }
  const lid = new THREE.Group(); lid.position.set(0, 2.2, -1.4); g.add(lid);
  const top = new THREE.Mesh(new THREE.BoxGeometry(4, 0.9, 2.8), gold); top.position.set(0, 0.45, 1.4); lid.add(top);
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.2), new THREE.MeshLambertMaterial({ color: 0x222222 })); lock.position.set(0, 0.1, 2.85); lid.add(lock);
  g.position.copy(CHEST);
  scene.add(g);
  return { g, lid };
})();
function openRoom() {
  roomOpen = true;
  roomLight.intensity = 1.8;
  mark('room');
  sfx.secret();
}
let chestAnim = 0;
function updateChest(dt) {
  if (chestAnim > 0) { chestAnim = Math.max(0, chestAnim - dt); chest.lid.rotation.x = -1.9 * (1 - chestAnim / 0.5); }
  if (!roomOpen || chestOpen) return;
  _v.copy(player.pos); _v.y += 1.3;
  if (_v.distanceTo(_ra.copy(CHEST).setY(CHEST.y + 1.2)) > 4.6) return;
  if (!keysN) { if (time - lockedSnd > 1.5) { lockedSnd = time; sfx.locked(); } return; }
  keysN--; updateInv();
  chestOpen = true;
  chestAnim = 0.5;
  sfx.chestOpen();
  for (let k = 0; k < 50; k++) particles.spawn(CHEST.x, CHEST.y + 2.5, CHEST.z, rand(-6, 6), rand(4, 14), rand(-6, 6), 1, rand(0.7, 0.95), 0.3, rand(0.5, 1.2), 1.4, 1.5, 9, 1);
  setTimeout(() => spawnItem(CHEST.x + 6, CHEST.z, 'spoon', ROOM.y0 + 1), 700);
}

// =====================================================================
//  Spoon Bender: el rayo gira siempre hacia el bloque de Joel más cercano;
//  si ya no queda ninguno, hacia el bloque de escenario más cercano
// =====================================================================
let hasSpoon = false;
// por trozo: vóxeles de la figura que quedan y vóxeles originales de la estatua que faltan (para buscar rápido)
const figCnt = new Int32Array(NCX * NCY * NCZ), missCnt = new Int32Array(NCX * NCY * NCZ);
let figDirty = true, figCountT = -1;
function recountFig() {
  figCnt.fill(0); missCnt.fill(0);
  for (let lz = 0; lz < S.nz; lz++) for (let y = 0; y < S.ny; y++) {
    const base = S.nx * (y + S.ny * lz), row = (Math.floor(y / CH) + NCY * Math.floor(lz / CH)) * NCX;
    for (let lx = 0; lx < S.nx; lx++) {
      const i = base + lx;
      if (vox[i]) { if (y >= FY) figCnt[row + Math.floor(lx / CH)]++; }
      else if (vox0[i] && y >= FY) missCnt[row + Math.floor(lx / CH)]++; // solo la figura, no la base
    }
  }
  figDirty = false; figCountT = time;
}
const _near = new THREE.Vector3();
// el vóxel más cercano a p que cumple test, mirando solo en los 3 trozos más cercanos que tienen alguno
function nearestIn(p, cnt, test, yMin) {
  if (figDirty && time - figCountT > 0.4) recountFig();
  const cand = [];
  for (let ck = 0; ck < NCZ; ck++) for (let cj = 0; cj < NCY; cj++) for (let ci = 0; ci < NCX; ci++) {
    if (!cnt[ci + NCX * (cj + NCY * ck)]) continue;
    const x0 = S.x0 + ci * CH, y0 = cj * CH, z0 = S.z0 + ck * CH;
    const dx = Math.max(x0 - p.x, 0, p.x - x0 - CH), dy = Math.max(y0 - p.y, 0, p.y - y0 - CH), dz = Math.max(z0 - p.z, 0, p.z - z0 - CH);
    cand.push([dx * dx + dy * dy + dz * dz, ci, cj, ck]);
  }
  if (!cand.length) return null;
  cand.sort((a, b) => a[0] - b[0]);
  let best = Infinity, found = false;
  for (const [, ci, cj, ck] of cand.slice(0, 3)) {
    for (let ly = Math.max(yMin, cj * CH); ly < Math.min(S.ny, cj * CH + CH); ly++)
      for (let lz = ck * CH; lz < Math.min(S.nz, ck * CH + CH); lz++) {
        const base = S.nx * (ly + S.ny * lz);
        for (let lx = ci * CH; lx < Math.min(S.nx, ci * CH + CH); lx++) {
          if (!test(base + lx)) continue;
          const x = lx + S.x0 + 0.5, y = ly + 0.5, z = lz + S.z0 + 0.5;
          const d = (x - p.x) ** 2 + (y - p.y) ** 2 + (z - p.z) ** 2;
          if (d < best) { best = d; _near.set(x, y, z); found = true; }
        }
      }
  }
  return found ? _near : null;
}
const nearestFigure = (p) => nearestIn(p, figCnt, (i) => vox[i] !== 0, FY);
const nearestMissingStatue = (p) => nearestIn(p, missCnt, (i) => !vox[i] && vox0[i] !== 0, FY);
// escenario: el bloque más cercano que queda o, en modo reconstrucción, el primer hueco de una columna excavada
function nearestColumn(p, missing) {
  const cx = Math.floor(p.x / 2), cz = Math.floor(p.z / 2);
  let best = Infinity, found = false;
  for (let r = 0; r <= 60 && !found; r += 6) // anillos crecientes: en cuanto aparece algo, se termina
    for (let bz = cz - r - 6; bz <= cz + r + 6; bz++) for (let bx = cx - r - 6; bx <= cx + r + 6; bx++) {
      if (bx <= -TR || bz <= -TR || bx >= TR || bz >= TR) continue;
      const h = H(bx, bz);
      if (missing ? h >= HT0[bx + TR + HW * (bz + TR)] : h <= BEDROCK) continue;
      const x = bx * 2 + 1, y = missing ? h * 2 + 1 : h * 2 - 1, z = bz * 2 + 1;
      const d = (x - p.x) ** 2 + (y - p.y) ** 2 + (z - p.z) ** 2;
      if (d < best) { best = d; _near.set(x, y, z); found = true; }
    }
  return found ? _near : null;
}
const nearestScenery = (p) => nearestColumn(p, false);
const nearestMissingScenery = (p) => nearestColumn(p, true);
const _home = { T: new THREE.Vector3(), off: new THREE.Vector3(), nd: new THREE.Vector3(), d: 0, ok: false, t: -1 };
function homing(o, d) {
  if (time - _home.t > 0.08) { // el objetivo se recalcula unas 12 veces por segundo
    _home.t = time;
    // destruyendo: lo que queda de Joel y luego el escenario. Con The Tower?: lo que falta de la estatua y luego del escenario
    const T = buildMode ? nearestMissingStatue(o) || nearestMissingScenery(o) : nearestFigure(o) || nearestScenery(o);
    _home.ok = !!T;
    if (T) _home.T.copy(T);
  }
  if (!_home.ok) return null;
  const dT = Math.max(4, _home.T.distanceTo(o));
  // curva que sale en la dirección de apuntado y termina exactamente en el objetivo
  _home.off.copy(_home.T).sub(o).addScaledVector(d, -dT);
  _home.nd.copy(d).addScaledVector(_home.off, 2 / dT).normalize();
  _home.d = dT;
  return _home;
}

// =====================================================================
//  Transformación Leviathan (3 objetos cogidos): alas enormes y cuernos de carnero en espiral
// =====================================================================
let itemsPicked = 0;
function spiralHorn(s) {
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, a = t * Math.PI * 1.9 - 0.4, R = 0.95 * (1 - 0.55 * t);
    pts.push(new THREE.Vector3(s * (0.15 + 0.95 * t), 0.35 + Math.sin(a) * R, 0.2 - Math.cos(a) * R + 0.45));
  }
  const curve = new THREE.CatmullRomCurve3(pts), segs = 60, radial = 9;
  const g = new THREE.TubeGeometry(curve, segs, 0.3, radial, false);
  const pos = g.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) { // de grueso en la base a punta fina
    const k = 1 - 0.85 * (i / segs);
    curve.getPointAt(i / segs, c);
    for (let j = 0; j <= radial; j++) {
      const idx = i * (radial + 1) + j;
      pos.setXYZ(idx, c.x + (pos.getX(idx) - c.x) * k, c.y + (pos.getY(idx) - c.y) * k, c.z + (pos.getZ(idx) - c.z) * k);
    }
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x1a1214, emissive: 0x2a0306 }));
  m.position.set(s * 0.35, 2.3, 0);
  return m;
}
function transformLeviathan() {
  for (const w of az.wings) w.children[0].scale.multiplyScalar(1.45);
  for (const h of az.horns) h.visible = false;
  for (const s of [-1, 1]) az.body.add(spiralHorn(s));
  az.skin.emissive.setHex(0x3a0408);
  showStreak(t('dimension.item.leviathan.name'), t('dimension.item.leviathan.desc'));
  sfx.transform();
  mark('leviathan');
  for (let k = 0; k < 60; k++) particles.spawn(player.pos.x, player.pos.y + 1.5, player.pos.z, rand(-9, 9), rand(-4, 12), rand(-9, 9), 0.9, 0.1, 0.15, rand(0.5, 1.2), 1.6, 1.5, 4, 1);
}

// =====================================================================
//  Zonas concretas que esconden cosas
// =====================================================================
// patines → velocidad permanente · stick → cada bloque que cae rompe el primero que toca
// pedestal entero → atajo: la estatua se viene abajo · X detrás de la estatua → bombas mucho más fuertes
let skatesTotal = 0, skatesLeft = 0, stickTotal = 0, stickLeft = 0, pedTotal = 0, pedLeft = 0;
let skatesSpawned = false, pedCrumbled = false;
let speedMul = 1, chainHits = false, bombPower = 1;
const isSkate = (c) => c === P.blade || c === P.boot;
const isStick = (c) => c === P.stick || c === P.tape;
function countZones() {
  skatesTotal = stickTotal = pedTotal = 0;
  for (let i = 0; i < vox.length; i++) {
    const c = vox[i];
    if (!c) continue;
    const y = Math.floor(i / S.nx) % S.ny;
    if (y < FY) pedTotal++;
    else if (isSkate(c)) skatesTotal++;
    else if (isStick(c)) stickTotal++;
  }
  skatesLeft = skatesTotal; stickLeft = stickTotal; pedLeft = pedTotal;
}
// se llama por cada vóxel que quita el rayo o una bomba
function zoneRemoved(y, c) {
  if (y < FY) pedLeft--;
  else if (isSkate(c)) skatesLeft--;
  else if (isStick(c)) stickLeft--;
}
// Hockey Stick: cada bloque que cae rompe todo bloque que toca, hasta 4 por cubo. Los bloques rotos caen
// y hacen lo mismo, pero solo una generación más (si no, crecería sin fin)
const CHAIN_HITS = 4, CHAIN_GEN = 2;
const canChain = (i) => chainHits && cb.gen[i] < CHAIN_GEN && cb.touched[i] < CHAIN_HITS && time - cb.timer[i] > 0.08;
function chainBreak(x, y, z, gen) {
  const v = sget(x, y, z);
  if (!v) return;
  sset(x, y, z, 0);
  markDirty(x, y, z);
  zoneRemoved(y, v);
  if (y >= FY) {
    figureLeft--;
    if (y >= HEAD_Y) headLeft--;
    if (jVox.has(x - S.x0 + S.nx * (y + S.ny * (z - S.z0)))) jLeft--;
  } else {
    if (inRoomBox(x, y, z) && !roomOpen) openRoom();
    if (Math.random() < BOMB_CHANCE) dropBomb(x + 0.5, y + 0.5, z + 0.5); // la plataforma suelta bombas también en cadena
  }
  if (!keySpawned && headLeft < headTotal * 0.65) spawnKey();
  checkZones();
  checkJ();
  if (!towerSpawned && figureLeft <= figureTotal * 0.01) collapseFigure();
  for (let k = 0; k < 4; k++) particles.spawn(x + 0.5, y + 0.5, z + 0.5, rand(-5, 5), rand(0, 6), rand(-5, 5), 0.9, 0.9, 1, 0.3, 0.8, 2, 10, 0);
  spawnCube(x + 0.5, y + 0.5, z + 0.5, PAL[v], rand(-4, 4), rand(2, 6), rand(-4, 4), 1, true, gen + 1);
}
function chainLand(x, top, z, gen) {
  // ¿lo que tiene debajo es la estatua o el suelo?
  const fx = Math.floor(x), fz = Math.floor(z);
  if (sget(fx, Math.round(top) - 1, fz)) return chainBreak(fx, Math.round(top) - 1, fz, gen);
  const bx = Math.floor(x / 2), bz = Math.floor(z / 2);
  if (bx <= -TR || bz <= -TR || bx >= TR || bz >= TR) return;
  const h = H(bx, bz);
  if (h <= BEDROCK || Math.abs(top - h * 2) > 0.6) return; // agua o roca madre
  const col = [0, 0, 0];
  terrainColor(col, bx, h, bz, 0, 2, 1);
  setH(bx, bz, h - 1);
  sceneryLeft--;
  markTDirty(bx, bz);
  // cada bloque de escenario roto en cadena también puede soltar el Mega Brimstone
  if (beamScale < 8 && !items.some((i) => i.kind === 'brim') && Math.random() < itemChance) spawnItem(bx * 2 + 1, bz * 2 + 1);
  if (!achieved && sceneryLeft <= sceneryTotal * 0.01) finishScenery();
  spawnCube(bx * 2 + 1, h * 2 - 0.5, bz * 2 + 1, col, rand(-3, 3), rand(5, 9), rand(-3, 3), 2, false, gen + 1);
}
function checkZones() {
  // los patines aparecen delante de los pies; el banco suelta Pyro a la izquierda
  if (!skatesSpawned && skatesLeft < skatesTotal * 0.3) { skatesSpawned = true; spawnItem(0, 26, 'skates', standY(0, 26, FY + 8)); }
  if (!pyroSpawned && stickLeft < stickTotal * 0.3) { pyroSpawned = true; spawnItem(-34, 14, 'pyro', standY(-34, 14, FY + 8)); }
  if (!pedCrumbled && pedLeft < pedTotal * 0.15) crumblePedestal();
}
function crumblePedestal() {
  // atajo: sin pedestal no hay estatua que valga. Se viene todo abajo con una traca especial
  pedCrumbled = true;
  figDirty = true;
  const left = [];
  for (let z = 0; z < S.nz; z++) for (let y = 0; y < FY; y++) {
    const base = S.nx * (y + S.ny * z);
    for (let x = 0; x < S.nx; x++) { const c = vox[base + x]; if (c) { vox[base + x] = 0; left.push(x + S.x0, y, z + S.z0, c); } }
  }
  pedLeft = 0;
  for (let ck = 0; ck < NCZ; ck++) for (let cj = 0; cj <= Math.floor(FY / CH); cj++) for (let ci = 0; ci < NCX; ci++) dirty.add(ci + ',' + cj + ',' + ck);
  const n = left.length / 4, take = Math.min(n, 200), step = n / Math.max(take, 1);
  for (let k = 0; k < take; k++) { const j = Math.min(n - 1, Math.floor(k * step)) * 4; spawnCube(left[j] + 0.5, left[j + 1] + 0.5, left[j + 2] + 0.5, PAL[left[j + 3]], rand(-8, 8), rand(4, 12), rand(-8, 8)); }
  if (!towerSpawned) collapseFigure();
  for (let i = 0; i < 16; i++) setTimeout(() => { const a = rand(0, Math.PI * 2), r = rand(30, 80); launchRocket(PCX + Math.cos(a) * r, 0.5, PCZ + Math.sin(a) * r, true); }, i * 120);
}
// trampilla de madera escondida entre los árboles detrás de la estatua: se abre al tocarla o al romperla
// y dentro está Mr. Mega (bombas mucho más fuertes)
let hatchOpen = false, hatchAnim = 0, basementFound = false;
const hatch = { pos: new THREE.Vector3(), lid: null, g: null };
function placeHatch() {
  // el claro con más árboles alrededor, detrás de la estatua: a la vista pero difícil de encontrar
  let best = -1, bx0 = 0, bz0 = 0;
  for (let bz = Math.floor((PCZ - 150) / 2); bz <= Math.floor((PCZ - 105) / 2); bz++)
    for (let bx = Math.floor((PCX - 40) / 2); bx <= Math.floor((PCX + 40) / 2); bx++) {
      const h = H(bx, bz);
      if (h < 1 || h > 10 || nearWater(bx, bz)) continue;
      let clear = true, around = 0;
      for (let dz = -1; dz <= 1 && clear; dz++) for (let dx = -1; dx <= 1; dx++) if (treeCols.has(ckey(bx + dx, bz + dz)) || H(bx + dx, bz + dz) !== h) { clear = false; break; }
      if (!clear) continue;
      for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) if (treeCols.has(ckey(bx + dx, bz + dz))) around++;
      if (around > best) { best = around; bx0 = bx; bz0 = bz; }
    }
  hatch.pos.set(bx0 * 2 + 1, H(bx0, bz0) * 2, bz0 * 2 + 1);
  const g = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0x7a5230 }), dark = new THREE.MeshLambertMaterial({ color: 0x3e2a18 });
  const iron = new THREE.MeshLambertMaterial({ color: 0x55555c });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.25, 3.4), dark); frame.position.y = 0.1; g.add(frame);
  const hole = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.05, 2.8), new THREE.MeshBasicMaterial({ color: 0x050505 })); hole.position.y = 0.24; g.add(hole);
  const lid = new THREE.Group(); lid.position.set(0, 0.25, -1.4); g.add(lid);
  for (let i = 0; i < 4; i++) { // tablones
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.18, 2.8), wood); plank.position.set(-1.05 + i * 0.7, 0.09, 1.4); lid.add(plank);
  }
  for (const z of [0.5, 2.3]) { const band = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.2, 0.22), iron); band.position.set(0, 0.11, z); lid.add(band); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 6, 12), iron); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.22, 2.5); lid.add(ring);
  g.position.copy(hatch.pos);
  scene.add(g);
  hatch.g = g; hatch.lid = lid;
}
function openHatch() {
  if (hatchOpen) return;
  hatchOpen = basementFound = true;
  hatchAnim = 0.6;
  sfx.secret();
  for (let k = 0; k < 40; k++) particles.spawn(hatch.pos.x, hatch.pos.y + 0.5, hatch.pos.z, rand(-5, 5), rand(3, 10), rand(-5, 5), 1, 0.8, 0.4, rand(0.5, 1), 1.3, 1.5, 6, 1);
  setTimeout(() => spawnItem(hatch.pos.x, hatch.pos.z, 'mrmega', hatch.pos.y), 600);
}
function updateHatch(dt) {
  if (hatchAnim > 0) { hatchAnim = Math.max(0, hatchAnim - dt); hatch.lid.rotation.x = -2 * (1 - hatchAnim / 0.6); }
  if (hatchOpen || !hatch.g) return;
  _v.copy(player.pos); _v.y += 1.3;
  if (_v.distanceTo(_ra.copy(hatch.pos).setY(hatch.pos.y + 1)) < 4) openHatch(); // al tocarla
}
// al romperla con el rayo o una bomba
function hitHatch(c, R) { if (!hatchOpen && hatch.g && c.distanceTo(hatch.pos) < R + 1.5) openHatch(); }
// encima de qué está (x, z) bajando desde y0: el primer vóxel sólido de la estatua o el suelo
function standY(x, z, y0) {
  for (let y = Math.floor(y0); y >= 0; y--) if (sget(Math.floor(x), y, Math.floor(z))) return y + 1;
  return Math.max(heightAt(x, z), -0.6);
}

// =====================================================================
//  Perfection: terminar la figura al 100% a mano con The Tower?
// =====================================================================
let perfectDone = false;
function goldStatue() {
  // brillo dorado en toda la estatua
  goldTint = true;
  for (let ck = 0; ck < NCZ; ck++) for (let cj = 0; cj < NCY; cj++) for (let ci = 0; ci < NCX; ci++) dirty.add(ci + ',' + cj + ',' + ck);
}
let goldTint = false;

function fire() {
  beam.state = 'firing'; beam.t = 0; beam.carveT = 0;
  beam.dur = towerBeam ? BEAM_DUR * 2 : BEAM_DUR; // The Tower: el rayo dura el doble
  az.mouthPt.getWorldPosition(mouthW);
  beamDir.copy(computeAim()).sub(mouthW).normalize();
  for (let i = 0; i <= BEAM_N; i++) beam.pts[i].copy(mouthW).addScaledVector(beamDir, (i / BEAM_N) * BEAM_L);
  for (const m of beam.meshes) m.visible = true;
  sfx.beam(beam.dur);
  player.vel.addScaledVector(beamDir, -6);
}
function updateBeam(dt) {
  const held = input.fireHeld && started;
  az.mouthPt.getWorldPosition(mouthW);
  const chargeT = CHARGE_T * beamScale; // cuanto más fuerte el rayo, más tarda en cargar
  if (beam.state === 'idle' && held) { beam.state = 'charging'; beam.charge = 0; sfx.chargeStart(chargeT); }
  if (beam.state === 'charging') {
    if (held) {
      const was = beam.charge;
      beam.charge = Math.min(1, beam.charge + dt / chargeT);
      if (was < 1 && beam.charge >= 1) sfx.chargeFull();
    } else {
      sfx.chargeStop();
      if (beam.charge >= 1) fire();
      else { beam.state = 'idle'; if (beam.charge > 0.2) sfx.fizzle(); }
      beam.charge = 0;
    }
    setChargeUI(beam.charge);
  }
  // orbe de carga en la boca
  if (beam.state === 'charging') {
    orb.visible = true; orb.position.copy(mouthW);
    const full = beam.charge >= 1;
    orb.scale.setScalar((0.4 + beam.charge * 1.6) * (full ? 1 + Math.sin(time * 30) * 0.15 : rand(0.9, 1.1)));
    az.mouthMat.color.setRGB(0.25 + beam.charge * 0.75, 0.03 + beam.charge * 0.2, 0.03);
    if (Math.random() < beam.charge) particles.spawn(mouthW.x + rand(-1.5, 1.5), mouthW.y + rand(-1.5, 1.5), mouthW.z + rand(-1.5, 1.5), 0, 0, 0, 1, 0.2, 0.1, 0.25, 0.6, 1, 0, 0);
  } else if (beam.state !== 'firing') {
    orb.visible = false;
    az.mouthMat.color.setRGB(0.23, 0.02, 0.02);
  }
  if (beam.state !== 'firing') { shake = Math.max(0, shake - dt * 2); hitLight.intensity *= 0.85; return; }

  beam.t += dt;
  if (beam.t >= beam.dur) {
    beam.state = 'idle';
    for (const m of beam.meshes) m.visible = false;
    impactS.visible = false; orb.visible = false;
    return;
  }
  computeAim();
  beamDir.copy(aimP).sub(mouthW).normalize();
  const pts = beam.pts;
  pts[0].copy(mouthW);
  const hm = hasSpoon && !towerBeam ? homing(mouthW, beamDir) : null; // The Tower: el Spoon Bender no actúa
  for (let i = 1; i <= BEAM_N; i++) {
    const s = (i / BEAM_N) * BEAM_L;
    if (!hm) _ra.copy(mouthW).addScaledVector(beamDir, s);
    else if (s <= hm.d) _ra.copy(mouthW).addScaledVector(beamDir, s).addScaledVector(hm.off, (s / hm.d) ** 2); // se dobla hacia la estatua
    else _ra.copy(hm.T).addScaledVector(hm.nd, s - hm.d);
    if (towerBeam) pts[i].copy(_ra); // The Tower: rayo completamente recto, sin retraso en la punta
    else pts[i].lerp(_ra, 1 - Math.exp(-dt * (60 / (1 + i * 0.22)))); // la punta va con retraso: el rayo se curva
  }
  if (hm) for (let k = 0; k < 3; k++) {
    const q = pts[1 + ((Math.random() * (BEAM_N - 1)) | 0)];
    particles.spawn(q.x, q.y, q.z, rand(-2, 2), rand(-2, 2), rand(-2, 2), 0.65, 0.3, 1, 0.5, 1.2, 1, 0, 1);
  }
  const hit = trace(pts);
  const vis = [];
  const last = hit ? hit.i : BEAM_N;
  for (let i = 0; i <= last; i++) vis.push(pts[i].clone());
  if (hit) vis.push(hit.p.clone());
  if (vis.length < 2) vis.push(pts[1].clone());
  for (let i = 1; i < vis.length - 1; i++) vis[i].add(_rb.set(Math.sin(time * 27 + i), Math.cos(time * 31 + i * 1.3), Math.sin(time * 23 + i * 0.7)).multiplyScalar(0.12));
  const env = Math.min(1, beam.t / 0.08) * (beam.t > beam.dur - 0.3 ? (beam.dur - beam.t) / 0.3 : 1);
  const pulse = 1 + Math.sin(time * 48) * 0.13;
  const curve = new THREE.CatmullRomCurve3(vis);
  const segs = Math.min(140, vis.length * 3);
  const bv = beamVis(), radial = bv > 1 ? 14 : isTouch ? 6 : 8;
  const flare = 4 + 5 * bv, clen = curve.getLength(), _c = new THREE.Vector3();
  for (const m of beam.meshes) {
    m.geometry.dispose();
    const g = new THREE.TubeGeometry(curve, segs, Math.max(0.01, m.userData.r * env * pulse * bv), radial, false);
    // estrecha el arranque: el rayo sale fino de la boca y se abre hasta su grosor completo
    const pos = g.attributes.position;
    for (let i = 0; i <= segs; i++) {
      const k = 0.18 + 0.82 * smooth(0, flare, (i / segs) * clen);
      if (k >= 1) continue;
      curve.getPointAt(i / segs, _c);
      for (let j = 0; j <= radial; j++) {
        const idx = i * (radial + 1) + j;
        pos.setXYZ(idx, _c.x + (pos.getX(idx) - _c.x) * k, _c.y + (pos.getY(idx) - _c.y) * k, _c.z + (pos.getZ(idx) - _c.z) * k);
      }
    }
    m.geometry = g;
  }
  orb.visible = true; orb.position.copy(mouthW); orb.scale.setScalar(3 * env * pulse * beamVis());
  shake = 0.22 * env * Math.sqrt(beamVis());
  if (hit) {
    impactS.visible = true; impactS.position.copy(hit.p);
    impactS.scale.setScalar((hit.kind === 'statue' ? 11 : 8) * env * beamScale * rand(0.85, 1.15));
    hitLight.position.copy(hit.p); hitLight.intensity = 5 * env;
    for (let k = 0; k < 6; k++) {
      const c = Math.random() < 0.5 ? [1, 0.35, 0.1] : [1, 0.8, 0.3];
      particles.spawn(hit.p.x, hit.p.y, hit.p.z, rand(-14, 14), rand(-4, 16), rand(-14, 14), c[0], c[1], c[2], rand(0.3, 0.7), rand(0.8, 1.6), 1.5, 25, 0);
    }
    beam.carveT -= dt;
    if (beam.carveT <= 0) {
      beam.carveT = 0.065;
      _rc.copy(hit.p).addScaledVector(beamDir, 0.8);
      if (hit.kind === 'statue') carve(_rc, beamDir);
      else carveTerrain(_rc, beamDir);
    }
  } else { impactS.visible = false; hitLight.intensity = 0; }
  if (buildMode) {
    beam.carveT -= dt;
    if (beam.carveT <= 0) { beam.carveT = 0.065; restoreAlong(vis); }
  }
}

// =====================================================================
//  Entrada: teclado/ratón y táctil
// =====================================================================
const hintEl = document.getElementById('hint');
function writeHint(device) {
  const el = document.getElementById('hintText');
  el.textContent = '';
  for (const n of [1, 2, 3, 'portal']) {
    const line = document.createElement('div');
    line.textContent = t(n === 'portal' ? 'dimension.hint.portal' : `dimension.hint.${device}.${n}`);
    el.appendChild(line);
  }
  document.getElementById('hintGo').textContent = t(device === 'touch' ? 'dimension.hint.go.touch' : device === 'pad' ? 'dimension.hint.go.pad' : 'dimension.hint.go');
}
writeHint(isTouch ? 'touch' : 'keys');
addEventListener('gamepadconnected', () => { if (!started) writeHint('pad'); });
document.querySelector('#ach .k').textContent = t('dimension.ach.kicker');
document.querySelector('#hint .t').textContent = t('dimension.hint.title');
let ready = false;
function start() {
  sfx.init();
  if (!ready || started) return;
  started = true;
  hintEl.classList.add('hide');
}
let noLock = false, dragLook = false;
addEventListener('keydown', (e) => {
  input.keys[e.code] = true;
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  start();
  if (e.repeat) return;
  if (e.code === 'KeyP' || e.code === 'Escape') togglePostit();
  if (e.code === 'KeyQ') throwBomb();
});
addEventListener('keyup', (e) => { input.keys[e.code] = false; });
// The charge hum is stopped from updateBeam, which runs in the animation frame: a hidden page runs no frame, so the hum
// would go on sounding until it came back. Losing focus or the page, the hum ends at once (issue #617).
addEventListener('blur', () => { input.keys = {}; input.fireHeld = false; sfx.chargeStop(); });
addEventListener('pagehide', () => sfx.chargeStop());
document.addEventListener('visibilitychange', () => { if (document.hidden) sfx.chargeStop(); });
addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') return;
  const first = !started;
  start();
  if (e.button === 2) { dragLook = true; return; }
  if (!noLock && document.pointerLockElement !== canvas) {
    try {
      const r = canvas.requestPointerLock();
      if (r && r.catch) r.catch(() => { noLock = true; });
    } catch { noLock = true; }
    if (first) return;
  }
  if (e.button === 0) input.fireHeld = true;
});
addEventListener('pointerup', (e) => {
  if (e.pointerType === 'touch') return;
  if (e.button === 0) input.fireHeld = false;
  if (e.button === 2) dragLook = false;
});
addEventListener('mousemove', (e) => {
  if (document.pointerLockElement === canvas || dragLook || (noLock && e.buttons & 1)) look(e.movementX, e.movementY, 0.0024);
});
document.addEventListener('pointerlockerror', () => { noLock = true; });
// con el ratón capturado el navegador se come el Esc: al soltarse abrimos el post-it y al volver a jugar se cierra
document.addEventListener('pointerlockchange', () => {
  if (!started) return;
  postEl.classList.toggle('open', document.pointerLockElement !== canvas);
});

// --- táctil
const joyEl = document.getElementById('joy'), knobEl = document.getElementById('knob'), fireEl = document.getElementById('fire');
const upEl = document.getElementById('up'), downEl = document.getElementById('down');
const T = { joy: null, jx: 0, jy: 0, fire: null, fx: 0, fy: 0, vert: null, looks: new Map() };
const JR = 55;
function joyAt(x, y) {
  const w = 130;
  T.jx = clamp(x, w / 2 + 6, innerWidth * 0.5); T.jy = clamp(y, w / 2 + 6, innerHeight - w / 2 - 6);
  joyEl.style.left = T.jx - w / 2 + 'px'; joyEl.style.top = T.jy - w / 2 + 'px'; joyEl.style.bottom = 'auto';
}
function joyReset() { joyEl.style.left = ''; joyEl.style.top = ''; joyEl.style.bottom = ''; knobEl.style.transform = ''; input.joyX = input.joyY = 0; }
document.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch') return;
  e.preventDefault();
  document.body.classList.add('touch');
  const first = !started;
  start();
  if (!crazyGamesBuild && first && document.documentElement.requestFullscreen && !document.fullscreenElement)
    document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  const t = e.target;
  if (t.closest && t.closest('#postitBtn')) togglePostit();
  else if (t.closest && t.closest('#bombBtn')) throwBomb();
  else if (t.closest && t.closest('#fire')) { T.fire = e.pointerId; T.fx = e.clientX; T.fy = e.clientY; input.fireHeld = true; fireEl.classList.add('pressed'); }
  else if (t.closest && (t.closest('#up') || t.closest('#down'))) { const up = !!t.closest('#up'); T.vert = e.pointerId; input.vert = up ? 1 : -1; (up ? upEl : downEl).classList.add('pressed'); }
  else if (e.clientX < innerWidth * 0.45 && T.joy === null) { T.joy = e.pointerId; joyAt(e.clientX, e.clientY); }
  else T.looks.set(e.pointerId, { x: e.clientX, y: e.clientY });
}, { passive: false });
document.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'touch') return;
  const KL = 0.0058;
  if (e.pointerId === T.fire) { look(e.clientX - T.fx, e.clientY - T.fy, KL); T.fx = e.clientX; T.fy = e.clientY; }
  else if (e.pointerId === T.joy) {
    let dx = (e.clientX - T.jx) / JR, dy = (e.clientY - T.jy) / JR;
    const l = Math.hypot(dx, dy);
    if (l > 1) { dx /= l; dy /= l; }
    input.joyX = dx; input.joyY = -dy;
    knobEl.style.transform = `translate(${dx * JR}px,${dy * JR}px)`;
  } else if (T.looks.has(e.pointerId)) {
    const p = T.looks.get(e.pointerId);
    look(e.clientX - p.x, e.clientY - p.y, KL);
    p.x = e.clientX; p.y = e.clientY;
  }
}, { passive: false });
function touchEnd(e) {
  if (e.pointerType !== 'touch') return;
  if (e.pointerId === T.fire) { T.fire = null; input.fireHeld = false; fireEl.classList.remove('pressed'); }
  if (e.pointerId === T.joy) { T.joy = null; joyReset(); }
  if (e.pointerId === T.vert) { T.vert = null; input.vert = 0; upEl.classList.remove('pressed'); downEl.classList.remove('pressed'); }
  T.looks.delete(e.pointerId);
}
document.addEventListener('pointerup', touchEnd);
document.addEventListener('pointercancel', touchEnd);
document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault());

// =====================================================================
//  Bucle principal
// =====================================================================
const _dbs = new THREE.Vector2();
function onResize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 1 ? 74 : 62;
  camera.updateProjectionMatrix();
  renderer.getDrawingBufferSize(_dbs);
  particles.mat.uniforms.uScale.value = _dbs.y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
}
addEventListener('resize', onResize);
onResize();

// mantener R: fundido a negro y la partida vuelve a empezar (las marcas del post-it se guardan aparte y se conservan)
const fadeEl = document.getElementById('fade');
const RESTART_T = 1.3;
let rHold = 0, restarting = false;
function updateRestart(dt) {
  rHold = input.keys.KeyR ? rHold + dt : Math.max(0, rHold - dt * 3);
  fadeEl.style.opacity = Math.min(1, rHold / RESTART_T);
  if (sfx.ok()) sfx.master.gain.value = 0.9 * (1 - Math.min(1, rHold / RESTART_T));
  if (rHold >= RESTART_T && !restarting) {
    restarting = true;
    try { sessionStorage.setItem('sotano.dimension.restart', '1'); } catch {}
    location.reload();
  }
}

let perfT = 0, perfN = 0;
function perfAdapt(dt) {
  perfT += dt; perfN++;
  if (perfT > 2.5) {
    const avg = perfT / perfN;
    if (avg > 1 / 40 && PR > 1) { PR = Math.max(1, PR - 0.25); renderer.setPixelRatio(PR); onResize(); }
    perfT = 0; perfN = 0;
  }
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  time += dt;
  if (ready) {
    updatePlayer(started ? dt : 0);
    updateAzazel(dt);
    updateCamera(dt);
    updateBeam(dt);
    updateCubes(dt);
    updateRockets(dt);
    particles.update(dt);
    updateSkyMsg(dt);
    updateItem(dt);
    updatePickups(dt);
    updateBombs(dt);
    updateChest(dt);
    updateHatch(dt);
    updateRestart(dt);
    updatePad(dt);
    updatePortal(dt);
    fwLight.intensity *= Math.exp(-dt * 5);
    rebuildDirty();
    perfAdapt(dt);
  }
  updateClouds(dt);
  sky.position.copy(camera.position);
  renderer.render(scene, camera);
}

function init() {
  buildStatue();
  countFigure();
  countZones();
  jTotal = jLeft = jVox.size;
  vox0 = vox.slice();
  for (let ck = 0; ck < NCZ; ck++) for (let cj = 0; cj < NCY; cj++) for (let ci = 0; ci < NCX; ci++) buildChunk(ci, cj, ck);
  buildTerrain();
  placeHatch();
  const cp = Math.cos(player.pitch);
  fwd.set(-Math.sin(player.yaw) * cp, Math.sin(player.pitch), -Math.cos(player.yaw) * cp);
  updateCamera(0, true);
  ready = true;
  document.getElementById('loading').classList.add('hide');
  postToHost('ready');
  // a post-it completed on an earlier visit is complete on this one too: the run hears it once more
  if (allMarks()) postToHost('complete');
}

// =====================================================================
//  The return portal: a frame of stone near where you arrive; flying into it takes you back to the run
// =====================================================================
const PORTAL = new THREE.Vector3(26, 52, 108);
const portal = (() => {
  const g = new THREE.Group();
  const stone = new THREE.MeshLambertMaterial({ color: 0x8d8780 });
  for (const [x, y, w, h] of [[-4, 0, 1.6, 12], [4, 0, 1.6, 12], [0, 6, 9.6, 1.6], [0, -6, 9.6, 1.6]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.6), stone);
    m.position.set(x, y, 0);
    g.add(m);
  }
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 10.4), new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  g.add(pane);
  g.position.copy(PORTAL);
  g.lookAt(player.pos.x, PORTAL.y, player.pos.z);
  scene.add(g);
  return { g, pane, t: 0, gone: false };
})();
function updatePortal(dt) {
  portal.t += dt;
  // a slow breath of light, under the 3 Hz rule
  portal.pane.material.opacity = 0.38 + 0.12 * Math.sin(portal.t * Math.PI);
  if (Math.random() < 0.25) particles.spawn(PORTAL.x + rand(-3, 3), PORTAL.y + rand(-5, 5), PORTAL.z + rand(-1, 1), 0, rand(1, 3), 0, 1, 0.95, 0.8, rand(0.4, 0.8), 1, 1, 0, 1);
  if (!started || portal.gone) return;
  _v.copy(player.pos); _v.y += 1.3;
  if (_v.distanceTo(PORTAL) < 4.2) { portal.gone = true; sfx.itemGet(); postToHost('leave'); }
}

// =====================================================================
//  Gamepad (the browser's standard mapping): left stick flies, right stick looks, RT charges and fires, A and B up and
//  down, X drops a bomb, View opens the post-it, holding Menu starts the statue again
// =====================================================================
const pad = { fire: false, vert: 0, x: false, view: false, menu: false };
const dead = (v) => (Math.abs(v) < 0.18 ? 0 : v);
function updatePad(dt) {
  const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find((g) => g && g.connected);
  if (!gp) return;
  const b = (i) => !!gp.buttons[i]?.pressed;
  if (gp.buttons.some((x) => x?.pressed)) start();
  const lx = dead(gp.axes[0] ?? 0), ly = dead(gp.axes[1] ?? 0), rx = dead(gp.axes[2] ?? 0), ry = dead(gp.axes[3] ?? 0);
  if (T.joy === null) { input.joyX = lx; input.joyY = -ly; }
  if (rx || ry) look(rx, ry, 2.6 * dt);
  const fire = (gp.buttons[7]?.value ?? 0) > 0.4;
  if (fire !== pad.fire) { pad.fire = fire; input.fireHeld = fire; }
  const vert = b(0) ? 1 : b(1) ? -1 : 0;
  if (vert !== pad.vert) { pad.vert = vert; if (T.vert === null) input.vert = vert; }
  if (b(2) && !pad.x) throwBomb();
  pad.x = b(2);
  if (b(8) && !pad.view) togglePostit();
  pad.view = b(8);
  // holding Menu starts the statue again, as holding R does
  if (b(9) !== pad.menu) { pad.menu = b(9); input.keys.KeyR = pad.menu; }
}
requestAnimationFrame(frame);
setTimeout(init, 60);

// para depurar desde la consola
window.G = { player, input, beam, az, items, showMessage, launchRocket, spawnItem, collapseFigure, completeFigure, sget, camera, start: () => start(), trace, beamPts: beam.pts,
  get scenery() { return [sceneryLeft, sceneryTotal]; }, finishScenery,
  spawnPickup, explodeBomb, openRoom, get hatchState() { return { hatchOpen, g: !!hatch.g, anim: hatchAnim }; },
  get jState() { return { jTotal, jLeft, pyroSpawned, pyroTaken, bombsN, bombPower }; }, transformLeviathan, CHEST, ROOM, crumblePedestal, completeFigure, mark,
  get zones() { return { skatesLeft, skatesTotal, stickLeft, stickTotal, pedLeft, pedTotal, basementFound, hatch: hatch.pos, speedMul, chainHits, bombPower, goldTint }; },
  get state() { return { bombsN, keysN, roomOpen, chestOpen, hasSpoon, headLeft, headTotal, keySpawned, marks, itemsPicked }; },
  get beamScale() { return beamScale; }, get buildMode() { return buildMode; }, get figure() { return [figureLeft, figureTotal]; } };
