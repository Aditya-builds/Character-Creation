import { Box3, Mesh, SkinnedMesh, type Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import modelUrl from '../../assets/models/base-human.glb?url';

export type LoadedCharacter = {
  root: Object3D;
  bounds: Box3;
  triangles: number;
  hasSkeleton: boolean;
  morphTargets: number;
};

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
  return { root, bounds, triangles, hasSkeleton, morphTargets };
}
