import {
  BufferAttribute,
  BufferGeometry,
  SkinnedMesh,
  Uint16BufferAttribute,
  Vector3,
} from 'three';

export type ShellAccept = (x: number, y: number, z: number) => boolean;

/**
 * A new skinned mesh that copies a region of the body, pushed out along the outward normal,
 * and carries the same morph deltas so sculpt controls move the shell with the skin.
 */
export function buildFittedShell(
  source: SkinnedMesh,
  accept: ShellAccept,
  offset: number,
  centerY: number,
  requireAllVertices = false,
): SkinnedMesh | null {
  const geometry = source.geometry;
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const skinIndex = geometry.getAttribute('skinIndex');
  const skinWeight = geometry.getAttribute('skinWeight');
  const index = geometry.getIndex();
  if (!position || !normal || !skinIndex || !skinWeight || !index) return null;

  const usedTriangles: number[] = [];
  const remap = new Map<number, number>();
  const order: number[] = [];

  const remember = (vertex: number) => {
    const existing = remap.get(vertex);
    if (existing !== undefined) return existing;
    const next = order.length;
    remap.set(vertex, next);
    order.push(vertex);
    return next;
  };

  for (let triangle = 0; triangle < index.count; triangle += 3) {
    const a = index.getX(triangle);
    const b = index.getX(triangle + 1);
    const c = index.getX(triangle + 2);
    const ax = position.getX(a);
    const ay = position.getY(a);
    const az = position.getZ(a);
    const bx = position.getX(b);
    const by = position.getY(b);
    const bz = position.getZ(b);
    const cx = position.getX(c);
    const cy = position.getY(c);
    const cz = position.getZ(c);
    const inside = requireAllVertices
      ? accept(ax, ay, az) && accept(bx, by, bz) && accept(cx, cy, cz)
      : accept((ax + bx + cx) / 3, (ay + by + cy) / 3, (az + bz + cz) / 3);
    if (!inside) continue;
    usedTriangles.push(remember(a), remember(b), remember(c));
  }
  if (usedTriangles.length === 0) return null;

  const shell = new BufferGeometry();
  const positions = new Float32Array(order.length * 3);
  const normals = new Float32Array(order.length * 3);
  const uvs = new Float32Array(order.length * 2);
  const outward = new Vector3();
  const point = new Vector3();
  for (let i = 0; i < order.length; i += 1) {
    point.fromBufferAttribute(position, order[i]);
    outward.fromBufferAttribute(normal, order[i]);
    const center = new Vector3(0, centerY, 0.02);
    const away = point.clone().sub(center);
    if (away.lengthSq() < 1e-8) away.copy(outward);
    away.normalize();
    if (outward.dot(away) < 0) outward.negate();
    point.addScaledVector(away, offset);
    positions[i * 3] = point.x;
    positions[i * 3 + 1] = point.y;
    positions[i * 3 + 2] = point.z;
    normals[i * 3] = outward.x;
    normals[i * 3 + 1] = outward.y;
    normals[i * 3 + 2] = outward.z;
    uvs[i * 2] = point.x * 6;
    uvs[i * 2 + 1] = point.y * 6;
  }
  shell.setAttribute('position', new BufferAttribute(positions, 3));
  shell.setAttribute('normal', new BufferAttribute(normals, 3));
  shell.setAttribute('uv', new BufferAttribute(uvs, 2));
  shell.setIndex(new Uint16BufferAttribute(usedTriangles, 1));
  shell.morphTargetsRelative = geometry.morphTargetsRelative;
  copySkin(shell, skinIndex, skinWeight, order);
  copyMorphs(shell, geometry.morphAttributes.position as ReadableAttribute[] | undefined, order);

  const mesh = new SkinnedMesh(shell);
  mesh.bind(source.skeleton, source.bindMatrix);
  if (source.morphTargetDictionary && source.morphTargetInfluences) {
    mesh.morphTargetDictionary = { ...source.morphTargetDictionary };
    mesh.morphTargetInfluences = source.morphTargetInfluences.slice();
  }
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

type ReadableAttribute = {
  getX(index: number): number;
  getY(index: number): number;
  getZ(index: number): number;
  getComponent(index: number, component: number): number;
};

function copySkin(shell: BufferGeometry, skinIndex: ReadableAttribute, skinWeight: ReadableAttribute, order: number[]): void {
  const indexOut = new Uint16Array(order.length * 4);
  const weightOut = new Float32Array(order.length * 4);
  for (let i = 0; i < order.length; i += 1) {
    for (let channel = 0; channel < 4; channel += 1) {
      indexOut[i * 4 + channel] = skinIndex.getComponent(order[i], channel);
      weightOut[i * 4 + channel] = skinWeight.getComponent(order[i], channel);
    }
  }
  shell.setAttribute('skinIndex', new Uint16BufferAttribute(indexOut, 4));
  shell.setAttribute('skinWeight', new BufferAttribute(weightOut, 4));
}

function copyMorphs(shell: BufferGeometry, morphs: ReadableAttribute[] | undefined, order: number[]): void {
  if (!morphs || morphs.length === 0) return;
  shell.morphAttributes.position = morphs.map((attribute) => {
    const array = new Float32Array(order.length * 3);
    for (let i = 0; i < order.length; i += 1) {
      array[i * 3] = attribute.getX(order[i]);
      array[i * 3 + 1] = attribute.getY(order[i]);
      array[i * 3 + 2] = attribute.getZ(order[i]);
    }
    return new BufferAttribute(array, 3);
  });
}
