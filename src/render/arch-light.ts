import * as THREE from 'three';
import { MAT } from '../content/materials';
import { pal } from '../content/palette';
import { ATLAS_COLS, ATLAS_ROWS } from '../content/tiles';

const sources = new WeakMap<THREE.MeshBasicMaterial, THREE.Vector3>();

export function archLightPosition(material: THREE.MeshBasicMaterial | undefined) {
  return material && sources.get(material);
}

/** World space color gradient around the doorway's inner lip. The atlas is sampled as usual. */
export function attachArchLight(material: THREE.MeshBasicMaterial) {
  const source = new THREE.Vector3(0, -10000, 0);
  sources.set(material, source);
  material.customProgramCacheKey = () => 'umbral-sanctuary-arch-v1';
  material.onBeforeCompile = shader => {
    shader.uniforms.umbralSource = { value: source };
    shader.uniforms.umbralWarm = { value: new THREE.Color(pal('light.hot')) };
    shader.vertexShader = 'varying vec3 vUmbralWorld;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n vUmbralWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;',
    );
    shader.fragmentShader = `
      varying vec3 vUmbralWorld;
      uniform vec3 umbralSource;
      uniform vec3 umbralWarm;
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      #ifdef USE_MAP
        vec2 grid = vec2(${ATLAS_COLS}.0, ${ATLAS_ROWS}.0);
        vec2 tile = floor(vMapUv * grid);
        float tileId = (grid.y - 1.0 - tile.y) * grid.x + tile.x;
        if (tileId == ${MAT.frame}.0 || tileId == ${MAT.goldframe}.0) {
          vec3 delta = vUmbralWorld - umbralSource;
          float falloff = 1.0 - smoothstep(0.35, 3.15, length(delta * vec3(1.0, 0.78, 0.89)));
          diffuseColor.rgb *= 1.0 + umbralWarm * (0.50 * falloff);
        }
      #endif
    `);
  };
}
