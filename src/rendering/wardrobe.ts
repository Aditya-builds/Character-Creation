import {
  BufferAttribute,
  CanvasTexture,
  Color,
  DoubleSide,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  RepeatWrapping,
  SkinnedMesh,
  SRGBColorSpace,
  type Material,
} from 'three';
import type { HairSettings } from '../character/specification/hair';
import { buildFittedShell } from './fitted-shell';
import { inBob, inLongHair, inScalpCap, styleUsesCards } from './garment-regions';
import { applyHairCards } from './hair-material';

const BODY_MATERIAL = 'TestFemale.body';

type Wardrobe = {
  cards: Mesh;
  cap: SkinnedMesh | null;
  bob: SkinnedMesh | null;
  longHair: SkinnedMesh | null;
};

const wardrobes = new WeakMap<Object3D, Wardrobe>();
let strands: CanvasTexture | null = null;

export function modelSupportsFittedAssets(root: Object3D): boolean {
  return findBody(root) !== null && findCards(root) !== null;
}

export function appearanceSwapAllocatesGeometry(): boolean {
  return false;
}

function strandTexture(): CanvasTexture {
  if (strands) return strands;
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not prepare the hair texture.');
  context.fillStyle = '#c8c8c8';
  context.fillRect(0, 0, 32, 128);
  for (let column = 0; column < 32; column += 1) {
    const shade = 70 + ((column * 37) % 140);
    context.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
    context.fillRect(column, 0, 1, 128);
  }
  strands = new CanvasTexture(canvas);
  strands.wrapS = RepeatWrapping;
  strands.wrapT = RepeatWrapping;
  strands.colorSpace = SRGBColorSpace;
  strands.needsUpdate = true;
  return strands;
}

function hairShellMaterial(hex: string): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    map: strandTexture(),
    color: new Color(hex),
    roughness: 0.55,
    metalness: 0.02,
    side: DoubleSide,
    vertexColors: true,
  });
  material.polygonOffset = true;
  material.polygonOffsetFactor = -3;
  material.polygonOffsetUnits = -3;
  return material;
}

function paintTips(mesh: SkinnedMesh): void {
  const position = mesh.geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    const height = position.getY(i);
    const tip = Math.min(1, Math.max(0, (1.62 - height) / 0.55));
    const shade = 0.58 + 0.42 * tip;
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade;
    colors[i * 3 + 2] = shade;
  }
  mesh.geometry.setAttribute('color', new BufferAttribute(colors, 3));
}

function materialsOf(mesh: Mesh): Material[] {
  return Array.isArray(mesh.material) ? mesh.material : [mesh.material];
}

function findNamedMaterial(root: Object3D, materialName: string): Mesh | null {
  let found: Mesh | null = null;
  root.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh || found) return;
    if (materialsOf(mesh).some((material) => material.name === materialName)) found = mesh;
  });
  return found;
}

function findBody(root: Object3D): SkinnedMesh | null {
  const mesh = findNamedMaterial(root, BODY_MATERIAL);
  return mesh && (mesh as SkinnedMesh).isSkinnedMesh ? (mesh as SkinnedMesh) : null;
}

function findCards(root: Object3D): Mesh | null {
  return findNamedMaterial(root, 'TestFemale.short04');
}

function ensure(root: Object3D): Wardrobe | null {
  const existing = wardrobes.get(root);
  if (existing) return existing;
  const body = findBody(root);
  const cards = findCards(root);
  if (!body || !cards) return null;
  const cap = buildFittedShell(body, (x, y, z) => inScalpCap([x, y, z]), 0.01, 1.55);
  const bob = buildFittedShell(body, (x, y, z) => inBob([x, y, z]), 0.022, 1.55);
  const longHair = buildFittedShell(body, (x, y, z) => inLongHair([x, y, z]), 0.02, 1.2);
  const parent = body.parent ?? root;
  for (const shell of [cap, bob, longHair]) {
    if (!shell) continue;
    paintTips(shell);
    const uv = shell.geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 2);
    shell.material = hairShellMaterial('#222323');
    shell.visible = false;
    parent.add(shell);
  }
  const wardrobe: Wardrobe = { cards, cap, bob, longHair };
  wardrobes.set(root, wardrobe);
  return wardrobe;
}

function paintShell(mesh: SkinnedMesh | null, hex: string, highlight: string, amount: number): void {
  if (!mesh) return;
  const material = mesh.material as MeshStandardMaterial;
  material.color.set(hex);
  material.emissive.set(highlight);
  material.emissiveIntensity = amount * 0.45;
}

/** Show the selected hair style. Geometries are built once per character. */
export function applyWardrobe(root: Object3D, hair: HairSettings): void {
  const wardrobe = ensure(root);
  if (!wardrobe) return;
  for (const material of materialsOf(wardrobe.cards)) applyHairCards(material, hair);
  const cards = styleUsesCards(hair.style);
  wardrobe.cards.visible = cards;
  if (wardrobe.cap) wardrobe.cap.visible = cards;
  if (wardrobe.bob) wardrobe.bob.visible = hair.style === 'bob';
  if (wardrobe.longHair) wardrobe.longHair.visible = hair.style === 'long';
  paintShell(wardrobe.cap, hair.color, hair.highlight, hair.highlightAmount);
  paintShell(wardrobe.bob, hair.color, hair.highlight, hair.highlightAmount);
  paintShell(wardrobe.longHair, hair.color, hair.highlight, hair.highlightAmount);
}

export function disposeWardrobe(root: Object3D): void {
  const wardrobe = wardrobes.get(root);
  if (!wardrobe) return;
  for (const mesh of [wardrobe.cap, wardrobe.bob, wardrobe.longHair]) {
    if (!mesh) continue;
    mesh.removeFromParent();
    mesh.geometry.dispose();
    const material = mesh.material as MeshStandardMaterial;
    material.map = null;
    material.dispose();
  }
  wardrobes.delete(root);
  if (strands) {
    strands.dispose();
    strands = null;
  }
}
