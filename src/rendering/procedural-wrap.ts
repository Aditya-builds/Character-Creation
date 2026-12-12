import { BufferAttribute, BufferGeometry, SkinnedMesh, Uint16BufferAttribute, Uint32BufferAttribute } from 'three';
import { interpolateProfile, nearestBodyAttributes, sampleBodyProfile, type BodyAttributes } from './body-profile';

type Builder = {
  positions: number[];
  normals: number[];
  uvs: number[];
  skinIndex: number[];
  skinWeight: number[];
  morphs: number[][];
  morphCount: number;
};

function createBuilder(): Builder {
  return { positions: [], normals: [], uvs: [], skinIndex: [], skinWeight: [], morphs: [], morphCount: -1 };
}

function pushVertex(
  builder: Builder,
  body: SkinnedMesh,
  x: number,
  y: number,
  z: number,
  nx: number,
  ny: number,
  nz: number,
  u: number,
  v: number,
  fixedAttrs?: BodyAttributes,
): number {
  const attrs = fixedAttrs ?? nearestBodyAttributes(body, x, y, z);
  if (builder.morphCount === -1) builder.morphCount = attrs.morphs.length / 3;
  const vi = builder.positions.length / 3;
  builder.positions.push(x, y, z);
  builder.normals.push(nx, ny, nz);
  builder.uvs.push(u, v);
  for (let c = 0; c < 4; c += 1) {
    builder.skinIndex.push(attrs.skinIndex[c]);
    builder.skinWeight.push(attrs.skinWeight[c]);
  }
  for (let m = 0; m < builder.morphCount; m += 1) {
    if (!builder.morphs[m]) builder.morphs[m] = [];
    builder.morphs[m].push(attrs.morphs[m * 3], attrs.morphs[m * 3 + 1], attrs.morphs[m * 3 + 2]);
  }
  return vi;
}

function assemble(builder: Builder, body: SkinnedMesh, indices: number[]): SkinnedMesh | null {
  if (indices.length === 0) return null;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(builder.positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(builder.normals), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(builder.uvs), 2));
  const vertexCount = builder.positions.length / 3;
  geometry.setIndex(vertexCount > 65535 ? new Uint32BufferAttribute(indices, 1) : new Uint16BufferAttribute(indices, 1));
  geometry.setAttribute('skinIndex', new Uint16BufferAttribute(builder.skinIndex, 4));
  geometry.setAttribute('skinWeight', new BufferAttribute(new Float32Array(builder.skinWeight), 4));
  geometry.morphTargetsRelative = body.geometry.morphTargetsRelative;
  if (builder.morphCount > 0) {
    geometry.morphAttributes.position = builder.morphs.map((array) => new BufferAttribute(new Float32Array(array), 3));
  }
  const mesh = new SkinnedMesh(geometry);
  mesh.bind(body.skeleton, body.bindMatrix);
  if (body.morphTargetDictionary && body.morphTargetInfluences) {
    mesh.morphTargetDictionary = { ...body.morphTargetDictionary };
    mesh.morphTargetInfluences = body.morphTargetInfluences.slice();
  }
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export type SkirtTubeOptions = {
  yTop: number;
  yHem: number;
  levels: number;
  segments: number;
  radialOffset: number;
  slitStartY: number;
  slitHalfWidthDeg: number;
};

/**
 * A skirt built as a tube that wraps continuously around both legs, instead of a shell
 * cut from the body's own (separate, leg-shaped) triangles. That cut always reads as a
 * pair of fitted shorts because there is no body surface directly between the thighs; a
 * tube bridges that gap the way cloth actually would. Two angular windows open into side
 * slits below `slitStartY`. Vertices bind to the nearest body vertex, so bust/waist/hip
 * sliders move the skirt approximately with the body.
 */
export function buildSkirtTube(body: SkinnedMesh, options: SkirtTubeOptions): SkinnedMesh | null {
  const { yTop, yHem, levels, segments, radialOffset, slitStartY, slitHalfWidthDeg } = options;
  const sampleYs: number[] = [];
  for (let i = 0; i <= levels; i += 1) sampleYs.push(yTop - (i / levels) * (yTop - yHem));
  const profile = sampleBodyProfile(body, sampleYs);
  const slitHalfSteps = Math.max(1, Math.round((slitHalfWidthDeg / 360) * segments));
  const rightIndex = 0;
  const leftIndex = Math.round(segments / 2);

  const active = (y: number, thetaIdx: number): boolean => {
    if (y > slitStartY) return true;
    const distRight = Math.min(Math.abs(thetaIdx - rightIndex), segments - Math.abs(thetaIdx - rightIndex));
    const distLeft = Math.min(Math.abs(thetaIdx - leftIndex), segments - Math.abs(thetaIdx - leftIndex));
    return distRight > slitHalfSteps && distLeft > slitHalfSteps;
  };

  const builder = createBuilder();
  const grid: number[][] = [];
  for (let levelIdx = 0; levelIdx <= levels; levelIdx += 1) {
    const y = sampleYs[levelIdx];
    const sample = interpolateProfile(profile, y);
    const radiusX = sample.radiusX + radialOffset;
    const radiusZ = sample.halfDepth + radialOffset;
    const centerZ = sample.centerZ;
    const row: number[] = [];
    for (let thetaIdx = 0; thetaIdx <= segments; thetaIdx += 1) {
      const wrapped = thetaIdx % segments;
      if (!active(y, wrapped)) {
        row.push(-1);
        continue;
      }
      const theta = (wrapped / segments) * Math.PI * 2;
      const x = radiusX * Math.cos(theta);
      const z = centerZ + radiusZ * Math.sin(theta);
      const nx = Math.cos(theta) / Math.max(radiusX, 0.001);
      const nz = Math.sin(theta) / Math.max(radiusZ, 0.001);
      const len = Math.hypot(nx, nz) || 1;
      const vi = pushVertex(builder, body, x, y, z, nx / len, 0, nz / len, wrapped / segments, (yTop - y) / (yTop - yHem));
      row.push(vi);
    }
    grid.push(row);
  }

  const indices: number[] = [];
  for (let levelIdx = 0; levelIdx < levels; levelIdx += 1) {
    for (let thetaIdx = 0; thetaIdx < segments; thetaIdx += 1) {
      const a = grid[levelIdx][thetaIdx];
      const b = grid[levelIdx][thetaIdx + 1];
      const c = grid[levelIdx + 1][thetaIdx];
      const d = grid[levelIdx + 1][thetaIdx + 1];
      if (a < 0 || b < 0 || c < 0 || d < 0) continue;
      indices.push(a, b, c, b, d, c);
    }
  }
  return assemble(builder, body, indices);
}

export type DiscPatchOptions = {
  center: [number, number, number];
  normal: [number, number, number];
  radius: number;
  segments: number;
  pushOffset: number;
};

/**
 * A small flat fan of fresh triangles over one spot, instead of a clip of the body's own
 * triangles there. Some small, sharply-curved features (a breast's areola, where the
 * surface bends quickly from one curvature to another) sit on a UV seam whose two sides
 * carry slightly different vertex normals; pushing each side along its own normal pulls
 * them apart into a hairline gap that no single offset value closes. A disc of new
 * geometry, bound to the nearest body vertex the same way the skirt and lace are, covers
 * the spot outright without depending on the seam's normals at all.
 */
export function buildDiscPatch(body: SkinnedMesh, options: DiscPatchOptions): SkinnedMesh | null {
  const { center, normal, radius, segments, pushOffset } = options;
  const n = Math.hypot(normal[0], normal[1], normal[2]) || 1;
  const nx = normal[0] / n;
  const ny = normal[1] / n;
  const nz = normal[2] / n;
  const upHint = Math.abs(ny) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const tx = ny * upHint[2] - nz * upHint[1];
  const ty = nz * upHint[0] - nx * upHint[2];
  const tz = nx * upHint[1] - ny * upHint[0];
  const tLen = Math.hypot(tx, ty, tz) || 1;
  const t1 = [tx / tLen, ty / tLen, tz / tLen];
  const t2 = [ny * t1[2] - nz * t1[1], nz * t1[0] - nx * t1[2], nx * t1[1] - ny * t1[0]];

  // A flat disc pushed straight out along one uniform normal reads as a visible "coin":
  // its lighting is constant across the whole patch while the curved fabric around it
  // shades gradually, so the seam between them is obvious. Shaping the patch as a
  // shallow spherical cap instead (bulging most at the centre, tapering to zero at the
  // rim) gives it the same gradually-turning normal a real curved surface would have.
  const capRadius = (radius * radius + pushOffset * pushOffset) / (2 * pushOffset);
  const sphereCenterX = center[0] - nx * capRadius;
  const sphereCenterY = center[1] - ny * capRadius;
  const sphereCenterZ = center[2] - nz * capRadius;
  const capBase = capRadius - pushOffset;

  const capPoint = (ox: number, oy: number, d: number): { p: [number, number, number]; n: [number, number, number] } => {
    const height = Math.sqrt(Math.max(capRadius * capRadius - d * d, 0)) - capBase;
    const px = center[0] + t1[0] * ox + t2[0] * oy + nx * height;
    const py = center[1] + t1[1] * ox + t2[1] * oy + ny * height;
    const pz = center[2] + t1[2] * ox + t2[2] * oy + nz * height;
    const fromSphere: [number, number, number] = [px - sphereCenterX, py - sphereCenterY, pz - sphereCenterZ];
    const len = Math.hypot(fromSphere[0], fromSphere[1], fromSphere[2]) || 1;
    return { p: [px, py, pz], n: [fromSphere[0] / len, fromSphere[1] / len, fromSphere[2] / len] };
  };

  // Bind every vertex of this small patch to the same body vertex's skin weights and
  // morph deltas (looked up once, at the centre), instead of each vertex finding its
  // own nearest body vertex. A per-vertex search can let an edge vertex latch onto a
  // neighbouring body part (the arm, say) that is posed away from the bind pose, which
  // warps the patch; one shared binding keeps the whole disc rigid with the torso.
  const fixedAttrs = nearestBodyAttributes(body, center[0], center[1], center[2]);

  const builder = createBuilder();
  const centerPoint = capPoint(0, 0, 0);
  const centerIdx = pushVertex(builder, body, ...centerPoint.p, ...centerPoint.n, 0.5, 0.5, fixedAttrs);
  const ring: number[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const theta = (i / segments) * Math.PI * 2;
    const ox = Math.cos(theta) * radius;
    const oy = Math.sin(theta) * radius;
    const ringPoint = capPoint(ox, oy, radius);
    ring.push(
      pushVertex(
        builder,
        body,
        ...ringPoint.p,
        ...ringPoint.n,
        0.5 + Math.cos(theta) * 0.5,
        0.5 + Math.sin(theta) * 0.5,
        fixedAttrs,
      ),
    );
  }
  const indices: number[] = [];
  for (let i = 0; i < segments; i += 1) indices.push(centerIdx, ring[i], ring[i + 1]);
  return assemble(builder, body, indices);
}

export type SideRibbonOptions = {
  yTop: number;
  yBottom: number;
  levels: number;
  width: number;
  radialOffset: number;
  side: 1 | -1;
  uvRepeats: number;
};

/**
 * The side lace-up as a continuous ribbon strip following the body's own silhouette,
 * instead of salvaged triangles from a hard region test (which, on a curved, mid-density
 * mesh, produces a sparse scatter of disconnected triangles rather than a strip). The
 * criss-cross pattern itself lives entirely in the lace texture's alpha channel.
 */
export function buildSideRibbon(body: SkinnedMesh, options: SideRibbonOptions): SkinnedMesh | null {
  const { yTop, yBottom, levels, width, radialOffset, side, uvRepeats } = options;
  const sampleYs: number[] = [];
  for (let i = 0; i <= levels; i += 1) sampleYs.push(yTop - (i / levels) * (yTop - yBottom));
  const profile = sampleBodyProfile(body, sampleYs);

  const builder = createBuilder();
  const rows: [number, number][] = [];
  for (let levelIdx = 0; levelIdx <= levels; levelIdx += 1) {
    const y = sampleYs[levelIdx];
    const sample = interpolateProfile(profile, y);
    const baseX = side * (sample.radiusX + radialOffset);
    const centerZ = sample.centerZ;
    const v = ((yTop - y) / (yTop - yBottom)) * uvRepeats;
    const back = pushVertex(builder, body, baseX, y, centerZ - width / 2, side, 0, 0, 0, v);
    const front = pushVertex(builder, body, baseX, y, centerZ + width / 2, side, 0, 0, 1, v);
    rows.push([back, front]);
  }

  const indices: number[] = [];
  for (let levelIdx = 0; levelIdx < levels; levelIdx += 1) {
    const [a0, a1] = rows[levelIdx];
    const [b0, b1] = rows[levelIdx + 1];
    indices.push(a0, b0, a1, a1, b0, b1);
  }
  return assemble(builder, body, indices);
}
