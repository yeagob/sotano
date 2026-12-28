import * as THREE from 'three';
import { pal, type PalToken } from '../content/palette';

const STARS = 1100, MOTES = 220, FAR = 50, COLUMN = 34;
const GLOW = 46;
const STAR = 2.8, STAR_AT = 720;

function points(at: (r: () => number, i: number) => [number, number, number], count: number, tints: readonly PalToken[], size: number, near: boolean): THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial> {
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    pos.set(at(r, i), i * 3);
    c.setHex(pal(tints[Math.floor(r() * tints.length)]!)).multiplyScalar(0.35 + 0.65 * r());
    c.toArray(col, i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ vertexColors: true, size, sizeAttenuation: near, transparent: true, depthWrite: false, fog: false }));
  p.frustumCulled = false;
  return p;
}

const LIGHT = {
  vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    varying vec2 vAt;
    uniform vec3 core, rim;
    uniform float power;
    void main() {
      float r = length(vAt);
      float inner = pow(clamp(1.0 - r / 0.3, 0.0, 1.0), 1.5), outer = pow(clamp(1.0 - r, 0.0, 1.0), 2.2);
      gl_FragColor = vec4(mix(rim, core, clamp(inner * 1.6, 0.0, 1.0)), clamp(inner + 0.55 * outer, 0.0, 1.0) * power);
      #include <colorspace_fragment>
    }`,
};

const DOME = {
  vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    varying vec3 vDir;
    uniform vec3 ink, haze, glow, band;
    float cloud(vec3 p) { return 0.5 + 0.5 * sin(p.x * 3.1 + 1.7 * sin(p.y * 2.3 + p.z)) * sin(p.z * 2.7 + 1.3 * sin(p.x * 1.9 - p.y)); }
    void main() {
      vec3 d = normalize(vDir);
      float along = exp(-9.0 * pow(dot(d, band), 2.0));
      float thick = along * (0.35 + 0.65 * cloud(d * 1.6)) * (0.6 + 0.4 * cloud(d * 4.3));
      gl_FragColor = vec4(ink + (haze - ink) * (0.25 + 0.75 * thick) + glow * 0.22 * thick * thick, 1.0);
      #include <colorspace_fragment>
    }`,
};

export class Cosmos {
  readonly scene = new THREE.Scene();
  private readonly sky = new THREE.Group();
  private readonly stars: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private readonly buffer = new THREE.Vector2();
  private readonly light: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

  constructor(up: THREE.Vector3) {
    const band = new THREE.Vector3(0.5, 0.35, 0.8).normalize(), v = new THREE.Vector3();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(FAR + 4, 32, 20), new THREE.ShaderMaterial({
      ...DOME, side: THREE.BackSide, depthWrite: false,
      uniforms: { ink: { value: new THREE.Color(pal('ink.void')) }, haze: { value: new THREE.Color(pal('cold.deep')) }, glow: { value: new THREE.Color(pal('cold.dim')) }, band: { value: band } },
    }));
    dome.renderOrder = -1;
    this.sky.add(dome);
    this.stars = points((r, i) => {
      do v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); while (v.lengthSq() > 1 || v.lengthSq() < 0.01);
      v.normalize();
      if (i % 2) v.addScaledVector(band, -v.dot(band) * (0.8 + 0.2 * r())).normalize();
      v.multiplyScalar(FAR);
      return [v.x, v.y, v.z];
    }, STARS, ['bone.paper', 'light.core', 'cold.white', 'cold.body'], STAR, false);
    this.sky.add(this.stars);
    this.light = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      ...LIGHT, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { core: { value: new THREE.Color(pal('light.core')) }, rim: { value: new THREE.Color(pal('light.gold')) }, power: { value: 0 } },
    }));
    this.light.position.copy(up).normalize().multiplyScalar(GLOW);
    this.sky.add(this.light);
    this.scene.add(this.sky, points(r => [3.5 + (r() - 0.5) * 16, 4 + r() * COLUMN, 3 + (r() - 0.5) * 16], MOTES, ['light.gold', 'light.hot', 'light.core'], 0.09, true));
  }

  render(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, rise: number) {
    this.sky.position.copy(camera.position);
    this.light.quaternion.copy(camera.quaternion);
    this.light.scale.setScalar(9 + 60 * rise);
    this.light.material.uniforms.power!.value = Math.min(1, 0.35 + rise);
    this.stars.material.size = Math.max(1.5, STAR * renderer.getDrawingBufferSize(this.buffer).y / STAR_AT) / renderer.getPixelRatio();
    renderer.render(this.scene, camera);
    renderer.clearDepth();
  }

  dispose() {
    this.scene.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.geometry) return;
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
  }
}
