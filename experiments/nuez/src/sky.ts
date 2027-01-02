import * as THREE from 'three';
import type { Land } from './land';

export function makeSky(land: Land) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: land.uniforms,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); }',
    fragmentShader: `varying vec3 d; uniform float uDawn, uTime;
      float h(vec3 c){ return fract(sin(dot(c, vec3(12.98, 78.23, 37.7))) * 43758.5); }
      void main(){
        vec3 n = normalize(d);
        float y = n.y;
        vec3 night = mix(vec3(.004,.005,.016), vec3(.018,.022,.07), smoothstep(-.9, .25, y));
        night = mix(night, vec3(.006,.008,.03), smoothstep(.2, .8, y));
        vec3 c = floor(n * 260.);
        float s = h(c);
        vec3 stars = vec3(.9,.92,1.) * step(.9988, s) * (.35 + .65 * sin(uTime * (.6 + s * 2.) + s * 900.) * .5 + .3) * smoothstep(1., .0, uDawn);
        float east = max(0., dot(n, normalize(vec3(-.34, .06, -1.))));
        vec3 day = mix(vec3(.62,.26,.30), vec3(.95,.55,.34), smoothstep(-.7, .02, y));
        day = mix(day, vec3(.20,.42,.72), smoothstep(.0, .5, y));
        day += vec3(1.,.62,.25) * (pow(east, 14.) * .35 + smoothstep(.9952, .9962, east) * .9);
        float k = smoothstep(0., 1., uDawn);
        gl_FragColor = vec4(mix(night + stars, day, k), 1.);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return mesh;
}

function soft() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,255,255,.42)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

const glowTexture = { value: null as THREE.Texture | null };

export function makeGlow(color: number, size: number, strength: number) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: (glowTexture.value ??= soft()), color, transparent: true, opacity: strength, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  s.scale.setScalar(size);
  return s;
}
