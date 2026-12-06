import * as THREE from 'three';
import { PHOTO_ASPECT, PHOTO_CAPTURE_MAX_CHARS, PHOTO_PX, PHOTO_QUALITY, photoFov } from '../game/polaroid';

/** Try the highest preferred quality first. Detailed views use more compression, never fewer pixels. */
export function encodePhoto(canvas: Pick<HTMLCanvasElement, 'toDataURL'>): string | null {
  for (const quality of [PHOTO_QUALITY, 0.82, 0.75, 0.66, 0.54, 0.40, 0.26, 0.12]) {
    const src = canvas.toDataURL('image/jpeg', quality);
    if (!src.startsWith('data:image/jpeg;base64,')) return null;
    if (src.length <= PHOTO_CAPTURE_MAX_CHARS) return src;
  }
  return null;
}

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
    return encodePhoto(canvas);
  } catch {
    return null;
  } finally {
    renderer.setRenderTarget(before);
    target.dispose();
  }
}
