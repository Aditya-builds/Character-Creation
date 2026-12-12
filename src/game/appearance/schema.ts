import type { PlayerAppearance } from './types';
import { validatePlayerAppearance } from './validate';

/** Current on-disk shape of an appearance document. Bump this when the shape changes. */
export const APPEARANCE_SCHEMA_VERSION = 1;

export type AppearanceDocument = {
  version: typeof APPEARANCE_SCHEMA_VERSION;
  appearance: PlayerAppearance;
};

export type AppearanceDocumentResult =
  | { ok: true; document: AppearanceDocument; migrated: boolean }
  | { ok: false; reason: string };

const DOCUMENT_KEYS = ['version', 'appearance'] as const;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value) as object | null;
  return proto === Object.prototype || proto === null;
}

/**
 * Entry point for future appearance documents.
 * Version 1 is current and passes through unchanged.
 * When a version 2 exists, translate older documents into version 1 here
 * without mutating the input, then let validation accept the result.
 * Unknown versions are left as-is so validation can reject them.
 */
export function migrateAppearance(value: unknown): { value: unknown; migrated: boolean } {
  if (!isPlainRecord(value) || value.version !== APPEARANCE_SCHEMA_VERSION) {
    return { value, migrated: false };
  }
  return { value, migrated: false };
}

function documentKeys(record: Record<string, unknown>): { ok: false; reason: string } | null {
  const own = Object.getOwnPropertyNames(record);
  for (const key of own) {
    if (!DOCUMENT_KEYS.includes(key as (typeof DOCUMENT_KEYS)[number])) {
      return { ok: false, reason: `Appearance document has an unexpected property "${key}".` };
    }
  }
  for (const key of DOCUMENT_KEYS) {
    if (!Object.hasOwn(record, key)) {
      return { ok: false, reason: `Appearance document is missing ${key}.` };
    }
  }
  return null;
}

/** Validate a versioned appearance document from untrusted JSON. */
export function validateAppearanceDocument(value: unknown): AppearanceDocumentResult {
  const migrated = migrateAppearance(value);
  if (!isPlainRecord(migrated.value)) {
    return { ok: false, reason: 'Appearance document is missing or malformed.' };
  }
  const keys = documentKeys(migrated.value);
  if (keys) return keys;
  if (migrated.value.version !== APPEARANCE_SCHEMA_VERSION) {
    return { ok: false, reason: 'Appearance schema version is unsupported.' };
  }
  const appearance = validatePlayerAppearance(migrated.value.appearance);
  if (!appearance.ok) return appearance;
  return {
    ok: true,
    migrated: migrated.migrated,
    document: {
      version: APPEARANCE_SCHEMA_VERSION,
      appearance: appearance.appearance,
    },
  };
}
