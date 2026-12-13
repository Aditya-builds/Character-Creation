import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  RepeatWrapping,
  SkinnedMesh,
  SRGBColorSpace,
  Vector3,
  type Material,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import hairUrl from '../../assets/models/long-black-hair.glb?url';

const SHIRT = '#efe6dc';
const SKIRT = '#243044';

type Dressed = {
  hair: Object3D | null;
};

const dressed = new WeakMap<Object3D, Dressed>();

function materialsOf(mesh: Mesh): Material[] {
  return Array.isArray(mesh.material) ? mesh.material : [mesh.material];
}

function namedMesh(root: Object3D, materialName: string): SkinnedMesh | null {
  let found: SkinnedMesh | null = null;
  root.traverse((object) => {
    const mesh = object as SkinnedMesh;
    if (!mesh.isMesh || found) return;
    if (materialsOf(mesh).some((material) => material.name === materialName)) found = mesh;
  });
  return found;
}

function hideOriginalPieces(root: Object3D): void {
  root.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    const names = materialsOf(mesh).map((material) => material.name);
    const hair = names.some((name) => /hair|scalp/i.test(name));
    const underwear = names.some((name) => name === 'Underwear_Bottoms' || name === 'material');
    if (hair || underwear) mesh.visible = false;
  });
}

function fabric(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not prepare the fabric texture.');
  context.fillStyle = '#f7f7f7';
  context.fillRect(0, 0, 64, 64);
  context.strokeStyle = 'rgba(30, 28, 26, 0.12)';
  context.lineWidth = 1;
  for (let line = 0; line < 64; line += 4) {
    context.beginPath();
    context.moveTo(line, 0);
    context.lineTo(line, 64);
    context.stroke();
    context.beginPath();
    context.moveTo(0, line);
    context.lineTo(64, line);
    context.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function clothMaterial(color: string, roughness: number, map: CanvasTexture): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color,
    map,
    roughness,
    metalness: 0,
    side: DoubleSide,
  });
  material.polygonOffset = true;
  material.polygonOffsetFactor = -2;
  material.polygonOffsetUnits = -2;
  return material;
}

type Ring = { y: number; rx: number; rz: number; z: number };

function lathe(rings: Ring[], name: string): Mesh {
  const segments = 32;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  rings.forEach((ring, ringIndex) => {
    for (let step = 0; step <= segments; step += 1) {
      const angle = (step / segments) * Math.PI * 2;
      const x = Math.cos(angle) * ring.rx;
      const z = ring.z + Math.sin(angle) * ring.rz;
      positions.push(x, ring.y, z);
      normals.push(Math.cos(angle), 0.12, Math.sin(angle));
      uvs.push(step / segments, ringIndex / Math.max(1, rings.length - 1));
    }
  });
  const stride = segments + 1;
  for (let ring = 0; ring < rings.length - 1; ring += 1) {
    for (let step = 0; step < segments; step += 1) {
      const a = ring * stride + step;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(indices);
  const mesh = new Mesh(geometry);
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function sleeve(sign: number): Mesh {
  const segments = 14;
  const samples = [
    { x: 8 * sign, y: 130, z: -2, r: 9 },
    { x: 20 * sign, y: 128, z: -4, r: 6.4 },
    { x: 34 * sign, y: 124, z: -5.2, r: 5.4 },
  ];
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  samples.forEach((sample, sampleIndex) => {
    const previous = samples[Math.max(0, sampleIndex - 1)];
    const next = samples[Math.min(samples.length - 1, sampleIndex + 1)];
    const tangent = new Vector3(next.x - previous.x, next.y - previous.y, next.z - previous.z).normalize();
    const helper = Math.abs(tangent.y) > 0.85 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
    const side = new Vector3().crossVectors(tangent, helper).normalize();
    const up = new Vector3().crossVectors(side, tangent).normalize();
    for (let step = 0; step <= segments; step += 1) {
      const angle = (step / segments) * Math.PI * 2;
      const offset = side.clone().multiplyScalar(Math.cos(angle) * sample.r).addScaledVector(up, Math.sin(angle) * sample.r);
      positions.push(sample.x + offset.x, sample.y + offset.y, sample.z + offset.z);
      offset.normalize();
      normals.push(offset.x, offset.y, offset.z);
      uvs.push(step / segments, sampleIndex / (samples.length - 1));
    }
  });
  const stride = segments + 1;
  for (let sample = 0; sample < samples.length - 1; sample += 1) {
    for (let step = 0; step < segments; step += 1) {
      const a = sample * stride + step;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(indices);
  const mesh = new Mesh(geometry);
  mesh.name = 'fitted-sleeve';
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addShirt(root: Object3D, map: CanvasTexture): void {
  const parent = namedMesh(root, 'Std_Skin_Body')?.parent;
  if (!parent) return;
  const material = clothMaterial(SHIRT, 0.84, map);
  const shirt = lathe(
    [
      { y: 133, rx: 19, rz: 14.4, z: -1 },
      { y: 126, rx: 18.2, rz: 16.4, z: -0.6 },
      { y: 118, rx: 16.2, rz: 15.2, z: -0.6 },
      { y: 110, rx: 14.8, rz: 13.6, z: -0.6 },
      { y: 102, rx: 15.6, rz: 13.8, z: -0.8 },
      { y: 97, rx: 16.4, rz: 14.2, z: -1 },
    ],
    'fitted-shirt',
  );
  shirt.material = material;
  parent.add(shirt);
  for (const sign of [1, -1]) {
    const arm = sleeve(sign);
    arm.material = material;
    parent.add(arm);
  }
}

function buildSkirt(): Mesh {
  return lathe(
    [
      { y: 116, rx: 15.2, rz: 12.6, z: 0 },
      { y: 88, rx: 18.5, rz: 15.5, z: 0 },
      { y: 68, rx: 22, rz: 18, z: 0 },
      { y: 46, rx: 26, rz: 21, z: 0 },
    ],
    'fitted-skirt',
  );
}

function headBox(root: Object3D): Box3 {
  const head = namedMesh(root, 'Std_Skin_Head');
  const box = new Box3();
  if (!head) return box.setFromObject(root);
  head.updateWorldMatrix(true, true);
  const position = head.geometry.getAttribute('position');
  const point = new Vector3();
  for (let index = 0; index < position.count; index += 1) {
    point.fromBufferAttribute(position, index).applyMatrix4(head.matrixWorld);
    box.expandByPoint(point);
  }
  return box;
}

function settleHair(hair: Object3D): void {
  hair.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    for (const material of materialsOf(mesh)) {
      if (!(material instanceof MeshStandardMaterial)) continue;
      material.transparent = false;
      material.depthWrite = true;
      material.alphaTest = 0.04;
      material.side = DoubleSide;
      material.needsUpdate = true;
    }
  });
}

async function attachHair(root: Object3D, scene: Object3D): Promise<Object3D> {
  const gltf = await new GLTFLoader().loadAsync(hairUrl);
  const hair = gltf.scene;
  hair.name = 'long-black-hair';
  hair.scale.setScalar(0.01);
  settleHair(hair);
  scene.add(hair);
  root.updateWorldMatrix(true, true);
  hair.updateWorldMatrix(true, true);
  const head = headBox(root);
  const box = new Box3().setFromObject(hair);
  const dx = (head.min.x + head.max.x) / 2 - (box.min.x + box.max.x) / 2;
  const dy = head.max.y + 0.025 - box.max.y;
  const dz = head.max.z - 0.04 - box.max.z - 0.03;
  hair.position.set(dx, dy, dz);
  return hair;
}

/** Replaces the file's hair and underwear with the long black hair, a shirt, and a skirt. */
export async function presentBaseMesh(root: Object3D, scene: Object3D): Promise<void> {
  hideOriginalPieces(root);
  const map = fabric();
  addShirt(root, map);
  const skirt = buildSkirt();
  skirt.material = clothMaterial(SKIRT, 0.72, map);
  namedMesh(root, 'Std_Skin_Body')?.parent?.add(skirt);
  const hair = await attachHair(root, scene);
  dressed.set(root, { hair });
}

export function disposeBaseMeshLook(root: Object3D): void {
  const look = dressed.get(root);
  if (!look) return;
  look.hair?.removeFromParent();
  look.hair?.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    for (const material of materialsOf(mesh)) {
      if (material instanceof MeshStandardMaterial) material.map?.dispose();
      material.dispose();
    }
  });
  dressed.delete(root);
}
