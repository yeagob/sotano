import * as THREE from 'three';
import { MAT } from '../content/materials';
import { pal, palCss, type PalToken } from '../content/palette';
import { WayProgress, type WayLight } from '../world/guided-ways';
import { CREST_R, type Mountains } from '../world/mountains';
import { presenceHomes } from '../world/presence-homes';
import type { OuterLandmarkKey } from '../world/outer-landmark';

const sm = THREE.MathUtils.smoothstep;
const HUES: Record<OuterLandmarkKey, PalToken> = {
  ice: 'outer.hint.ice', mountain: 'outer.hint.mountain', desert: 'outer.hint.desert', port: 'outer.hint.port',
};
const KINDLE_SECONDS = 1.6, WAKE_SECONDS = 2.2;
const GLOW_FADE = 190, GLOW_FAR = 250;
const SMOKE_HEIGHT = 92, SMOKE_WIDTH = 30, SMOKE_ROWS = 14, SMOKE_NEAR = 26, SMOKE_FAR = 1700;

function glowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!, white = palCss('outer.hint.highlight');
  const glow = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, white + 'F0');
  glow.addColorStop(0.16, white + 'B0');
  glow.addColorStop(0.42, white + '40');
  glow.addColorStop(1, white + '00');
  g.fillStyle = glow;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function smokeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const g = c.getContext('2d')!, white = palCss('outer.hint.highlight');
  const puffs = [[29, 14, 27], [36, 44, 28], [27, 74, 27], [34, 104, 29], [38, 136, 26], [28, 166, 28], [35, 198, 27], [30, 230, 28]] as const;
  for (const [x, y, radius] of puffs) for (const wrap of [-256, 0, 256]) {
    const puff = g.createRadialGradient(x, y + wrap, 0, x, y + wrap, radius);
    puff.addColorStop(0, white + '8C');
    puff.addColorStop(0.5, white + '58');
    puff.addColorStop(1, white + '00');
    g.fillStyle = puff;
    g.fillRect(0, 0, 64, 256);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

function smokeGeometry(): THREE.BufferGeometry {
  const positions: number[] = [], uvs: number[] = [], colors: number[] = [], index: number[] = [];
  for (let i = 0; i <= SMOKE_ROWS; i++) {
    const k = i / SMOKE_ROWS, lean = 20 * k ** 1.6, half = SMOKE_WIDTH * (0.3 + 0.7 * k ** 0.8) / 2;
    const alpha = sm(k, 0, 0.05) * (1 - k) ** 0.9;
    for (const side of [-1, 1]) {
      positions.push(lean + side * half, SMOKE_HEIGHT * k, 0);
      uvs.push((side + 1) / 2, k * 0.85);
      colors.push(1, 1, 1, alpha);
    }
    if (i < SMOKE_ROWS) { const a = i * 2; index.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  g.setIndex(index);
  return g;
}

interface Lamp { readonly light: WayLight; readonly key: OuterLandmarkKey; readonly index: number; readonly sprite: THREE.Sprite; glow: number }

export class WayView {
  private readonly root = new THREE.Group();
  private readonly glow = glowTexture();
  private readonly smokeMap = smokeTexture();
  private readonly progress: WayProgress;
  private readonly lamps: Lamp[] = [];
  private readonly smoke: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null = null;
  private readonly fire: THREE.Vector3 | null = null;
  private last = -1;

  constructor(parent: THREE.Object3D, private readonly terrain: Mountains, private readonly block: (x: number, y: number, z: number) => number) {
    this.progress = new WayProgress(terrain.ways, terrain.cx, terrain.cz);
    for (const way of terrain.ways) way.lights.forEach((light, index) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: pal(HUES[way.key]), opacity: 0, transparent: true, depthWrite: false, fog: false }));
      sprite.renderOrder = 1.4;
      sprite.visible = false;
      this.root.add(sprite);
      this.lamps.push({ light, key: way.key, index, sprite, glow: 0 });
    });
    const camp = presenceHomes(terrain).find(h => h.id === 'wanderer')?.station;
    if (camp) {
      this.fire = new THREE.Vector3(camp.x + 0.5, terrain.surfaceY + camp.d + 1, camp.z + 0.5);
      this.smoke = new THREE.Mesh(smokeGeometry(), new THREE.MeshBasicMaterial({
        map: this.smokeMap, color: pal('outer.void.smoke'), vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
      }));
      this.smoke.name = 'wanderer-smoke';
      this.smoke.renderOrder = 1.35;
      this.smoke.position.copy(this.fire);
      this.root.add(this.smoke);
    }
    this.root.name = 'guided-ways';
    parent.add(this.root);
  }

  reach(x: number, z: number): boolean { return this.progress.reach(x, z) !== null; }

  show(eye: { x: number; y: number; z: number }, time: number, still: boolean) {
    const dt = this.last < 0 ? 0 : Math.min(0.1, Math.max(0, time - this.last));
    this.last = time;
    this.root.visible = true;
    const { surfaceY } = this.terrain;
    for (const lamp of this.lamps) {
      const { light, sprite } = lamp, x = light.x + 0.5, y = surfaceY + light.d + 0.5, z = light.z + 0.5;
      const dx = eye.x - x, dy = eye.y - y, dz = eye.z - z, distance = Math.hypot(dx, dy, dz);
      const lit = lamp.index < this.progress.litOn(lamp.key) && this.block(light.x, surfaceY + light.d, light.z) === MAT.starstone;
      if (!lit) lamp.glow = 0;
      else lamp.glow = Math.min(1, lamp.glow + dt / (distance < 60 ? KINDLE_SECONDS : WAKE_SECONDS));
      const newest = lamp.index === this.progress.litOn(lamp.key) - 1;
      const weight = sm(lamp.glow, 0, 1) * (1 - sm(distance, GLOW_FADE, GLOW_FAR)) * (newest ? 1 : 0.55);
      sprite.visible = weight > 0.01;
      if (!sprite.visible) continue;
      const forward = Math.min(1.1, distance * 0.5) / Math.max(distance, 0.001);
      sprite.position.set(x + dx * forward, y + dy * forward, z + dz * forward);
      const breath = still || !newest ? 1 : 1 + 0.07 * Math.sin(time * 1.5 + lamp.index);
      const size = (light.kind === 'arch' ? 7 : 4.4) * (1 + sm(distance, 20, 120) * 1.8) * breath;
      sprite.scale.set(size, size, 1);
      sprite.material.opacity = weight * 0.92;
    }
    if (!this.smoke || !this.fire) return;
    const sx = eye.x - this.fire.x, sz = eye.z - this.fire.z, away = Math.hypot(sx, sz);
    const radius = Math.hypot(eye.x - this.terrain.cx, eye.z - this.terrain.cz);
    const weight = sm(radius, CREST_R - 36, CREST_R - 8) * sm(away, SMOKE_NEAR, 90) * (1 - sm(away, SMOKE_FAR - 200, SMOKE_FAR));
    this.smoke.visible = weight > 0.01;
    if (!this.smoke.visible) return;
    this.smoke.rotation.y = Math.atan2(sx, sz);
    this.smoke.scale.set(1 + sm(away, 200, 800) * 0.6, 1, 1);
    this.smoke.material.opacity = weight * 0.9;
    this.smokeMap.offset.y = still ? 0 : -(time * 0.018) % 1;
  }

  hide() { this.root.visible = false; }

  dispose() {
    for (const { sprite } of this.lamps) sprite.material.dispose();
    this.smoke?.geometry.dispose();
    this.smoke?.material.dispose();
    this.glow.dispose();
    this.smokeMap.dispose();
    this.root.removeFromParent();
  }
}
