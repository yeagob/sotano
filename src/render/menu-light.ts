import * as THREE from 'three';
import { pal } from '../content/palette';

const REACH = 5.2;
const MOTES = 46;
const EASE_S = 1.1;

const BEAM = {
  vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    varying vec2 vAt;
    uniform vec3 core, rim;
    uniform float power, time, seed;
    void main() {
      float x = abs(vAt.x - 0.5) * 2.0;
      float side = pow(clamp(1.0 - x, 0.0, 1.0), 1.4);
      float strands = 0.72 + 0.28 * sin(vAt.x * 21.0 + seed + 0.6 * sin(time * 0.23 + seed)) * sin(vAt.x * 9.0 - time * 0.17 + seed);
      float fall = smoothstep(0.0, 0.22, vAt.y) * (0.3 + 0.7 * vAt.y);
      gl_FragColor = vec4(mix(rim, core, vAt.y), side * strands * fall * power);
      #include <colorspace_fragment>
    }`,
};

const POOL = {
  vertexShader: BEAM.vertexShader,
  fragmentShader: `
    varying vec2 vAt;
    uniform vec3 core, rim;
    uniform float power;
    void main() {
      float r = length(vAt * 2.0 - 1.0), k = pow(clamp(1.0 - r, 0.0, 1.0), 1.6);
      gl_FragColor = vec4(mix(rim, core, k), k * power);
      #include <colorspace_fragment>
    }`,
};

export class MenuLight {
  readonly group = new THREE.Group();
  private readonly time = { value: 0 };
  private readonly power = { value: 0 };
  private readonly floor = { value: 0 };
  private readonly motes: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private level = 0;

  constructor(private readonly still: boolean) {
    const core = { value: new THREE.Color(pal('light.core')) }, rim = { value: new THREE.Color(pal('light.gold')) };
    const glow = { transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide } as const;
    for (const [x, z, wide, lean, seed] of [[-0.5, 0, 2.6, 0.16, 0], [0.35, 0.35, 1.7, 0.1, 2.4], [-1.3, -0.3, 1.3, 0.24, 5.1]] as const) {
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(wide, REACH), new THREE.ShaderMaterial({ ...BEAM, ...glow, uniforms: { core, rim, power: this.power, time: this.time, seed: { value: seed } } }));
      beam.position.set(x, REACH / 2, z);
      beam.rotation.z = lean;
      this.group.add(beam);
    }
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(5, 3), new THREE.ShaderMaterial({ ...POOL, ...glow, uniforms: { core, rim, power: this.floor } }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(-0.2, 0.05, 0);
    const pos = new Float32Array(MOTES * 3);
    this.motes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: pal('light.hot'), size: 0.035, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    this.motes.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.motes.frustumCulled = false;
    this.group.add(pool, this.motes);
    this.group.visible = false;
    this.drift(0);
  }

  private drift(t: number) {
    const pos = this.motes.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < MOTES; i++) {
      const a = i * 2.399, fall = ((i * 0.618 + t * (0.012 + 0.01 * (i % 5) / 5)) % 1), y = (1 - fall) * 4.2;
      pos.setXYZ(i, -0.35 - 0.16 * (y - 2) + Math.sin(a + t * 0.11) * (0.25 + (i % 7) * 0.14), y, Math.cos(a * 1.7 + t * 0.09) * 0.8);
    }
    pos.needsUpdate = true;
  }

  place(x: number, y: number, z: number, turn = 0) { this.group.position.set(x, y, z); this.group.rotation.y = turn; }

  update(dt: number, on: boolean) {
    this.level = Math.min(1, Math.max(0, this.level + (on ? dt : -dt) / EASE_S));
    this.group.visible = this.level > 0;
    if (!this.group.visible) return;
    if (!this.still) this.time.value += dt;
    this.power.value = 0.5 * this.level;
    this.floor.value = 0.42 * this.level;
    this.motes.material.opacity = 0.85 * this.level;
    this.drift(this.time.value);
  }
}
