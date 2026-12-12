/** Equipped garments. Mesh data stays in the renderer. */

export const CLOTHING_TOPS = ['none', 'tee'] as const;
export type ClothingTop = (typeof CLOTHING_TOPS)[number];

export const CLOTHING_BOTTOMS = ['none', 'trousers'] as const;
export type ClothingBottom = (typeof CLOTHING_BOTTOMS)[number];

export const CLOTHING_OUTFITS = ['none', 'dress'] as const;
export type ClothingOutfit = (typeof CLOTHING_OUTFITS)[number];

export const CLOTHING_SETTING_IDS = ['top', 'bottom', 'outfit', 'topColor', 'bottomColor', 'outfitColor'] as const;
export type ClothingSettingId = (typeof CLOTHING_SETTING_IDS)[number];

export type ClothingSettings = {
  top: ClothingTop;
  bottom: ClothingBottom;
  outfit: ClothingOutfit;
  topColor: string;
  bottomColor: string;
  outfitColor: string;
};

export type WornGarment = 'tee' | 'trousers' | 'dress';

export function defaultClothing(): ClothingSettings {
  return {
    top: 'none',
    bottom: 'none',
    outfit: 'none',
    topColor: '#f4efe8',
    bottomColor: '#2c3138',
    outfitColor: '#7d3b45',
  };
}

export function isClothingTop(value: unknown): value is ClothingTop {
  return CLOTHING_TOPS.some((entry) => entry === value);
}

export function isClothingBottom(value: unknown): value is ClothingBottom {
  return CLOTHING_BOTTOMS.some((entry) => entry === value);
}

export function isClothingOutfit(value: unknown): value is ClothingOutfit {
  return CLOTHING_OUTFITS.some((entry) => entry === value);
}

/** A dress is worn on its own. A top or trousers shows only when no dress is equipped. */
export function wornGarments(clothing: ClothingSettings): WornGarment[] {
  if (clothing.outfit === 'dress') return ['dress'];
  const worn: WornGarment[] = [];
  if (clothing.top === 'tee') worn.push('tee');
  if (clothing.bottom === 'trousers') worn.push('trousers');
  return worn;
}

export function equipTop(clothing: ClothingSettings, top: ClothingTop): ClothingSettings {
  return { ...clothing, top, outfit: 'none' };
}

export function equipBottom(clothing: ClothingSettings, bottom: ClothingBottom): ClothingSettings {
  return { ...clothing, bottom, outfit: 'none' };
}

export function equipOutfit(clothing: ClothingSettings, outfit: ClothingOutfit): ClothingSettings {
  return { ...clothing, outfit };
}
