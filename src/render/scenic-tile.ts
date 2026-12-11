import { ATLAS_COLS, ATLAS_ROWS, TILE_PX } from '../content/tiles';

/** One texel per tile is the coarsest safe mip: at a lower resolution grass, bark and neighbouring tiles
 *  merge across the atlas. Use nearest within each mip, and clamp the footprint before sampling. */
export const scenicTileSample = /* glsl */ `
#ifdef USE_MAP
  const vec2 atlasPixels = vec2(${ATLAS_COLS * TILE_PX}.0, ${ATLAS_ROWS * TILE_PX}.0);
  vec2 du = dFdx(vMapUv), dv = dFdy(vMapUv);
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
