import { PAINTED_HAIR_COLOR } from '../character/specification/hair';

export const HAIR_MATERIAL_NAME = 'TestFemale.short04';

export const HAIR_EXCLUDED_MATERIALS = [
  'TestFemale.body',
  'TestFemale.eyebrow001',
  'TestFemale.eyelashes01',
  'TestFemale.low-poly',
  'TestFemale.teeth_base',
  'TestFemale.tongue01',
] as const;

const LUMA = [0.2126, 0.7152, 0.0722] as const;

export type Rgb = [number, number, number];

export function materialReceivesHairColor(name: string): boolean {
  return name === HAIR_MATERIAL_NAME;
}

export function srgbByteToLinear(byte: number): number {
  const value = byte / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export function hexToLinear(hex: string): Rgb {
  return [1, 3, 5].map((offset) => srgbByteToLinear(parseInt(hex.slice(offset, offset + 2), 16))) as Rgb;
}

export function paintedHairLinear(): Rgb {
  return hexToLinear(PAINTED_HAIR_COLOR);
}

function luma(rgb: Rgb): number {
  return rgb[0] * LUMA[0] + rgb[1] * LUMA[1] + rgb[2] * LUMA[2];
}

/**
 * Recolour a hair texel without flattening it.
 * A texel as bright as the painted hair becomes the chosen colour. Brighter strands stay brighter.
 */
export function adjustHairColor(albedo: Rgb, color: string, highlight: string, highlightAmount: number, reference: Rgb = paintedHairLinear()): Rgb {
  const sourceLuma = Math.max(luma(albedo), 0.001);
  const referenceLuma = Math.max(luma(reference), 0.001);
  const target = hexToLinear(color);
  const targetLuma = Math.max(luma(target), 0.001);
  const chroma = target.map((channel) => channel / targetLuma) as Rgb;
  let next = chroma.map((channel) => channel * sourceLuma * (targetLuma / referenceLuma)) as Rgb;
  const shine = sourceLuma <= referenceLuma ? 0 : Math.min(1, (sourceLuma - referenceLuma) / referenceLuma);
  const tint = hexToLinear(highlight);
  const amount = Math.min(1, Math.max(0, highlightAmount)) * shine;
  next = next.map((channel, index) => channel * (1 - amount) + tint[index] * amount) as Rgb;
  return next.map((channel) => Math.min(1, Math.max(0, channel))) as Rgb;
}

export function hairFragmentSource(): string {
  return `
float hairSourceLuma = max(dot(diffuseColor.rgb, vec3(${LUMA.join(', ')})), 0.001);
float hairReferenceLuma = max(dot(uHairReference, vec3(${LUMA.join(', ')})), 0.001);
float hairTargetLuma = max(dot(uHairColor, vec3(${LUMA.join(', ')})), 0.001);
vec3 hairChroma = uHairColor / hairTargetLuma;
vec3 hairColored = hairChroma * hairSourceLuma * (hairTargetLuma / hairReferenceLuma);
float hairShine = hairSourceLuma <= hairReferenceLuma ? 0.0 : clamp((hairSourceLuma - hairReferenceLuma) / hairReferenceLuma, 0.0, 1.0);
hairColored = mix(hairColored, uHairHighlight, hairShine * uHairHighlightAmount);
diffuseColor.rgb = clamp(hairColored, 0.0, 1.0);
`;
}
