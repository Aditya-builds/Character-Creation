/**
 * Equipped outfit. Mesh data stays in the renderer (see src/rendering/wardrobe.ts and
 * src/rendering/outfits/*). To add another outfit later: give it an id here, a region
 * predicate in garment-regions.ts, and a builder in src/rendering/outfits/.
 */

export const CLOTHING_OUTFITS = ['none', 'halter-dress'] as const;
export type ClothingOutfit = (typeof CLOTHING_OUTFITS)[number];

export const CLOTHING_SETTING_IDS = ['outfit'] as const;
export type ClothingSettingId = (typeof CLOTHING_SETTING_IDS)[number];

export type ClothingSettings = {
  outfit: ClothingOutfit;
};

export type WornGarment = 'halter-dress';

export function defaultClothing(): ClothingSettings {
  return { outfit: 'none' };
}

export function isClothingOutfit(value: unknown): value is ClothingOutfit {
  return CLOTHING_OUTFITS.some((entry) => entry === value);
}

export function wornGarments(clothing: ClothingSettings): WornGarment[] {
  return clothing.outfit === 'halter-dress' ? ['halter-dress'] : [];
}

export function equipOutfit(clothing: ClothingSettings, outfit: ClothingOutfit): ClothingSettings {
  return { ...clothing, outfit };
}
