import { Box3, PerspectiveCamera, Vector3 } from 'three';

export type CameraFrame = {
  position: Vector3;
  target: Vector3;
};

export function createCamera(aspect: number): PerspectiveCamera {
  const camera = new PerspectiveCamera(32, aspect, 0.05, 50);
  camera.position.set(0, 1.1, 3.2);
  return camera;
}

export function bodyFrame(box: Box3): CameraFrame {
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  const distance = Math.max(size.y, size.x) * 1.65;
  return {
    target: new Vector3(center.x, box.min.y + size.y * 0.48, center.z),
    position: new Vector3(center.x, box.min.y + size.y * 0.52, center.z + distance),
  };
}

export function faceFrame(box: Box3): CameraFrame {
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  const head = box.min.y + size.y * 0.9;
  return {
    target: new Vector3(center.x, head, center.z),
    position: new Vector3(center.x, head, center.z + size.y * 0.42),
  };
}
