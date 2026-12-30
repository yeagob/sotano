import * as THREE from 'three';
import { barLove, convertedHp } from '../combat/polarity';
import type { Faction } from '../entities/actors';
import { pal } from '../content/palette';
import type { View } from '../entities/enemies';
import { finishPrisma } from './prisma-finish';
import type { CosmeticParticles } from './cosmetic-particles';

const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const prismaTarget = (faction: Faction, hp: number, maxHp: number, allyPeak = convertedHp(maxHp)) => faction === 'self'
  ? clamp(hp / Math.max(1e-9, allyPeak, convertedHp(maxHp))) : faction === 'projection' ? barLove(hp, maxHp) : 0;
export const prismaEase = (from: number, target: number, dt: number) => {
  const value = from + (target - from) * (1 - Math.exp(-Math.max(0, dt) * 7));
  return Math.abs(value - target) < .002 ? target : clamp(value);
};

type Uniform = { value: number };
type Shared = Record<string, THREE.IUniform>;
function mask(view: THREE.Object3D, prisma: boolean, shared: Shared) {
  const materials = new Set<THREE.Material>();
  view.traverse(o => {
    if (o instanceof THREE.Mesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m);
  });
  for (const mat of materials) {
    const previous = mat.onBeforeCompile.bind(mat), key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + '/prisma-conversion-' + Number(prisma) + '-1';
    mat.onBeforeCompile = (sh, renderer) => {
      previous(sh, renderer);
      Object.assign(sh.uniforms, shared);
      sh.vertexShader = 'uniform mat4 uConversionRoot; varying vec3 vConversion;\n' + sh.vertexShader.replace('#include <project_vertex>', `
        vConversion=(uConversionRoot*modelMatrix*vec4(transformed,1.)).xyz;
        #include <project_vertex>
      `);
      sh.fragmentShader = `uniform float uConversion,uHeight; uniform vec3 uConversionTint; varying vec3 vConversion;
      float conversionCell(){
        vec3 cell=floor(vConversion*32./max(1.,uHeight));
        float r=fract(sin(dot(cell,vec3(12.9898,78.233,37.719)))*43758.5453);
        return clamp(vConversion.y/uHeight,0.,1.)*.80+r*.19+.005;
      }\n` + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `
        float conversion=conversionCell();
        ${prisma ? 'if(conversion>=uConversion)discard;' : 'if(conversion<uConversion)discard;'}
        #include <clipping_planes_fragment>
      `).replace('#include <tonemapping_fragment>', `
        float fringe=(1.-smoothstep(.012,.065,abs(conversion-uConversion)))*step(.001,uConversion)*(1.-step(.999,uConversion));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,uConversionTint,fringe*.32);
        #include <tonemapping_fragment>
      `);
    };
    mat.needsUpdate = true;
  }
}

function envelope(view: View, width: number, height: number) {
  const box = new THREE.Box3().setFromObject(view.group);
  if (box.isEmpty()) return { width, height };
  return { width: Math.max(width, Math.abs(box.min.x), Math.abs(box.max.x), Math.abs(box.min.z), Math.abs(box.max.z)),
    height: Math.max(height, box.max.y) };
}

export function finishPrismaView(view: View, progress: Uniform, tint: number, width: number, height: number, boss: boolean,
  cosmetics?: CosmeticParticles, particleRoot = view.group) {
  ({ width, height } = envelope(view, width, height));
  const enabled = { value: 1 };
  let piece = 0;
  view.group.traverse(obj => {
    if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshLambertMaterial && obj.material.color.getHex() !== pal('ink.void')) {
      finishPrisma(obj, piece++, progress, enabled, boss);
    }
  });
  return cosmetics?.register(particleRoot, tint, width, height, boss);
}

export class PrismaConversion {
  readonly amount = { value: 0 };
  readonly allied = { value: 0 };
  private readonly base: THREE.Object3D[];
  private hidden: boolean[] | null = null;
  private readonly shared: Shared;
  private readonly finish: ReturnType<typeof finishPrismaView>;
  constructor(private readonly root: View, readonly form: View, tint: number, width: number, height: number, boss: boolean, cosmetics?: CosmeticParticles) {
    this.base = [...root.group.children];
    ({ width, height } = envelope(form, width, height));
    this.shared = { uConversionRoot: { value: new THREE.Matrix4() }, uConversion: this.amount,
      uHeight: { value: Math.max(.01, height) }, uConversionTint: { value: new THREE.Color(tint) } };
    mask(root.group, false, this.shared);
    this.finish = finishPrismaView(form, this.amount, tint, width, height, boss, cosmetics, root.group);
    mask(form.group, true, this.shared);
    root.group.add(form.group);
    form.group.visible = false;
  }
  update(dt: number, target: number, time: number, near: boolean, allied = false) {
    this.allied.value = allied ? 1 : 0;
    this.amount.value = prismaEase(this.amount.value, target, dt);
    this.root.group.updateWorldMatrix(true, false);
    (this.shared.uConversionRoot.value as THREE.Matrix4).copy(this.root.group.matrixWorld).invert();
    this.form.group.visible = this.amount.value > 0;
    if (this.amount.value >= 1 && !this.hidden) {
      this.hidden = this.base.map(o => o.visible);
      for (const o of this.base) o.visible = false;
    } else if (this.amount.value < 1 && this.hidden) {
      this.base.forEach((o, i) => { o.visible = this.hidden![i]!; });
      this.hidden = null;
    }
    this.finish?.show(this.amount.value, time, near, allied);
  }
  dispose() { this.finish?.dispose(); }
}
