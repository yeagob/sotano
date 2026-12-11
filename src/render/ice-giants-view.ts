import * as THREE from 'three';
import { pal, type PalToken } from '../content/palette';
import { CUBE, IceGiants, WARDEN_CELLS, WARDEN_EYES, WARDEN_MAX_CELLS, WARDEN_MAX_SQUAD, type WardenBeam } from '../entities/ice-giants';
/** One instanced draw for the squad, local cube IDs remain stable as the instance list compacts.
 * Geometry is unique to the gate wardens: double-column legs, fluted sockets and a lopsided shoulder of blue ice. */
function frozenFacet(): THREE.DataTexture {
  // A quiet internal fracture and a chamfered bright rim: not the repeating chevron of terrain ice.
  const width = 16 * 5, pixels = new Uint8Array(width * 16 * 4);
  for (let stage = 0; stage <= 4; stage++)
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const i = 4 * (width * y + stage * 16 + x), seam = x === Math.floor(3 + y * .46) && y > 3 && y < 13;
        const edge = x === 0 || y === 0 ? 1 : x === 15 || y === 15 ? -.75 : 0;
        const facet = (x + y > 18 ? -.045 : .025) + (x > 9 && y < 6 ? .035 : 0);
        const main = stage > 0 && x === Math.floor(3 + y * .46) && y >= 4 - stage && y <= 11 + stage;
        const branch = stage >= 2 && y >= 5 && x === Math.floor(13 - .61 * y);
        const split = stage >= 3 && y >= 7 && x === 3 + Math.floor((y - 7) * .32);
        const wide = stage === 4 && y >= 3 && y <= 13 && x === Math.floor(3 + y * .46) + 1;
        const crack = main || branch || split || wide;
        const v = Math.floor(221 + edge * 24 + facet * 120 - (crack ? (73 + 15 * stage) : seam ? 24 : 0));
        pixels[i] = v - 9;
        pixels[i + 1] = Math.min(255, v + 3);
        pixels[i + 2] = Math.min(255, v + 13);
        pixels[i + 3] = 255;
      }
  const tex = new THREE.DataTexture(pixels, width, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
class EyeSweepView {
  private geo = new THREE.BufferGeometry();
  private verts = new THREE.BufferAttribute(new Float32Array(64 * 6 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  private warning = new THREE.MeshBasicMaterial({ color: pal('el.water.foam'), side: THREE.DoubleSide, transparent: true, depthWrite: false, opacity: .7 });
  private marker = new THREE.Mesh(this.geo, this.warning);
  private rayGeo = new THREE.CylinderGeometry(.13, .045, 1, 7);
  private rayMaterial = new THREE.MeshBasicMaterial({ color: pal('cold.white'), transparent: true, depthWrite: false, opacity: .94 });
  private ray = new THREE.Mesh(this.rayGeo, this.rayMaterial);
  private from = new THREE.Vector3();
  private to = new THREE.Vector3();
  private dir = new THREE.Vector3();
  private up = new THREE.Vector3(0, 1, 0);
  constructor(parent: THREE.Object3D) {
    this.geo.setAttribute('position', this.verts);
    this.marker.visible = this.ray.visible = false;
    this.marker.frustumCulled = this.ray.frustumCulled = false;
    parent.add(this.marker, this.ray);
  }
  update(beam?: WardenBeam): void {
    this.marker.visible = !!beam && beam.path.length > 1;
    this.ray.visible = beam?.phase === 'sweep';
    if (!beam || beam.path.length < 2) return;
    const a = beam.path[0], b = beam.path[beam.path.length - 1], width = beam.phase === 'locked' ? .17 : .09;
    const ox = (b.z - a.z) * width / b.at, oz = (a.x - b.x) * width / b.at;
    this.warning.opacity = beam.phase === 'charge' ? .66 : beam.phase === 'locked' ? .98 : .42;
    this.warning.color.set(pal(beam.phase === 'locked' ? 'cold.white' : 'el.water.foam'));
    let n = 0;
    for (let i = 1; i < beam.path.length; i++) {
      const x = beam.path[i-1], y = beam.path[i];
      this.verts.setXYZ(n++, x.x + ox, x.y + .03, x.z + oz);
      this.verts.setXYZ(n++, x.x - ox, x.y + .03, x.z - oz);
      this.verts.setXYZ(n++, y.x + ox, y.y + .03, y.z + oz);
      this.verts.setXYZ(n++, y.x + ox, y.y + .03, y.z + oz);
      this.verts.setXYZ(n++, x.x - ox, x.y + .03, x.z - oz);
      this.verts.setXYZ(n++, y.x - ox, y.y + .03, y.z - oz);
    }
    this.geo.setDrawRange(0, n);
    this.verts.needsUpdate = true;
    if (this.ray.visible) {
      this.from.set(beam.eye.x, beam.eye.y, beam.eye.z);
      this.to.set(beam.tip.x, beam.tip.y + .16, beam.tip.z);
      this.dir.copy(this.to).sub(this.from);
      const len = this.dir.length();
      this.ray.position.copy(this.from).lerp(this.to, .5);
      this.ray.quaternion.setFromUnitVectors(this.up, this.dir.divideScalar(Math.max(.001, len)));
      this.ray.scale.set(1, len, 1);
    }
  }
  dispose(): void {
    this.marker.removeFromParent(); this.ray.removeFromParent();
    this.geo.dispose(); this.rayGeo.dispose(); this.warning.dispose(); this.rayMaterial.dispose();
  }
}
// One shared draw for all current melee marks. A ring shows the stomp's footprint; the maul's broken ring
// reads differently even without hue. Only the very short impact beat is red.
const TELL_SEGMENTS = 24;
class StrikeView {
  private geo = new THREE.BufferGeometry();
  private verts = new THREE.BufferAttribute(new Float32Array(WARDEN_MAX_SQUAD * TELL_SEGMENTS * 18), 3).setUsage(THREE.DynamicDrawUsage);
  private shades = new THREE.BufferAttribute(new Float32Array(this.verts.array.length), 3).setUsage(THREE.DynamicDrawUsage);
  private warning = new THREE.Color(pal('attack.warn.base'));
  private impact = new THREE.Color(pal('attack.red.base'));
  private mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: true, transparent: true, opacity: .84, depthWrite: false });
  private mesh = new THREE.Mesh(this.geo, this.mat);
  constructor(parent: THREE.Object3D) {
    this.geo.setAttribute('position', this.verts);
    this.geo.setAttribute('color', this.shades);
    this.mesh.visible = false;
    this.mesh.frustumCulled = false;
    parent.add(this.mesh);
  }
  update(squad: IceGiants | null, observer?: { x: number; z: number }): void {
    let n = 0;
    for (const g of squad?.active ? squad.guards : []) {
      const attack = g.attack;
      if (!attack || g.state !== 'standing' || (observer && Math.hypot(g.x - observer.x, g.z - observer.z) > 46)) continue;
      const live = g.windup <= 0, color = live ? this.impact : this.warning;
      for (let i = 0; i < TELL_SEGMENTS; i++) {
        if (attack.kind === 'hand' && i % 3 === 2) continue;
        const a = i * (2 * Math.PI / TELL_SEGMENTS), b = (i + 1) * (2 * Math.PI / TELL_SEGMENTS);
        const point = (angle: number, r: number) => {
          const x = attack.target.x + Math.cos(angle) * r, z = attack.target.z + Math.sin(angle) * r;
          const ground = squad!.world.ground(x, z);
          return { x, z, y: ground + .075 };
        };
        const r = attack.radius, inner = r - (live ? .5 : .25);
        const a0 = point(a, inner), a1 = point(a, r), b0 = point(b, inner), b1 = point(b, r);
        const min = Math.min(a0.y, a1.y, b0.y, b1.y), max = Math.max(a0.y, a1.y, b0.y, b1.y);
        if (!Number.isFinite(min) || max - min > 1.05) continue;
        for (const p of [a0, a1, b1, a0, b1, b0]) {
          this.verts.setXYZ(n, p.x, p.y, p.z);
          this.shades.setXYZ(n++, color.r, color.g, color.b);
        }
      }
    }
    this.mesh.visible = n > 0;
    this.geo.setDrawRange(0, n);
    if (n) this.verts.needsUpdate = this.shades.needsUpdate = true;
  }
  dispose(): void { this.mesh.removeFromParent(); this.geo.dispose(); this.mat.dispose(); }
}

export class IceGiantsView {
  private geo = new THREE.BoxGeometry(CUBE * .985, CUBE * .985, CUBE * .985);
  private texture = frozenFacet();
  private material = new THREE.MeshBasicMaterial({ map: this.texture, vertexColors: true });
  private mesh = new THREE.InstancedMesh(this.geo, this.material, WARDEN_MAX_SQUAD * WARDEN_MAX_CELLS);
  private pose = new THREE.Object3D();
  private sweep: EyeSweepView;
  private strikes: StrikeView;
  private chargedEye = new THREE.Color(pal('cold.white')).multiplyScalar(1.6);
  private damage = new THREE.InstancedBufferAttribute(new Float32Array(WARDEN_MAX_SQUAD * WARDEN_MAX_CELLS), 1).setUsage(THREE.DynamicDrawUsage);
  private colors = Array.from({ length: WARDEN_MAX_SQUAD }, () => new WeakMap<IceGiants['guards'][number]['cells'], THREE.Color[]>());
  private palette(g: IceGiants['guards'][number]): THREE.Color[] {
    const bank = this.colors[g.id], known = bank.get(g.cells);
    if (known) return known;
    const id = g.id;
    const rune: PalToken = id % 3 === 0 ? 'light.hot' : id % 3 === 1 ? 'el.water.surface' : 'cold.white';
    const colors = g.cells.map((c, i) => {
      const ornament: PalToken | undefined = c.detail === 'eye' || c.detail === 'rune' ? rune : c.detail === 'bright' ? 'cold.white' : c.detail === 'spike' ? 'el.water.surface' : c.detail === 'grip' ? 'el.water.fog' : c.detail === 'club' ? 'cold.rim' : undefined;
      if (ornament) return new THREE.Color(pal(ornament));
      const shade: PalToken = c.part === 'head' && WARDEN_CELLS[i]?.y === WARDEN_EYES ? 'el.water.fog' : c.part === 'head' ? 'el.water.foam' : c.y === 2 || c.y === 4 ? 'el.water.body' : c.part === 'torso' && c.z > 0 && Math.abs(c.x) > .8 ? 'el.water.surface' : i % 7 === 0 ? 'el.water.surface' : 'el.water.foam';
      return new THREE.Color(pal(shade));
    });
    bank.set(g.cells, colors);
    return colors;
  }
  constructor(parent: THREE.Object3D) {
    // Bake changing values into the six voxel faces, like the surrounding atlas; don't flatten the silhouette at night.
    const values = [.75, .65, 1, .48, .9, .70], shades: number[] = [];
    for (const value of values)
      for (let j = 0; j < 4; j++)
        shades.push(value, value, value);
    this.geo.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
    this.geo.setAttribute('wardenDamage', this.damage);
    // Choose a damage tile in the existing opaque draw so a posed crack can't hover or bleed over panels.
    this.material.onBeforeCompile = shader => {
      shader.vertexShader = 'attribute float wardenDamage; varying float vWardenDamage;\n' +
        shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvWardenDamage = wardenDamage;');
      shader.fragmentShader = 'varying float vWardenDamage;\n' + shader.fragmentShader.replace('#include <map_fragment>',
        THREE.ShaderChunk.map_fragment.replace('vMapUv', 'vec2((clamp(vMapUv.x, 0.03125, 0.96875) + vWardenDamage) / 5.0, vMapUv.y)'));
    };
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    parent.add(this.mesh);
    this.sweep = new EyeSweepView(parent);
    this.strikes = new StrikeView(parent);
  }
  update(squad: IceGiants | null, observer?: { x: number; z: number }): void {
    this.mesh.visible = !!squad?.active;
    this.sweep.update(squad?.active ? squad.beam : undefined);
    this.strikes.update(squad, observer);
    if (!squad?.active)
      return;
    let n = 0;
    for (const g of squad.guards) {
      if (!g.positioned || g.state === 'shattered' || (observer && Math.hypot(g.x - observer.x, g.z - observer.z) > 102))
        continue;
      const colors = this.palette(g);
      for (let i = 0; i < g.cells.length; i++) {
        if (g.gone.has(i))
          continue;
        const p = g.cell(i);
        this.pose.position.set(p.x, p.y, p.z);
        this.pose.scale.setScalar(g.unit / CUBE * (g.cells[i].size ?? 1));
        this.pose.rotation.set(0, g.yaw, -(g.id % 2 === 0 ? 1 : -1) * Math.PI / 2 * Math.min(1, g.fall / .85) ** 2, 'YXZ');
        this.pose.updateMatrix();
        this.mesh.setMatrixAt(n, this.pose.matrix);
        this.damage.setX(n, g.crackAt(i));
        this.mesh.setColorAt(n++, squad.beam?.guard === g.id && g.cells[i].detail === 'eye' ? this.chargedEye : colors[i]);
      }
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.damage.needsUpdate = true;
    if (this.mesh.instanceColor)
      this.mesh.instanceColor.needsUpdate = true;
  }
  dispose(): void { this.sweep.dispose(); this.strikes.dispose(); this.mesh.removeFromParent(); this.mesh.dispose(); this.geo.dispose(); this.material.dispose(); this.texture.dispose(); }
}
