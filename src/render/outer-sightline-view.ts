import * as THREE from 'three';
import { pal, palCss, type PalToken } from '../content/palette';
import type { Mountains } from '../world/mountains';
import type { OuterLandmarkKey } from '../world/outer-landmark';
import {
  exteriorApproach, landmarkInFront, nearSightlineBlocked, outerSightline, outerSightlineReveal, sightlineFloor,
  type ExteriorPoint, type Sightline,
} from '../world/outer-sightlines';
import { SUMMIT_HALF, SUMMIT_STEP, type SightlineMesh } from '../world/outer-sightline-mesh';
import type { OuterSightlineRequest } from '../world/outer-sightline.worker';
import type { TreeLandmarkSource } from '../world/tree-landmark';
import { landmarkFog, landmarkTileSample } from './scenic-tile';
import { CHUNK } from '../world/world';
import type { ChunkRenderer } from './chunks';
import { MOUNTAIN_MASK_ROWS, mountainMaskBounds, mountainHandoffFog } from './mountain-handoff';

const sm = THREE.MathUtils.smoothstep;
const activeKeys = ['ice', 'mountain', 'desert', 'port'] as const;
const hues: Record<OuterLandmarkKey, PalToken> = {
  ice: 'outer.hint.ice', mountain: 'outer.hint.mountain', desert: 'outer.hint.desert', port: 'outer.hint.port',
};

/** A world-space trace: three small lantern-like lights, not a compass heading, line or screen-space icon. */
function glimmerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const g = c.getContext('2d')!;
  const white = palCss('outer.hint.highlight');
  for (const [x, y, radius] of [[32, 96, 18], [31, 69, 13], [34, 50, 8]] as const) {
    const glow = g.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, white);
    glow.addColorStop(0.20, white + 'F0');
    glow.addColorStop(0.38, white + '7C');
    glow.addColorStop(1, white + '00');
    g.fillStyle = glow;
    g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  return new THREE.CanvasTexture(c);
}

export class OuterSightlineView {
  private readonly root = new THREE.Group();
  private readonly models = new Map<OuterLandmarkKey, THREE.Mesh>();
  private readonly routes = new Map<OuterLandmarkKey, Sightline>();
  private readonly requested = new Set<OuterLandmarkKey>();
  private worker: Worker | null = null;
  private readonly shapeMaterial: THREE.MeshBasicMaterial;
  private readonly glimmer = glimmerTexture();
  private readonly lamps;
  private readonly hasSummit = { value: false };
  private readonly shoulder = { value: 0 };
  private summit?: THREE.Mesh;
  private readonly shapeWeight = { value: 0 };
  private readonly nativeBounds;
  private readonly nativeMask: THREE.DataTexture;
  private nativeKey = '';
  private readonly occluder = { value: new THREE.Vector3(-1e4, -1e4, -1e4) };
  private readonly targetOrigin = { value: new THREE.Vector2() };
  private readonly across = { value: new THREE.Vector2() };
  private route: Sightline | undefined;
  private floorKey = '';
  private lampFloor = [false, false, false];
  private blockedNear = false;
  private readonly relief: (x: number, z: number) => number;

  constructor(parent: THREE.Object3D, atlas: THREE.Texture, private readonly terrain: Mountains,
    private readonly source: TreeLandmarkSource, private readonly solid: (x: number, y: number, z: number) => boolean) {
    this.relief = (x, z) => terrain.surfaceY + 1 + Math.max(0, terrain.heightOf(x, z));
    for (const k of activeKeys) { const route = outerSightline(terrain, k); if (route) this.routes.set(k, route); }
    const peak = this.routes.get('mountain')?.center;
    this.nativeBounds = mountainMaskBounds(peak?.x ?? 0, peak?.z ?? 0);
    const b = this.nativeBounds;
    this.nativeMask = new THREE.DataTexture(new Uint8Array(b.nx * b.nz * MOUNTAIN_MASK_ROWS),
      b.nx * b.nz, MOUNTAIN_MASK_ROWS, THREE.RedFormat, THREE.UnsignedByteType);
    this.nativeMask.needsUpdate = true;
    this.shapeMaterial = new THREE.MeshBasicMaterial({ map: atlas, vertexColors: true, transparent: true });
    this.shapeMaterial.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, { hasSummit: this.hasSummit, shapeShoulder: this.shoulder, shapeWeight: this.shapeWeight, shapeHorizon: this.occluder,
        shapeCenter: this.targetOrigin, shapeAcross: this.across,
        nativeMask: { value: this.nativeMask }, nativeOrigin: { value: new THREE.Vector2(b.x0, b.z0) },
        nativeSize: { value: new THREE.Vector2(b.nx, b.nz) } });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float groundY; varying float vGround; varying vec3 vSightShape;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSightShape = position; vGround = groundY;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vSightShape; varying float vGround; uniform bool hasSummit; uniform float shapeWeight, shapeShoulder; uniform vec3 shapeHorizon; uniform vec2 shapeCenter, shapeAcross; uniform sampler2D nativeMask; uniform vec2 nativeOrigin, nativeSize;' + landmarkFog + mountainHandoffFog)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          if (hasSummit) {
            vec3 inward = vSightShape;
            if (vGround >= 0.0) inward -= normalize(cross(dFdx(vSightShape), dFdy(vSightShape))) * 0.02;
            vec2 column = floor(inward.xz / ${CHUNK}.0) - nativeOrigin;
            if (all(greaterThanEqual(column, vec2(0.0))) && all(lessThan(column, nativeSize))) {
              float u = (column.x + column.y * nativeSize.x + 0.5) / (nativeSize.x * nativeSize.y);
              float row = floor(inward.y / ${CHUNK}.0);
              if (texture2D(nativeMask, vec2(u, ${MOUNTAIN_MASK_ROWS - 0.5} / ${MOUNTAIN_MASK_ROWS}.0)).r > 0.5) discard;
              if (row >= 0.0 && row < ${MOUNTAIN_MASK_ROWS - 1}.0 &&
                texture2D(nativeMask, vec2(u, (row + 0.5) / ${MOUNTAIN_MASK_ROWS}.0)).r > 0.5) discard;
            }
          }`)
        .replace('#include <map_fragment>', landmarkTileSample('vSightShape', '1.0', 'vGround >= 0.0'))
        .replace('#include <fog_fragment>', `#ifdef USE_FOG
          float side = clamp(dot(vSightShape.xz - shapeCenter, shapeAcross) / 19.0, -1.0, 1.0);
          float ground = side < 0.0 ? mix(shapeHorizon.y, shapeHorizon.x, -side) : mix(shapeHorizon.y, shapeHorizon.z, side);
          float d = landmarkRange;
          float alpha = shapeWeight;
          float haze;
          if (vGround < 0.0) {
            // The relief is a continuation of the native slope, never a second castle.
            float edge = distance(vSightShape.xz, shapeCenter);
            alpha *= smoothstep(85.0, 165.0, d) * (1.0 - smoothstep(65.0, ${SUMMIT_HALF * SUMMIT_STEP}.0, edge));
            haze = max(0.78, scenicMist(d));
          } else {
            // Horizon samples are projected to the centre column. Reproject to the
            // fragment's depth before clipping the front steps and back towers.
            float ratio = d / max(1.0, distance(cameraPosition.xz, shapeCenter));
            float floorY = hasSummit ? vGround : max(vGround, mix(cameraPosition.y, ground, ratio));
            float h = vSightShape.y - floorY;
            float air = scenicMist(d);
            float roof = 0.23 + 0.56 * smoothstep(125.0, 525.0, d);
            float foot = mix(air, hasSummit ? 0.80 : 0.96, smoothstep(135.0, 275.0, d));
            haze = landmarkMist(h, shapeShoulder, roof, foot);
            alpha *= hasSummit ? smoothstep(-3.0, 0.0, h) : smoothstep(-0.8, 0.25 * shapeShoulder, h);
          }
          if (hasSummit) haze = mix(haze, scenicMist(d), mountainHandoffWeight(d, distance(vSightShape.xz, shapeCenter)));
          if (alpha < 0.005) discard;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, haze);
          gl_FragColor.a *= alpha;
        #endif`);
    };
    this.lamps = [0, 1, 2].map(() => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glimmer, opacity: 0,
        transparent: true, depthWrite: false, fog: false, color: pal('outer.hint.highlight') }));
      sprite.scale.set(8, 15, 1);
      sprite.renderOrder = 1.4;
      this.root.add(sprite);
      return sprite;
    });
    this.root.name = 'outer-sightlines';
    parent.add(this.root);
    this.hide();
  }

  private requireModel(key: OuterLandmarkKey) {
    if (this.requested.has(key)) return;
    this.requested.add(key);
    if (!this.worker) {
      this.worker = new Worker(new URL('../world/outer-sightline.worker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = ({ data }: MessageEvent<SightlineMesh>) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
        g.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));
        g.setAttribute('uv', new THREE.BufferAttribute(data.uvs, 2));
        g.setAttribute('groundY', new THREE.BufferAttribute(data.ground, 1));
        g.setIndex(new THREE.BufferAttribute(data.indices, 1));
        g.computeBoundingBox();
        const mesh = new THREE.Mesh(g, this.shapeMaterial);
        mesh.name = `outer-silhouette-${data.key}`;
        mesh.renderOrder = 0.7;
        mesh.visible = false;
        if (data.summit) {
          const plane = new THREE.PlaneGeometry(1, 1, SUMMIT_HALF * 2, SUMMIT_HALF * 2);
          plane.setAttribute('position', new THREE.BufferAttribute(data.summit, 3));
          const count = data.summit.length / 3;
          // Negative ground marks terrain vertices in this shared material.
          plane.setAttribute('groundY', new THREE.BufferAttribute(new Float32Array(count).fill(-1), 1));
          const tint = new THREE.Color(pal('rock.f4.base'));
          const colors = new Float32Array(count * 3);
          for (let i = 0; i < count; i++) tint.toArray(colors, i * 3);
          plane.setAttribute('color', new THREE.BufferAttribute(colors, 3));
          this.summit = new THREE.Mesh(plane, this.shapeMaterial);
          this.summit.renderOrder = 0.65;
          mesh.add(this.summit);
        }
        this.models.set(data.key, mesh);
        this.root.add(mesh);
      };
    }
    const request: OuterSightlineRequest = { source: this.source, key };
    this.worker.postMessage(request);
  }

  private updateHorizon(route: Sightline, eye: ExteriorPoint) {
    const key = `${route.key}:${Math.floor(eye.x / 5)}:${Math.floor(eye.y / 2)}:${Math.floor(eye.z / 5)}`;
    if (key === this.floorKey) return;
    this.floorKey = key;
    const c = route.center, dx = c.x - eye.x, dz = c.z - eye.z, distance = Math.hypot(dx, dz) || 1;
    const ax = -dz / distance, az = dx / distance;
    this.targetOrigin.value.set(c.x, c.z);
    this.across.value.set(ax, az);
    const at = (cross: number) => sightlineFloor(eye, { x: c.x + cross * ax, z: c.z + cross * az }, this.relief);
    this.occluder.value.set(at(-19), at(0), at(19));
    this.lampFloor = route.markers.map(m => m.y + 13 > sightlineFloor(eye, m, this.relief));
    const model = this.models.get(route.key), roof = model?.geometry.boundingBox?.max.y ?? c.y;
    this.blockedNear = nearSightlineBlocked(eye, { x: c.x, y: roof - 2, z: c.z }, this.solid);
  }

  show(eye: ExteriorPoint, yaw: number, time: number, chunks: ChunkRenderer, minY: number) {
    const key = exteriorApproach(eye.x - this.terrain.cx, eye.z - this.terrain.cz, this.terrain);
    const route = this.routes.get(key);
    if (!route) { this.hide(); return; }
    const entranceDistance = Math.hypot(eye.x - route.entrance.x, eye.z - route.entrance.z);
    // Absolutely nothing authored by this view is shown until entering the destination's 500-block circle.
    const reveal = outerSightlineReveal(entranceDistance);
    if (reveal <= 0) { this.hide(); return; }
    this.root.visible = true;
    if (this.route !== route) {
      for (const model of this.models.values()) model.visible = false;
      this.route = route;
    }
    const shapeDistance = Math.hypot(eye.x - route.center.x, eye.z - route.center.z);
    if (shapeDistance > 102) this.requireModel(key);
    this.updateHorizon(route, eye);
    const hill = this.occluder.value;
    const model = this.models.get(key);
    this.shapeWeight.value = reveal * sm(shapeDistance, 102, 150);
    this.hasSummit.value = key === 'mountain';
    if (key === 'mountain') {
      chunks.setMountainHandoff(route.center.x, route.center.z, reveal);
      const minRow = Math.floor(minY / CHUNK);
      const nativeKey = `${chunks.mountainCoverageKey}:${minRow}`;
      if (model && this.shapeWeight.value > 0.005 && nativeKey !== this.nativeKey) {
        this.nativeKey = nativeKey;
        chunks.mountainNativeMask(this.nativeMask.image.data as Uint8Array, this.nativeBounds, minRow);
        this.nativeMask.needsUpdate = true;
      }
    }
    this.shoulder.value = key === 'port' ? 9 : key === 'mountain' ? 15 : key === 'ice' ? 27 : 36;
    const actualRoof = model?.geometry.boundingBox?.max.y ?? route.center.y;
    const visibleRoof = actualRoof - Math.max(hill.y, Math.min(hill.x, hill.z));
    this.shapeWeight.value *= sm(visibleRoof, 0, 3);
    if (model) model.visible = this.shapeWeight.value > 0.005 && visibleRoof > 0;
    const readable = !this.blockedNear && landmarkInFront(eye, route.center, yaw)
      && ((model?.visible && reveal >= 0.55 && visibleRoof >= 10 && shapeDistance < 500) || shapeDistance < 112);
    const anchorFade = sm(entranceDistance, 18, 46);
    const to = route.arrival;
    const first = route.markers[0]!;
    const pathX = to.x - first.x, pathZ = to.z - first.z;
    for (const [i, lamp] of this.lamps.entries()) {
      const m = route.markers[i]!, dx = m.x - eye.x, dz = m.z - eye.z, distance = Math.hypot(dx, dz);
      const passed = dx * pathX + dz * pathZ < -Math.hypot(pathX, pathZ) * 28;
      const weight = !readable && !passed && this.lampFloor[i]
        ? reveal * anchorFade * sm(distance, 8, 28) * (1 - sm(distance, 140, 269)) : 0;
      lamp.visible = weight > 0.01;
      lamp.position.set(m.x, m.y + 10 + Math.sin(time * 1.7 + i) * 0.22, m.z);
      lamp.material.opacity = weight * 0.87;
      lamp.material.color.setHex(pal(hues[key]));
    }
  }

  hide() {
    this.root.visible = false;
  }

  dispose() {
    this.worker?.terminate();
    for (const m of this.models.values()) m.geometry.dispose();
    this.summit?.geometry.dispose();
    this.shapeMaterial.dispose();
    this.nativeMask.dispose();
    for (const m of this.lamps) m.material.dispose();
    this.glimmer.dispose();
    this.root.removeFromParent();
  }
}
