export { ASSET_CATALOGUE } from './catalogue';
export {
  ACCESSORY_IDS,
  BOTTOMS,
  CHIN_SHAPES,
  EYE_SHAPES,
  EYEBROW_SHAPES,
  FOOTWEAR,
  HAIRSTYLES,
  MAKEUP_PRESETS,
  NOSE_TIP_SHAPES,
  OUTFITS,
  SKIN_DETAILS,
  SKIN_UNDERTONES,
  TOPS,
} from './catalogue';
export type {
  AccessoryId,
  ModelConnection,
  OptionListing,
  AssetCategory,
  AssetDefinition,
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
export { DEFAULT_PLAYER_APPEARANCE } from './defaults';
export { NORMALISED_BODY, PROPORTION, SLIDER_CONTROLS, sliderByPath } from './metadata';
export type { SliderControl, SliderMetadataCoversAppearance, SliderPath } from './metadata';
export { APPEARANCE_SCHEMA_VERSION, migrateAppearance, validateAppearanceDocument } from './schema';
export type { AppearanceDocument, AppearanceDocumentResult } from './schema';
export { MAX_ACCESSORIES } from './types';
export type {
  BodyAppearance,
  ClothingAppearance,
  EyeAppearance,
  FaceAppearance,
  HairAppearance,
  MakeupAppearance,
  MouthAppearance,
  NoseAppearance,
  PlayerAppearance,
  SkinAppearance,
} from './types';
export { validatePlayerAppearance } from './validate';
export type { AppearanceValidation } from './validate';
