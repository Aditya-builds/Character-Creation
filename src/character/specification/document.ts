import {
  CHARACTER_SPECIFICATION_VERSION,
  SCULPT_PARAMETER_IDS,
  SCULPT_PARAMETERS,
  isSculptParameterId,
  type SculptParameterId,
} from './parameters';

/** Plain character data. No Three.js objects, DOM nodes, or morph target names. */
export type CharacterSpecification = {
  version: typeof CHARACTER_SPECIFICATION_VERSION;
  name: string;
  sculpt: Record<SculptParameterId, number>;
};

export type SpecificationResult =
  | { ok: true; specification: CharacterSpecification }
  | { ok: false; reason: string };

export const CHARACTER_NAME_LIMIT = 80;

const DOCUMENT_KEYS = ['version', 'name', 'sculpt'] as const;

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
  };
}

export function cloneSpecification(specification: CharacterSpecification): CharacterSpecification {
  return {
    version: specification.version,
    name: specification.name,
    sculpt: { ...specification.sculpt },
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

export function specificationsMatch(left: CharacterSpecification, right: CharacterSpecification): boolean {
  if (left.version !== right.version || left.name !== right.name) return false;
  return SCULPT_PARAMETER_IDS.every((id) => left.sculpt[id] === right.sculpt[id]);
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
  return {
    ok: true,
    specification: { version: CHARACTER_SPECIFICATION_VERSION, name, sculpt },
  };
}
