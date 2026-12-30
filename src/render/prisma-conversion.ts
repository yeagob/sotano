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

export function attachAllyAccent(view: View, allied: Uniform) {
  const materials = new Set<THREE.MeshLambertMaterial>();
  view.group.traverse(o => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshLambertMaterial && o.material.color.getHex() !== pal('ink.void')) materials.add(o.material);
  });
  for (const mat of materials) {
    const prior = mat.onBeforeCompile.bind(mat), key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + '/prisma-ally-rim-1';
    mat.onBeforeCompile = (shader, renderer) => {
      prior(shader, renderer);
      shader.uniforms.uPrismaAlly = allied;
      shader.uniforms.uPrismaWhite = { value: new THREE.Color(pal('cold.white')) };
      shader.vertexShader = 'varying vec2 vPrismaRimUV;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vPrismaRimUV=uv;
      `);
      shader.fragmentShader = 'uniform float uPrismaAlly; uniform vec3 uPrismaWhite; varying vec2 vPrismaRimUV;\n' + shader.fragmentShader.replace('#include <tonemapping_fragment>', `
        if(uPrismaAlly>.001) {
          vec2 uvR=vPrismaRimUV;
          float rimD=min(1.-uvR.y,uvR.x);
          float narrow=1.-smoothstep(.025,.065,rimD);
          float stable=1.-smoothstep(.07,.22,max(fwidth(uvR.x),fwidth(uvR.y)));
          float corner=1.-smoothstep(.12,.42,min(1.-uvR.y,uvR.x)+min(uvR.y,1.-uvR.x));
          gl_FragColor.rgb=mix(gl_FragColor.rgb,uPrismaWhite,uPrismaAlly*stable*narrow*(.36+.30*corner));
        }
        #include <tonemapping_fragment>
      `);
    };
    mat.needsUpdate = true;
  }
}

export function finishPrismaView(view: View, progress: Uniform, _tint: number, width: number, height: number, boss: boolean,
  allied: Uniform = { value: 1 }, cosmetics?: CosmeticParticles) {
  ({ width, height } = envelope(view, width, height));
  const enabled = { value: 1 };
  let piece = 0;
  view.group.traverse(obj => {
    if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshLambertMaterial && obj.material.color.getHex() !== pal('ink.void')) {
      finishPrisma(obj, piece++, progress, enabled, boss);
    }
  });
  attachAllyAccent(view, allied);
  return cosmetics?.register(view.group, width, height, boss);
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
      uHeight: { value: Math.max(.01, height) }, uConversionTint: { value: new THREE.Color(pal('cold.white')) } };
    mask(root.group, false, this.shared);
    attachAllyAccent(root, this.allied);
    this.finish = finishPrismaView(form, this.amount, tint, width, height, boss, this.allied, cosmetics);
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
    this.finish?.show(this.amount.value, time, near);
  }
  dispose() { this.finish?.dispose(); }
}
