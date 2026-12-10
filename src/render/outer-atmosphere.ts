// The Outer Void only. The Tree, the Sky realm and the daylight of the other dimension do not use this dome.
import * as THREE from 'three';
import { pal, type PalToken } from '../content/palette';
import { hash3 } from '../core/rng';
import { type ClimateFrame, smoothBand } from './outer-climate';

const color = (key: PalToken) => new THREE.Color(pal(key));
const THE_SKIES = [
  ['outer.desert.haze', 'outer.desert.zenith', 'outer.desert.ground', 'outer.desert.light', 'outer.desert.sun'],
  ['outer.ice.haze', 'outer.ice.zenith', 'outer.ice.ground', 'outer.ice.light', 'outer.ice.light'],
  ['outer.mountain.haze', 'outer.mountain.zenith', 'outer.mountain.ground', 'outer.mountain.light', 'outer.mountain.sun'],
  ['outer.sea.haze', 'outer.sea.zenith', 'outer.sea.ground', 'outer.sea.light', 'outer.sea.sun'],
].map(keys => keys.map(k => color(k as PalToken)));
/** A small repeated height field, interpolated by the texture unit instead of hashing four corners per sky pixel. */
function makeCloudTexture() {
  const size = 64, values = new Uint8Array(size * size);
  for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) values[x + z * size] = Math.floor(hash3(677, x, 1, z) * 256);
  const texture = new THREE.DataTexture(values, size, size, THREE.RedFormat, THREE.UnsignedByteType);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
const SEA_SUN = THE_SKIES[3][4];
const DECK_HEIGHT = 53; // the highest peak is 100; approach through the veil, then look down across it
const MAINSHADE = [1.20, 0.81, 1.17, 0.86] as const;
const VERTEX_SKY = /* glsl */ `
  varying vec3 vLook;
  void main() {
    vLook = position;
    vec4 projected = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = projected.xyww; // at the far depth, with opaque terrain already drawn
  }
`;
const FRAGMENT_SKY = /* glsl */ `
  varying vec3 vLook;
  uniform vec3 uHaze, uZenith, uNadir, uSunHue, uSunDirection, uEye;
  uniform vec3 uCloudLit, uCloudShade, uAuroraHue, uAuroraRim;
  uniform vec2 uIceBearing;
  uniform sampler2D uCloudTexture;
  uniform float uSunRadius, uSunStrength, uAurora, uCloud, uDeckY, uTime, uSeed, uSimple;

  float billows(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 uv = (i + f * f * (3.0 - 2.0 * f) + 0.5) * (1.0 / 64.0);
    return texture2D(uCloudTexture, uv).r;
  }
  void main() {
    vec3 ray = normalize(vLook);
    float h = ray.y;
    vec3 sky = mix(uHaze, uZenith, smoothstep(0.0, 0.80, h));
    sky = mix(sky, uNadir, smoothstep(0.00, 0.62, -h));
    float face = dot(ray, uSunDirection);
    if (uSunStrength > 0.002) {
      // The soft shoulder needs no lens flare or bloom pass. The disk is one optical object across blends.
      float edge = cos(uSunRadius);
      float rim = max(fwidth(face), 0.000035);
      float disk = smoothstep(edge - rim, edge + rim, face);
      // Slice the coastal disc at the optical horizon, including when distant terrain is culled.
      // No other realm has a sun this low (legacy harbour elevation is 0.09).
      float sunset = 1.0 - smoothstep(0.005, 0.075, uSunDirection.y);
      disk *= mix(1.0, smoothstep(-0.002, 0.002, h), sunset);
      float halo = smoothstep(cos(uSunRadius * 5.2), edge, face);
      // Distant water continues beyond the streamed voxel horizon. Only the dome changes:
      // near water remains real transparent geometry and owns all local reflections and collisions.
      float waterline = 1.0 - smoothstep(-0.002, 0.002, h);
      vec3 farSea = mix(uNadir, uHaze, 0.39);
      sky = mix(sky, farSea, sunset * waterline * (1.0 - smoothstep(0.08, 0.46, -h)));
      float afterglow = (1.0 - smoothstep(0.0, 0.085, abs(h))) * smoothstep(0.56, 1.0, face);
      sky = mix(sky, uSunHue, 0.23 * sunset * afterglow * (1.0 - waterline * 0.75));
      sky = mix(sky, uSunHue, clamp((disk * 0.96 + halo * 0.27) * uSunStrength, 0.0, 1.0));
    }
    if (uCloud > 0.003) {
      // Far cloud crowns are painted in the air. A shadowed rib + soft top interrupts the sunlight, not the terrain.
      float upperBelt = smoothstep(-0.02, 0.23, h) * (1.0 - smoothstep(0.53, 0.86, h));
      if (upperBelt > 0.003) {
        vec2 bank = ray.xz * vec2(9.0, 5.5) + vec2(h * 6.0 + uTime * 0.017 + uSeed, -h * 4.0);
        float cloud = billows(bank);
        if (uSimple < 0.5) cloud = cloud * 0.77 + billows(bank * 2.13) * 0.23;
        float bankAlpha = smoothstep(0.37, 0.66, cloud + 0.13 * smoothstep(0.76, 0.997, face)) * upperBelt * uCloud * 0.89;
        sky = mix(sky, mix(uCloudShade, uCloudLit, smoothstep(0.35, 0.81, cloud)), bankAlpha);
      }
      // A single cheap analytic world plane seen only below the ridge. It is behind terrain, never a flying surface.
      if (h < 0.0 && uEye.y > uDeckY) {
        float reach = (uEye.y - uDeckY) / max(-h, 0.032);
        vec2 deck = (uEye.xz + ray.xz * reach) * 0.040 + vec2(uTime * 0.023, uSeed);
        float mass = billows(deck);
        if (uSimple < 0.5) mass = mass * 0.76 + billows(deck * 2.04 + 9.0) * 0.24;
        float veil = smoothstep(0.25, 0.64, mass) * smoothstep(0.0, 0.14, -h) * uCloud
          * smoothstep(0.0, 14.0, uEye.y - uDeckY);
        sky = mix(sky, mix(uCloudShade, uCloudLit, smoothstep(0.40, 0.83, mass)), veil * 0.9);
      }
    }
    if (uAurora > 0.002 && h > 0.04) {
      // Folded, vertically striated polar curtains: anchored to the ice sector rather than to the camera.
      float front = dot(ray.xz, uIceBearing);
      float across = dot(ray.xz, vec2(-uIceBearing.y, uIceBearing.x));
      float ribbonEnd = smoothstep(0.06, 0.52, front) * (1.0 - smoothstep(0.66, 0.94, abs(across)));
      float roll = sin(across * 8.3 + uTime * 0.09 + uSeed) * 0.055 + sin(across * 14.0 - uTime * 0.075) * 0.019;
      float base = 0.36 + roll;
      float dist = h - base;
      float threads = 0.75 + 0.15 * sin(across * 101.0 + sin(across * 28.0) * 2.1) +
        0.10 * sin(across * 178.0 - uTime * 0.12);
      float low = smoothstep(-0.034, 0.012, dist) * (1.0 - smoothstep(0.024, 0.21, dist));
      float high = uSimple < 0.5 ? smoothstep(0.057, 0.086, dist) * (1.0 - smoothstep(0.089, 0.27, dist)) : 0.0;
      sky = mix(sky, mix(uAuroraHue, uAuroraRim, smoothstep(0.025, 0.19, dist)),
        (low * 0.64 + high * 0.20) * threads * ribbonEnd * uAurora);
    }
    gl_FragColor = vec4(sky, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const WORLD_TERM = /* glsl */ `
  if (uOutdoorAmbient > 0.0 && vOutdoorWorld.y > uOutdoorFloor) {
    // At most a modest multiplicative daylight change; the following local light layers still act on the scene.
    diffuseColor.rgb *= mix(vec3(1.0), uOutdoorLight, uOutdoorAmbient);
#ifdef OUTDOOR_WATER_GLINT
    if (uOutdoorGlint > 0.0 && normalize(cross(dFdx(vOutdoorWorld), dFdy(vOutdoorWorld))).y > 0.72) {
      vec3 eyeRay = normalize(cameraPosition - vOutdoorWorld);
      vec3 lit = reflect(-uOutdoorSun, vec3(0.0, 1.0, 0.0));
      float sweep = smoothstep(0.85, 0.997, dot(lit, eyeRay));
      float wavePhase = sin(vOutdoorWorld.x * 2.7 + vOutdoorWorld.z * 6.1 - uOutdoorTime * 1.3);
      float ripples = smoothstep(0.20, 0.85, wavePhase * sin(vOutdoorWorld.z * 2.5 + uOutdoorTime * 0.69));
      diffuseColor.rgb += uOutdoorSunHue * uOutdoorGlint * sweep * (ripples * 0.54 + 0.08);
    }
#endif
  }
`;

export class OuterAtmosphere {
  readonly fog = new THREE.Color();
  private readonly patch = {
    uOutdoorSun: { value: new THREE.Vector3(0, 1, 0) },
    uOutdoorSunHue: { value: new THREE.Color() },
    uOutdoorLight: { value: new THREE.Vector3(1, 1, 1) },
    uOutdoorFloor: { value: 0 },
    uOutdoorAmbient: { value: 0 },
    uOutdoorGlint: { value: 0 },
    uOutdoorTime: { value: 0 },
  };
  private readonly cloudTexture = makeCloudTexture();
  private readonly uniforms = {
    uCloudTexture: { value: this.cloudTexture },
    uHaze: { value: this.fog },
    uZenith: { value: new THREE.Color() },
    uNadir: { value: new THREE.Color() },
    uSunHue: this.patch.uOutdoorSunHue,
    uSunDirection: this.patch.uOutdoorSun,
    uEye: { value: new THREE.Vector3() },
    uIceBearing: { value: new THREE.Vector2(0, -1) },
    uSunRadius: { value: 0 },
    uSunStrength: { value: 0 },
    uAurora: { value: 0 },
    uSimple: { value: 0 },
    uCloud: { value: 0 },
    uTime: this.patch.uOutdoorTime,
    uSeed: { value: 0 },
    uDeckY: { value: 0 },
    uCloudLit: { value: color('outer.mountain.cloud') },
    uCloudShade: { value: color('outer.mountain.cloudShade') },
    uAuroraHue: { value: color('outer.ice.ribbon') },
    uAuroraRim: { value: color('outer.ice.rim') },
  };
  private readonly mesh = new THREE.Mesh(new THREE.SphereGeometry(110, 16, 12), new THREE.ShaderMaterial({
    uniforms: this.uniforms, vertexShader: VERTEX_SKY, fragmentShader: FRAGMENT_SKY,
    side: THREE.BackSide, depthWrite: false, depthTest: true,
  }));
  private readonly patched = new WeakSet<THREE.Material>();

  constructor(private readonly root: THREE.Object3D) {
    this.mesh.renderOrder = 20; // after opaque terrain, before transparent water; shade only uncovered sky
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    root.add(this.mesh);
  }

  update(frame: ClimateFrame, baseFog: THREE.Color, eye: THREE.Vector3, surfaceY: number, ice: {x: number; z: number} | undefined,
    seed: number, visualTime: number, exposure: number, reduced: boolean, lightweight: boolean) {
    this.mesh.visible = Math.max(frame.share, frame.approachSun) > 0.001;
    const u = this.uniforms, p = this.patch;
    p.uOutdoorAmbient.value = 0; p.uOutdoorGlint.value = 0;
    this.fog.copy(baseFog);
    if (!this.mesh.visible) return;
    this.mesh.position.copy(eye);
    const calm = 1 - frame.share;
    u.uZenith.value.copy(baseFog).multiplyScalar(calm);
    u.uNadir.value.copy(u.uZenith.value);
    this.fog.copy(u.uZenith.value);
    p.uOutdoorSunHue.value.setRGB(0, 0, 0);
    p.uOutdoorLight.value.set(calm, calm, calm);
    let sunlight = 0;
    for (let i = 0; i < THE_SKIES.length; i++) {
      const w = i === 0 ? frame.desert : i === 1 ? frame.ice : i === 2 ? frame.mountains : frame.coast;
      if (!(w > 0)) continue;
      const [haze, zenith, ground, tint, sun] = THE_SKIES[i];
      this.fog.r += haze.r * w; this.fog.g += haze.g * w; this.fog.b += haze.b * w;
      const top = u.uZenith.value; top.r += zenith.r * w; top.g += zenith.g * w; top.b += zenith.b * w;
      const nadir = u.uNadir.value; nadir.r += ground.r * w; nadir.g += ground.g * w; nadir.b += ground.b * w;
      const mode = MAINSHADE[i];
      p.uOutdoorLight.value.x += (0.50 + tint.r * 0.50) * mode * w;
      p.uOutdoorLight.value.y += (0.50 + tint.g * 0.50) * mode * w;
      p.uOutdoorLight.value.z += (0.50 + tint.b * 0.50) * mode * w;
      if (i !== 1) {
        const c = p.uOutdoorSunHue.value;
        c.r += sun.r * w; c.g += sun.g * w; c.b += sun.b * w;
        sunlight += w;
      }
    }
    // Paint the early disc with the same maritime hue without shifting inland terrain/fog.
    const extraSun = Math.max(0, frame.approachSun - frame.coast);
    if (extraSun > 0) {
      p.uOutdoorSunHue.value.r += SEA_SUN.r * extraSun;
      p.uOutdoorSunHue.value.g += SEA_SUN.g * extraSun;
      p.uOutdoorSunHue.value.b += SEA_SUN.b * extraSun;
      sunlight += extraSun;
    }
    p.uOutdoorSunHue.value.multiplyScalar(sunlight > 0 ? 1 / sunlight : 0);
    u.uSunDirection.value.set(frame.sunX, frame.sunY, frame.sunZ);
    u.uSunRadius.value = frame.sunRadius;
    u.uSunStrength.value = frame.sunVisibility;
    u.uAurora.value = frame.aurora;
    u.uSimple.value = lightweight ? 1 : 0;
    if (ice) u.uIceBearing.value.set(ice.x, ice.z);
    u.uCloud.value = frame.mountains * 0.38 + frame.mountainCloud * 0.62;
    u.uEye.value.copy(eye);
    u.uDeckY.value = surfaceY + DECK_HEIGHT;
    u.uSeed.value = (seed >>> 0) % 103 / 5;
    u.uTime.value = reduced ? 0 : Math.max(0, visualTime);
    p.uOutdoorFloor.value = surfaceY - 12;
    p.uOutdoorAmbient.value = smoothBand(0, 0.36, frame.share) * exposure * 0.83;
    p.uOutdoorGlint.value = frame.coast * exposure * 0.43;
  }

  hide() {
    this.mesh.visible = false;
    this.patch.uOutdoorAmbient.value = 0;
    this.patch.uOutdoorGlint.value = 0;
  }

  /** Shared uniforms, no light slots or new materials per cell. Chain without touching torch/fire/lava shaders. */
  lightMaterial(mat: THREE.Material, water = false) {
    if (this.patched.has(mat)) return;
    this.patched.add(mat);
    const prev = mat.onBeforeCompile.bind(mat), key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + '/outdoor-climate1' + (water ? 'w' : '');
    mat.onBeforeCompile = (sh, r) => {
      prev(sh, r);
      Object.assign(sh.uniforms, this.patch);
      const vertex = '#include <begin_vertex>';
      sh.vertexShader = 'varying vec3 vOutdoorWorld;\n' + sh.vertexShader.replace(vertex,
        vertex + '\n vOutdoorWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      const mark = '#include <color_fragment>';
      sh.fragmentShader = `
        ${water ? '#define OUTDOOR_WATER_GLINT' : ''}
        varying vec3 vOutdoorWorld;
        uniform vec3 uOutdoorSun, uOutdoorSunHue, uOutdoorLight;
        uniform float uOutdoorFloor, uOutdoorAmbient, uOutdoorGlint, uOutdoorTime;
      ` + sh.fragmentShader.replace(mark, mark + WORLD_TERM);
    };
  }

  dispose() {
    this.root.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.cloudTexture.dispose();
  }
}
