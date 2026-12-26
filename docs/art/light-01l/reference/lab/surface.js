import * as THREE from 'three';
import { PALETTE } from '../src/content/palette.ts';

// Four pigments per study: recess, material, polished ridge, captive light.
// Tokens are sampled in linear space so a half-lit facet keeps its chroma.
const ramps = {
  distraction: [
    ['sky.strata.violet', 'path.mind.dark', 'path.mind.base', 'path.mind.glow'],
    ['husk.doubt.dark', 'rock.f4.hi', 'ore.tin.hi', 'cold.body'],
    ['ui.night', 'sky.strata.violet', 'helix.positive.second', 'path.mind.glow'],
  ],
  resistance: [
    ['cold.deep', 'el.water.body', 'el.water.surface', 'el.water.foam'],
    ['ore.lead.dark', 'rock.f2.hi', 'ore.tin.base', 'cold.body'],
    ['ui.night', 'cold.deep', 'cloth.hi', 'el.water.foam'],
  ],
  chirper: [
    ['mat.leaf.outline', 'mat.leaf.base', 'mat.youngleaf.hi', 'living.glow'],
    ['mat.root.dark', 'mat.root.base', 'mat.youngleaf.hi', 'living.glow'],
    ['mat.cavemoss.outline', 'ore.verdigris.dark', 'ore.verdigris.hi', 'living.glow'],
  ],
};

const vertexShader = /* glsl */`
  uniform mat3 bones[6];
  attribute vec4 bind;
  attribute vec2 span;
  attribute float role;
  attribute float seed;
  varying vec2 vUv, vSpan;
  varying vec3 vSurface, vView;
  varying float vRole, vSeed;
  #include <fog_pars_vertex>
  void main() {
    mat3 rot=bones[int(bind.w)];
    vec4 world = modelMatrix * vec4(bind.xyz+rot*(position-bind.xyz), 1.0);
    vec4 mvPosition = viewMatrix * world;
    vSurface = normalize(mat3(modelMatrix) * rot * normal);
    vView = cameraPosition - world.xyz;
    vUv = uv;
    vSpan = max(span, vec2(0.01));
    vRole = role;
    vSeed = seed;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const fragmentShader = /* glsl */`
  uniform vec3 uInk, uBody, uRidge, uLamp, uWhite;
  uniform float uTime, uPulse;
  varying vec2 vUv, vSpan;
  varying vec3 vSurface, vView;
  varying float vRole, vSeed;
  #include <fog_pars_fragment>

  float noiseCell(vec2 p) {
    vec3 n = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    n += dot(n, n.yzx + 33.33);
    return fract((n.x + n.y) * n.z);
  }

  void main() {
    vec3 n = normalize(vSurface);
    vec3 eye = normalize(vView);
    float key = clamp(0.45 + dot(n, vec3(-0.43, 0.72, 0.46)) * 0.57, 0.0, 1.0);
    vec2 p = vUv * vSpan;
    vec2 texel = floor(p);
    vec2 unit = (texel + 0.5) / max(vSpan, 1.0);
    float detail = 1.0 - smoothstep(0.58, 1.8, max(fwidth(p.x), fwidth(p.y)));
    float grain = noiseCell(texel + floor(103.0 * vSeed));
    float orient = step(0.50, vSeed);
    float slope = mix(unit.x, 1.0 - unit.x, orient);
    vec2 edge = min(vUv, 1.0-vUv) * vSpan;
    float dist = min(edge.x, edge.y);
    float bevelWidth = clamp(min(vSpan.x,vSpan.y)*0.065, 0.12, 0.80);
    float aa = max(fwidth(dist)*0.70, 0.017);
    float bevel = 1.0-smoothstep(bevelWidth-aa, bevelWidth+aa, dist);
    float topLeft = max(step(vUv.x, 0.5)*step(edge.x,edge.y), step(0.5,vUv.y)*step(edge.y,edge.x));
    float ridge = bevel * mix(0.07, 0.82, topLeft) * (0.25 + 0.75 * key);
    float high = step(1.5, vRole) * (1.0-step(3.5,vRole));
    float accent = step(7.5, vRole);
    float dark = 1.0 - step(0.5,vRole);
    vec3 c;

    #if STUDY == 1
      // Two broad interior planes, a stair-stepped inclusion and one oblique reflection.
      // Independent values on either side of the cut suggest depth through an opaque face.
      float cut = slope*0.76 + unit.y - (0.66 + vSeed*0.30);
      float facet = step(0.0, cut);
      float interior = 1.0-smoothstep(0.045,0.12,abs(cut+0.12));
      float layers = (0.045 + 0.44*key + 0.35*facet + 0.11*vSeed) * mix(1.0,0.26,dark);
      c = mix(uInk*0.39, uBody, layers);
      c = mix(c, uRidge, (0.015 + high*0.15 + accent*0.51)*key + interior*0.10*detail);
      float reflected = slope*0.45 + unit.y + dot(eye, vec3(0.21,0.13,-0.13));
      float band = 1.0-smoothstep(0.025,0.11,abs(reflected-0.94-0.20*vSeed));
      c += uRidge * band*(0.14+0.22*key)*(1.0-dark*0.65)*detail;
      c *= (0.78+0.22*grain*detail)*(0.50+0.5*key);
      c += uLamp*(0.05+0.38*uPulse)*interior*detail*high;
      c += uWhite*pow(max(0.,dot(reflect(-eye,n),normalize(vec3(-.25,.68,.71)))),24.)*.37*detail;
      c *= 0.66+0.34*smoothstep(.0,.25,unit.y);
      c = mix(c,uRidge,clamp(ridge*(0.50+high*0.40),0.0,1.0));
      c += uLamp*(0.57*ridge*step(0.67,unit.y+slope*0.3)*step(0.4,key));
    #elif STUDY == 2
      // Offset, irregular beds of carved material. Short cuts interrupt long contours.
      float y = texel.y + floor(1.5*sin((texel.x+vSeed*17.0)*0.24));
      float bed = floor((y + vSeed*4.0)/4.0);
      float stratum = noiseCell(vec2(bed, floor(vSeed*17.0)));
      float kerf = (1.0-step(0.8, mod(y+floor(vSeed*4.0),4.0))) * step(0.35,stratum);
      float tool = step(0.81,noiseCell(vec2(floor(texel.x/3.0),texel.y)+vSeed*7.0));
      c = mix(uInk,uBody, (0.27 + 0.54*key + stratum*0.17)*mix(1.0,0.32,dark));
      c = mix(c,uRidge,0.07*grain*detail+0.13*high + 0.18*accent);
      c *= 1.0-detail*(kerf*0.40+tool*0.20);
      c = mix(c,uRidge,ridge*0.42);
    #else
      // A quiet lacquered exterior around a thin, recessed light seam.
      float iris = clamp(dot(eye,vec3(-0.46,0.16,0.31))+0.55,0.0,1.0);
      c = mix(uInk*0.36,uBody,0.16+0.48*key+0.16*vSeed);
      c = mix(c,uRidge,(0.045+0.12*high)*iris + 0.13*ridge);
      float route = unit.y + 0.19*floor(slope*3.0) - 0.55-vSeed*0.24;
      float seam = (1.0-smoothstep(0.015,0.058,abs(route))) * step(0.35,vSeed) * detail;
      c += uLamp*seam*(0.19+0.24*uPulse);
      c = mix(c,uLamp,accent*(0.40+0.34*iris));
      c *= mix(1.0,0.58,dark);
    #endif

    // Eye sockets stay deep on all three studies; opaque active texels supply the light.
    c += uLamp*(0.05+0.74*uPulse)*accent;
    if(vRole>3.5 && vRole<4.5) c = uInk * (0.05+0.12*ridge);
    if(vRole>4.5 && vRole<5.5) {
      #if FRIENDLY == 1
        float catchlight = step(0.68,vUv.y)*step(vUv.x,0.36)*step(0.48,key);
        c = mix(uInk*0.045,uWhite*0.83,catchlight);
      #else
        c = mix(uLamp*0.83,uWhite,0.52+0.44*key+.25*uPulse);
      #endif
    }
    if(vRole>5.5 && vRole<6.5) {
      float breath = 0.5+0.5*sin(2.2*uTime+vSeed*2.0);
      c = mix(uRidge,uLamp,0.32+0.42*key+0.20*uPulse)*(0.88+0.18*breath+0.48*uPulse);
    }
    if(vRole>6.5 && vRole<7.5) c = mix(uLamp,uWhite,0.58+0.34*key);
    gl_FragColor = vec4(c,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

export function surface(id, style) {
  const ramp = ramps[id][style-1];
  const color = (token) => ({ value: new THREE.Color(PALETTE[token]) });
  return new THREE.ShaderMaterial({
    name: `${id} / surface study ${style}`,
    defines: { STUDY: style, FRIENDLY: Number(id === 'chirper') },
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      bones: {value:Array.from({length:6},()=>new THREE.Matrix3())},
      uInk: color(ramp[0]), uBody: color(ramp[1]), uRidge: color(ramp[2]), uLamp: color(ramp[3]),
      uWhite: color('cold.white'), uTime: { value: 0 }, uPulse: { value: 0 },
    }]),
    vertexShader,
    fragmentShader,
  });
}

// Distance pass. Evaluate the entire ramp at each vertex; only interpolation and output conversion per pixel.
export function lightSurface(id){
  const m=surface(id,1);
  m.vertexShader=vertexShader.replace('void main()', `
    uniform vec3 uInk, uBody, uRidge, uLamp, uWhite;
    uniform float uPulse;
    varying vec3 vPaint;
    void main()`).replace('#include <fog_vertex>',`
    float facing=clamp(dot(vSurface,vec3(-.44,.78,.43))*.65+.42,.12,1.);
    float k=(.38+.48*facing+.14*seed)*(.64+.36*uv.y);
    vec3 paint=mix(uInk*.21,uBody,k);
    if(role<.5)paint*=.35;
    if(role>1.5)paint=mix(paint,uRidge,(.16+.42*uv.y)*facing);
    if(role>2.5)paint=mix(paint,uLamp,.25+.35*uPulse);
    if(role==4.)paint=uInk*.031;
    if(role==5.||role==7.)paint=uWhite;
    if(role==6.)paint=uLamp*(.84+.5*uPulse);
    vPaint=paint;
    #include <fog_vertex>`);
  m.fragmentShader=`varying vec3 vPaint;
    #include <fog_pars_fragment>
    void main(){
      gl_FragColor=vec4(vPaint,1.);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`;
  return m;
}
