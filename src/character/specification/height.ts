/** Reference standing height from the body sheet. 0.50 on the slider. */
export const REFERENCE_HEIGHT_CM = 178;

/**
 * Slider 0 is 160 cm, 0.50 is 178 cm, and 1 is 194 cm.
 * The viewer scales the whole figure, so attached parts stay in place.
 */
export function heightCentimetres(value: number): number {
  const clamped = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0.5));
  if (clamped >= 0.5) return REFERENCE_HEIGHT_CM + ((clamped - 0.5) / 0.5) * 16;
  return REFERENCE_HEIGHT_CM - ((0.5 - clamped) / 0.5) * 18;
}

export function formatSculptReadout(id: string, value: number): string {
  if (id === 'height') return `${Math.round(heightCentimetres(value))} cm`;
  return value.toFixed(2);
}
