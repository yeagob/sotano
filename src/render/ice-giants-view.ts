import * as THREE from 'three';
import { pal, type PalToken } from '../content/palette';
import { CUBE, IceGiants, WARDEN_CELLS, WARDEN_EYES, WARDEN_MAX_CELLS } from '../entities/ice-giants';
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
export class IceGiantsView {
  private geo = new THREE.BoxGeometry(CUBE * .985, CUBE * .985, CUBE * .985);
  private texture = frozenFacet();
  private material = new THREE.MeshBasicMaterial({ map: this.texture, vertexColors: true });
  private mesh = new THREE.InstancedMesh(this.geo, this.material, 3 * WARDEN_MAX_CELLS);
  private pose = new THREE.Object3D();
  private damage = new THREE.InstancedBufferAttribute(new Float32Array(3 * WARDEN_MAX_CELLS), 1).setUsage(THREE.DynamicDrawUsage);
  private colors = [0, 1, 2].map(() => new WeakMap<IceGiants['guards'][number]['cells'], THREE.Color[]>());
  private palette(g: IceGiants['guards'][number]): THREE.Color[] {
    const bank = this.colors[g.id], known = bank.get(g.cells);
    if (known) return known;
    const id = g.id;
    const rune: PalToken = id === 0 ? 'light.hot' : id === 1 ? 'el.water.surface' : 'cold.white';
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
  }
  update(squad: IceGiants | null): void {
    this.mesh.visible = !!squad?.active;
    if (!squad?.active)
      return;
    let n = 0;
    for (const g of squad.guards) {
      if (!g.positioned || g.state === 'shattered')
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
        this.mesh.setColorAt(n++, colors[i]);
      }
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.damage.needsUpdate = true;
    if (this.mesh.instanceColor)
      this.mesh.instanceColor.needsUpdate = true;
  }
  dispose(): void { this.mesh.removeFromParent(); this.mesh.dispose(); this.geo.dispose(); this.material.dispose(); this.texture.dispose(); }
}
