/** Painted-skin appearance. Numbers and strings only. No textures or materials. */

export const SKIN_UNDERTONES = ['cool', 'neutral', 'warm'] as const;
export type SkinUndertone = (typeof SKIN_UNDERTONES)[number];

export const BEAUTY_PLACEMENTS = ['none', 'cheek', 'chin'] as const;
export type BeautyPlacement = (typeof BEAUTY_PLACEMENTS)[number];

export const SKIN_SETTING_IDS = [
  'tone',
  'undertone',
  'freckleIntensity',
  'freckleSize',
  'beautyPlacement',
  'beautyIntensity',
] as const;
export type SkinSettingId = (typeof SKIN_SETTING_IDS)[number];

export type SkinSettings = {
  tone: string;
  undertone: SkinUndertone;
  freckleIntensity: number;
  freckleSize: number;
  beautyPlacement: BeautyPlacement;
  beautyIntensity: number;
};

/**
 * Median of the face window on young_lightskinned_female_diffuse (2048² RGB).
 * Sampled at UV 0.78–0.96, V 0.35–0.62. This is the neutral point of the tone control.
 */
export const PAINTED_SKIN_TONE = '#e0b79c';

export const SKIN_TONE_PRESETS = [
  { id: 'light', label: 'Light', tone: '#edd0b4' },
  { id: 'medium', label: 'Medium', tone: '#e0b79c' },
  { id: 'tan', label: 'Tan', tone: '#c48a62' },
  { id: 'deep', label: 'Deep', tone: '#8d552f' },
  { id: 'deeper', label: 'Deeper', tone: '#5c3317' },
] as const;

const TONE_PATTERN = /^#[0-9a-f]{6}$/;

/** Pale skin from the reference sheet. The shader still treats PAINTED_SKIN_TONE as the texture's neutral. */
export const REFERENCE_SKIN_TONE = '#e4c4b0';

export function defaultSkin(): SkinSettings {
  return {
    tone: REFERENCE_SKIN_TONE,
    undertone: 'neutral',
    freckleIntensity: 0,
    freckleSize: 0.45,
    beautyPlacement: 'none',
    beautyIntensity: 0.7,
  };
}

export function isSkinUndertone(value: unknown): value is SkinUndertone {
  return SKIN_UNDERTONES.some((entry) => entry === value);
}

export function isBeautyPlacement(value: unknown): value is BeautyPlacement {
  return BEAUTY_PLACEMENTS.some((entry) => entry === value);
}

function channel(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)));
}

function parseTone(hex: string): [number, number, number] | null {
  const match = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;
  const raw = match[1];
  return [parseInt(raw.slice(0, 2), 16), parseInt(raw.slice(2, 4), 16), parseInt(raw.slice(4, 6), 16)];
}

function rgbToHex(rgb: [number, number, number]): string {
  return `#${rgb.map((entry) => channel(entry).toString(16).padStart(2, '0')).join('')}`;
}

function rgbToHsl(rgb: [number, number, number]): { h: number; s: number; l: number } {
  const r = rgb[0] / 255;
  const g = rgb[1] / 255;
  const b = rgb[2] / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const delta = max - min;
  if (delta === 0) return { h: 0, s: 0, l: lightness };
  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  let hue: number;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  hue *= 60;
  if (hue < 0) hue += 360;
  return { h: hue, s: saturation, l: lightness };
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const sector = h / 60;
  const x = chroma * (1 - Math.abs((sector % 2) - 1));
  const channels: [number, number, number][] = [
    [chroma, x, 0],
    [x, chroma, 0],
    [0, chroma, x],
    [0, x, chroma],
    [x, 0, chroma],
    [chroma, 0, x],
  ];
  const index = Math.min(5, Math.max(0, Math.floor(sector)));
  const [red, green, blue] = channels[index];
  const match = l - chroma / 2;
  return [(red + match) * 255, (green + match) * 255, (blue + match) * 255];
}

function toneInRange(h: number, s: number, l: number): boolean {
  return h >= 12 && h <= 40 && s >= 0.2 && s <= 0.68 && l >= 0.12 && l <= 0.86;
}

/** Pull a colour into a natural skin range. In-range colours are kept as typed. */
export function clampSkinTone(hex: string): string {
  const rgb = parseTone(hex);
  if (!rgb) return PAINTED_SKIN_TONE;
  const hsl = rgbToHsl(rgb);
  if (toneInRange(hsl.h, hsl.s, hsl.l)) return rgbToHex(rgb);
  let hue = hsl.h;
  if (hue < 8 || hue > 50) hue = 24;
  hue = Math.min(40, Math.max(12, hue));
  const saturation = Math.min(0.62, Math.max(0.28, hsl.s));
  const lightness = Math.min(0.84, Math.max(0.16, hsl.l));
  return rgbToHex(hslToRgb(hue, saturation, lightness));
}

export function skinToneInRange(hex: string): boolean {
  const normalized = hex.trim().toLowerCase();
  if (!TONE_PATTERN.test(normalized)) return false;
  return clampSkinTone(normalized) === normalized;
}

export function clampUnit(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(1, Math.max(0, value));
}

export function undertoneWeight(undertone: SkinUndertone): number {
  if (undertone === 'warm') return 1;
  if (undertone === 'cool') return -1;
  return 0;
}
