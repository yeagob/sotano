import type { DataTexture, Vector3 } from 'three';
import { TREE_CONTACT_SIZE } from '../world/tree-landmark';
import { ATLAS_COLS, ATLAS_ROWS, TILE_PX } from '../content/tiles';

/** One texel per tile is the coarsest safe mip: at a lower resolution grass, bark and neighbouring tiles
 *  merge across the atlas. Use nearest within each mip, and clamp the footprint before sampling. */
const tileSample = (bias: string) => /* glsl */ `
#ifdef USE_MAP
  const vec2 atlasPixels = vec2(${ATLAS_COLS * TILE_PX}.0, ${ATLAS_ROWS * TILE_PX}.0);
  vec2 du = dFdx(vMapUv), dv = dFdy(vMapUv);
  du *= ${bias}; dv *= ${bias};
  float limit = ${TILE_PX}.0 / max(${TILE_PX}.0, max(length(du * atlasPixels), length(dv * atlasPixels)));
  diffuseColor *= textureGrad(map, vMapUv, du * limit, dv * limit);
#endif
`;

/** One atmospheric continuation for native land and its cheap relief. Radial depth keeps the haze
 *  stable as the player turns their head. Underground and the independent Sky retain normal fog. */
export const scenicGroundFog = /* glsl */ `
  float scenicMist(float d) {
    return 0.50 * smoothstep(32.0, 162.0, d)
      + 0.23 * smoothstep(120.0, 260.0, d)
      + 0.27 * smoothstep(620.0, 1150.0, d);
  }
`;

export const scenicTileSample = (bias = '1.0') => tileSample(bias);

/** Keep native sampling intact. Enlarge the proxy footprint before the atlas bleed clamp.
 * Both colour and detail follow radial distance, independent of the selected mesh. */
export const landmarkTileSample = (position: string, weight = '1.0', textured = 'true') => `
  float landmarkRange = distance(cameraPosition.xz, ${position}.xz);
  float footprint = 1.0 + 2.8 * ${weight} * smoothstep(155.0, 530.0, landmarkRange);
  if (${textured}) { ${tileSample('footprint')} }
`;

export const landmarkFog = scenicGroundFog + /* glsl */ `
  float landmarkMist(float height, float shoulder, float crownMist, float groundMist) {
    float feet = 1.0 - smoothstep(0.0, shoulder, height);
    return mix(crownMist, max(crownMist, groundMist), feet);
  }
`;

export interface ScenicRootContact {
  map: DataTexture; // red channel is ambient occlusion below the tree's actual root silhouette
  origin: Vector3; // xz: texture's corner; y: ground plane
  strength: number;
}

/** The same world-space root shade for live grass and the distant terrain underneath it. */
export const scenicRootContact = /* glsl */ `
  uniform sampler2D rootContactMap;
  uniform vec3 rootContactOrigin;
  uniform float rootContactStrength;
  float rootContactAt(vec3 p) {
    if (rootContactStrength < 0.001 || abs(p.y - rootContactOrigin.y) > 0.32) return 1.0;
    vec2 uv = (p.xz - rootContactOrigin.xz) / ${TREE_CONTACT_SIZE}.0;
    if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return 1.0;
    return 1.0 - 0.82 * rootContactStrength * texture2D(rootContactMap, uv).r;
  }
`;
