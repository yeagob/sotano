// The wall sheets of the start room (issue #601): the map and the photo wall are projected like the tutorial panels.
// One material, one halo and one emitter (render/panel-holo.ts, `holoSheet`), sized in blocks and not scaled, with the
// shader's rim measured on the canvas the sheet is drawn on, and freed whole when they go.
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { ChakraWall, chakraWallPx } from '../src/render/chakra-wall';
import { PhotoBoard, photoBoardPx } from '../src/render/photo-board';
import { HOLO_EDGE, disposeHoloSheet, holoSheet } from '../src/render/panel-holo';
import { chakraWallMount } from '../src/render/panel-layout';
import { PHOTO_BOARD, photoBoardMount } from '../src/game/polaroid';

vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0 }) });

/** The tutorial panels' material key: every projected sheet must share it. */
function panelKey(): string {
  const sheet = holoSheet(new THREE.Texture(), 896, 512, 3.7, 2.1, 0);
  return (sheet.material as THREE.MeshBasicMaterial).customProgramCacheKey();
}

/** The shader's uniforms of a material, as its compile step sets them (the rim is read from them). */
function uniformsOf(mat: THREE.MeshBasicMaterial): Record<string, { value: unknown }> {
  const shader = { uniforms: {} as Record<string, { value: unknown }>, fragmentShader: '' };
  mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  return shader.uniforms;
}

describe('projected wall sheets of the start room', () => {
  it('the map and the photo wall share the tutorial panels\' material, halo and emitter', () => {
    const scene = new THREE.Group();
    new ChakraWall(scene);
    new PhotoBoard(scene);
    const sheets = scene.children as THREE.Mesh[];
    expect(sheets).toHaveLength(2);
    for (const sheet of sheets) {
      const mat = sheet.material as THREE.MeshBasicMaterial;
      expect(mat.transparent).toBe(true);
      expect(mat.customProgramCacheKey()).toBe(panelKey());
      // the halo and the emitter (its root and its beam)
      expect(sheet.children).toHaveLength(2);
    }
  });

  it('is sized in blocks and never scaled, so the halo and the seed keep their size', () => {
    const scene = new THREE.Group();
    new ChakraWall(scene);
    new PhotoBoard(scene);
    const [map, board] = scene.children as THREE.Mesh[];
    const mapSize = chakraWallMount(0, 0, 0), boardSize = PHOTO_BOARD;
    expect(map.geometry).toBeInstanceOf(THREE.PlaneGeometry);
    expect((map.geometry as THREE.PlaneGeometry).parameters).toMatchObject({ width: mapSize.w, height: mapSize.h });
    expect((board.geometry as THREE.PlaneGeometry).parameters).toMatchObject({ width: boardSize.w, height: boardSize.h });
    for (const sheet of [map, board]) expect(sheet.scale.toArray()).toEqual([1, 1, 1]);
  });

  it('measures its rim on the canvas it is drawn on, and the rim is the slab border of 16 pixels', () => {
    const scene = new THREE.Group();
    new ChakraWall(scene);
    new PhotoBoard(scene);
    const [map, board] = scene.children as THREE.Mesh[];
    const mapPx = chakraWallPx(), boardPx = photoBoardPx();
    expect(uniformsOf(map.material as THREE.MeshBasicMaterial).holoSize.value).toEqual(new THREE.Vector2(mapPx.w, mapPx.h));
    expect(uniformsOf(board.material as THREE.MeshBasicMaterial).holoSize.value).toEqual(new THREE.Vector2(boardPx.w, boardPx.h));
    // both are carved with a 16 px slab edge (carveSlab(g, id, w, h, 16, 8)), the edge the shader's rim follows
    expect(HOLO_EDGE).toBe(16);
  });

  it('is placed where its mount says, and is hidden until it has something to show', () => {
    const scene = new THREE.Group();
    const map = new ChakraWall(scene), board = new PhotoBoard(scene);
    const [mapMesh, boardMesh] = scene.children as THREE.Mesh[];
    expect(map.shown).toBe(false);
    expect(map.standing).toBe(false);
    map.place(10, 5, 20);
    const m = chakraWallMount(10, 5, 20);
    expect(mapMesh.position.toArray()).toEqual([m.x, m.y, m.z]);
    expect(mapMesh.rotation.y).toBe(m.rotY);
    expect(map.standing).toBe(true);
    expect(mapMesh.visible).toBe(false);
    board.mount(10, 5, 20);
    const b = photoBoardMount(10, 5, 20);
    expect(boardMesh.position.toArray()).toEqual([b.x, b.y, b.z]);
    expect(boardMesh.rotation.y).toBe(b.rotY);
    expect(boardMesh.visible).toBe(false);
  });

  it('frees its sheet whole when it is disposed: the mesh, the halo, the root and the beam', () => {
    const scene = new THREE.Group();
    const map = new ChakraWall(scene);
    const sheet = scene.children[0] as THREE.Mesh;
    const parts: THREE.Mesh[] = [];
    sheet.traverse(o => { if (o instanceof THREE.Mesh) parts.push(o); });
    expect(parts).toHaveLength(4);
    const spies = parts.map(p => [vi.spyOn(p.geometry, 'dispose'), vi.spyOn(p.material as THREE.Material, 'dispose')]);
    map.dispose();
    for (const [g, m] of spies) { expect(g).toHaveBeenCalledTimes(1); expect(m).toHaveBeenCalledTimes(1); }
    expect(scene.children).toHaveLength(0);
  });

  it('disposeHoloSheet frees every mesh of a sheet it was given', () => {
    const sheet = holoSheet(new THREE.Texture(), 64, 64, 1, 1, 0.5);
    const parts: THREE.Mesh[] = [];
    sheet.traverse(o => { if (o instanceof THREE.Mesh) parts.push(o); });
    const spies = parts.map(p => vi.spyOn(p.geometry, 'dispose'));
    disposeHoloSheet(sheet);
    for (const s of spies) expect(s).toHaveBeenCalledTimes(1);
  });
});
