import type { SkinnedMesh } from 'three';

/** A rough silhouette slice: how wide and how deep the body is at one height. */
export type ProfileSample = { y: number; radiusX: number; centerZ: number; halfDepth: number };

type ReadableAttribute = {
  getX(index: number): number;
  getY(index: number): number;
  getZ(index: number): number;
  getComponent(index: number, component: number): number;
};

/**
 * Scans the body mesh once to measure its silhouette at the given heights, for building
 * procedural garments (a skirt tube, a side lace strip) that are not cut from the body's
 * own triangles. `radiusX` is the half-width at that height; `centerZ`/`halfDepth`
 * describe the front-to-back depth near the centreline.
 */
export function sampleBodyProfile(body: SkinnedMesh, levels: number[], tolerance = 0.02, maxConsideredX = 0.26): ProfileSample[] {
  const position = body.geometry.getAttribute('position');
  const rows = levels.map((y) => ({ y, maxAbsX: 0.04, zFront: 0.04, zBack: -0.04 }));
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    // The arms rest close to the torso in Y across this profile's whole height range
    // (a relaxed, slightly bent pose), so without this cap a hand or forearm vertex
    // can masquerade as the hip or thigh and make the torso/skirt profile flare outward.
    if (Math.abs(x) > maxConsideredX) continue;
    const y = position.getY(i);
    const z = position.getZ(i);
    for (const row of rows) {
      if (Math.abs(y - row.y) > tolerance) continue;
      row.maxAbsX = Math.max(row.maxAbsX, Math.abs(x));
      // Widened from a narrow centreline band: each buttock's deepest backward point
      // sits off-centre (the crack between them recedes forward, not back), so a
      // centreline-only window underestimated how far back the garment needs to reach
      // and let the buttocks poke through a too-shallow skirt. Still short of
      // `maxConsideredX` so a drooping hand this low in the pose can't contaminate it.
      if (Math.abs(x) < 0.16) {
        row.zFront = Math.max(row.zFront, z);
        row.zBack = Math.min(row.zBack, z);
      }
    }
  }
  return rows.map((row) => ({
    y: row.y,
    radiusX: row.maxAbsX,
    centerZ: (row.zFront + row.zBack) / 2,
    halfDepth: (row.zFront - row.zBack) / 2,
  }));
}

export function interpolateProfile(samples: ProfileSample[], y: number): ProfileSample {
  if (y <= samples[0].y) return samples[0];
  const last = samples[samples.length - 1];
  if (y >= last.y) return last;
  for (let i = 0; i < samples.length - 1; i += 1) {
    const a = samples[i];
    const b = samples[i + 1];
    if (y >= a.y && y <= b.y) {
      const t = (y - a.y) / (b.y - a.y);
      return {
        y,
        radiusX: a.radiusX + (b.radiusX - a.radiusX) * t,
        centerZ: a.centerZ + (b.centerZ - a.centerZ) * t,
        halfDepth: a.halfDepth + (b.halfDepth - a.halfDepth) * t,
      };
    }
  }
  return last;
}

export type BodyAttributes = {
  skinIndex: [number, number, number, number];
  skinWeight: [number, number, number, number];
  morphs: Float32Array;
};

/**
 * Finds the nearest body vertex (within a height window, for speed) and copies its skin
 * weights and morph deltas, so a procedurally generated vertex tracks body morphs and
 * bones approximately, without being cut from the body's own triangles.
 */
export function nearestBodyAttributes(body: SkinnedMesh, x: number, y: number, z: number, yWindow = 0.05): BodyAttributes {
  const geometry = body.geometry;
  const position = geometry.getAttribute('position');
  const skinIndex = geometry.getAttribute('skinIndex');
  const skinWeight = geometry.getAttribute('skinWeight');
  const morphAttrs = (geometry.morphAttributes.position ?? []) as ReadableAttribute[];

  let best = -1;
  let bestDist = Infinity;
  let window = yWindow;
  while (best === -1 && window < 2) {
    for (let i = 0; i < position.count; i += 1) {
      const py = position.getY(i);
      if (Math.abs(py - y) > window) continue;
      const dx = position.getX(i) - x;
      const dz = position.getZ(i) - z;
      const dy = py - y;
      const dist = dx * dx + dy * dy + dz * dz;
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    window *= 4;
  }

  const morphs = new Float32Array(morphAttrs.length * 3);
  for (let m = 0; m < morphAttrs.length; m += 1) {
    morphs[m * 3] = morphAttrs[m].getX(best);
    morphs[m * 3 + 1] = morphAttrs[m].getY(best);
    morphs[m * 3 + 2] = morphAttrs[m].getZ(best);
  }
  return {
    skinIndex: [skinIndex.getComponent(best, 0), skinIndex.getComponent(best, 1), skinIndex.getComponent(best, 2), skinIndex.getComponent(best, 3)],
    skinWeight: [skinWeight.getComponent(best, 0), skinWeight.getComponent(best, 1), skinWeight.getComponent(best, 2), skinWeight.getComponent(best, 3)],
    morphs,
  };
}
