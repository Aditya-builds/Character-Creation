import { Box3, Mesh, SkinnedMesh, Vector3, type Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import modelUrl from '../../assets/models/base-human.glb?url';

export type LoadedCharacter = {
  root: Object3D;
  bounds: Box3;
  headBounds: Box3;
  triangles: number;
  hasSkeleton: boolean;
  morphTargets: number;
};

const HEAD_SLICES = 24;
/** Ears are a little wider than the crown. Shoulders are several times wider. */
const HEAD_WIDTH_ALLOWANCE = 1.25;

function headBounds(root: Object3D, bounds: Box3): Box3 {
  const height = bounds.max.y - bounds.min.y;
  const sliceMinX = new Array<number>(HEAD_SLICES).fill(Number.POSITIVE_INFINITY);
  const sliceMaxX = new Array<number>(HEAD_SLICES).fill(Number.NEGATIVE_INFINITY);
  const point = new Vector3();
  let foundBody = false;

  root.updateWorldMatrix(true, true);
  root.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh || mesh.name !== 'Body') return;
    foundBody = true;
    const position = mesh.geometry.getAttribute('position');
    for (let index = 0; index < position.count; index += 1) {
      point.fromBufferAttribute(position, index).applyMatrix4(mesh.matrixWorld);
      const slice = Math.min(HEAD_SLICES - 1, Math.max(0, Math.floor(((point.y - bounds.min.y) / height) * HEAD_SLICES)));
      if (point.x < sliceMinX[slice]) sliceMinX[slice] = point.x;
      if (point.x > sliceMaxX[slice]) sliceMaxX[slice] = point.x;
    }
  });

  if (!foundBody || height <= 0) return bounds.clone();

  let crown = HEAD_SLICES - 1;
  while (crown > 0 && sliceMinX[crown] === Number.POSITIVE_INFINITY) crown -= 1;
  const crownWidth = sliceMaxX[crown] - sliceMinX[crown];
  let lowest = crown;
  for (let slice = crown - 1; slice >= 0; slice -= 1) {
    if (sliceMinX[slice] === Number.POSITIVE_INFINITY) continue;
    const width = sliceMaxX[slice] - sliceMinX[slice];
    if (width > crownWidth * HEAD_WIDTH_ALLOWANCE) break;
    lowest = slice;
  }

  const cutoff = bounds.min.y + (height * lowest) / HEAD_SLICES;
  const head = new Box3();
  root.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    const position = mesh.geometry.getAttribute('position');
    for (let index = 0; index < position.count; index += 1) {
      point.fromBufferAttribute(position, index).applyMatrix4(mesh.matrixWorld);
      if (point.y >= cutoff) head.expandByPoint(point);
    }
  });
  return head.isEmpty() ? bounds.clone() : head;
}

export async function loadCharacter(): Promise<LoadedCharacter> {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(modelUrl);
  const root = gltf.scene;
  let triangles = 0;
  let hasSkeleton = false;
  let morphTargets = 0;

  root.traverse((object) => {
    if ((object as SkinnedMesh).isSkinnedMesh) hasSkeleton = true;
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const geometry = mesh.geometry;
    const position = geometry.getAttribute('position');
    if (geometry.index) triangles += geometry.index.count / 3;
    else if (position) triangles += position.count / 3;
    morphTargets += mesh.morphTargetInfluences?.length ?? 0;
  });

  const bounds = new Box3().setFromObject(root);
  return { root, bounds, headBounds: headBounds(root, bounds), triangles, hasSkeleton, morphTargets };
}
