import {
  BufferAttribute,
  CanvasTexture,
  Mesh,
  MeshStandardMaterial,
  SkinnedMesh,
  SRGBColorSpace,
  type Object3D,
} from 'three';

/**
 * Makes the base body modest: nipple colour is painted out, and the groin
 * is relaxed to a smooth surface. Underwear is a separate layer on top.
 * Coordinates are the MakeHuman bind pose, in metres.
 */
const NIPPLES = [
  { u: 0.3269, v: 0.3021 },
  { u: 0.4341, v: 0.3021 },
] as const;

export function applyMannequin(root: Object3D): void {
  const mesh = findBody(root);
  if (!mesh) return;
  softenGroin(mesh);
  paintModestSkin(mesh);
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

function isGroin(x: number, y: number, z: number): boolean {
  return Math.abs(x) < 0.055 && y > 0.8 && y < 0.99 && z > 0.015;
}

function softenGroin(mesh: SkinnedMesh): void {
  const geometry = mesh.geometry;
  const position = geometry.getAttribute('position');
  const index = geometry.getIndex();
  if (!index) return;
  const count = position.count;
  const visual = new Float32Array(count * 3);
  const morphs = (geometry.morphAttributes.position ?? []) as BufferAttribute[];
  const influences = mesh.morphTargetInfluences ?? [];
  for (let i = 0; i < count; i += 1) {
    let x = position.getX(i);
    let y = position.getY(i);
    let z = position.getZ(i);
    for (let m = 0; m < morphs.length; m += 1) {
      const weight = influences[m] ?? 0;
      if (weight === 0) continue;
      x += weight * morphs[m].getX(i);
      y += weight * morphs[m].getY(i);
      z += weight * morphs[m].getZ(i);
    }
    visual[i * 3] = x;
    visual[i * 3 + 1] = y;
    visual[i * 3 + 2] = z;
  }

  const mask = new Uint8Array(count);
  for (let i = 0; i < count; i += 1) {
    if (isGroin(visual[i * 3], visual[i * 3 + 1], visual[i * 3 + 2])) mask[i] = 1;
  }

  const neighbors: number[][] = Array.from({ length: count }, () => []);
  const seen = new Set<string>();
  const link = (a: number, b: number) => {
    if (a === b) return;
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    if (seen.has(key)) return;
    seen.add(key);
    neighbors[a].push(b);
    neighbors[b].push(a);
  };
  for (let t = 0; t < index.count; t += 3) {
    const a = index.getX(t);
    const b = index.getX(t + 1);
    const c = index.getX(t + 2);
    link(a, b);
    link(b, c);
    link(c, a);
  }

  const next = new Float32Array(visual);
  for (let pass = 0; pass < 14; pass += 1) {
    for (let i = 0; i < count; i += 1) {
      if (!mask[i] || neighbors[i].length === 0) continue;
      let x = 0;
      let y = 0;
      let z = 0;
      for (const other of neighbors[i]) {
        x += next[other * 3];
        y += next[other * 3 + 1];
        z += next[other * 3 + 2];
      }
      const n = neighbors[i].length;
      next[i * 3] = visual[i * 3] * 0.35 + (x / n) * 0.65;
      next[i * 3 + 1] = visual[i * 3 + 1] * 0.45 + (y / n) * 0.55;
      next[i * 3 + 2] = visual[i * 3 + 2] * 0.25 + (z / n) * 0.75;
    }
  }

  const array = position.array as Float32Array;
  for (let i = 0; i < count; i += 1) {
    if (!mask[i]) continue;
    array[i * 3] = next[i * 3];
    array[i * 3 + 1] = next[i * 3 + 1];
    array[i * 3 + 2] = next[i * 3 + 2];
    for (const morph of morphs) {
      const values = morph.array as Float32Array;
      values[i * 3] = 0;
      values[i * 3 + 1] = 0;
      values[i * 3 + 2] = 0;
    }
  }
  position.needsUpdate = true;
  for (const morph of morphs) morph.needsUpdate = true;
}

function paintModestSkin(mesh: Mesh): void {
  const material = mesh.material;
  if (!(material instanceof MeshStandardMaterial) || !material.map) return;
  const source = material.map.image as CanvasImageSource & { width: number; height: number };
  if (!source?.width) return;
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  for (const nipple of NIPPLES) coverDisc(context, nipple.u, nipple.v, 0.02);
  coverGroin(context, mesh);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.flipY = material.map.flipY;
  texture.wrapS = material.map.wrapS;
  texture.wrapT = material.map.wrapT;
  texture.needsUpdate = true;
  material.map = texture;
  material.needsUpdate = true;
}

function coverDisc(context: CanvasRenderingContext2D, u: number, v: number, radius: number): void {
  const width = context.canvas.width;
  const height = context.canvas.height;
  const x = u * width;
  const y = v * height;
  const pixel = radius * width;
  const sample = context.getImageData(
    Math.min(width - 1, Math.max(0, Math.round(x + pixel * 1.7))),
    Math.min(height - 1, Math.max(0, Math.round(y))),
    1,
    1,
  ).data;
  const fill = `rgb(${sample[0]}, ${sample[1]}, ${sample[2]})`;
  const gradient = context.createRadialGradient(x, y, pixel * 0.15, x, y, pixel);
  gradient.addColorStop(0, fill);
  gradient.addColorStop(0.55, fill);
  gradient.addColorStop(1, `rgba(${sample[0]}, ${sample[1]}, ${sample[2]}, 0)`);
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(x, y, pixel, 0, Math.PI * 2);
  context.fill();
}

function coverGroin(context: CanvasRenderingContext2D, mesh: Mesh): void {
  const position = mesh.geometry.getAttribute('position');
  const uv = mesh.geometry.getAttribute('uv');
  if (!uv) return;
  let u0 = 1;
  let u1 = 0;
  let v0 = 1;
  let v1 = 0;
  let count = 0;
  for (let i = 0; i < position.count; i += 1) {
    if (!isGroin(position.getX(i), position.getY(i), position.getZ(i))) continue;
    const u = uv.getX(i);
    const v = uv.getY(i);
    u0 = Math.min(u0, u);
    u1 = Math.max(u1, u);
    v0 = Math.min(v0, v);
    v1 = Math.max(v1, v);
    count += 1;
  }
  if (count < 8) return;
  const width = context.canvas.width;
  const height = context.canvas.height;
  const cx = ((u0 + u1) / 2) * width;
  const cy = ((v0 + v1) / 2) * height;
  const rx = Math.max(8, ((u1 - u0) / 2) * width * 1.15);
  const ry = Math.max(8, ((v1 - v0) / 2) * height * 1.15);
  const sample = context.getImageData(
    Math.min(width - 1, Math.max(0, Math.round(cx + rx * 1.4))),
    Math.min(height - 1, Math.max(0, Math.round(cy - ry))),
    1,
    1,
  ).data;
  const fill = `rgb(${sample[0]}, ${sample[1]}, ${sample[2]})`;
  const gradient = context.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.2, cx, cy, Math.max(rx, ry));
  gradient.addColorStop(0, fill);
  gradient.addColorStop(0.72, fill);
  gradient.addColorStop(1, `rgba(${sample[0]}, ${sample[1]}, ${sample[2]}, 0)`);
  context.fillStyle = gradient;
  context.beginPath();
  context.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  context.fill();
}
