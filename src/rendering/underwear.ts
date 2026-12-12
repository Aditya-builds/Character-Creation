import { DoubleSide, MeshStandardMaterial, type Object3D, type SkinnedMesh } from 'three';
import { buildFittedShell } from './fitted-shell';
import { inBra, inBriefs } from './garment-regions';

/** Plum from the reference sheet. One always-on layer, not a wardrobe of outfits. */
export const UNDERWEAR_COLOR = '#5c2e44';

/**
 * Bra and briefs cut from body triangles whose vertices all sit in the garment.
 * They carry the body's morph deltas, so bust, waist, and hip sliders move them.
 * Later outfits can be added as more shells beside these two.
 */
export function attachUnderwear(root: Object3D): void {
  const body = findBody(root);
  if (!body || root.getObjectByName('Underwear.bra')) return;
  const parent = body.parent ?? root;
  const material = () => {
    const cloth = new MeshStandardMaterial({
      color: UNDERWEAR_COLOR,
      roughness: 0.55,
      metalness: 0,
      envMapIntensity: 0.3,
      side: DoubleSide,
    });
    cloth.polygonOffset = true;
    cloth.polygonOffsetFactor = -2;
    cloth.polygonOffsetUnits = -2;
    return cloth;
  };
  const bra = buildFittedShell(body, (x, y, z) => inBra([x, y, z]), 0.006, 1.16, true);
  const briefs = buildFittedShell(body, (x, y, z) => inBriefs([x, y, z]), 0.006, 0.94, true);
  if (bra) {
    bra.name = 'Underwear.bra';
    bra.material = material();
    parent.add(bra);
  }
  if (briefs) {
    briefs.name = 'Underwear.briefs';
    briefs.material = material();
    parent.add(briefs);
  }
}

/** Hidden while a full outfit (e.g. the halter dress) is worn over it. */
export function setUnderwearVisible(root: Object3D, visible: boolean): void {
  const bra = root.getObjectByName('Underwear.bra');
  const briefs = root.getObjectByName('Underwear.briefs');
  if (bra) bra.visible = visible;
  if (briefs) briefs.visible = visible;
}

function findBody(root: Object3D): SkinnedMesh | null {
  let found: SkinnedMesh | null = null;
  let morphs = 0;
  root.traverse((object) => {
    const mesh = object as SkinnedMesh;
    if (!mesh.isSkinnedMesh) return;
    const count = mesh.morphTargetInfluences?.length ?? 0;
    if (count > morphs) {
      found = mesh;
      morphs = count;
    }
  });
  return found;
}
