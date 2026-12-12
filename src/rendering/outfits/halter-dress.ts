import {
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  RepeatWrapping,
  SkinnedMesh,
  SRGBColorSpace,
} from 'three';
import { buildFittedShell } from '../fitted-shell';
import { inHalterBodice, inHalterChoker, inHalterLaceStrip, inHalterSkirt } from '../garment-regions';
import { setUnderwearVisible } from '../underwear';
import { wornGarments, type ClothingSettings } from '../../character/specification/clothing';

export const HALTER_DRESS_COLOR = '#14120f';
const DRESS_GROUP_NAME = 'Outfit.halterDress';

let laceTexture: CanvasTexture | null = null;

/**
 * Black halter mini dress: a fitted bodice-and-skirt shell (open back, a small chest
 * keyhole, mid-thigh side slits), a choker collar, a side lace-up strip (alpha-mapped
 * texture, not modelled cords), and a few simple ribbon tie ends. Built once per
 * character, then shown or hidden by the outfit toggle in `ClothingSettings`.
 *
 * To add another outfit later: give it an id in clothing.ts's CLOTHING_OUTFITS, a region
 * predicate in garment-regions.ts, a builder module beside this one, and a case in
 * applyOutfit below.
 */
export function applyOutfit(root: Object3D, body: SkinnedMesh, clothing: ClothingSettings): void {
  const worn = new Set(wornGarments(clothing));
  const wearingDress = worn.has('halter-dress');
  let group: Object3D | null = root.getObjectByName(DRESS_GROUP_NAME) ?? null;
  if (!group && wearingDress) group = buildHalterDress(root, body);
  if (group) group.visible = wearingDress;
  setUnderwearVisible(root, !wearingDress);
}

function buildHalterDress(root: Object3D, body: SkinnedMesh): Object3D | null {
  const parent = body.parent ?? root;
  const group = new Object3D();
  group.name = DRESS_GROUP_NAME;

  const bodice = buildFittedShell(body, (x, y, z) => inHalterBodice([x, y, z]) || inHalterSkirt([x, y, z]), 0.012, 1.0, true);
  const choker = buildFittedShell(body, (x, y, z) => inHalterChoker([x, y, z]), 0.01, 1.45, true);
  const lace = buildFittedShell(body, (x, y, z) => inHalterLaceStrip([x, y, z]), 0.022, 1.03, true);

  if (bodice) {
    bodice.name = `${DRESS_GROUP_NAME}.body`;
    bodice.material = fabricMaterial();
    group.add(bodice);
  }
  if (choker) {
    choker.name = `${DRESS_GROUP_NAME}.choker`;
    choker.material = fabricMaterial();
    group.add(choker);
  }
  if (lace) {
    lace.name = `${DRESS_GROUP_NAME}.lace`;
    remapLaceUv(lace, 0.74, 1.32, 0.09, 0.19, 1);
    lace.material = laceMaterial();
    group.add(lace);
  }
  for (const ribbon of buildTieEnds()) group.add(ribbon);

  if (group.children.length === 0) return null;
  parent.add(group);
  return group;
}

/**
 * The shell's default UV (world position * 6) tiles the lace texture far too densely over
 * a strip this tall. Remap it so only a handful of criss-crosses run the strip's length.
 */
function remapLaceUv(mesh: SkinnedMesh, yMin: number, yMax: number, acrossMin: number, acrossMax: number, repeats: number): void {
  const position = mesh.geometry.getAttribute('position');
  const uv = mesh.geometry.getAttribute('uv');
  if (!uv) return;
  for (let i = 0; i < position.count; i += 1) {
    const across = Math.abs(position.getX(i));
    const y = position.getY(i);
    const u = (across - acrossMin) / (acrossMax - acrossMin);
    const v = ((y - yMin) / (yMax - yMin)) * repeats;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}

function fabricMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color: new Color(HALTER_DRESS_COLOR),
    roughness: 0.4,
    metalness: 0.04,
    side: DoubleSide,
  });
  material.polygonOffset = true;
  material.polygonOffsetFactor = -2;
  material.polygonOffsetUnits = -2;
  return material;
}

function laceMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    map: laceTextureMap(),
    color: new Color('#1a1613'),
    roughness: 0.5,
    metalness: 0.08,
    transparent: true,
    alphaTest: 0.35,
    side: DoubleSide,
  });
  material.polygonOffset = true;
  material.polygonOffsetFactor = -3;
  material.polygonOffsetUnits = -3;
  return material;
}

/** Diagonal criss-cross cords on a transparent strip, so the gaps between them show skin. */
function laceTextureMap(): CanvasTexture {
  if (laceTexture) return laceTexture;
  const width = 64;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not prepare the lace texture.');
  context.lineCap = 'round';
  const rung = 40;
  for (let y = -rung; y < height + rung; y += rung) {
    context.strokeStyle = 'rgba(8, 7, 6, 0.97)';
    context.lineWidth = 10;
    strokeDiagonal(context, width, y, rung, false, 0);
    strokeDiagonal(context, width, y, rung, true, 0);
    context.strokeStyle = 'rgba(112, 100, 90, 0.5)';
    context.lineWidth = 2.5;
    strokeDiagonal(context, width, y, rung, false, -2);
    strokeDiagonal(context, width, y, rung, true, -2);
  }
  laceTexture = new CanvasTexture(canvas);
  laceTexture.wrapS = RepeatWrapping;
  laceTexture.wrapT = RepeatWrapping;
  laceTexture.colorSpace = SRGBColorSpace;
  laceTexture.needsUpdate = true;
  return laceTexture;
}

function strokeDiagonal(
  context: CanvasRenderingContext2D,
  width: number,
  y: number,
  rung: number,
  reverse: boolean,
  shift: number,
): void {
  const margin = 5;
  const left = reverse ? width - margin : margin;
  const right = reverse ? margin : width - margin;
  context.beginPath();
  context.moveTo(left, y + shift);
  context.lineTo(right, y + rung + shift);
  context.stroke();
}

/** A few dangling ribbon meshes where the laces end, near the hip. Not skinned. */
function buildTieEnds(): Mesh[] {
  const material = new MeshStandardMaterial({ color: new Color('#131110'), roughness: 0.55, metalness: 0.03, side: DoubleSide });
  const placements: Array<{ x: number; y: number; z: number; tilt: number }> = [
    { x: 0.155, y: 0.76, z: 0.0, tilt: 1 },
    { x: 0.14, y: 0.73, z: 0.015, tilt: -1 },
    { x: -0.155, y: 0.76, z: 0.0, tilt: 1 },
    { x: -0.14, y: 0.73, z: 0.015, tilt: -1 },
  ];
  return placements.map(({ x, y, z, tilt }) => {
    const ribbon = new Mesh(buildRibbonGeometry(), material);
    ribbon.position.set(x, y, z);
    ribbon.rotation.z = tilt * 0.1;
    ribbon.rotation.x = 0.1;
    ribbon.castShadow = true;
    return ribbon;
  });
}

function buildRibbonGeometry(): BufferGeometry {
  const width = 0.016;
  const length = 0.14;
  const segments = 4;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const dropY = -t * length;
    const sway = Math.sin(t * Math.PI * 0.6) * 0.01;
    positions.push(-width / 2 + sway, dropY, 0, width / 2 + sway, dropY, 0);
    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
