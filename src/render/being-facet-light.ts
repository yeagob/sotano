// The thirteen 01L beings keep their palette in play. This is a response of the skin,
// not a light source or a post-process: the creature's warm pool still falls on the world.
import type * as THREE from 'three';

/**
 * Compose with standard, room and dynamic lighting. Modulate only the material's emissive by the
 * actual per-pixel pigment (including vertex colours), then finish the opaque linear colour before
 * tone mapping, colour conversion and fog. One shared program, no extra pass, sampler or light slot.
 * Freeze and ally inversion can bypass the finish without rebuilding a material or its program.
 */
export function attachBeingFacetLight(material: THREE.MeshLambertMaterial, enabled: { value: number }) {
  const prior = material.onBeforeCompile.bind(material);
  const oldKey = material.customProgramCacheKey();
  material.customProgramCacheKey = () => oldKey + '/imagination-facets-1';
  material.onBeforeCompile = (shader, renderer) => {
    prior(shader, renderer);
    shader.uniforms.uBeingFacets = enabled;
    shader.fragmentShader = 'uniform float uBeingFacets;\n' + shader.fragmentShader
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (uBeingFacets > 0.5) {
          totalEmissiveRadiance *= 0.03 + 0.68 * sqrt(max(diffuseColor.rgb, vec3(0.0)));
        }`)
      .replace('#include <tonemapping_fragment>', `
        if (uBeingFacets > 0.5) {
          vec3 beingN = inverseTransformDirection(normal, viewMatrix);
          float facetKey = 0.36 + 0.64 * max(0.0, dot(beingN, normalize(vec3(-0.45, 0.82, 0.38))));
          vec3 pigment = diffuseColor.rgb * (0.16 + 0.70 * facetKey);
          vec3 skin = mix(gl_FragColor.rgb, pigment, 0.66);
          float peak = max(max(skin.r, skin.g), skin.b);
          gl_FragColor.rgb = skin / (1.0 + 0.65 * peak);
        }
        #include <tonemapping_fragment>`);
  };
}
