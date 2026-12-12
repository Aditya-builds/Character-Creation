import {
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
  type AccessoryId,
} from './catalogue';
import { sliderByPath, type SliderPath } from './metadata';
import {
  MAX_ACCESSORIES,
  type BodyAppearance,
  type ClothingAppearance,
  type EyeAppearance,
  type FaceAppearance,
  type HairAppearance,
  type MakeupAppearance,
  type MouthAppearance,
  type NoseAppearance,
  type PlayerAppearance,
  type SkinAppearance,
} from './types';

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

const APPEARANCE_KEYS = ['face', 'eyes', 'nose', 'mouth', 'skin', 'body', 'hair', 'makeup', 'clothing'] as const;
const FACE_KEYS = ['faceWidth', 'faceLength', 'jawWidth', 'chinShape', 'cheekboneDefinition', 'foreheadProportion'] as const;
const EYE_KEYS = ['eyeShape', 'eyeSize', 'eyeSpacing', 'eyeColor', 'eyebrowShape', 'eyebrowColor'] as const;
const NOSE_KEYS = ['noseWidth', 'noseLength', 'noseBridge', 'noseTipShape'] as const;
const MOUTH_KEYS = ['lipFullness', 'upperLipProportion', 'lowerLipProportion', 'mouthWidth', 'lipColor'] as const;
const SKIN_KEYS = ['skinTone', 'skinUndertone', 'skinDetailPreset'] as const;
const BODY_KEYS = ['height', 'shoulderWidth', 'waistProportion', 'hipProportion', 'armProportion', 'legProportion'] as const;
const HAIR_KEYS = ['hairstyle', 'hairColor', 'hairHighlightColor'] as const;
const MAKEUP_KEYS = [
  'makeupPreset',
  'foundationIntensity',
  'blushIntensity',
  'eyeshadowColor',
  'eyelinerIntensity',
  'mascaraIntensity',
  'lipstickColor',
] as const;
const CLOTHING_KEYS = ['outfit', 'top', 'bottom', 'footwear', 'accessories'] as const;

export type AppearanceValidation =
  | { ok: true; appearance: PlayerAppearance }
  | { ok: false; reason: string };

type Parsed<T> = { ok: true; value: T } | { ok: false; reason: string };

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value) as object | null;
  return proto === Object.prototype || proto === null;
}

function readRecord(value: unknown, label: string): Parsed<Record<string, unknown>> {
  if (!isPlainRecord(value)) return { ok: false, reason: `${label} is missing or malformed.` };
  return { ok: true, value };
}

function exactKeys(record: Record<string, unknown>, keys: readonly string[], label: string): Parsed<true> {
  const own = Object.getOwnPropertyNames(record);
  for (const key of own) {
    if (!keys.includes(key)) return { ok: false, reason: `${label} has an unexpected property "${key}".` };
  }
  for (const key of keys) {
    if (!Object.hasOwn(record, key)) return { ok: false, reason: `${label} is missing ${key}.` };
  }
  return { ok: true, value: true };
}

function readSlider(value: unknown, path: SliderPath): Parsed<number> {
  const control = sliderByPath(path);
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return { ok: false, reason: `${control.label} must be a finite number.` };
  }
  if (value < control.min || value > control.max) {
    return { ok: false, reason: `${control.label} must be between ${control.min} and ${control.max}.` };
  }
  return { ok: true, value };
}

function readColor(value: unknown, label: string): Parsed<string> {
  if (typeof value !== 'string' || !HEX_COLOR.test(value)) {
    return { ok: false, reason: `${label} must be a #rrggbb colour.` };
  }
  return { ok: true, value };
}

function readId<T extends string>(value: unknown, allowed: readonly T[], label: string): Parsed<T> {
  if (typeof value !== 'string') return { ok: false, reason: `${label} must be a known option.` };
  const match = allowed.find((option) => option === value);
  if (!match) return { ok: false, reason: `${label} must be a known option.` };
  return { ok: true, value: match };
}

function readFace(value: unknown): Parsed<FaceAppearance> {
  const record = readRecord(value, 'Face');
  if (!record.ok) return record;
  const keys = exactKeys(record.value, FACE_KEYS, 'Face');
  if (!keys.ok) return keys;
  const faceWidth = readSlider(record.value.faceWidth, 'face.faceWidth');
  if (!faceWidth.ok) return faceWidth;
  const faceLength = readSlider(record.value.faceLength, 'face.faceLength');
  if (!faceLength.ok) return faceLength;
  const jawWidth = readSlider(record.value.jawWidth, 'face.jawWidth');
  if (!jawWidth.ok) return jawWidth;
  const chinShape = readId(record.value.chinShape, CHIN_SHAPES, 'Chin shape');
  if (!chinShape.ok) return chinShape;
  const cheekboneDefinition = readSlider(record.value.cheekboneDefinition, 'face.cheekboneDefinition');
  if (!cheekboneDefinition.ok) return cheekboneDefinition;
  const foreheadProportion = readSlider(record.value.foreheadProportion, 'face.foreheadProportion');
  if (!foreheadProportion.ok) return foreheadProportion;
  return {
    ok: true,
    value: {
      faceWidth: faceWidth.value,
      faceLength: faceLength.value,
      jawWidth: jawWidth.value,
      chinShape: chinShape.value,
      cheekboneDefinition: cheekboneDefinition.value,
      foreheadProportion: foreheadProportion.value,
    },
  };
}

function readEyes(value: unknown): Parsed<EyeAppearance> {
  const record = readRecord(value, 'Eyes');
  if (!record.ok) return record;
  const keys = exactKeys(record.value, EYE_KEYS, 'Eyes');
  if (!keys.ok) return keys;
  const eyeShape = readId(record.value.eyeShape, EYE_SHAPES, 'Eye shape');
  if (!eyeShape.ok) return eyeShape;
  const eyeSize = readSlider(record.value.eyeSize, 'eyes.eyeSize');
  if (!eyeSize.ok) return eyeSize;
  const eyeSpacing = readSlider(record.value.eyeSpacing, 'eyes.eyeSpacing');
  if (!eyeSpacing.ok) return eyeSpacing;
  const eyeColor = readColor(record.value.eyeColor, 'Eye colour');
  if (!eyeColor.ok) return eyeColor;
  const eyebrowShape = readId(record.value.eyebrowShape, EYEBROW_SHAPES, 'Eyebrow shape');
  if (!eyebrowShape.ok) return eyebrowShape;
  const eyebrowColor = readColor(record.value.eyebrowColor, 'Eyebrow colour');
  if (!eyebrowColor.ok) return eyebrowColor;
  return {
    ok: true,
    value: {
      eyeShape: eyeShape.value,
      eyeSize: eyeSize.value,
      eyeSpacing: eyeSpacing.value,
      eyeColor: eyeColor.value,
      eyebrowShape: eyebrowShape.value,
      eyebrowColor: eyebrowColor.value,
    },
  };
}

function readNose(value: unknown): Parsed<NoseAppearance> {
  const record = readRecord(value, 'Nose');
  if (!record.ok) return record;
  const keys = exactKeys(record.value, NOSE_KEYS, 'Nose');
  if (!keys.ok) return keys;
  const noseWidth = readSlider(record.value.noseWidth, 'nose.noseWidth');
  if (!noseWidth.ok) return noseWidth;
  const noseLength = readSlider(record.value.noseLength, 'nose.noseLength');
  if (!noseLength.ok) return noseLength;
  const noseBridge = readSlider(record.value.noseBridge, 'nose.noseBridge');
  if (!noseBridge.ok) return noseBridge;
  const noseTipShape = readId(record.value.noseTipShape, NOSE_TIP_SHAPES, 'Nose tip shape');
  if (!noseTipShape.ok) return noseTipShape;
  return {
    ok: true,
    value: {
      noseWidth: noseWidth.value,
      noseLength: noseLength.value,
      noseBridge: noseBridge.value,
      noseTipShape: noseTipShape.value,
    },
  };
}

function readMouth(value: unknown): Parsed<MouthAppearance> {
  const record = readRecord(value, 'Mouth');
  if (!record.ok) return record;
  const keys = exactKeys(record.value, MOUTH_KEYS, 'Mouth');
  if (!keys.ok) return keys;
  const lipFullness = readSlider(record.value.lipFullness, 'mouth.lipFullness');
  if (!lipFullness.ok) return lipFullness;
  const upperLipProportion = readSlider(record.value.upperLipProportion, 'mouth.upperLipProportion');
  if (!upperLipProportion.ok) return upperLipProportion;
  const lowerLipProportion = readSlider(record.value.lowerLipProportion, 'mouth.lowerLipProportion');
  if (!lowerLipProportion.ok) return lowerLipProportion;
  const mouthWidth = readSlider(record.value.mouthWidth, 'mouth.mouthWidth');
  if (!mouthWidth.ok) return mouthWidth;
  const lipColor = readColor(record.value.lipColor, 'Lip colour');
  if (!lipColor.ok) return lipColor;
  return {
    ok: true,
    value: {
      lipFullness: lipFullness.value,
      upperLipProportion: upperLipProportion.value,
      lowerLipProportion: lowerLipProportion.value,
      mouthWidth: mouthWidth.value,
      lipColor: lipColor.value,
    },
  };
}

function readSkin(value: unknown): Parsed<SkinAppearance> {
  const record = readRecord(value, 'Skin');
  if (!record.ok) return record;
  const keys = exactKeys(record.value, SKIN_KEYS, 'Skin');
  if (!keys.ok) return keys;
  const skinTone = readColor(record.value.skinTone, 'Skin tone');
  if (!skinTone.ok) return skinTone;
  const skinUndertone = readId(record.value.skinUndertone, SKIN_UNDERTONES, 'Skin undertone');
  if (!skinUndertone.ok) return skinUndertone;
  const skinDetailPreset = readId(record.value.skinDetailPreset, SKIN_DETAILS, 'Skin detail');
  if (!skinDetailPreset.ok) return skinDetailPreset;
  return {
    ok: true,
    value: {
      skinTone: skinTone.value,
      skinUndertone: skinUndertone.value,
      skinDetailPreset: skinDetailPreset.value,
    },
  };
}

function readBody(value: unknown): Parsed<BodyAppearance> {
  const record = readRecord(value, 'Body');
  if (!record.ok) return record;
  const keys = exactKeys(record.value, BODY_KEYS, 'Body');
  if (!keys.ok) return keys;
  const height = readSlider(record.value.height, 'body.height');
  if (!height.ok) return height;
  const shoulderWidth = readSlider(record.value.shoulderWidth, 'body.shoulderWidth');
  if (!shoulderWidth.ok) return shoulderWidth;
  const waistProportion = readSlider(record.value.waistProportion, 'body.waistProportion');
  if (!waistProportion.ok) return waistProportion;
  const hipProportion = readSlider(record.value.hipProportion, 'body.hipProportion');
  if (!hipProportion.ok) return hipProportion;
  const armProportion = readSlider(record.value.armProportion, 'body.armProportion');
  if (!armProportion.ok) return armProportion;
  const legProportion = readSlider(record.value.legProportion, 'body.legProportion');
  if (!legProportion.ok) return legProportion;
  return {
    ok: true,
    value: {
      height: height.value,
      shoulderWidth: shoulderWidth.value,
      waistProportion: waistProportion.value,
      hipProportion: hipProportion.value,
      armProportion: armProportion.value,
      legProportion: legProportion.value,
    },
  };
}

function readHair(value: unknown): Parsed<HairAppearance> {
  const record = readRecord(value, 'Hair');
  if (!record.ok) return record;
  const keys = exactKeys(record.value, HAIR_KEYS, 'Hair');
  if (!keys.ok) return keys;
  const hairstyle = readId(record.value.hairstyle, HAIRSTYLES, 'Hairstyle');
  if (!hairstyle.ok) return hairstyle;
  const hairColor = readColor(record.value.hairColor, 'Hair colour');
  if (!hairColor.ok) return hairColor;
  const hairHighlightColor = readColor(record.value.hairHighlightColor, 'Hair highlight colour');
  if (!hairHighlightColor.ok) return hairHighlightColor;
  return {
    ok: true,
    value: {
      hairstyle: hairstyle.value,
      hairColor: hairColor.value,
      hairHighlightColor: hairHighlightColor.value,
    },
  };
}

function readMakeup(value: unknown): Parsed<MakeupAppearance> {
  const record = readRecord(value, 'Makeup');
  if (!record.ok) return record;
  const keys = exactKeys(record.value, MAKEUP_KEYS, 'Makeup');
  if (!keys.ok) return keys;
  const makeupPreset = readId(record.value.makeupPreset, MAKEUP_PRESETS, 'Makeup preset');
  if (!makeupPreset.ok) return makeupPreset;
  const foundationIntensity = readSlider(record.value.foundationIntensity, 'makeup.foundationIntensity');
  if (!foundationIntensity.ok) return foundationIntensity;
  const blushIntensity = readSlider(record.value.blushIntensity, 'makeup.blushIntensity');
  if (!blushIntensity.ok) return blushIntensity;
  const eyeshadowColor = readColor(record.value.eyeshadowColor, 'Eyeshadow colour');
  if (!eyeshadowColor.ok) return eyeshadowColor;
  const eyelinerIntensity = readSlider(record.value.eyelinerIntensity, 'makeup.eyelinerIntensity');
  if (!eyelinerIntensity.ok) return eyelinerIntensity;
  const mascaraIntensity = readSlider(record.value.mascaraIntensity, 'makeup.mascaraIntensity');
  if (!mascaraIntensity.ok) return mascaraIntensity;
  const lipstickColor = readColor(record.value.lipstickColor, 'Lipstick colour');
  if (!lipstickColor.ok) return lipstickColor;
  return {
    ok: true,
    value: {
      makeupPreset: makeupPreset.value,
      foundationIntensity: foundationIntensity.value,
      blushIntensity: blushIntensity.value,
      eyeshadowColor: eyeshadowColor.value,
      eyelinerIntensity: eyelinerIntensity.value,
      mascaraIntensity: mascaraIntensity.value,
      lipstickColor: lipstickColor.value,
    },
  };
}

function readAccessories(value: unknown): Parsed<AccessoryId[]> {
  if (!Array.isArray(value)) return { ok: false, reason: 'Accessories must be a list.' };
  if (Object.getOwnPropertyNames(value).some((key) => key !== 'length' && !/^\d+$/.test(key))) {
    return { ok: false, reason: 'Accessories must be a list.' };
  }
  if (value.length > MAX_ACCESSORIES) {
    return { ok: false, reason: `Accessories are limited to ${MAX_ACCESSORIES}.` };
  }
  const accessories: AccessoryId[] = [];
  for (const entry of value) {
    const id = readId(entry, ACCESSORY_IDS, 'Accessory');
    if (!id.ok) return id;
    if (accessories.includes(id.value)) return { ok: false, reason: 'Accessory ids must be unique.' };
    accessories.push(id.value);
  }
  return { ok: true, value: accessories };
}

function readClothing(value: unknown): Parsed<ClothingAppearance> {
  const record = readRecord(value, 'Clothing');
  if (!record.ok) return record;
  const keys = exactKeys(record.value, CLOTHING_KEYS, 'Clothing');
  if (!keys.ok) return keys;
  const outfit = readId(record.value.outfit, OUTFITS, 'Outfit');
  if (!outfit.ok) return outfit;
  const top = readId(record.value.top, TOPS, 'Top');
  if (!top.ok) return top;
  const bottom = readId(record.value.bottom, BOTTOMS, 'Bottom');
  if (!bottom.ok) return bottom;
  const footwear = readId(record.value.footwear, FOOTWEAR, 'Footwear');
  if (!footwear.ok) return footwear;
  const accessories = readAccessories(record.value.accessories);
  if (!accessories.ok) return accessories;
  return {
    ok: true,
    value: {
      outfit: outfit.value,
      top: top.value,
      bottom: bottom.value,
      footwear: footwear.value,
      accessories: accessories.value,
    },
  };
}

/**
 * Check an untrusted appearance and return a new object.
 * Unknown properties, unknown ids, and non-finite numbers fail.
 * The input is left unchanged.
 */
export function validatePlayerAppearance(value: unknown): AppearanceValidation {
  const record = readRecord(value, 'Appearance');
  if (!record.ok) return record;
  const keys = exactKeys(record.value, APPEARANCE_KEYS, 'Appearance');
  if (!keys.ok) return keys;
  const face = readFace(record.value.face);
  if (!face.ok) return face;
  const eyes = readEyes(record.value.eyes);
  if (!eyes.ok) return eyes;
  const nose = readNose(record.value.nose);
  if (!nose.ok) return nose;
  const mouth = readMouth(record.value.mouth);
  if (!mouth.ok) return mouth;
  const skin = readSkin(record.value.skin);
  if (!skin.ok) return skin;
  const body = readBody(record.value.body);
  if (!body.ok) return body;
  const hair = readHair(record.value.hair);
  if (!hair.ok) return hair;
  const makeup = readMakeup(record.value.makeup);
  if (!makeup.ok) return makeup;
  const clothing = readClothing(record.value.clothing);
  if (!clothing.ok) return clothing;
  return {
    ok: true,
    appearance: {
      face: face.value,
      eyes: eyes.value,
      nose: nose.value,
      mouth: mouth.value,
      skin: skin.value,
      body: body.value,
      hair: hair.value,
      makeup: makeup.value,
      clothing: clothing.value,
    },
  };
}
