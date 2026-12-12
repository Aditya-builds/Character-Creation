import { BufferAttribute, BufferGeometry, SkinnedMesh, Uint16BufferAttribute, Vector3 } from 'three';

/**
 * A half-space: keep the side where `dot(point, normal) + constant <= 0`.
 * Several planes ANDed together describe one convex region; several convex
 * regions describe a union (e.g. a bra's band, cups, and straps).
 */
export type RegionPlane = { normal: [number, number, number]; constant: number };
export type ConvexRegion = RegionPlane[];

/** Keep points where `coordinate >= value` (keepAbove) or `<= value` (!keepAbove), for one axis. */
export function axisPlane(axis: 0 | 1 | 2, value: number, keepAbove: boolean): RegionPlane {
  const normal: [number, number, number] = [0, 0, 0];
  normal[axis] = keepAbove ? -1 : 1;
  return { normal, constant: keepAbove ? value : -value };
}

/** An arbitrary linear cut, e.g. a side seam that tapers as height changes. */
export function slantPlane(normal: [number, number, number], constant: number): RegionPlane {
  return { normal, constant };
}

type ReadableAttribute = {
  getX(index: number): number;
  getY(index: number): number;
  getZ(index: number): number;
  getComponent(index: number, component: number): number;
};

type Vtx = {
  p: [number, number, number];
  n: [number, number, number];
  skinIndex: [number, number, number, number];
  skinWeight: [number, number, number, number];
  morphs: Float32Array;
};

function distanceToPlane(point: readonly [number, number, number], plane: RegionPlane): number {
  return point[0] * plane.normal[0] + point[1] * plane.normal[1] + point[2] * plane.normal[2] + plane.constant;
}

function lerpVtx(a: Vtx, b: Vtx, t: number): Vtx {
  const lerp3 = (pa: readonly [number, number, number], pb: readonly [number, number, number]): [number, number, number] => [
    pa[0] + (pb[0] - pa[0]) * t,
    pa[1] + (pb[1] - pa[1]) * t,
    pa[2] + (pb[2] - pa[2]) * t,
  ];
  const morphs = new Float32Array(a.morphs.length);
  for (let i = 0; i < morphs.length; i += 1) morphs[i] = a.morphs[i] + (b.morphs[i] - a.morphs[i]) * t;
  const picked = t < 0.5 ? a : b;
  return { p: lerp3(a.p, b.p), n: lerp3(a.n, b.n), skinIndex: picked.skinIndex, skinWeight: picked.skinWeight, morphs };
}

/** Sutherland-Hodgman clip of a convex polygon against one half-space. */
function clipPolygon(poly: Vtx[], plane: RegionPlane): Vtx[] {
  if (poly.length === 0) return poly;
  const out: Vtx[] = [];
  for (let i = 0; i < poly.length; i += 1) {
    const curr = poly[i];
    const next = poly[(i + 1) % poly.length];
    const dCurr = distanceToPlane(curr.p, plane);
    const dNext = distanceToPlane(next.p, plane);
    const currIn = dCurr <= 0;
    if (currIn) out.push(curr);
    if (currIn !== dNext <= 0) out.push(lerpVtx(curr, next, dCurr / (dCurr - dNext)));
  }
  return out;
}

function clipTriangle(tri: readonly [Vtx, Vtx, Vtx], region: ConvexRegion): Vtx[][] {
  let poly: Vtx[] = [tri[0], tri[1], tri[2]];
  for (const plane of region) {
    poly = clipPolygon(poly, plane);
    if (poly.length < 3) return [];
  }
  const triangles: Vtx[][] = [];
  for (let i = 1; i < poly.length - 1; i += 1) triangles.push([poly[0], poly[i], poly[i + 1]]);
  return triangles;
}

export type ClipBounds = { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number };

/**
 * A shell built by clipping the body's own triangles against exact planes, instead of
 * keeping or dropping whole triangles. Hems, armholes, and seams land on a mathematically
 * straight cut line rather than the mesh's own triangle boundaries, so they read as clean
 * edges instead of a jagged, stair-stepped one. `regions` is a union of convex pieces (a
 * garment with a band, cups, and straps needs more than one convex piece).
 */
export function buildClippedShell(
  source: SkinnedMesh,
  regions: ConvexRegion[],
  offset: number,
  centerY: number,
  candidateBounds: ClipBounds,
  uvBounds?: { minX: number; maxX: number; minY: number; maxY: number },
): SkinnedMesh | null {
  const geometry = source.geometry;
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const skinIndex = geometry.getAttribute('skinIndex');
  const skinWeight = geometry.getAttribute('skinWeight');
  const index = geometry.getIndex();
  const morphAttrs = (geometry.morphAttributes.position ?? []) as ReadableAttribute[];
  if (!position || !normal || !skinIndex || !skinWeight || !index) return null;

  const readVtx = (i: number): Vtx => {
    const morphs = new Float32Array(morphAttrs.length * 3);
    for (let m = 0; m < morphAttrs.length; m += 1) {
      morphs[m * 3] = morphAttrs[m].getX(i);
      morphs[m * 3 + 1] = morphAttrs[m].getY(i);
      morphs[m * 3 + 2] = morphAttrs[m].getZ(i);
    }
    return {
      p: [position.getX(i), position.getY(i), position.getZ(i)],
      n: [normal.getX(i), normal.getY(i), normal.getZ(i)],
      skinIndex: [skinIndex.getComponent(i, 0), skinIndex.getComponent(i, 1), skinIndex.getComponent(i, 2), skinIndex.getComponent(i, 3)],
      skinWeight: [skinWeight.getComponent(i, 0), skinWeight.getComponent(i, 1), skinWeight.getComponent(i, 2), skinWeight.getComponent(i, 3)],
      morphs,
    };
  };

  const outTriangles: Vtx[][] = [];
  for (let t = 0; t < index.count; t += 3) {
    const ia = index.getX(t);
    const ib = index.getX(t + 1);
    const ic = index.getX(t + 2);
    const ax = position.getX(ia);
    const ay = position.getY(ia);
    const az = position.getZ(ia);
    const bx = position.getX(ib);
    const by = position.getY(ib);
    const bz = position.getZ(ib);
    const cx = position.getX(ic);
    const cy = position.getY(ic);
    const cz = position.getZ(ic);
    const minX = Math.min(ax, bx, cx);
    const maxX = Math.max(ax, bx, cx);
    if (maxX < candidateBounds.minX || minX > candidateBounds.maxX) continue;
    const minY = Math.min(ay, by, cy);
    const maxY = Math.max(ay, by, cy);
    if (maxY < candidateBounds.minY || minY > candidateBounds.maxY) continue;
    const minZ = Math.min(az, bz, cz);
    const maxZ = Math.max(az, bz, cz);
    if (maxZ < candidateBounds.minZ || minZ > candidateBounds.maxZ) continue;
    const tri: [Vtx, Vtx, Vtx] = [readVtx(ia), readVtx(ib), readVtx(ic)];
    for (const region of regions) {
      for (const clipped of clipTriangle(tri, region)) outTriangles.push(clipped);
    }
  }
  if (outTriangles.length === 0) return null;

  const vertCount = outTriangles.length * 3;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const skinIndexOut = new Uint16Array(vertCount * 4);
  const skinWeightOut = new Float32Array(vertCount * 4);
  const morphCount = morphAttrs.length;
  const morphsOut: Float32Array[] = Array.from({ length: morphCount }, () => new Float32Array(vertCount * 3));
  const indices: number[] = [];
  const center = new Vector3(0, centerY, 0.02);
  let vi = 0;
  for (const tri of outTriangles) {
    for (const v of tri) {
      const point = new Vector3(v.p[0], v.p[1], v.p[2]);
      const outward = new Vector3(v.n[0], v.n[1], v.n[2]);
      const away = point.clone().sub(center);
      if (away.lengthSq() < 1e-8) away.copy(outward.lengthSq() > 1e-8 ? outward : new Vector3(0, 0, 1));
      away.normalize();
      if (outward.lengthSq() < 1e-8) {
        outward.copy(away);
      } else {
        outward.normalize();
        if (outward.dot(away) < 0) outward.negate();
        // A sharp convex bump (e.g. a breast's natural curvature) has a vertex
        // normal that diverges quickly from its neighbours; pushing purely along
        // that normal can fold the offset shell back onto itself at a tight bump
        // and open a gap. Blending in the smoother "away from one reference point"
        // direction damps that without losing the local shaping everywhere else.
        outward.lerp(away, 0.45).normalize();
      }
      point.addScaledVector(outward, offset);
      positions[vi * 3] = point.x;
      positions[vi * 3 + 1] = point.y;
      positions[vi * 3 + 2] = point.z;
      normals[vi * 3] = outward.x;
      normals[vi * 3 + 1] = outward.y;
      normals[vi * 3 + 2] = outward.z;
      if (uvBounds) {
        uvs[vi * 2] = (point.x - uvBounds.minX) / (uvBounds.maxX - uvBounds.minX);
        uvs[vi * 2 + 1] = (point.y - uvBounds.minY) / (uvBounds.maxY - uvBounds.minY);
      } else {
        uvs[vi * 2] = point.x * 6;
        uvs[vi * 2 + 1] = point.y * 6;
      }
      for (let c = 0; c < 4; c += 1) {
        skinIndexOut[vi * 4 + c] = v.skinIndex[c];
        skinWeightOut[vi * 4 + c] = v.skinWeight[c];
      }
      for (let m = 0; m < morphCount; m += 1) {
        morphsOut[m][vi * 3] = v.morphs[m * 3];
        morphsOut[m][vi * 3 + 1] = v.morphs[m * 3 + 1];
        morphsOut[m][vi * 3 + 2] = v.morphs[m * 3 + 2];
      }
      indices.push(vi);
      vi += 1;
    }
  }

  const shell = new BufferGeometry();
  shell.setAttribute('position', new BufferAttribute(positions, 3));
  shell.setAttribute('normal', new BufferAttribute(normals, 3));
  shell.setAttribute('uv', new BufferAttribute(uvs, 2));
  shell.setIndex(indices);
  shell.setAttribute('skinIndex', new Uint16BufferAttribute(skinIndexOut, 4));
  shell.setAttribute('skinWeight', new BufferAttribute(skinWeightOut, 4));
  shell.morphTargetsRelative = geometry.morphTargetsRelative;
  if (morphCount > 0) shell.morphAttributes.position = morphsOut.map((array) => new BufferAttribute(array, 3));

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
