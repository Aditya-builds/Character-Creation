/**
 * Player appearance is plain serialisable data.
 * Proportion sliders are unitless: 0.5 is the neutral base a later mesh is
 * authored at, and 0 and 1 are the two extremes. Identifiers name options,
 * not files or a particular model format.
 */

/** Shared range for facial, body, and makeup intensity sliders. */
export const PROPORTION = { min: 0, max: 1, neutral: 0.5 } as const;

/** Upper bound on equipped accessories. Duplicates are not allowed. */
export const MAX_ACCESSORIES = 4;

export const CHIN_SHAPES = ['soft', 'rounded', 'square', 'pointed'] as const;
export type ChinShape = (typeof CHIN_SHAPES)[number];

export const EYE_SHAPES = ['almond', 'round', 'hooded', 'upturned', 'downturned'] as const;
export type EyeShape = (typeof EYE_SHAPES)[number];

export const EYEBROW_SHAPES = ['straight', 'soft-arch', 'high-arch', 'angled'] as const;
export type EyebrowShape = (typeof EYEBROW_SHAPES)[number];

export const NOSE_TIP_SHAPES = ['rounded', 'refined', 'upturned', 'broad'] as const;
export type NoseTipShape = (typeof NOSE_TIP_SHAPES)[number];

export const SKIN_UNDERTONES = ['warm', 'neutral', 'cool'] as const;
export type SkinUndertone = (typeof SKIN_UNDERTONES)[number];

export const SKIN_DETAILS = ['clear', 'light-freckles', 'freckles', 'beauty-marks'] as const;
export type SkinDetailPreset = (typeof SKIN_DETAILS)[number];

export const HAIRSTYLES = ['cropped', 'side-part', 'wavy-shoulder', 'long-straight', 'tied-back', 'curls'] as const;
export type HairstyleId = (typeof HAIRSTYLES)[number];

export const MAKEUP_PRESETS = ['none', 'natural', 'day', 'defined'] as const;
export type MakeupPreset = (typeof MAKEUP_PRESETS)[number];

export const OUTFITS = ['cove-casual', 'linen', 'knit-layer', 'simple-dress'] as const;
export type OutfitId = (typeof OUTFITS)[number];

export const TOPS = ['none', 'tee', 'shirt', 'knit', 'blouse'] as const;
export type TopId = (typeof TOPS)[number];

export const BOTTOMS = ['none', 'trousers', 'shorts', 'skirt'] as const;
export type BottomId = (typeof BOTTOMS)[number];

export const FOOTWEAR = ['none', 'sneakers', 'boots', 'sandals', 'flats'] as const;
export type FootwearId = (typeof FOOTWEAR)[number];

export const ACCESSORY_IDS = ['glasses', 'earrings', 'necklace', 'hat', 'scarf'] as const;
export type AccessoryId = (typeof ACCESSORY_IDS)[number];

export type FaceAppearance = {
  faceWidth: number;
  faceLength: number;
  jawWidth: number;
  chinShape: ChinShape;
  cheekboneDefinition: number;
  foreheadProportion: number;
};

export type EyeAppearance = {
  eyeShape: EyeShape;
  eyeSize: number;
  eyeSpacing: number;
  eyeColor: string;
  eyebrowShape: EyebrowShape;
  eyebrowColor: string;
};

export type NoseAppearance = {
  noseWidth: number;
  noseLength: number;
  noseBridge: number;
  noseTipShape: NoseTipShape;
};

export type MouthAppearance = {
  lipFullness: number;
  upperLipProportion: number;
  lowerLipProportion: number;
  mouthWidth: number;
  lipColor: string;
};

export type SkinAppearance = {
  skinTone: string;
  skinUndertone: SkinUndertone;
  skinDetailPreset: SkinDetailPreset;
};

export type BodyAppearance = {
  height: number;
  shoulderWidth: number;
  waistProportion: number;
  hipProportion: number;
  armProportion: number;
  legProportion: number;
};

export type HairAppearance = {
  hairstyle: HairstyleId;
  hairColor: string;
  hairHighlightColor: string;
};

export type MakeupAppearance = {
  makeupPreset: MakeupPreset;
  foundationIntensity: number;
  blushIntensity: number;
  eyeshadowColor: string;
  eyelinerIntensity: number;
  mascaraIntensity: number;
  lipstickColor: string;
};

export type ClothingAppearance = {
  outfit: OutfitId;
  top: TopId;
  bottom: BottomId;
  footwear: FootwearId;
  accessories: AccessoryId[];
};

export type PlayerAppearance = {
  face: FaceAppearance;
  eyes: EyeAppearance;
  nose: NoseAppearance;
  mouth: MouthAppearance;
  skin: SkinAppearance;
  body: BodyAppearance;
  hair: HairAppearance;
  makeup: MakeupAppearance;
  clothing: ClothingAppearance;
};
