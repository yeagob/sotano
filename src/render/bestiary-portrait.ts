import * as THREE from 'three';
import { pal } from '../content/palette';
import { buildModel, paintAllied, type View } from '../entities/enemies';
import { isImaginationBeing } from '../entities/growth';
import { IceGiants } from '../entities/ice-giants';
import { WORM, type SandWorm } from '../entities/sand-worm';
import type { EnemyDef } from '../enemies/types';
import { partsOfDeity, partsOfMinion, type Being, type Look } from '../game/bestiary';
import { attachBeingFacetLight } from './being-facet-light';
import { IceGiantsView } from './ice-giants-view';
import { WormView } from './worm-view';

const TURN = 0.52;
const FOV = 24;
const MARGIN = 1.1;

interface Model { readonly root: THREE.Object3D; readonly turn: number; free(): void }

function drop(root: THREE.Object3D, materials: Set<THREE.Material>) {
  root.traverse(o => {
    if (o instanceof THREE.Mesh) o.geometry.dispose();
    const own = (o as THREE.Mesh | THREE.Sprite).material;
    if (own) for (const m of Array.isArray(own) ? own : [own]) materials.add(m);
  });
}

function beingView(def: EnemyDef, look: Look): View {
  const kind = def.kind ?? 'projection';
  const v = buildModel(def, look.tier, true, def.surface === '01L' || kind === 'projection');
  if (isImaginationBeing({ spec: def }) || (def.presence && def.surface === '01L')) {
    v.facetFinish = { value: 1 };
    for (const m of v.mats) attachBeingFacetLight(m, v.facetFinish);
  }
  v.rig?.play(def.motion, {
    dt: 0.6, state: 'idle', stage: 0, move: 0, act: 0, pulse: 0, speed: 0, health: 1, flash: 0,
    allied: look.ally, kin: kind === 'creature' || def.presence ? 'peace' : look.ally ? 'friend' : 'hostile',
  }, null);
  if (look.ally) paintAllied(v, true);
  return v;
}

function wormSpine(): SandWorm {
  const segments = Array.from({ length: 6 }, (_, k) => {
    const a = k * 0.34;
    return { x: -k * WORM.segLen * 0.94, z: -(1 - Math.cos(a)) * 21, top: WORM.radius * 2, hx: Math.cos(a * 0.8), hz: Math.sin(a * 0.8) };
  });
  return { segments, jaw: 1, marker: null, mouthBlasts: 0, tamed: false, warmth: 0, clock: 0, calmAt: -Infinity } as unknown as SandWorm;
}

function build(b: Being, look: Look, materials: Set<THREE.Material>): Model {
  const root = new THREE.Group(), p = b.portrait;
  if (p.kind === 'ice-giant') {
    const squad = new IceGiants(0, 0, { ground: () => 0, solid: () => false, step() {}, strike() {}, shatter() {} }, 1);
    const guard = squad.guards[0];
    guard.x = guard.z = 0;
    guard.positioned = true;
    if (guard.desired !== undefined) guard.setVariant(guard.desired);
    squad.guards.length = 1;
    squad.active = true;
    const view = new IceGiantsView(root);
    view.update(squad);
    return { root, turn: TURN, free: () => view.dispose() };
  }
  if (p.kind === 'worm') {
    const view = new WormView(root);
    view.update(wormSpine());
    return { root, turn: 1.05 - Math.PI / 2, free: () => { drop(root, materials); view.dispose(); } };
  }
  const def = p.kind === 'being' ? p.def
    : { model: [...(p.kind === 'guardian' ? partsOfDeity(p.animal) : partsOfMinion(p.animal))] } as unknown as EnemyDef;
  const v = p.kind === 'being' ? beingView(def, look) : buildModel(def);
  root.add(v.group);
  return { root, turn: TURN, free: () => drop(root, materials) };
}

function corners(root: THREE.Object3D): THREE.Vector3[] {
  const out: THREE.Vector3[] = [], box = new THREE.Box3(), matrix = new THREE.Matrix4();
  const push = (m: THREE.Matrix4) => {
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
      out.push(new THREE.Vector3(x, y, z).applyMatrix4(m));
    }
  };
  root.updateMatrixWorld(true);
  root.traverseVisible(o => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.computeBoundingBox();
    box.copy(o.geometry.boundingBox!);
    if (!(o instanceof THREE.InstancedMesh)) { push(o.matrixWorld); return; }
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, matrix);
      push(matrix.premultiply(o.matrixWorld));
    }
  });
  return out;
}

export function frameCamera(points: readonly THREE.Vector3[], camera: THREE.PerspectiveCamera) {
  const box = new THREE.Box3().setFromPoints([...points]);
  const centre = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const back = new THREE.Vector3(0, size.y < 0.4 * Math.max(size.x, size.z) ? 0.65 : 0.2, 1).normalize();
  const right = new THREE.Vector3(1, 0, 0), up = new THREE.Vector3().crossVectors(back, right);
  const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const at = new THREE.Vector3(), rel = new THREE.Vector3();
  let shift = 0, side = 0, distance = 1;
  for (let round = 0; round < 6; round++) {
    let top = -Infinity, bottom = Infinity, east = -Infinity, west = Infinity;
    distance = 0;
    at.copy(centre).addScaledVector(up, shift).addScaledVector(right, side);
    for (const p of points) {
      rel.copy(p).sub(at);
      const depth = rel.dot(back);
      distance = Math.max(distance, depth + Math.max(Math.abs(rel.dot(up)), Math.abs(rel.dot(right))) * MARGIN / half);
    }
    for (const p of points) {
      rel.copy(p).sub(at);
      const depth = distance - rel.dot(back), y = rel.dot(up) / depth, x = rel.dot(right) / depth;
      top = Math.max(top, y); bottom = Math.min(bottom, y);
      east = Math.max(east, x); west = Math.min(west, x);
    }
    shift += (top + bottom) / 2 * distance;
    side += (east + west) / 2 * distance;
  }
  camera.position.copy(at).addScaledVector(back, distance);
  camera.near = Math.max(0.01, distance / 100);
  camera.far = distance * 10;
  camera.lookAt(at);
  camera.updateProjectionMatrix();
}

export class BestiaryPortraits {
  private readonly drawn = new Map<string, HTMLCanvasElement>();
  private readonly materials = new Set<THREE.Material>();
  private scene: THREE.Scene | null = null;

  constructor(private readonly renderer: THREE.WebGLRenderer) {}

  draw(canvas: HTMLCanvasElement, b: Being, look: Look) {
    const px = canvas.width, key = `${b.id}/${look.tier}/${look.ally}/${px}`;
    let picture = this.drawn.get(key);
    if (!picture) {
      const made = this.render(b, look, px);
      if (!made) return;
      this.drawn.set(key, picture = made);
    }
    canvas.getContext('2d')?.drawImage(picture, 0, 0);
    canvas.dataset.ready = '';
  }

  release() {
    this.drawn.clear();
    for (const m of this.materials) m.dispose();
    this.materials.clear();
    this.scene = null;
  }

  private stage(): THREE.Scene {
    if (this.scene) return this.scene;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(pal('light.core'), pal('rock.f1.outline'), 2.0));
    const sun = new THREE.DirectionalLight(pal('sky.albedo'), 1.0);
    sun.position.set(-0.45, 1, 0.6);
    scene.add(sun);
    return this.scene = scene;
  }

  private render(b: Being, look: Look, px: number): HTMLCanvasElement | null {
    const { renderer } = this;
    if (renderer.getContext().isContextLost()) return null;
    const scene = this.stage(), model = build(b, look, this.materials);
    const target = new THREE.WebGLRenderTarget(px, px, { colorSpace: THREE.SRGBColorSpace, samples: 4 });
    const before = renderer.getRenderTarget(), colour = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
    try {
      model.root.rotation.y = model.turn;
      scene.add(model.root);
      const camera = new THREE.PerspectiveCamera(FOV, 1);
      frameCamera(corners(model.root), camera);
      renderer.setRenderTarget(target);
      renderer.setClearColor(0, 0);
      renderer.clear();
      renderer.render(scene, camera);
      const buf = new Uint8Array(px * px * 4);
      renderer.readRenderTargetPixels(target, 0, 0, px, px, buf);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = px;
      const g = canvas.getContext('2d');
      if (!g) return null;
      const img = g.createImageData(px, px), row = px * 4;
      for (let y = 0; y < px; y++) img.data.set(buf.subarray((px - 1 - y) * row, (px - y) * row), y * row);
      g.putImageData(img, 0, 0);
      return canvas;
    } finally {
      renderer.setRenderTarget(before);
      renderer.setClearColor(colour, alpha);
      scene.remove(model.root);
      model.free();
      target.dispose();
    }
  }
}
