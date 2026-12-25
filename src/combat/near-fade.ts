import type * as THREE from 'three';

export const NEAR_OPACITY = 0.2;
export const NEAR_FADE_END = 4;

export function nearOpacity(distance: number): number {
  const u = Math.min(1, Math.max(0, distance / NEAR_FADE_END));
  return NEAR_OPACITY + (1 - NEAR_OPACITY) * u * u * (3 - 2 * u);
}

export function fadeNearCamera<T extends THREE.Material>(material: T): T {
  const previous = material.onBeforeCompile.bind(material);
  const priorKey = material.customProgramCacheKey();
  material.transparent = true;
  material.customProgramCacheKey = () => `${priorKey}|near-fade`;
  material.onBeforeCompile = (shader, renderer) => {
    previous(shader, renderer);
    const project = '#include <project_vertex>';
    const opaque = '#include <opaque_fragment>';
    shader.vertexShader = 'varying vec3 vNearView;\n' + shader.vertexShader.replace(project,
      `${project}\n vNearView = mvPosition.xyz;`);
    shader.fragmentShader = 'varying vec3 vNearView;\n' + shader.fragmentShader.replace(opaque,
      `diffuseColor.a *= mix(${NEAR_OPACITY.toFixed(3)}, 1.0, smoothstep(0.0, ${NEAR_FADE_END.toFixed(3)}, length(vNearView)));\n ${opaque}`);
  };
  return material;
}
