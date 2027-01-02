import * as THREE from 'three';
import { buildModel, type View } from '../../../src/entities/enemies';
import type { EnemyDef } from '../../../src/enemies/types';
import { prismaDesign } from '../../../src/content/prisma';
import { PrismaConversion } from '../../../src/render/prisma-conversion';
import { Transcendence } from '../../../src/render/transcendence';

function veil(material: THREE.Material, wake: { value: number }) {
  const before = material.onBeforeCompile.bind(material), key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => `${key}/veil`;
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    shader.uniforms.uWake = wake;
    shader.fragmentShader = 'uniform float uWake;\n' + shader.fragmentShader.replace('#include <tonemapping_fragment>', `
      float veilLum = dot(gl_FragColor.rgb, vec3(0.3, 0.55, 0.15));
      gl_FragColor.rgb = mix(veilLum * vec3(0.24, 0.31, 0.56), gl_FragColor.rgb, uWake);
      #include <tonemapping_fragment>`);
  };
  material.needsUpdate = true;
}

export class Being {
  readonly group = new THREE.Group();
  readonly view: View;
  readonly signs: Record<string, number> = { talk: 0, breath: 0, walk: 0, joy: 0, sleep: 0 };
  readonly wake = { value: 0 };
  awake = false;
  x = 0; y = 0; z = 0;
  vy = 0;
  turn = 0;
  facing = 0;
  joy = 0;
  asleep = 1;
  private clock = 0;
  private bloom?: Transcendence;
  private change?: PrismaConversion;
  private squash = 0;
  private punch = 0;
  private puffed = 0;

  constructor(readonly def: EnemyDef, readonly scale: number, form: 'creature' | 'big' | 'none', seed = 1) {
    this.view = buildModel(def, 'black', false, true, seed, true);
    for (const m of new Set(this.materials(this.view.group))) veil(m, this.wake);
    if (form === 'creature') this.bloom = new Transcendence(this.view.group, def.id, def.size[1], undefined, { view: this.view, def });
    if (form === 'big') {
      const design = prismaDesign(def.id)!;
      const other = buildModel({ ...def, model: design.model }, 'black', false, true, seed, true);
      this.change = new PrismaConversion(this.view, other, design.tint, def.size[0], def.size[1], true);
    }
    this.group.add(this.view.group);
    this.group.scale.setScalar(scale);
  }

  private materials(root: THREE.Object3D) {
    const out: THREE.Material[] = [];
    root.traverse(o => { if (o instanceof THREE.Mesh) out.push(...(Array.isArray(o.material) ? o.material : [o.material])); });
    return out;
  }

  place(x: number, y: number, z: number, turn: number) { this.x = x; this.y = y; this.z = z; this.turn = this.facing = turn; }
  kick(by = 1) { this.punch = 5 * by; }
  face(x: number, z: number) { this.turn = Math.atan2(x - this.x, z - this.z); }

  update(dt: number, breath: number, bright: number) {
    this.clock += dt;
    const ease = (a: number, b: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k));
    this.wake.value = ease(this.wake.value, this.awake ? 1 : bright, 2.4);
    this.asleep = ease(this.asleep, this.awake ? 0 : 1, 5);
    this.joy = Math.max(0, this.joy - dt);
    this.puffed = ease(this.puffed, breath, 9);
    this.signs.breath = this.puffed;
    this.signs.sleep = this.asleep;
    this.signs.joy = ease(this.signs.joy!, this.joy > 0 ? 1 : 0, 10);
    const gap = Math.atan2(Math.sin(this.turn - this.facing), Math.cos(this.turn - this.facing));
    this.facing += gap * (1 - Math.exp(-dt * 9));
    this.punch += (-this.squash * 150 - this.punch * 9) * dt;
    this.squash = Math.max(-0.4, Math.min(0.5, this.squash + this.punch * dt));
    const own = this.def.id === 'nuez' ? 0 : this.puffed * 0.2, hum = this.asleep * 0.035 * Math.sin(this.clock * 1.5);
    const s = this.scale;
    this.group.scale.set(s * (1 + own - this.squash * 0.5), s * (1 + own * 0.8 + this.squash + hum - this.asleep * 0.06), s * (1 + own - this.squash * 0.5));
    this.group.position.set(this.x, this.y, this.z);
    this.group.rotation.y = this.facing;
    const shut = this.asleep > 0.5 && this.def.id !== 'nuez';
    const motion = this.def.motion;
    this.view.rig?.play(r => { motion?.(r); if (shut) r.express({ open: 0.07, slant: 0, cheek: 0 }); }, {
      dt, state: shut ? 'rest' : 'idle', stage: 0, move: 0, act: 0, pulse: 0, speed: this.signs.walk! * 2, health: 1, flash: 0,
      allied: false, kin: this.joy > 0 ? 'friend' : 'peace', signs: this.signs, imagination: true, prismaJoy: this.joy > 0 ? 1 : 0,
    }, null);
    this.bloom?.update(dt, this.awake ? 1 : 0, false, false, this.clock, true);
    if (this.change && this.view.rig) this.change.form.rig?.mirrorPose(this.view.rig, this.joy > 0 ? 1 : 0);
    this.change?.update(dt * 0.35, this.awake ? 1 : 0, this.clock, true, false);
  }
}
