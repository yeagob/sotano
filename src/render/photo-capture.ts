import * as THREE from 'three';
import { PHOTO_ASPECT, PHOTO_PX, PHOTO_QUALITY, photoFov } from '../game/polaroid';

/** The square photo of the camera's view as it is: the field and the framing the player sees, cut to the viewfinder's square. */
export function capturePhoto(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, px = PHOTO_PX): string | null {
  const cam = camera.clone();
  cam.aspect = PHOTO_ASPECT;
  cam.fov = photoFov(camera.fov, camera.aspect);
  cam.updateProjectionMatrix();
  const target = new THREE.WebGLRenderTarget(px, px, { colorSpace: THREE.SRGBColorSpace });
  const before = renderer.getRenderTarget();
  try {
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, cam);
    const buf = new Uint8Array(px * px * 4);
    renderer.readRenderTargetPixels(target, 0, 0, px, px, buf);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = px;
    const g = canvas.getContext('2d');
    if (!g) return null;
    const img = g.createImageData(px, px);
    const row = px * 4;
    for (let y = 0; y < px; y++) img.data.set(buf.subarray((px - 1 - y) * row, (px - y) * row), y * row);
    g.putImageData(img, 0, 0);
    return canvas.toDataURL('image/jpeg', PHOTO_QUALITY);
  } catch {
    return null;
  } finally {
    renderer.setRenderTarget(before);
    target.dispose();
  }
}
