import * as THREE from 'three';
import type { View } from '../entities/enemies';
import type { EnemyDef } from '../enemies/types';
import type { CosmeticParticles } from './cosmetic-particles';
import { PRISMA_MASK, prismaEase, prismaEnvelope } from './prisma-conversion';
import { pal } from '../content/palette';
import { FROST_MIX, FROST_WHITE } from './frost-tint';

interface Pose { update(): void; reset(): void }
interface Living { view: View; def: EnemyDef; pool?: CosmeticParticles }
export interface TranscendedForm {
  group: THREE.Object3D;
  dispose: () => void;
  tint?: number;
  bind?: (source: View, def: EnemyDef) => Pose;
}
export type TranscendedFactory = () => TranscendedForm;
export type FormLoader = (id: string) => Promise<TranscendedFactory | null>;

export const BLOOM_SECONDS = 0.35;
export const HOLD_SECONDS = 0.45;
export const ASCENT_SECONDS = 1.9;
export const TRANSCEND_SECONDS = BLOOM_SECONDS + HOLD_SECONDS + ASCENT_SECONDS;
export const ASCENT_RISE = 0.9;
const RECOIL = 0.2;

const FORMS = import.meta.glob<TranscendedFactory>('../content/creatures/transcended/*.ts', { import: 'default' });
const loaded = new Map<string, Promise<TranscendedFactory | null>>();

export const loadForm: FormLoader = id => {
  let form = loaded.get(id);
  if (!form) {
    const load = FORMS[`../content/creatures/transcended/${id}.ts`];
    form = load ? load().catch(() => { loaded.delete(id); return null; }) : Promise.resolve(null);
    loaded.set(id, form);
  }
  return form;
};

const VERTEX = 'uniform mat4 uTranscendRoot;\nvarying vec3 vTranscend;\n';
const FRAGMENT = `
  ${PRISMA_MASK}
  uniform vec4 uLivingPrisma;
  uniform vec4 uTranscend;
  uniform vec3 uTranscendLight;
  uniform vec4 uTranscendFrost;
  varying vec3 vTranscend;
  float transcendAt() {
    if (uLivingPrisma.w > 0.) return conversionCell(vTranscend, uLivingPrisma.w);
    vec3 cell = fract(floor(vTranscend * 32.0 + 0.01) * vec3(0.1031, 0.1030, 0.0973));
    cell += dot(cell, cell.yzx + 33.33);
    return clamp(vTranscend.y * uTranscend.z, 0.0, 1.0) * 0.8 + fract((cell.x + cell.y) * cell.z) * 0.19 + 0.005;
  }
`;

type Shared = Record<'uLivingPrisma' | 'uTranscendRoot' | 'uTranscend' | 'uTranscendLight' | 'uTranscendFrost', THREE.IUniform>;

function mask(material: THREE.Material, side: 'birth' | 'form', shared: Shared) {
  const prior = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => `${key}/transcend-${side}-1`;
  material.onBeforeCompile = (shader, renderer) => {
    prior(shader, renderer);
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = VERTEX + shader.vertexShader.replace('#include <project_vertex>', `
      vTranscend = (uTranscendRoot * modelMatrix * vec4(transformed, 1.0)).xyz;
      #include <project_vertex>`);
    shader.fragmentShader = FRAGMENT + shader.fragmentShader
      .replace('#include <clipping_planes_fragment>', `
        float transcendCell = transcendAt();
        if (transcendCell < uTranscend.y) discard;
        ${side === 'birth' ? 'if (uTranscend.w > 0.5 && transcendCell < uTranscend.x) discard;' : 'if (transcendCell >= uTranscend.x) discard;'}
        #include <clipping_planes_fragment>`)
      .replace('#include <tonemapping_fragment>', `
        ${side === 'form' ? 'gl_FragColor.rgb = mix(gl_FragColor.rgb, uTranscendFrost.rgb, uTranscendFrost.w);' : ''}
        if (uLivingPrisma.w > 0.) {
          float fringe = conversionFringe(transcendCell, uTranscend.x);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uLivingPrisma.rgb, fringe*.32);
        } else {
          float transcendEdge = step(0.001, uTranscend.x) * (1.0 - step(0.999, uTranscend.x)) * (1.0 - smoothstep(0.0, 0.05, abs(transcendCell - uTranscend.x)));
          transcendEdge = max(transcendEdge, step(0.001, uTranscend.y) * (1.0 - smoothstep(0.0, 0.16, transcendCell - uTranscend.y)));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uTranscendLight, transcendEdge * 0.6);
        }
        #include <tonemapping_fragment>`);
  };
  material.needsUpdate = true;
}

function meshes(root: THREE.Object3D, each: (m: THREE.Material) => void) {
  root.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) each(m as THREE.Material);
  });
}

export class Transcendence {
  progress = 0;
  form: TranscendedForm | null = null;
  private width = 0;
  private pose?: Pose;
  private stars?: ReturnType<CosmeticParticles['register']>;
  private readonly living = new THREE.Vector4(0, 0, 0, 0);
  private gone = 0;
  private disposed = false;
  private readonly birth: THREE.Object3D[];
  private readonly shared: Shared;

  constructor(private readonly group: THREE.Object3D, id: string, height: number, load: FormLoader = loadForm,
    private life?: Living) {
    this.birth = [...group.children];
    this.shared = {
      uLivingPrisma: { value: this.living },
      uTranscendRoot: { value: new THREE.Matrix4() },
      uTranscend: { value: new THREE.Vector4(0, 0, 1 / height, 0) },
      uTranscendLight: { value: new THREE.Color(pal('light.hot')) },
      uTranscendFrost: { value: new THREE.Vector4(FROST_WHITE.r, FROST_WHITE.g, FROST_WHITE.b, 0) },
    };
    meshes(group, m => mask(m, 'birth', this.shared));
    void load(id).then(make => {
      if (!make || this.disposed) return;
      const form = make();
      meshes(form.group, m => mask(m, 'form', this.shared));
      if (this.life && form.bind && form.tint !== undefined) {
        const { view, def } = this.life;
        const bounds = prismaEnvelope(form.group, ...def.size);
        const tint = new THREE.Color(form.tint);
        this.living.set(tint.r, tint.g, tint.b, bounds.height);
        this.pose = form.bind(view, def);
        this.width = bounds.width;
        if (this.progress > 0) this.pose.update();
      }
      this.form = form;
      this.group.add(form.group);
      this.place();
    });
  }

  update(dt: number, target: number, hurt = false, frost = false, time = 0, near = true) {
    const goal = hurt ? Math.min(RECOIL, target) : target;
    if (this.life && !hurt) this.progress = prismaEase(this.progress, goal, dt);
    else this.progress += (goal - this.progress) * (1 - Math.exp(-dt * (hurt ? 16 : 5)));
    if (Math.abs(goal - this.progress) < 0.002) this.progress = goal;
    if (this.pose && this.progress > 0 && this.group.visible) this.pose.update();
    if (this.life?.pool && this.pose && this.form?.tint !== undefined && near && this.group.visible && this.progress > .025) {
      this.stars ??= this.life.pool.register(this.group, this.form.tint, this.width, this.living.w, false);
      this.stars.show(this.progress, time, true, true);
    } else this.hideStars();
    (this.shared.uTranscendFrost.value as THREE.Vector4).w = frost ? FROST_MIX : 0;
    this.place();
  }

  hideStars() {
    this.stars?.dispose();
    this.stars = undefined;
  }

  // Before the first frame of the authored ascent restore both original merged buffers.
  // A deferred import that resolves after this point must also stay in its rest pose.
  endLife() {
    this.hideStars();
    this.life = undefined;
    this.living.w = 0;
    this.pose?.reset();
    this.pose = undefined;
  }

  leave(elapsed: number) {
    this.progress = Math.max(this.progress, Math.min(1, elapsed / BLOOM_SECONDS));
    const t = Math.min(1, Math.max(0, (elapsed - BLOOM_SECONDS - HOLD_SECONDS) / ASCENT_SECONDS));
    this.gone = t;
    this.place();
    return t;
  }

  private place() {
    this.group.updateWorldMatrix(true, false);
    (this.shared.uTranscendRoot.value as THREE.Matrix4).copy(this.group.matrixWorld).invert();
    const v = this.shared.uTranscend.value as THREE.Vector4;
    v.x = this.life && !this.form ? 0 : this.progress; v.y = this.gone; v.w = this.form ? 1 : 0;
    if (!this.form) return;
    this.form.group.visible = this.progress > 0;
    const whole = this.progress >= 1;
    for (const o of this.birth) o.visible = !whole;
  }

  dispose() {
    this.hideStars();
    this.life = undefined;
    this.pose = undefined;
    this.disposed = true;
    this.form?.group.removeFromParent();
    this.form?.dispose();
    this.form = null;
  }
}
