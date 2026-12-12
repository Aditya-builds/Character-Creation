import { Box3, PerspectiveCamera, Vector3 } from 'three';

export type CameraFrame = {
  position: Vector3;
  target: Vector3;
};

/**
 * The subject fills about 85% of the frame, leaving roughly 18% as margin.
 * 15–20% keeps the head and feet off the edges without a large empty gap.
 */
export const FRAME_MARGIN = 1.18;

export type CameraSide = 'front' | 'rear' | 'side';

export function createCamera(aspect: number): PerspectiveCamera {
  const camera = new PerspectiveCamera(32, aspect, 0.05, 50);
  camera.position.set(0, 1.1, 3.2);
  return camera;
}

/**
 * Place the camera in front of a bounding box so the whole box fits.
 *
 * Three.js field of view is vertical. At distance `d` the visible height is
 * `2 * d * tan(fov / 2)`. Solving for a subject of size `extent` plus margin:
 *
 * `d = (extent * margin) / (2 * tan(fov / 2))`
 *
 * Width uses the horizontal field of view, `atan(tan(fov / 2) * aspect)`.
 * The larger of the two distances is used, then half the box depth is added
 * so the near side of the box still fits. The camera looks at the box centre,
 * level with it: front from +Z, rear from -Z, and the side from +X.
 * From the side, the subject's width is its depth and its depth is its width.
 */
export function frameBounds(
  box: Box3,
  fovDegrees: number,
  aspect: number,
  margin = FRAME_MARGIN,
  side: CameraSide = 'front',
): CameraFrame {
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  const tanHalfVertical = Math.tan((fovDegrees * Math.PI) / 360);
  const tanHalfHorizontal = tanHalfVertical * Math.max(aspect, 0.01);
  const subjectWidth = side === 'side' ? size.z : size.x;
  const subjectDepth = side === 'side' ? size.x : size.z;
  const distanceForHeight = (size.y * margin) / (2 * tanHalfVertical);
  const distanceForWidth = (subjectWidth * margin) / (2 * tanHalfHorizontal);
  const distance = Math.max(distanceForHeight, distanceForWidth) + subjectDepth / 2;
  const position = new Vector3(center.x, center.y, center.z);
  if (side === 'side') position.x += distance;
  else if (side === 'rear') position.z -= distance;
  else position.z += distance;
  return {
    target: center.clone(),
    position,
  };
}
