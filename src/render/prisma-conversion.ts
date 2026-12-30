import * as THREE from 'three';
import { barLove, convertedHp } from '../combat/polarity';
import type { Faction } from '../entities/actors';
import { pal } from '../content/palette';
import type { View } from '../entities/enemies';
import { finishPrisma } from './prisma-finish';
import { prefersReducedMotion } from '../game/settings';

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

export function prismaSparks(progress: Uniform, tick: Uniform, tint: number, width: number, height: number, boss: boolean) {
  const count = boss ? 52 : 34, position: number[] = [], specs: number[] = [];
  for (let i = 0; i < count; i++) {
    position.push(0, 0, 0);
    specs.push(i * 2.39996323, (i * .61803398875) % 1, (i * .381966) % 1, i % 7 === 0 ? 1 : 0);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute('sparkSpec', new THREE.Float32BufferAttribute(specs, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, height/2, 0), Math.hypot(width*1.6,height));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uProgress: progress, uTick: tick, uTint: { value: new THREE.Color(tint) }, uSize: { value: width }, uLift: { value: height } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uProgress,uTick,uSize,uLift;attribute vec4 sparkSpec; varying float intensity;varying float crossKind;
    void main(){
      float a=sparkSpec.x+uTick*(.62+sparkSpec.z*.45);
      float y=fract(sparkSpec.y+uTick*(.26+sparkSpec.z*.15));
      float phase=smoothstep(.02,.19,uProgress);
      float density=smoothstep(sparkSpec.z*.42,.65+sparkSpec.z*.35,uProgress);
      float life=sin(y*3.14159265);
      float radius=(.70+sparkSpec.z*.55+life*.17)*uSize;
      vec3 p=vec3(cos(a)*radius*.84,(y*.87+.08)*uLift,sin(a)*radius*.60);
      intensity=phase*density*(.28+life*.72)*(.78+.22*sin(uTick*2.+sparkSpec.x));
      crossKind=sparkSpec.w;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp((2.5+sparkSpec.z*3.5)*(1.+crossKind*.6)*4./max(2.,-mv.z),1.,10.);
    }`,
    fragmentShader: `uniform vec3 uTint; varying float intensity,crossKind;
    void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);
      float diamond=1.-smoothstep(.26,.65,abs(p.x)+abs(p.y));
      float core=1.-smoothstep(.2,.48,r);
      float rays=(1.-smoothstep(.02,.15,min(abs(p.x),abs(p.y))))*max(0.,1.-r);
      float alpha=intensity*clamp(max(diamond*.88,core*.97)+rays*crossKind*.65+pow(max(0.,1.-r),3.)*.28,0.,1.);
      gl_FragColor=vec4(uTint,alpha);
    }`
  });
  return new THREE.Points(geo, mat);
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

export function finishPrismaView(view: View, progress: Uniform, _tint: number, width: number, height: number, boss: boolean, allied: Uniform = { value: 1 }) {
  ({ width, height } = envelope(view, width, height));
  const enabled = { value: 1 };
  let piece = 0;
  view.group.traverse(obj => {
    if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshLambertMaterial && obj.material.color.getHex() !== pal('ink.void')) {
      finishPrisma(obj, piece++, progress, enabled, boss);
    }
  });
  attachAllyAccent(view, allied);
  const time = { value: 0 };
  const sparks = prismaSparks(progress, time, pal('cold.white'), width, height, boss);
  view.group.add(sparks);
  return { sparks, time, dispose: () => { sparks.removeFromParent(); sparks.geometry.dispose(); sparks.material.dispose(); } };
}

export class PrismaConversion {
  readonly amount = { value: 0 };
  readonly allied = { value: 0 };
  private readonly base: THREE.Object3D[];
  private hidden: boolean[] | null = null;
  private readonly shared: Shared;
  private readonly finish: ReturnType<typeof finishPrismaView>;
  constructor(private readonly root: View, readonly form: View, tint: number, width: number, height: number, boss: boolean) {
    this.base = [...root.group.children];
    ({ width, height } = envelope(form, width, height));
    this.shared = { uConversionRoot: { value: new THREE.Matrix4() }, uConversion: this.amount,
      uHeight: { value: Math.max(.01, height) }, uConversionTint: { value: new THREE.Color(pal('cold.white')) } };
    mask(root.group, false, this.shared);
    attachAllyAccent(root, this.allied);
    this.finish = finishPrismaView(form, this.amount, tint, width, height, boss, this.allied);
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
    this.finish.time.value = time;
    this.finish.sparks.visible = near && this.amount.value > 0 && !prefersReducedMotion();
  }
  dispose() { this.finish.dispose(); }
}
