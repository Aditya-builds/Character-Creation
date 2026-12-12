import {
  CHARACTER_SPECIFICATION_VERSION,
  SCULPT_PARAMETER_IDS,
  SCULPT_PARAMETERS,
  isSculptParameterId,
  type SculptParameterId,
} from './parameters';
import {
  SKIN_SETTING_IDS,
  clampUnit,
  defaultSkin,
  isBeautyPlacement,
  isSkinUndertone,
  skinToneInRange,
  type SkinSettings,
  type SkinSettingId,
} from './skin';

/** Plain character data. No Three.js objects, DOM nodes, or morph target names. */
export type CharacterSpecification = {
  version: typeof CHARACTER_SPECIFICATION_VERSION;
  name: string;
  sculpt: Record<SculptParameterId, number>;
  skin: SkinSettings;
};

export type SpecificationResult =
  | { ok: true; specification: CharacterSpecification }
  | { ok: false; reason: string };

export const CHARACTER_NAME_LIMIT = 80;

const DOCUMENT_KEYS = ['version', 'name', 'sculpt', 'skin'] as const;
const SKIN_KEYS = SKIN_SETTING_IDS;

export function neutralSculpt(): Record<SculptParameterId, number> {
  const sculpt = {} as Record<SculptParameterId, number>;
  for (const id of SCULPT_PARAMETER_IDS) sculpt[id] = SCULPT_PARAMETERS[id].neutral;
  return sculpt;
}

export function createDefaultSpecification(name = 'New character'): CharacterSpecification {
  return {
    version: CHARACTER_SPECIFICATION_VERSION,
    name,
    sculpt: neutralSculpt(),
    skin: defaultSkin(),
  };
}

export function cloneSpecification(specification: CharacterSpecification): CharacterSpecification {
  return {
    version: specification.version,
    name: specification.name,
    sculpt: { ...specification.sculpt },
    skin: { ...specification.skin },
  };
}

export function clampSculptValue(value: number): number {
  if (!Number.isFinite(value)) return SCULPT_PARAMETERS.eyeHeight.neutral;
  return Math.min(1, Math.max(0, value));
}

export function withSculpt(specification: CharacterSpecification, id: SculptParameterId, value: number): CharacterSpecification {
  const next = cloneSpecification(specification);
  next.sculpt[id] = clampSculptValue(value);
  return next;
}

export function withNeutralParameter(specification: CharacterSpecification, id: SculptParameterId): CharacterSpecification {
  return withSculpt(specification, id, SCULPT_PARAMETERS[id].neutral);
}

export function withSkin(specification: CharacterSpecification, skin: SkinSettings): CharacterSpecification {
  const next = cloneSpecification(specification);
  next.skin = {
    tone: skin.tone,
    undertone: skin.undertone,
    freckleIntensity: clampUnit(skin.freckleIntensity, defaultSkin().freckleIntensity),
    freckleSize: clampUnit(skin.freckleSize, defaultSkin().freckleSize),
    beautyPlacement: skin.beautyPlacement,
    beautyIntensity: clampUnit(skin.beautyIntensity, defaultSkin().beautyIntensity),
  };
  return next;
}

export function withNeutralSkinSetting(specification: CharacterSpecification, id: SkinSettingId): CharacterSpecification {
  return withSkin(specification, { ...specification.skin, [id]: defaultSkin()[id] });
}

export function specificationsMatch(left: CharacterSpecification, right: CharacterSpecification): boolean {
  if (left.version !== right.version || left.name !== right.name) return false;
  const sculptMatches = SCULPT_PARAMETER_IDS.every((id) => left.sculpt[id] === right.sculpt[id]);
  const skinMatches = SKIN_SETTING_IDS.every((id) => left.skin[id] === right.skin[id]);
  return sculptMatches && skinMatches;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value) as object | null;
  return proto === Object.prototype || proto === null;
}

/** Validate an untrusted character specification. Does not mutate the input. */
export function validateCharacterSpecification(value: unknown): SpecificationResult {
  if (!isPlainRecord(value)) return { ok: false, reason: 'Character specification is missing or malformed.' };
  const own = Object.getOwnPropertyNames(value);
  for (const key of own) {
    if (!DOCUMENT_KEYS.includes(key as (typeof DOCUMENT_KEYS)[number])) {
      return { ok: false, reason: `Character specification has an unexpected property "${key}".` };
    }
  }
  for (const key of DOCUMENT_KEYS) {
    if (!Object.hasOwn(value, key)) return { ok: false, reason: `Character specification is missing ${key}.` };
  }
  if (value.version !== CHARACTER_SPECIFICATION_VERSION) {
    return { ok: false, reason: 'Character specification version is unsupported.' };
  }
  if (typeof value.name !== 'string') return { ok: false, reason: 'Character name must be a string.' };
  const name = value.name.trim();
  if (name.length < 1 || name.length > CHARACTER_NAME_LIMIT) {
    return { ok: false, reason: `Character name must be 1–${CHARACTER_NAME_LIMIT} characters.` };
  }
  if (!isPlainRecord(value.sculpt)) return { ok: false, reason: 'Character sculpt data is missing or malformed.' };
  const sculptKeys = Object.getOwnPropertyNames(value.sculpt);
  for (const key of sculptKeys) {
    if (!isSculptParameterId(key)) return { ok: false, reason: `Unknown sculpt parameter "${key}".` };
  }
  for (const id of SCULPT_PARAMETER_IDS) {
    if (!Object.hasOwn(value.sculpt, id)) return { ok: false, reason: `Character sculpt data is missing ${id}.` };
    const weight = value.sculpt[id];
    if (typeof weight !== 'number' || !Number.isFinite(weight)) {
      return { ok: false, reason: `${id} must be a finite number.` };
    }
    if (weight < 0 || weight > 1) return { ok: false, reason: `${id} must be between 0 and 1.` };
  }
  const sculpt = {} as Record<SculptParameterId, number>;
  for (const id of SCULPT_PARAMETER_IDS) sculpt[id] = value.sculpt[id] as number;
  if (!isPlainRecord(value.skin)) return { ok: false, reason: 'Character skin data is missing or malformed.' };
  const skinKeys = Object.getOwnPropertyNames(value.skin);
  for (const key of skinKeys) {
    if (!SKIN_KEYS.includes(key as SkinSettingId)) return { ok: false, reason: `Unknown skin property "${key}".` };
  }
  for (const key of SKIN_KEYS) {
    if (!Object.hasOwn(value.skin, key)) return { ok: false, reason: `Character skin data is missing ${key}.` };
  }
  const tone = value.skin.tone;
  if (typeof tone !== 'string' || !skinToneInRange(tone)) {
    return { ok: false, reason: 'Skin tone must be a natural skin colour.' };
  }
  const normalizedTone = tone.trim().toLowerCase();
  if (!isSkinUndertone(value.skin.undertone)) return { ok: false, reason: 'Skin undertone is unsupported.' };
  if (!isBeautyPlacement(value.skin.beautyPlacement)) return { ok: false, reason: 'Beauty mark placement is unsupported.' };
  for (const key of ['freckleIntensity', 'freckleSize', 'beautyIntensity'] as const) {
    const amount = value.skin[key];
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0 || amount > 1) {
      return { ok: false, reason: `${key} must be between 0 and 1.` };
    }
  }
  const skin: SkinSettings = {
    tone: normalizedTone,
    undertone: value.skin.undertone,
    freckleIntensity: value.skin.freckleIntensity as number,
    freckleSize: value.skin.freckleSize as number,
    beautyPlacement: value.skin.beautyPlacement,
    beautyIntensity: value.skin.beautyIntensity as number,
  };
  return {
    ok: true,
    specification: { version: CHARACTER_SPECIFICATION_VERSION, name, sculpt, skin },
  };
}
