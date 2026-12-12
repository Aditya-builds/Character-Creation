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
import { buildClippedShell } from '../shell-clip';
import { buildDiscPatch, buildSideRibbon, buildSkirtTube } from '../procedural-wrap';
import { sampleBodyProfile } from '../body-profile';
import { BODICE_BOUNDS, KEYHOLE_UV, bodiceRegions, chokerRegions } from '../garment-regions';
import { setUnderwearVisible } from '../underwear';
import { wornGarments, type ClothingSettings } from '../../character/specification/clothing';

export const HALTER_DRESS_COLOR = '#14120f';
const DRESS_GROUP_NAME = 'Outfit.halterDress';

const BODICE_CANDIDATE_BOUNDS = { minX: -0.2, maxX: 0.2, minY: 0.98, maxY: 1.45, minZ: -0.2, maxZ: 0.3 };
const CHOKER_CANDIDATE_BOUNDS = { minX: -0.1, maxX: 0.1, minY: 1.38, maxY: 1.45, minZ: -0.2, maxZ: 0.2 };
const SKIRT_TOP_Y = 1.015;
const SKIRT_HEM_Y = 0.6;
const LACE_TOP_Y = 1.3;
const LACE_BOTTOM_Y = 0.78;

/** Measured from the base body via the same UV spots `mannequin.ts` paints over. */
const NIPPLE_POSITIONS: Array<{ pos: [number, number, number]; normal: [number, number, number] }> = [
  { pos: [-0.0773, 1.1985, 0.1593], normal: [-0.1055, 0.1453, 0.9837] },
  { pos: [0.0773, 1.1985, 0.1593], normal: [0.1055, 0.1453, 0.9837] },
];

let bodiceTexture: CanvasTexture | null = null;
let laceTexture: CanvasTexture | null = null;

/**
 * Black halter mini dress: a bodice clipped from the body (open back, a precise keyhole
 * cut into its fabric texture, straight armholes), a choker collar, a skirt built as a
 * tube that wraps continuously around both legs (so it reads as a mini skirt rather than
 * shorts) with side slits, a side lace-up ribbon, and a few simple ribbon tie ends. Built
 * once per character, then shown or hidden by the outfit toggle in `ClothingSettings`.
 *
 * To add another outfit later: give it an id in clothing.ts's CLOTHING_OUTFITS, geometry
 * (clipped from the body via shell-clip.ts, or procedural via procedural-wrap.ts for
 * anything that needs to bridge the legs or run along a silhouette), a builder module
 * beside this one, and a case in applyOutfit below.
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

  const bodice = buildClippedShell(body, bodiceRegions(), 0.014, 1.0, BODICE_CANDIDATE_BOUNDS, BODICE_BOUNDS);
  const choker = buildClippedShell(body, chokerRegions(), 0.012, 1.45, CHOKER_CANDIDATE_BOUNDS);
  const skirt = buildSkirtTube(body, {
    yTop: SKIRT_TOP_Y,
    yHem: SKIRT_HEM_Y,
    levels: 16,
    segments: 48,
    // A single ellipse per level can't represent the two separate lobes of the
    // buttocks (it tapers smoothly from a centre value, while the true surface
    // stays nearly as deep most of the way out to the hip before tapering sharply
    // right at the edge), so a close offset leaves the glutes poking through at
    // mid-width even though the ellipse matches the true surface at its centre and
    // its edge. A skirt is loose fabric anyway, so a bigger clearance here reads as
    // a normal fit rather than a bug.
    radialOffset: 0.08,
    slitStartY: 0.9,
    slitHalfWidthDeg: 11,
  });
  const laceRight = buildSideRibbon(body, { yTop: LACE_TOP_Y, yBottom: LACE_BOTTOM_Y, levels: 22, width: 0.03, radialOffset: 0.022, side: 1, uvRepeats: 6 });
  const laceLeft = buildSideRibbon(body, { yTop: LACE_TOP_Y, yBottom: LACE_BOTTOM_Y, levels: 22, width: 0.03, radialOffset: 0.022, side: -1, uvRepeats: 6 });

  if (bodice) {
    bodice.name = `${DRESS_GROUP_NAME}.bodice`;
    bodice.material = bodiceMaterial();
    group.add(bodice);
    // The breast's curvature changes sharply right at the nipple (natural raised
    // detail on the base body, painted a skin tone rather than removed). A shell
    // offset uniform enough to look fitted everywhere else is not enough to clear
    // that one sharp bump, so patch just that spot with its own small disc that can
    // afford a much bigger local offset without the rest of the bodice looking loose.
    for (const nipple of NIPPLE_POSITIONS) {
      const patch = buildDiscPatch(body, {
        center: nipple.pos,
        normal: nipple.normal,
        radius: 0.04,
        segments: 12,
        pushOffset: 0.022,
      });
      if (!patch) continue;
      patch.name = `${DRESS_GROUP_NAME}.bodicePatch`;
      patch.material = plainFabricMaterial();
      group.add(patch);
    }
  }
  if (choker) {
    choker.name = `${DRESS_GROUP_NAME}.choker`;
    choker.material = plainFabricMaterial();
    group.add(choker);
  }
  if (skirt) {
    skirt.name = `${DRESS_GROUP_NAME}.skirt`;
    skirt.material = plainFabricMaterial();
    group.add(skirt);
  }
  for (const lace of [laceRight, laceLeft]) {
    if (!lace) continue;
    lace.name = `${DRESS_GROUP_NAME}.lace`;
    lace.material = laceMaterial();
    group.add(lace);
  }
  for (const ribbon of buildTieEnds(body)) group.add(ribbon);

  if (group.children.length === 0) return null;
  parent.add(group);
  return group;
}

function plainFabricMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: new Color(HALTER_DRESS_COLOR),
    roughness: 0.82,
    metalness: 0,
    side: DoubleSide,
  });
}

function bodiceMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    map: bodiceTextureMap(),
    color: new Color(HALTER_DRESS_COLOR),
    roughness: 0.82,
    metalness: 0,
    transparent: true,
    alphaTest: 0.5,
    side: DoubleSide,
  });
  return material;
}

/** Matte fabric with one precise, feather-edged hole cut at the keyhole's UV position. */
function bodiceTextureMap(): CanvasTexture {
  if (bodiceTexture) return bodiceTexture;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not prepare the bodice texture.');
  context.fillStyle = '#17140f';
  context.fillRect(0, 0, size, size);
  context.strokeStyle = 'rgba(60, 52, 44, 0.12)';
  context.lineWidth = 1;
  for (let line = 0; line < size; line += 9) {
    context.beginPath();
    context.moveTo(line, 0);
    context.lineTo(line, size);
    context.stroke();
    context.beginPath();
    context.moveTo(0, line);
    context.lineTo(size, line);
    context.stroke();
  }
  const keyX = KEYHOLE_UV.minU * size;
  const keyY = (1 - KEYHOLE_UV.maxV) * size;
  const keyW = (KEYHOLE_UV.maxU - KEYHOLE_UV.minU) * size;
  const keyH = (KEYHOLE_UV.maxV - KEYHOLE_UV.minV) * size;
  context.save();
  context.globalCompositeOperation = 'destination-out';
  context.filter = 'blur(5px)';
  context.fillStyle = 'rgba(0, 0, 0, 1)';
  context.fillRect(keyX, keyY, keyW, keyH);
  context.restore();

  bodiceTexture = new CanvasTexture(canvas);
  bodiceTexture.colorSpace = SRGBColorSpace;
  bodiceTexture.needsUpdate = true;
  return bodiceTexture;
}

function laceMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    map: laceTextureMap(),
    color: new Color('#1a1613'),
    roughness: 0.6,
    metalness: 0,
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
    context.lineWidth = 12;
    strokeDiagonal(context, width, y, rung, false, 0);
    strokeDiagonal(context, width, y, rung, true, 0);
    context.strokeStyle = 'rgba(120, 108, 96, 0.55)';
    context.lineWidth = 3;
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
  const margin = 4;
  const left = reverse ? width - margin : margin;
  const right = reverse ? margin : width - margin;
  context.beginPath();
  context.moveTo(left, y + shift);
  context.lineTo(right, y + rung + shift);
  context.stroke();
}

/** A few dangling ribbon meshes where the laces end, near the hip. Not skinned. */
function buildTieEnds(body: SkinnedMesh): Mesh[] {
  const anchorY = LACE_BOTTOM_Y;
  const [profile] = sampleBodyProfile(body, [anchorY]);
  const material = new MeshStandardMaterial({ color: new Color('#131110'), roughness: 0.7, metalness: 0, side: DoubleSide });
  const baseX = profile.radiusX + 0.022;
  const placements: Array<{ x: number; z: number; tilt: number }> = [
    { x: baseX, z: profile.centerZ - 0.01, tilt: 1 },
    { x: baseX - 0.01, z: profile.centerZ + 0.012, tilt: -1 },
    { x: -baseX, z: profile.centerZ - 0.01, tilt: -1 },
    { x: -(baseX - 0.01), z: profile.centerZ + 0.012, tilt: 1 },
  ];
  return placements.map(({ x, z, tilt }) => {
    const ribbon = new Mesh(buildRibbonGeometry(), material);
    ribbon.position.set(x, anchorY, z);
    ribbon.rotation.z = tilt * 0.08;
    ribbon.rotation.x = 0.15;
    ribbon.castShadow = true;
    return ribbon;
  });
}

function buildRibbonGeometry(): BufferGeometry {
  const width = 0.016;
  const length = 0.13;
  const segments = 4;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const dropY = -t * length;
    const sway = Math.sin(t * Math.PI * 0.6) * 0.008;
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
