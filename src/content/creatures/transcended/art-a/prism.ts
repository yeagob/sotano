import * as T from 'three';
import type { View } from '../../../../entities/enemies';
import { bindPose, type Binding } from './pose';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TX, type EnemyDef } from '../../../../enemies/types';
import { pal, type PalToken } from '../../../palette';

type Triple = [number, number, number];
type Cut = 'stone' | 'polish' | 'lamp' | 'ink' | 'pearl';
const cuts: Cut[] = ['stone', 'polish', 'lamp', 'ink', 'pearl'];

const varyings = `
  varying vec4 vCell;
  varying vec2 vFace;
  varying vec3 vSurface, vView;
`;

function crystal() {
  const mat = new T.MeshBasicMaterial({ vertexColors: true });
  mat.customProgramCacheKey = () => 'imagination-prism-a-2';
  mat.onBeforeCompile = shader => {
    shader.vertexShader = varyings + 'attribute vec4 cell;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vFace = uv;
      vCell = cell;
      vSurface = normalize(mat3(modelMatrix) * normal);
      vView = cameraPosition - (modelMatrix * vec4(position,1.)).xyz;
    `);
    shader.fragmentShader = varyings + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 n = normalize(vSurface);
      vec3 eye = normalize(vView);
      float key = clamp(0.45 + dot(n, vec3(-0.43,0.72,0.46)) * 0.57, 0.0, 1.0);
      vec2 span = max(vCell.xy, vec2(1.));
      vec2 p = vFace * span;
      vec2 texel = floor(p);
      vec2 unit = (texel + 0.5) / span;
      float detail = 1.0 - smoothstep(0.58,1.8,max(fwidth(p.x),fwidth(p.y)));
      vec3 noise = fract((texel.xyx + floor(103.0 * vCell.z)) * vec3(0.1031,0.1030,0.0973));
      noise += dot(noise,noise.yzx + 33.33);
      float grain = fract((noise.x + noise.y) * noise.z);
      float slope = mix(unit.x,1.0-unit.x,step(0.5,vCell.z));
      vec2 edge = min(vFace,1.0-vFace) * span;
      float dist = min(edge.x,edge.y);
      float bevelWidth = clamp(min(span.x,span.y)*0.065,0.12,0.8);
      float aa = max(fwidth(dist)*0.70,0.017);
      float bevel = 1.0-smoothstep(bevelWidth-aa,bevelWidth+aa,dist);
      float topLeft = max(step(vFace.x,0.5)*step(edge.x,edge.y),step(0.5,vFace.y)*step(edge.y,edge.x));
      float ridge = bevel * mix(0.07,0.82,topLeft) * (0.25+0.75*key);
      float high = step(0.5,vCell.w);
      float cut = slope*0.76 + unit.y - (0.66 + vCell.z*0.30);
      float interior = 1.0-smoothstep(0.045,0.12,abs(cut+0.12));
      vec3 body = diffuseColor.rgb;
      vec3 rim = mix(body,sqrt(body),0.72);
      float layers = 0.075 + 0.44*key + 0.35*step(0.,cut) + 0.11*vCell.z;
      vec3 c = mix(body*0.08,body,layers);
      c = mix(c,rim,(0.015+high*0.15)*key + interior*0.10*detail);
      float reflected = slope*0.45 + unit.y + dot(eye,vec3(0.21,0.13,-0.13));
      float band = 1.0-smoothstep(0.025,0.11,abs(reflected-0.94-0.20*vCell.z));
      c += rim * band*(0.14+0.22*key)*detail;
      c *= (0.78+0.22*grain*detail)*(0.50+0.5*key);
      c += rim*0.14*interior*detail*high;
      c += pow(max(0.,dot(reflect(-eye,n),normalize(vec3(-.25,.68,.71)))),24.)*.32*detail*mix(rim,vec3(1.),.3);
      c *= 0.66+0.34*smoothstep(.0,.25,unit.y);
      c = mix(c,rim,ridge*(0.50+high*0.40));
      c += rim*(0.53*ridge*step(0.67,unit.y+slope*0.3)*step(0.4,key));
      if (vCell.w > 1.5) c = mix(body,rim,0.3+ridge*0.6)*(0.70+0.26*key);
      if (vCell.w > 2.5) c = body*(0.53+ridge);
      if (vCell.w > 3.5) c = body*(0.83+0.15*key);
      diffuseColor.rgb = c / (1.0+max(0.,max(max(c.r,c.g),c.b)-0.78));
    `);
  };
  return mat;
}

function sparkle(token: PalToken) {
  const mat = new T.MeshBasicMaterial({
    color: pal(token), transparent: true, blending: T.AdditiveBlending, depthWrite: false,
  });
  mat.customProgramCacheKey = () => 'imagination-sparkle-a-2';
  mat.onBeforeCompile = shader => {
    const common = 'varying vec2 vFlake; varying vec2 vGlow;\n';
    shader.vertexShader = common + 'attribute vec4 flake;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vFlake = uv*2.-1.;
      vGlow = flake.zw;
      float a = flake.y;
      vec2 delta = mat2(cos(a),sin(a),-sin(a),cos(a)) * vFlake * flake.x;
      transformed += vec3(delta,0.) * mat3(modelViewMatrix) / length(modelViewMatrix[0].xyz);
    `);
    shader.fragmentShader = common + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float radius = max(0.,1.-length(vFlake));
      float sq = max(abs(vFlake.x),abs(vFlake.y));
      float f = (1.-smoothstep(.24,.29,sq))*vGlow.y;
      float edge = (1.-smoothstep(.036,.09,min(abs(vFlake.x),abs(vFlake.y))))*radius*radius*step(1.5,vGlow.y);
      vec3 hue = diffuseColor.rgb*diffuseColor.rgb/max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b);
      diffuseColor.rgb = mix(hue,mix(diffuseColor.rgb,vec3(1.),.3),.3*f+.6*edge);
      diffuseColor.a *= vGlow.x*min(1.,radius*radius*radius+f*.7+edge);
    `);
  };
  return mat;
}

export function prism(tint: PalToken) {
  const parts: T.BufferGeometry[] = [];
  const lights: T.BufferGeometry[] = [];
  const bindings: Binding[] = [];
  let active: Binding | undefined;
  function follow(name?: string, index = 0) {
    if (active) { active.endBox = parts.length; active.endLight = lights.length; }
    active = name ? { name, index, box: parts.length, light: lights.length, endBox: 0, endLight: 0 } : undefined;
    if (active) bindings.push(active);
  }
  const turned = (pos: Triple, rot: Triple) => new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)).setPosition(...pos);
  function add(matrix: T.Matrix4, size: Triple, token: PalToken, cut: Cut) {
    if (active?.name === 'eye' && !active.eye) {
      active.eye = { frame: matrix, size: [size[0] * TX, size[1] * TX, size[2] * TX] };
    }
    const g = new T.BoxGeometry(...size);
    const col = new T.Color(pal(token));
    const cells = [], pigments = [];
    const [w,h,d] = size;
    const seed = (parts.length*.618033989+matrix.elements[13]*.031+10)%1;
    for (const [u,v] of [[d,h],[w,d],[w,h]]) {
      for (let i=0; i<8; i++) {
        cells.push(Math.ceil(u*2),Math.ceil(v*2),seed,cuts.indexOf(cut));
        pigments.push(col.r,col.g,col.b);
      }
    }
    g.setAttribute('cell',new T.Float32BufferAttribute(cells,4));
    g.setAttribute('color',new T.Float32BufferAttribute(pigments,3));
    g.applyMatrix4(matrix);
    parts.push(g);
  }
  function box(pos: Triple, size: Triple, token: PalToken, rot: Triple = [0,0,0], cut: Cut = 'stone') {
    add(turned(pos,rot),size,token,cut);
  }
  function within(origin: Triple, turn: Triple): typeof box {
    const frame = turned(origin,turn);
    return (pos, size, token, rot = [0,0,0], cut = 'stone') => add(frame.clone().multiply(turned(pos,rot)),size,token,cut);
  }
  function glint(pos: Triple, radius: number, strength: number, kind: 0 | 1 | 2 = 1) {
    const g = new T.PlaneGeometry(0,0);
    g.translate(...pos);
    const spec = [radius,lights.length*2.39996,strength,kind];
    g.setAttribute('flake',new T.Float32BufferAttribute([...spec,...spec,...spec,...spec],4));
    lights.push(g);
  }
  function finish() {
    follow();
    const group = new T.Group();
    const body = new T.Mesh(mergeGeometries(parts),crystal());
    const motes = new T.Mesh(mergeGeometries(lights),sparkle(tint));
    for (const g of [...parts,...lights]) g.dispose();
    parts.length = lights.length = 0;
    group.add(body,motes);
    group.scale.setScalar(TX);
    const bind = (source: View, def: EnemyDef) => bindPose(body, motes, bindings, source, def);
    return { group, bind, tint: pal(tint), dispose() {
      for (const m of [body,motes]) {
        m.geometry.dispose();
        m.material.dispose();
      }
    } };
  }
  return { box, within, glint, follow, finish };
}
