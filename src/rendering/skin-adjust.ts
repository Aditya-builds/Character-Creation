import {
  PAINTED_SKIN_TONE,
  undertoneWeight,
  type BeautyPlacement,
  type SkinSettings,
} from '../character/specification/skin';

/** The only material the skin shader is allowed to change. */
export const SKIN_MATERIAL_NAME = 'TestFemale.body';

export const SKIN_EXCLUDED_MATERIALS = [
  'TestFemale.eyebrow001',
  'TestFemale.eyelashes01',
  'TestFemale.low-poly',
  'TestFemale.short04',
  'TestFemale.teeth_base',
  'TestFemale.tongue01',
  'Skin',
  'Eyes',
  'Teeth',
  'Tongue',
] as const;

/**
 * Face island of the body UV, measured from the head vertices.
 * Brows sit near U 0.12 and the torso near U 0.46, both outside this window.
 */
export const FACE_WINDOW = { u0: 0.74, u1: 0.78, u2: 0.97, u3: 0.995, v0: 0.28, v1: 0.34, v2: 0.64, v3: 0.7 };

/** Lip centre measured on the body mesh. Freckles fade out around it. */
export const LIP_UV = { u: 0.9464, v: 0.5168, inner: 0.018, outer: 0.04 };

/** Cheek and chin centres measured on the body mesh. Chin stays clear of the lip centre. */
export const BEAUTY_MARKS = {
  cheek: { u: 0.889, v: 0.4486, radius: 0.013 },
  chin: { u: 0.9775, v: 0.5168, radius: 0.012 },
} as const;

export const SKIN_MATH = {
  luma: [0.2126, 0.7152, 0.0722] as const,
  warmShift: [0.08, 0.02, -0.07] as const,
  coolShift: [-0.05, 0.01, 0.08] as const,
  freckleTint: [0.42, 0.24, 0.16] as const,
  beautyTint: [0.28, 0.14, 0.09] as const,
  referenceFloor: 0.04,
};

export type Rgb = [number, number, number];

export function materialReceivesSkin(name: string): boolean {
  return name === SKIN_MATERIAL_NAME;
}

/** The adjustment reuses the painted map. It does not allocate a replacement texture. */
export function skinAppearanceAllocatesTextures(): boolean {
  return false;
}

export function srgbByteToLinear(byte: number): number {
  const value = byte / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export function paintedReferenceLinear(): Rgb {
  const hex = PAINTED_SKIN_TONE;
  return [1, 3, 5].map((offset) => srgbByteToLinear(parseInt(hex.slice(offset, offset + 2), 16))) as Rgb;
}

export function toneToLinear(hex: string): Rgb {
  return [1, 3, 5].map((offset) => srgbByteToLinear(parseInt(hex.slice(offset, offset + 2), 16))) as Rgb;
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const span = edge1 - edge0;
  const t = span === 0 ? 0 : Math.min(1, Math.max(0, (value - edge0) / span));
  return t * t * (3 - 2 * t);
}

/** Stable cell hash. The same UV and size always return the same mask. */
export function skinHash(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export function faceWindow(uv: [number, number]): number {
  const across = smoothstep(FACE_WINDOW.u0, FACE_WINDOW.u1, uv[0]) * (1 - smoothstep(FACE_WINDOW.u2, FACE_WINDOW.u3, uv[0]));
  const down = smoothstep(FACE_WINDOW.v0, FACE_WINDOW.v1, uv[1]) * (1 - smoothstep(FACE_WINDOW.v2, FACE_WINDOW.v3, uv[1]));
  return across * down;
}

export function lipWindow(uv: [number, number]): number {
  const distance = Math.hypot(uv[0] - LIP_UV.u, uv[1] - LIP_UV.v);
  return 1 - smoothstep(LIP_UV.inner, LIP_UV.outer, distance);
}

export function freckleMask(uv: [number, number], size: number): number {
  const scale = 26 + size * 40;
  const cellX = Math.floor(uv[0] * scale);
  const cellY = Math.floor(uv[1] * scale);
  if (skinHash(cellX, cellY) > 0.72) return 0;
  const centerX = skinHash(cellX + 17, cellY);
  const centerY = skinHash(cellX, cellY + 29);
  const localX = uv[0] * scale - cellX;
  const localY = uv[1] * scale - cellY;
  const radius = 0.07 + skinHash(cellX + 3, cellY + 5) * 0.12;
  const distance = Math.hypot(localX - centerX, localY - centerY);
  if (distance >= radius) return 0;
  return 1 - distance / radius;
}

export function beautyMask(uv: [number, number], placement: BeautyPlacement): number {
  if (placement === 'none') return 0;
  const mark = BEAUTY_MARKS[placement];
  const distance = Math.hypot(uv[0] - mark.u, uv[1] - mark.v);
  if (distance >= mark.radius) return 0;
  const edge = distance / mark.radius;
  return 1 - edge * edge;
}

function mix(start: number, end: number, amount: number): number {
  return start * (1 - amount) + end * amount;
}

function luma(rgb: Rgb): number {
  return rgb[0] * SKIN_MATH.luma[0] + rgb[1] * SKIN_MATH.luma[1] + rgb[2] * SKIN_MATH.luma[2];
}

/**
 * Linear-space adjustment used by the skin shader.
 * `reference` is the painted neutral. Matching tone, neutral undertone, and zero detail leave the texel unchanged.
 */
export function adjustSkinColor(albedo: Rgb, settings: SkinSettings, uv: [number, number], reference: Rgb = paintedReferenceLinear()): Rgb {
  const tone = toneToLinear(settings.tone);
  const detail = albedo.map((channel, index) => channel / Math.max(reference[index], SKIN_MATH.referenceFloor)) as Rgb;
  let color = detail.map((channel, index) => tone[index] * channel) as Rgb;
  const baseLuma = luma(color);
  const weight = undertoneWeight(settings.undertone);
  const shift = weight >= 0 ? SKIN_MATH.warmShift : SKIN_MATH.coolShift;
  const amount = Math.abs(weight);
  color = color.map((channel, index) => channel + shift[index] * amount * baseLuma) as Rgb;
  const shiftedLuma = Math.max(luma(color), 0.001);
  color = color.map((channel) => channel * (baseLuma / shiftedLuma)) as Rgb;
  const freckle = freckleMask(uv, settings.freckleSize) * settings.freckleIntensity * faceWindow(uv) * (1 - lipWindow(uv));
  color = color.map((channel, index) => mix(channel, channel * SKIN_MATH.freckleTint[index], freckle)) as Rgb;
  const mark = beautyMask(uv, settings.beautyPlacement) * settings.beautyIntensity;
  color = color.map((channel, index) => mix(channel, channel * SKIN_MATH.beautyTint[index], mark)) as Rgb;
  return color.map((channel) => Math.min(1, Math.max(0, channel))) as Rgb;
}

/** Fragment addition for the body material. Numbers come from the same constants as adjustSkinColor. */
export function skinFragmentSource(): string {
  const cheek = BEAUTY_MARKS.cheek;
  const chin = BEAUTY_MARKS.chin;
  const face = FACE_WINDOW;
  const lip = LIP_UV;
  const math = SKIN_MATH;
  return `
vec3 skinDetail = diffuseColor.rgb / max(uSkinReference, vec3(${math.referenceFloor}));
vec3 skinToned = uSkinTone * skinDetail;
float skinLuma = dot(skinToned, vec3(${math.luma.join(', ')}));
vec3 skinShift = uSkinUndertone >= 0.0
  ? vec3(${math.warmShift.join(', ')}) * uSkinUndertone
  : vec3(${math.coolShift.join(', ')}) * (-uSkinUndertone);
vec3 skinShifted = skinToned + skinShift * skinLuma;
float shiftedLuma = max(dot(skinShifted, vec3(${math.luma.join(', ')})), 0.001);
skinShifted *= skinLuma / shiftedLuma;
float faceAcross = smoothstep(${face.u0}, ${face.u1}, vMapUv.x) * (1.0 - smoothstep(${face.u2}, ${face.u3}, vMapUv.x));
float faceDown = smoothstep(${face.v0}, ${face.v1}, vMapUv.y) * (1.0 - smoothstep(${face.v2}, ${face.v3}, vMapUv.y));
float faceMask = faceAcross * faceDown;
float lipDistance = distance(vMapUv, vec2(${lip.u}, ${lip.v}));
float lipMask = 1.0 - smoothstep(${lip.inner}, ${lip.outer}, lipDistance);
float freckleScale = mix(26.0, 66.0, uFreckleSize);
vec2 freckleCell = floor(vMapUv * freckleScale);
float freckleChance = fract(sin(dot(freckleCell, vec2(127.1, 311.7))) * 43758.5453);
float freckle = 0.0;
if (freckleChance <= 0.72) {
  vec2 freckleCenter = vec2(
    fract(sin(dot(freckleCell + vec2(17.0, 0.0), vec2(127.1, 311.7))) * 43758.5453),
    fract(sin(dot(freckleCell + vec2(0.0, 29.0), vec2(127.1, 311.7))) * 43758.5453)
  );
  float freckleRadius = 0.07 + fract(sin(dot(freckleCell + vec2(3.0, 5.0), vec2(127.1, 311.7))) * 43758.5453) * 0.12;
  float freckleDistance = distance(fract(vMapUv * freckleScale), freckleCenter);
  freckle = freckleDistance < freckleRadius ? (1.0 - freckleDistance / freckleRadius) : 0.0;
}
freckle *= uFreckleAmount * faceMask * (1.0 - lipMask);
skinShifted = mix(skinShifted, skinShifted * vec3(${math.freckleTint.join(', ')}), freckle);
vec2 beautyCenter = uBeautyPlacement < 0.5 ? vec2(${cheek.u}, ${cheek.v}) : vec2(${chin.u}, ${chin.v});
float beautyRadius = uBeautyPlacement < 0.5 ? ${cheek.radius} : ${chin.radius};
float beautyDistance = distance(vMapUv, beautyCenter);
float beauty = beautyDistance < beautyRadius ? (1.0 - pow(beautyDistance / beautyRadius, 2.0)) : 0.0;
beauty *= uBeautyAmount;
skinShifted = mix(skinShifted, skinShifted * vec3(${math.beautyTint.join(', ')}), beauty);
diffuseColor.rgb = clamp(skinShifted, 0.0, 1.0);
`;
}
