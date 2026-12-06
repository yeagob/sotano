import * as THREE from 'three';
import { pal } from '../content/palette';
import type { DressingRoom, LampPlace } from './dressing-plan';

// The two camera views include three rooms: the hall, the Sanctuary and the way down.
const SOURCES = 5;
const ROOMS = 3;

/** How much of a lit room's own colour survives where no flame reaches (owner, 2026-12-06: a little darker than 0.18). */
export const UMBRAL_AMBIENT = 0.15;
/** Within this many blocks of a wall, floor or ceiling, a face borrows that surface's normal, so corners meet without a cut. */
export const UMBRAL_BEND = 1.6;

/**
 * The mesher's baked face shade (src/world/mesher.ts FACES), written as one continuous function of the normal:
 * x faces 0.8, z faces 0.65, top 1.0, bottom 0.5. On a cardinal normal it is the baked value exactly; on a normal bent
 * between two faces it blends them, so two faces meeting at a corner reach the same value on the seam.
 */
export function softShade(n: readonly [number, number, number]): number {
  const [x, y, z] = n;
  const len2 = x * x + y * y + z * z || 1;
  return (0.8 * x * x + 0.65 * z * z + (y > 0 ? 1.0 : 0.5) * y * y) / len2;
}

/**
 * The normal a face of a room uses for its light: its own, plus the normal of every other room surface (the four walls,
 * the floor, the ceiling) weighted by how close that surface's plane is. Two faces meeting at a seam get the same result.
 */
export function bentNormal(
  n: readonly [number, number, number], p: readonly [number, number, number],
  bounds: readonly [number, number, number, number], y0: number, y1: number, reach = UMBRAL_BEND,
): [number, number, number] {
  const m: [number, number, number] = [n[0], n[1], n[2]];
  const add = (sx: number, sy: number, sz: number, d: number) => {
    if (n[0] * sx + n[1] * sy + n[2] * sz > 0.5) return;
    const w = 1 - smooth(0, reach, Math.abs(d));
    m[0] += sx * w; m[1] += sy * w; m[2] += sz * w;
  };
  add(1, 0, 0, p[0] - bounds[0]); add(-1, 0, 0, bounds[2] - p[0]);
  add(0, 0, 1, p[2] - bounds[1]); add(0, 0, -1, bounds[3] - p[2]);
  add(0, 1, 0, p[1] - y0); add(0, -1, 0, y1 - p[1]);
  const l = Math.hypot(m[0], m[1], m[2]) || 1;
  return [m[0] / l, m[1] / l, m[2] / l];
}

function smooth(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export class UmbralLightStudy {
  private readonly sources = Array.from({ length: SOURCES }, () => new THREE.Vector4());
  private readonly bounds = Array.from({ length: ROOMS }, () => new THREE.Vector4());
  /** Each room's floor face and ceiling face, in world y. */
  private readonly spans = Array.from({ length: ROOMS }, () => new THREE.Vector2(0, -1));
  private readonly roomY = new THREE.Vector2();

  /** Fixed, world-space lights for the opening composition. XZ bounds keep adjacent rooms in shadow. */
  setRoom(slot: number, room: DressingRoom) {
    this.bounds[slot]!.set(room.x0, room.z0, room.x0 + room.w, room.z0 + room.d);
    this.spans[slot]!.set(room.y0, room.y0 + room.height);
    this.roomY.set(room.y0, room.y0 + 8);
  }

  setFlame(slot: number, p: LampPlace) {
    const inward = 0.375;
    const x = p.side === 'x-' ? inward : p.side === 'x+' ? 1 - inward : 0.5;
    const z = p.side === 'z-' ? inward : p.side === 'z+' ? 1 - inward : 0.5;
    this.sources[slot]!.set(p.x + x, p.y + 0.75, p.z + z, 1);
  }

  setPendant(x: number, y: number, z: number) {
    this.sources[1]!.set(x, y, z, 1);
  }

  setEnergy(slot: number, energy: number) {
    this.sources[slot]!.w = energy;
  }

  clear() {
    for (const source of this.sources) source.w = 0;
    for (const bounds of this.bounds) bounds.set(0, 0, 0, 0);
    for (const span of this.spans) span.set(0, -1);
  }

  /**
   * Reuse the game's atlas, AO and fog. Composes with any earlier onBeforeCompile patch.
   * `baked`: the material carries the mesher's vertex colour (AO × face shade); the face shade is then replaced by the
   * continuous one of the bent normal, so the walls' corners and a cube's faces take the flame by the same rule.
   */
  attach(material: THREE.Material, baked = false) {
    const previous = material.onBeforeCompile.bind(material);
    const priorKey = material.customProgramCacheKey();
    material.customProgramCacheKey = () => priorKey + '/umbral-study-2' + (baked ? 'b' : '');
    material.onBeforeCompile = (shader, renderer) => {
      previous(shader, renderer);
      shader.uniforms.studyFlames = { value: this.sources };
      shader.uniforms.studyBounds = { value: this.bounds };
      shader.uniforms.studySpans = { value: this.spans };
      shader.uniforms.studyY = { value: this.roomY };
      shader.uniforms.studyFire = { value: new THREE.Color(pal('light.ember')) };
      shader.vertexShader = 'varying vec3 vStudyWorld;\n' + shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vStudyWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = `
        varying vec3 vStudyWorld;
        uniform vec4 studyFlames[${SOURCES}];
        uniform vec4 studyBounds[${ROOMS}];
        uniform vec2 studySpans[${ROOMS}];
        uniform vec2 studyY;
        uniform vec3 studyFire;

        float roomMask(vec4 bounds) {
          vec2 fromWall = min(vStudyWorld.xz - bounds.xy, bounds.zw - vStudyWorld.xz);
          return smoothstep(-1.2, -0.04, min(fromWall.x, fromWall.y));
        }

        void studyBend(inout vec3 m, vec3 n, vec3 s, float d) {
          if (dot(n, s) > 0.5) return;
          m += s * (1.0 - smoothstep(0.0, ${UMBRAL_BEND.toFixed(2)}, abs(d)));
        }

        // The face's own normal bent toward every nearby room surface: equal on both sides of a seam.
        vec3 bentNormal(vec3 n, vec4 b, vec2 span) {
          vec3 p = vStudyWorld, m = n;
          studyBend(m, n, vec3(1.0, 0.0, 0.0), p.x - b.x);
          studyBend(m, n, vec3(-1.0, 0.0, 0.0), b.z - p.x);
          studyBend(m, n, vec3(0.0, 0.0, 1.0), p.z - b.y);
          studyBend(m, n, vec3(0.0, 0.0, -1.0), b.w - p.z);
          studyBend(m, n, vec3(0.0, 1.0, 0.0), p.y - span.x);
          if (span.y > span.x) studyBend(m, n, vec3(0.0, -1.0, 0.0), span.y - p.y);
          return normalize(m);
        }

        float softShade(vec3 n) {
          return 0.8 * n.x * n.x + 0.65 * n.z * n.z + (n.y > 0.0 ? 1.0 : 0.5) * n.y * n.y;
        }

        float pool(vec4 flame, vec3 normal) {
          vec3 ray = flame.xyz - vStudyWorld;
          float d2 = max(dot(ray, ray), 0.01);
          float incidence = max(0.0, dot(normal, ray * inversesqrt(d2)));
          // A broad indirect skirt gives way to the directional light on the nearest faces.
          return flame.w * (0.25 + 1.35 * incidence) * (1.0 - smoothstep(13.0, 57.0, d2)) / (1.0 + 0.22 * d2);
        }
      ` + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec3 surfaceNormal = normalize(cross(dFdx(vStudyWorld), dFdy(vStudyWorld)));
        if (vStudyWorld.y >= studyY.x - 0.05 && vStudyWorld.y <= studyY.y) {
          float hall = roomMask(studyBounds[0]);
          float gift = roomMask(studyBounds[1]);
          float way = roomMask(studyBounds[2]);
          float region = max(hall, max(gift, way));
          if (region > 0.0) {
            // the room this fragment belongs to most gives the surfaces its normal bends toward
            int home = hall >= gift && hall >= way ? 0 : (gift >= way ? 1 : 2);
            vec4 hb = home == 0 ? studyBounds[0] : (home == 1 ? studyBounds[1] : studyBounds[2]);
            vec2 hs = home == 0 ? studySpans[0] : (home == 1 ? studySpans[1] : studySpans[2]);
            vec3 bent = bentNormal(surfaceNormal, hb, hs);
            vec3 albedo = diffuseColor.rgb;
            #ifdef STUDY_BAKED
              // swap the mesher's per-face shade for the continuous one, keeping its AO
              albedo *= mix(1.0, softShade(bent) / softShade(surfaceNormal), region);
            #endif
            float energy = hall * pool(studyFlames[0], bent)
                         + gift * (2.6 * pool(studyFlames[1], bent) + pool(studyFlames[2], bent) + pool(studyFlames[3], bent))
                         + way * pool(studyFlames[4], bent);
            diffuseColor.rgb = mix(diffuseColor.rgb, albedo * ${UMBRAL_AMBIENT.toFixed(3)}, region);
            diffuseColor.rgb += energy * (albedo * 2.3 + sqrt(albedo) * 0.54) * mix(studyFire, vec3(1.0), 0.13);
          }
        }
      `);
      if (baked) shader.defines = { ...shader.defines, STUDY_BAKED: '' };
    };
  }
}
