import * as THREE from 'three';

interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; span: number; size: number; fall: number; to: THREE.Vector3 | null }

const N = 700;

export class Sparks {
  readonly mesh: THREE.InstancedMesh;
  private bits: Bit[] = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, span: 1, size: 0, fall: 0, to: null }));
  private next = 0;
  private o = new THREE.Object3D();
  private tint = new THREE.Color();

  constructor() {
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), N);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < N; i++) this.mesh.setColorAt(i, this.tint.set(0xffffff));
  }

  add(x: number, y: number, z: number, v: [number, number, number], color: number, size: number, span: number, fall = 0, to: THREE.Vector3 | null = null) {
    const i = this.next;
    this.next = (i + 1) % N;
    Object.assign(this.bits[i]!, { x, y, z, vx: v[0], vy: v[1], vz: v[2], life: span, span, size, fall, to });
    this.mesh.setColorAt(i, this.tint.set(color));
    this.mesh.instanceColor!.needsUpdate = true;
  }

  burst(x: number, y: number, z: number, n: number, speed: number, colors: readonly number[], size = 0.12, up = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.4 + Math.random() * 0.6);
      this.add(x, y, z, [Math.cos(a) * s, up * (1 + Math.random() * 3), Math.sin(a) * s], colors[i % colors.length]!, size * (0.6 + Math.random() * 0.8), 0.9 + Math.random() * 0.9, 4);
    }
  }

  update(dt: number) {
    this.bits.forEach((b, i) => {
      if (b.life > 0) {
        b.life -= dt;
        if (b.to) {
          const k = 1 - b.life / b.span, pull = dt * (2 + 9 * k);
          b.x += (b.to.x - b.x) * pull; b.y += (b.to.y - b.y) * pull; b.z += (b.to.z - b.z) * pull;
        } else {
          b.vy -= b.fall * dt;
          const drag = Math.exp(-dt * 1.6);
          b.vx *= drag; b.vz *= drag;
        }
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      }
      const t = Math.max(0, b.life / b.span), s = b.life > 0 ? b.size * Math.min(1, t * 2.2) : 0;
      this.o.position.set(b.x, b.y, b.z);
      this.o.scale.setScalar(s);
      this.o.rotation.set(b.life * 2, b.life * 3, 0);
      this.o.updateMatrix();
      this.mesh.setMatrixAt(i, this.o.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
