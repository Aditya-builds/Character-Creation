import {
  Box3,
  LinearSRGBColorSpace,
  Mesh,
  MeshStandardMaterial,
  SkinnedMesh,
  SRGBColorSpace,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
  type Texture,
} from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { influenceAfterCharacterReset } from '../character/model-adapters/authored';
import {
  ACTIVE_CHARACTER_MODEL,
  CHARACTER_MODELS,
  FALLBACK_CHARACTER_MODEL,
  type CharacterModelId,
} from './character-models';

export type LoadedCharacter = {
  modelId: CharacterModelId;
  modelLabel: string;
  usedFallback: boolean;
  root: Object3D;
  bounds: Box3;
  headBounds: Box3;
  triangles: number;
  hasSkeleton: boolean;
  boneCount: number;
  weightedMeshes: number;
  skinnedMeshes: number;
  morphTargets: number;
  morphNames: string[];
  textureCount: number;
  textureBytes: number;
};

const HEAD_SLICES = 24;
/** Ears are a little wider than the crown. Shoulders are several times wider. */
const HEAD_WIDTH_ALLOWANCE = 1.25;

/**
 * Names that exist on the MPFB test body. The panel only shows a name when
 * the loaded mesh actually has that morph.
 */
export const MORPH_TEST_TARGETS = [
  'l-eye-height1-decr',
  'l-eye-height1-incr',
  'r-eye-height1-decr',
  'r-eye-height1-incr',
  'l-eye-trans-in',
  'l-eye-trans-out',
  'r-eye-trans-in',
  'r-eye-trans-out',
  'nose-nostrils-width-decr',
  'nose-nostrils-width-incr',
  'nose-scale-vert-decr',
  'nose-scale-vert-incr',
  'nose-point-width-decr',
  'nose-point-width-incr',
  'mouth-scale-vert-decr',
  'mouth-scale-vert-incr',
  'mouth-scale-horiz-decr',
  'mouth-scale-horiz-incr',
  'chin-width-decr',
  'chin-width-incr',
  'chin-height-decr',
  'chin-height-incr',
  'l-cheek-bones-decr',
  'l-cheek-bones-incr',
  'r-cheek-bones-decr',
  'r-cheek-bones-incr',
  'forehead-nubian-decr',
  'forehead-nubian-incr',
  'measure-shoulder-dist-decr',
  'measure-shoulder-dist-incr',
  'measure-waist-circ-decr',
  'measure-waist-circ-incr',
  'hip-scale-horiz-decr',
  'hip-scale-horiz-incr',
  'breast-volume-vert-down',
  'breast-volume-vert-up',
  'measure-upperarm-length-decr',
  'measure-upperarm-length-incr',
  'upperlegs-height-decr',
  'upperlegs-height-incr',
  'lowerlegs-height-decr',
  'lowerlegs-height-incr',
  '$md-$ca-$fe-$yn',
  '$md-universal-$fe-$yn-$av$mu-$av$wg',
] as const;

function meshesOf(root: Object3D): Mesh[] {
  const meshes: Mesh[] = [];
  root.traverse((object) => {
    const mesh = object as Mesh;
    if (mesh.isMesh) meshes.push(mesh);
  });
  return meshes;
}

function materialName(mesh: Mesh): string {
  const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  return material?.name ?? '';
}

function bodyMesh(root: Object3D): Mesh | null {
  const meshes = meshesOf(root);
  const named = meshes.find((mesh) => mesh.name === 'Body');
  const headSkin = meshes.find((mesh) => materialName(mesh) === 'Std_Skin_Head');
  let morphed: Mesh | null = null;
  let morphCount = 0;
  for (const mesh of meshes) {
    const count = mesh.morphTargetInfluences?.length ?? 0;
    if (count > morphCount) {
      morphed = mesh;
      morphCount = count;
    }
  }
  return morphed ?? named ?? headSkin ?? null;
}

function headBounds(root: Object3D, bounds: Box3): Box3 {
  const height = bounds.max.y - bounds.min.y;
  const sliceMinX = new Array<number>(HEAD_SLICES).fill(Number.POSITIVE_INFINITY);
  const sliceMaxX = new Array<number>(HEAD_SLICES).fill(Number.NEGATIVE_INFINITY);
  const point = new Vector3();
  const source = bodyMesh(root);

  if (!source || height <= 0) return bounds.clone();

  root.updateWorldMatrix(true, true);
  const position = source.geometry.getAttribute('position');
  for (let index = 0; index < position.count; index += 1) {
    point.fromBufferAttribute(position, index).applyMatrix4(source.matrixWorld);
    const slice = Math.min(HEAD_SLICES - 1, Math.max(0, Math.floor(((point.y - bounds.min.y) / height) * HEAD_SLICES)));
    if (point.x < sliceMinX[slice]) sliceMinX[slice] = point.x;
    if (point.x > sliceMaxX[slice]) sliceMaxX[slice] = point.x;
  }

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
  for (const mesh of meshesOf(root)) {
    const attribute = mesh.geometry.getAttribute('position');
    for (let index = 0; index < attribute.count; index += 1) {
      point.fromBufferAttribute(attribute, index).applyMatrix4(mesh.matrixWorld);
      if (point.y >= cutoff) head.expandByPoint(point);
    }
  }
  return head.isEmpty() ? bounds.clone() : head;
}

function materialsOf(mesh: Mesh): Material[] {
  return Array.isArray(mesh.material) ? mesh.material : [mesh.material];
}

/**
 * glTF mesh names, not the Blender node names Three.js copies onto the object.
 * The test skin is `base` and its tongue is `tongue01`. The fallback file uses
 * `Body` and `Tongue`. Those images have no alpha. The other meshes are cards.
 */
const OPAQUE_EXPORTED_MESHES = new Set(['base', 'tongue01', 'Body', 'Tongue']);

/** Card-alpha correction applies only to the MPFB export and the hm08 fallback. */
const LEGACY_CARD_MESHES = new Set([
  'base',
  'eyebrow001',
  'eyelashes01',
  'low-poly',
  'short04',
  'teeth_base',
  'tongue01',
  'Body',
  'Eyes',
  'Teeth',
  'Tongue',
]);

type SpecularGlossinessDef = {
  diffuseFactor?: number[];
  diffuseTexture?: { index: number };
  glossinessFactor?: number;
};

type MaterialParams = {
  color?: { setRGB: (r: number, g: number, b: number, colorSpace: typeof LinearSRGBColorSpace) => void };
  opacity?: number;
  roughness?: number;
  metalness?: number;
};

/**
 * Three no longer reads KHR_materials_pbrSpecularGlossiness. This Sketchfab
 * file stores every colour in that extension, and a missing map would leave
 * the metalness default at 1, which turns the body into a mirror.
 */
function registerSpecularGlossiness(loader: GLTFLoader): void {
  loader.register((parser) => ({
    name: 'KHR_materials_pbrSpecularGlossiness',
    extendMaterialParams(materialIndex: number, materialParams: MaterialParams) {
      const materials = (parser.json as { materials?: { extensions?: Record<string, SpecularGlossinessDef> }[] }).materials;
      const extension = materials?.[materialIndex]?.extensions?.KHR_materials_pbrSpecularGlossiness;
      if (!extension) return null;
      const pending: Promise<unknown>[] = [];
      const factor = extension.diffuseFactor;
      if (Array.isArray(factor) && materialParams.color) {
        materialParams.color.setRGB(factor[0] ?? 1, factor[1] ?? 1, factor[2] ?? 1, LinearSRGBColorSpace);
        if (factor[3] !== undefined) materialParams.opacity = factor[3];
      }
      if (extension.diffuseTexture) {
        pending.push(parser.assignTexture(materialParams, 'map', extension.diffuseTexture, SRGBColorSpace));
      }
      materialParams.roughness = 1 - (extension.glossinessFactor ?? 1);
      materialParams.metalness = 0;
      return Promise.all(pending);
    },
  }));
}

function exportedMeshName(gltf: GLTF, mesh: Mesh): string {
  const index = gltf.parser.associations.get(mesh)?.meshes;
  const meshes = gltf.parser.json.meshes as { name?: string }[] | undefined;
  return (index === undefined ? undefined : meshes?.[index]?.name) || mesh.name;
}

/**
 * The GameEngine exporter wires every diffuse texture into alpha and marks
 * the material as blended. The body and tongue images have no alpha channel,
 * so that blend mode only makes the skin sort incorrectly. Cards that do use
 * alpha (eyes, brows, lashes, hair, teeth) are drawn as cutouts so they
 * write depth and cover the painted sockets.
 */
function settleMaterials(gltf: GLTF): void {
  for (const mesh of meshesOf(gltf.scene)) {
    const name = exportedMeshName(gltf, mesh);
    if (!LEGACY_CARD_MESHES.has(name)) continue;
    const opaque = OPAQUE_EXPORTED_MESHES.has(name);
    const fineCard = name.includes('eyebrow') || name.includes('eyelash');
    for (const material of materialsOf(mesh)) {
      if (!(material instanceof MeshStandardMaterial)) continue;
      material.transparent = false;
      material.depthWrite = true;
      material.alphaTest = opaque ? 0 : fineCard ? 0.03 : 0.2;
      material.polygonOffset = !opaque;
      material.polygonOffsetFactor = opaque ? 0 : -2;
      material.polygonOffsetUnits = opaque ? 0 : -2;
      material.needsUpdate = true;
    }
  }
}

/** Hair and lashes in the Sketchfab file are blended and do not write depth. */
function settleHairCutouts(root: Object3D): void {
  for (const mesh of meshesOf(root)) {
    for (const material of materialsOf(mesh)) {
      if (!(material instanceof MeshStandardMaterial)) continue;
      if (!/hair|eyelash|scalp/i.test(material.name)) continue;
      material.transparent = false;
      material.depthWrite = true;
      material.alphaTest = 0.35;
      material.needsUpdate = true;
    }
  }
}

function textureBytes(geometryTextures: Texture[]): { count: number; bytes: number } {
  const seen = new Set<Texture>();
  let bytes = 0;
  for (const texture of geometryTextures) {
    if (seen.has(texture)) continue;
    seen.add(texture);
    const image = texture.image as { width?: number; height?: number } | undefined;
    const width = image?.width ?? 0;
    const height = image?.height ?? 0;
    bytes += width * height * 4;
  }
  return { count: seen.size, bytes };
}

function collectTextures(root: Object3D): Texture[] {
  const textures: Texture[] = [];
  for (const mesh of meshesOf(root)) {
    for (const material of materialsOf(mesh)) {
      if (!(material instanceof MeshStandardMaterial)) continue;
      for (const map of [material.map, material.normalMap, material.roughnessMap, material.metalnessMap, material.aoMap, material.emissiveMap]) {
        if (map) textures.push(map);
      }
    }
  }
  return textures;
}

function morphNames(root: Object3D): string[] {
  const source = bodyMesh(root);
  const dictionary = source?.morphTargetDictionary;
  if (!dictionary) return [];
  return Object.keys(dictionary);
}

async function loadModel(id: CharacterModelId): Promise<LoadedCharacter> {
  const model = CHARACTER_MODELS[id];
  const loader = new GLTFLoader();
  registerSpecularGlossiness(loader);
  const gltf = await loader.loadAsync(model.url);
  const root = gltf.scene;
  settleMaterials(gltf);
  settleHairCutouts(root);

  let triangles = 0;
  let hasSkeleton = false;
  let boneCount = 0;
  let skinnedMeshes = 0;
  let weightedMeshes = 0;
  let morphTargets = 0;

  for (const mesh of meshesOf(root)) {
    const skinned = mesh as SkinnedMesh;
    if (skinned.isSkinnedMesh) {
      skinnedMeshes += 1;
      hasSkeleton = true;
      boneCount = Math.max(boneCount, skinned.skeleton?.bones.length ?? 0);
      if (mesh.geometry.getAttribute('skinIndex')) weightedMeshes += 1;
    }
    triangles += triangleCount(mesh.geometry);
    morphTargets += mesh.morphTargetInfluences?.length ?? 0;
  }

  const bounds = new Box3().setFromObject(root);
  const textures = textureBytes(collectTextures(root));
  return {
    modelId: id,
    modelLabel: model.label,
    usedFallback: false,
    root,
    bounds,
    headBounds: headBounds(root, bounds),
    triangles,
    hasSkeleton,
    boneCount,
    weightedMeshes,
    skinnedMeshes,
    morphTargets,
    morphNames: morphNames(root),
    textureCount: textures.count,
    textureBytes: textures.bytes,
  };
}

function triangleCount(geometry: BufferGeometry): number {
  const position = geometry.getAttribute('position');
  if (geometry.index) return geometry.index.count / 3;
  return position ? position.count / 3 : 0;
}

export async function loadCharacter(): Promise<LoadedCharacter> {
  try {
    return await loadModel(ACTIVE_CHARACTER_MODEL);
  } catch (error) {
    if (ACTIVE_CHARACTER_MODEL === FALLBACK_CHARACTER_MODEL) throw error;
    const fallback = await loadModel(FALLBACK_CHARACTER_MODEL);
    fallback.usedFallback = true;
    return fallback;
  }
}

export function setMorphInfluence(root: Object3D, name: string, value: number): void {
  const weight = Math.min(1, Math.max(0, value));
  for (const mesh of meshesOf(root)) {
    const index = mesh.morphTargetDictionary?.[name];
    if (index === undefined || !mesh.morphTargetInfluences) continue;
    mesh.morphTargetInfluences[index] = weight;
  }
}

export function resetMorphInfluences(root: Object3D): void {
  for (const mesh of meshesOf(root)) {
    if (!mesh.morphTargetInfluences) continue;
    mesh.morphTargetInfluences.fill(0);
  }
}

export function captureMorphInfluences(root: Object3D): Map<string, number> {
  const weights = new Map<string, number>();
  for (const mesh of meshesOf(root)) {
    const dictionary = mesh.morphTargetDictionary;
    const influences = mesh.morphTargetInfluences;
    if (!dictionary || !influences) continue;
    for (const [name, index] of Object.entries(dictionary)) {
      if (!weights.has(name)) weights.set(name, influences[index] ?? 0);
    }
  }
  return weights;
}

/** Clear sculpt and debug morphs. Restore the exported macro weights. */
export function restoreAuthoredMorphInfluences(root: Object3D, authored: ReadonlyMap<string, number>): void {
  for (const mesh of meshesOf(root)) {
    const dictionary = mesh.morphTargetDictionary;
    const influences = mesh.morphTargetInfluences;
    if (!dictionary || !influences) continue;
    for (const [name, index] of Object.entries(dictionary)) {
      influences[index] = influenceAfterCharacterReset(name, authored.get(name) ?? 0);
    }
  }
}

export function hasMorphTarget(root: Object3D, name: string): boolean {
  for (const mesh of meshesOf(root)) {
    if (mesh.morphTargetDictionary && Object.hasOwn(mesh.morphTargetDictionary, name)) return true;
  }
  return false;
}

export function readMorphInfluence(root: Object3D, name: string): number {
  for (const mesh of meshesOf(root)) {
    const index = mesh.morphTargetDictionary?.[name];
    if (index === undefined || !mesh.morphTargetInfluences) continue;
    return mesh.morphTargetInfluences[index] ?? 0;
  }
  return 0;
}
