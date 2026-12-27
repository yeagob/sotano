import * as THREE from 'three';
import { pal } from '../../src/content/palette';
import { buildModel } from '../../src/entities/enemies';
import type { EnemyDef, ModelPart } from '../../src/enemies/types';
import { buildPlush, type PlushPart } from '../../src/sky/render/plush';
import type { DeityShow, Parts, SkyActor } from '../../src/sky/types';
import { DEITIES_BEFORE, DEITIES_AFTER, type DeityEntry, type Shot } from './deities-entries';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(pal('light.core'), pal('rock.f1.outline'), 2));
const sun = new THREE.DirectionalLight(pal('sky.albedo'), 1);
sun.position.set(0.4, 1, 0.3);
scene.add(sun);
scene.background = new THREE.Color(pal('sky.day'));

interface Built { holder: THREE.Group; parts: Parts; entry: DeityEntry }
const cache = new Map<string, Built>();

function get(id: string, before: boolean): Built {
  const key = id + before;
  let built = cache.get(key);
  if (!built) {
    const entry = (before ? DEITIES_BEFORE : DEITIES_AFTER)[id]!;
    const view = before ? buildModel({ model: [...entry.list] as ModelPart[] } as unknown as EnemyDef) : buildPlush(entry.list as PlushPart[]);
    const holder = new THREE.Group();
    holder.add(view.group);
    const parts = new Map<string, THREE.Object3D>();
    for (const [name, list] of view.parts) if (list[0]) parts.set(name, list[0]);
    parts.set('@holder', holder);
    cache.set(key, built = { holder, parts, entry });
    scene.add(holder);
  }
  for (const b of cache.values()) b.holder.visible = b === built;
  return built;
}

export interface Draw extends Shot { id: string; before?: boolean; w?: number; h?: number; yaw?: number; pitch?: number; dist?: number; fov?: number; aim?: number; bg?: string }

function draw(o: Draw) {
  const { holder, parts, entry } = get(o.id, !!o.before);
  const show = {
    actor: { state: o.state ?? 'Watching', t: o.t ?? 1, body: { x: 0, y: 0, z: 0 } } as unknown as SkyActor,
    telegraphing: null, time: o.t ?? 1, warning: o.warning ?? null, warn: o.warn ?? 0, strike: o.strike ?? 0,
    smile: o.smile ?? 0, block: o.block ?? 0, blockFrom: { x: o.fromX ?? 0.8, y: 0.2, z: 0.6 }, yaw: 0,
  } as DeityShow;
  entry.pose(parts, o, show);
  const w = o.w ?? 480, h = o.h ?? 480, yaw = o.yaw ?? 0, pitch = o.pitch ?? 0, dist = o.dist ?? 8.5, aim = o.aim ?? 1.65;
  renderer.setSize(w, h, false);
  const cam = new THREE.PerspectiveCamera(o.fov ?? 28, w / h, 0.1, 200);
  cam.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, aim + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
  cam.up.set(0, Math.abs(pitch) > 1.5 ? 0 : 1, Math.abs(pitch) > 1.5 ? -Math.sign(pitch) : 0);
  cam.lookAt(0, aim, 0);
  if (o.bg) scene.background = new THREE.Color(o.bg);
  renderer.info.reset();
  renderer.render(scene, cam);
  const box = new THREE.Box3().setFromObject(holder);
  return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, min: box.min.toArray(), max: box.max.toArray() };
}

Object.assign(window, { deity: { draw, canvas: renderer.domElement } });
