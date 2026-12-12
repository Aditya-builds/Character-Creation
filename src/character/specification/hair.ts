/** Hair choices for the editor. Asset names and meshes stay out of this data. */

export const HAIR_STYLES = ['short', 'bob', 'long'] as const;
export type HairStyle = (typeof HAIR_STYLES)[number];

export const HAIR_SETTING_IDS = ['style', 'color', 'highlight', 'highlightAmount'] as const;
export type HairSettingId = (typeof HAIR_SETTING_IDS)[number];

export type HairSettings = {
  style: HairStyle;
  color: string;
  highlight: string;
  highlightAmount: number;
};

/** Median of the opaque texels in short04_diffuse. The neutral point of the colour control. */
export const PAINTED_HAIR_COLOR = '#222323';

export const HAIR_COLOR_PRESETS = [
  { id: 'black', label: 'Black', color: '#1c1c1c' },
  { id: 'dark-brown', label: 'Dark brown', color: '#3b2618' },
  { id: 'brown', label: 'Brown', color: '#6b4423' },
  { id: 'light-brown', label: 'Light brown', color: '#a56b3c' },
  { id: 'dark-blonde', label: 'Dark blonde', color: '#c49a62' },
  { id: 'blonde', label: 'Blonde', color: '#e6c48a' },
  { id: 'auburn', label: 'Auburn', color: '#8a3b24' },
  { id: 'red', label: 'Red', color: '#a33b2b' },
  { id: 'grey', label: 'Grey', color: '#9a9a9a' },
  { id: 'white', label: 'White', color: '#efeae4' },
] as const;

const HEX = /^#[0-9a-f]{6}$/;

export function defaultHair(): HairSettings {
  return {
    style: 'short',
    color: PAINTED_HAIR_COLOR,
    highlight: '#8a6a52',
    highlightAmount: 0,
  };
}

export function isHairStyle(value: unknown): value is HairStyle {
  return HAIR_STYLES.some((style) => style === value);
}

export function normalizeHex(value: string): string | null {
  const match = /^#([0-9a-f]{6})$/i.exec(value.trim());
  if (!match) return null;
  return `#${match[1].toLowerCase()}`;
}

export function isHairHex(value: string): boolean {
  return HEX.test(value.trim().toLowerCase()) && normalizeHex(value) !== null;
}
