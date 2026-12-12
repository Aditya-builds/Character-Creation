import { ACESFilmicToneMapping, SRGBColorSpace, VSMShadowMap, WebGLRenderer } from 'three';
import type { PerspectiveCamera } from 'three';

const MAX_PIXEL_RATIO = 1.5;

export function createRenderer(canvas: HTMLCanvasElement): WebGLRenderer {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;
  return renderer;
}

export function resizeRenderer(renderer: WebGLRenderer, camera: PerspectiveCamera, width: number, height: number): void {
  const safeWidth = Math.max(1, Math.floor(width));
  const safeHeight = Math.max(1, Math.floor(height));
  camera.aspect = safeWidth / safeHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  renderer.setSize(safeWidth, safeHeight, false);
}

export function disposeRenderer(renderer: WebGLRenderer): void {
  renderer.dispose();
}
