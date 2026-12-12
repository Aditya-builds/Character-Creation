import { BufferAttribute, Float32BufferAttribute, SkinnedMesh, Vector3, type Object3D } from 'three';
import { pairWeights } from '../character/model-adapters/pairs';
import { heightCentimetres } from '../character/specification/height';
import type { SculptParameterId } from '../character/specification/parameters';
import { setMorphInfluence } from './model-loader';

export const HERO_BUST = 'hero-bust';
export const HERO_GLUTE = 'hero-glute';
export const HERO_THIGH = 'hero-thigh';
export const HERO_WAIST = 'hero-waist';

const HERO_NAMES = [HERO_BUST, HERO_GLUTE, HERO_THIGH, HERO_WAIST] as const;

/**
 * Extra shape deltas on top of the MakeHuman keys.
 * The exported bust and thigh keys only move the surface by about a centimetre,
 * which cannot reach the reference silhouette. These stay smooth and local.
 */
export function installBodyShapes(mesh: SkinnedMesh): void {
  const position = mesh.geometry.getAttribute('position');
  const count = position.count;
  const bust = new Float32Array(count * 3);
  const glute = new Float32Array(count * 3);
  const thigh = new Float32Array(count * 3);
  const waist = new Float32Array(count * 3);

  let leftZ = -Infinity;
  let rightZ = -Infinity;
  let left = new Vector3();
  let right = new Vector3();
  for (let i = 0; i < count; i += 1) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    if (y < 1.08 || y > 1.32 || z < 0.06 || Math.abs(x) < 0.035 || Math.abs(x) > 0.15) continue;
    if (x < 0 && z > leftZ) {
      leftZ = z;
      left = new Vector3(x, y, z);
    }
    if (x > 0 && z > rightZ) {
      rightZ = z;
      right = new Vector3(x, y, z);
    }
  }
  const breasts = [leftZ > -Infinity ? left : null, rightZ > -Infinity ? right : null].filter((center): center is Vector3 => center !== null);

  for (let i = 0; i < count; i += 1) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const ax = Math.abs(x);

    let bustWeight = 0;
    for (const center of breasts) {
      const distance = Math.hypot(x - center.x, y - center.y, z - center.z);
      const radius = 0.095;
      if (distance >= radius) continue;
      const t = 1 - distance / radius;
      bustWeight = Math.max(bustWeight, t * t * (3 - 2 * t));
    }
    if (bustWeight > 0) {
      const outward = x < 0 ? -1 : 1;
      bust[i * 3] = outward * 0.014 * bustWeight;
      bust[i * 3 + 1] = -0.006 * bustWeight;
      bust[i * 3 + 2] = 0.042 * bustWeight;
    }

    const gluteBand = smoothBand(y, 0.84, 0.92, 1.04, 1.1);
    const gluteDepth = z < 0.03 ? 1 - Math.min(1, Math.max(0, (z + 0.01) / 0.05)) : 0;
    if (gluteBand > 0 && gluteDepth > 0 && ax < 0.16 && ax > 0.03) {
      const side = smoothBand(ax, 0.03, 0.055, 0.13, 0.16);
      const weight = gluteBand * side * gluteDepth;
      glute[i * 3] = Math.sign(x) * 0.014 * weight;
      glute[i * 3 + 2] = -0.055 * weight;
    }

    const thighBand = smoothBand(y, 0.5, 0.62, 0.9, 1.0);
    if (thighBand > 0 && ax > 0.045 && ax < 0.2) {
      const axisX = Math.sign(x) * 0.095;
      const axisZ = 0.02;
      const dx = x - axisX;
      const dz = z - axisZ;
      const reach = Math.hypot(dx, dz) || 1;
      const weight = thighBand * (1 - smoothBand(ax, 0.15, 0.17, 0.2, 0.22));
      thigh[i * 3] = (dx / reach) * 0.04 * weight;
      thigh[i * 3 + 2] = (dz / reach) * 0.03 * weight;
    }

    const waistBand = smoothBand(y, 0.98, 1.04, 1.14, 1.2);
    if (waistBand > 0 && ax < 0.18) {
      waist[i * 3] = -x * 0.22 * waistBand;
      waist[i * 3 + 2] = -(z - 0.03) * 0.16 * waistBand;
    }
  }

  addMorph(mesh, HERO_BUST, bust);
  addMorph(mesh, HERO_GLUTE, glute);
  addMorph(mesh, HERO_THIGH, thigh);
  addMorph(mesh, HERO_WAIST, waist);
}

export function applyBodyShape(root: Object3D, sculpt: Record<SculptParameterId, number>): void {
  const bust = Math.max(pairWeights(sculpt.bust).increase, pairWeights(sculpt.bustProjection).increase);
  setMorphInfluence(root, HERO_BUST, bust);
  setMorphInfluence(root, HERO_GLUTE, pairWeights(sculpt.hipWidth).increase);
  setMorphInfluence(root, HERO_THIGH, pairWeights(sculpt.thighThickness).increase);
  setMorphInfluence(root, HERO_WAIST, pairWeights(sculpt.waistWidth).decrease);
}

/** Scale the figure to the slider height and plant the feet on the ground. */
export function applyBodyHeight(root: Object3D, mesh: SkinnedMesh, slider: number): void {
  root.scale.set(1, 1, 1);
  root.position.y = 0;
  root.updateMatrixWorld(true);
  const span = morphedSpan(mesh);
  const metres = heightCentimetres(slider) / 100;
  const factor = span.height > 0.2 ? metres / span.height : 1;
  root.scale.setScalar(factor);
  root.position.y = -span.minY * factor;
  root.updateMatrixWorld(true);
}

function morphedSpan(mesh: SkinnedMesh): { minY: number; height: number } {
  const position = mesh.geometry.getAttribute('position');
  const morphs = mesh.geometry.morphAttributes.position as BufferAttribute[] | undefined;
  const influences = mesh.morphTargetInfluences;
  const matrix = mesh.matrixWorld;
  const point = new Vector3();
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < position.count; i += 1) {
    let x = position.getX(i);
    let y = position.getY(i);
    let z = position.getZ(i);
    if (morphs && influences) {
      for (let m = 0; m < morphs.length; m += 1) {
        const weight = influences[m] ?? 0;
        if (weight === 0) continue;
        const delta = morphs[m];
        x += weight * delta.getX(i);
        y += weight * delta.getY(i);
        z += weight * delta.getZ(i);
      }
    }
    point.set(x, y, z).applyMatrix4(matrix);
    if (point.y < minY) minY = point.y;
    if (point.y > maxY) maxY = point.y;
  }
  return { minY, height: maxY - minY };
}

function addMorph(mesh: SkinnedMesh, name: string, array: Float32Array): void {
  const geometry = mesh.geometry;
  const count = array.length / 3;
  const list = geometry.morphAttributes.position as BufferAttribute[] | undefined;
  const morphs = list ? [...list] : [];
  morphs.push(new Float32BufferAttribute(array, 3));
  geometry.morphAttributes.position = morphs;
  // The exporter also stores a normal morph for every position morph.
  // A position-only target makes the shadow pass read past the normal list.
  const normalMorphs = geometry.morphAttributes.normal;
  if (normalMorphs && normalMorphs.length > 0) {
    const itemSize = normalMorphs[0].itemSize;
    const blank = new Float32BufferAttribute(new Float32Array(count * itemSize), itemSize);
    geometry.morphAttributes.normal = [...normalMorphs, blank];
  }
  geometry.morphTargetsRelative = true;
  const influences = mesh.morphTargetInfluences ? Array.from(mesh.morphTargetInfluences) : [];
  influences.push(0);
  mesh.morphTargetInfluences = influences;
  mesh.morphTargetDictionary = { ...(mesh.morphTargetDictionary ?? {}), [name]: morphs.length - 1 };
}

function smoothBand(value: number, edge0: number, edge1: number, edge2: number, edge3: number): number {
  return smoothstep(edge0, edge1, value) * (1 - smoothstep(edge2, edge3, value));
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const span = edge1 - edge0;
  const t = span === 0 ? 0 : Math.min(1, Math.max(0, (value - edge0) / span));
  return t * t * (3 - 2 * t);
}

export function heroMorphNames(): readonly string[] {
  return HERO_NAMES;
}
