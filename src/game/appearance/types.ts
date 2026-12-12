/**
 * Player appearance is plain serialisable data.
 * Numerical ranges live in metadata.ts. Selectable ids live in catalogue.ts.
 * Body numbers are normalised mesh weights, not metres. See NORMALISED_BODY.
 */
import type {
  AccessoryId,
  BottomId,
  ChinShape,
  EyeShape,
  EyebrowShape,
  FootwearId,
  HairstyleId,
  MakeupPreset,
  NoseTipShape,
  OutfitId,
  SkinDetailPreset,
  SkinUndertone,
  TopId,
} from './catalogue';

export type {
  AccessoryId,
  BottomId,
  ChinShape,
  EyeShape,
  EyebrowShape,
  FootwearId,
  HairstyleId,
  MakeupPreset,
  NoseTipShape,
  OutfitId,
  SkinDetailPreset,
  SkinUndertone,
  TopId,
};

/** Upper bound on equipped accessories. Duplicates are not allowed. */
export const MAX_ACCESSORIES = 4;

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
