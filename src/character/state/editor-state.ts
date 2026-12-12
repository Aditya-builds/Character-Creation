import {
  SCULPT_PARAMETERS,
  sculptIdsInCategory,
  type EditorCategory,
  type SculptParameterId,
} from '../specification/parameters';
import {
  cloneSpecification,
  createDefaultSpecification,
  specificationsMatch,
  withNeutralParameter,
  withNeutralSkinSetting,
  withNeutralHairSetting,
  withNeutralClothingSetting,
  withSculpt,
  withSkin,
  withHair,
  withClothing,
  type CharacterSpecification,
} from '../specification/document';
import { clampSkinTone, type SkinSettingId, type SkinSettings } from '../specification/skin';
import type { HairSettingId, HairSettings } from '../specification/hair';
import { equipBottom, equipOutfit, equipTop, type ClothingSettingId, type ClothingSettings } from '../specification/clothing';

const HISTORY_LIMIT = 40;

export type EditorState = {
  specification: CharacterSpecification;
  category: EditorCategory;
  history: CharacterSpecification[];
  future: CharacterSpecification[];
};

export function createEditorState(): EditorState {
  return {
    specification: createDefaultSpecification(),
    category: 'face',
    history: [],
    future: [],
  };
}

export function canUndo(state: EditorState): boolean {
  return state.history.length > 0;
}

export function canRedo(state: EditorState): boolean {
  return state.future.length > 0;
}

export function selectCategory(state: EditorState, category: EditorCategory): EditorState {
  if (state.category === category) return state;
  return { ...state, category };
}

function remember(state: EditorState, next: CharacterSpecification): EditorState {
  if (specificationsMatch(state.specification, next)) return state;
  return {
    ...state,
    specification: next,
    history: [...state.history, cloneSpecification(state.specification)].slice(-HISTORY_LIMIT),
    future: [],
  };
}

/** Live sculpt update. History is recorded separately when the gesture ends. */
export function previewSculpt(state: EditorState, id: SculptParameterId, value: number): EditorState {
  const next = withSculpt(state.specification, id, value);
  if (specificationsMatch(state.specification, next)) return state;
  return { ...state, specification: next };
}

/** Store the specification from the start of a gesture, if the preview changed it. */
export function commitPreview(state: EditorState, before: CharacterSpecification): EditorState {
  if (specificationsMatch(state.specification, before)) return state;
  return {
    ...state,
    history: [...state.history, cloneSpecification(before)].slice(-HISTORY_LIMIT),
    future: [],
  };
}

export function commitName(state: EditorState, name: string): EditorState {
  const trimmed = name.trim().slice(0, 80);
  const nextName = trimmed.length > 0 ? trimmed : state.specification.name;
  if (nextName === state.specification.name) return state;
  const next = cloneSpecification(state.specification);
  next.name = nextName;
  return remember(state, next);
}

export function previewSkin(state: EditorState, patch: Partial<SkinSettings>): EditorState {
  const skin = { ...state.specification.skin, ...patch };
  if (patch.tone !== undefined) skin.tone = clampSkinTone(patch.tone);
  const next = withSkin(state.specification, skin);
  if (specificationsMatch(state.specification, next)) return state;
  return { ...state, specification: next };
}

export function resetParameter(state: EditorState, id: SculptParameterId): EditorState {
  return remember(state, withNeutralParameter(state.specification, id));
}

export function resetSkinSetting(state: EditorState, id: SkinSettingId): EditorState {
  return remember(state, withNeutralSkinSetting(state.specification, id));
}

export function previewHair(state: EditorState, patch: Partial<HairSettings>): EditorState {
  const next = withHair(state.specification, { ...state.specification.hair, ...patch });
  if (specificationsMatch(state.specification, next)) return state;
  return { ...state, specification: next };
}

export function resetHairSetting(state: EditorState, id: HairSettingId): EditorState {
  return remember(state, withNeutralHairSetting(state.specification, id));
}

export function previewClothing(state: EditorState, patch: Partial<ClothingSettings>): EditorState {
  const next = withClothing(state.specification, { ...state.specification.clothing, ...patch });
  if (specificationsMatch(state.specification, next)) return state;
  return { ...state, specification: next };
}

export function equipClothingTop(state: EditorState, top: ClothingSettings['top']): EditorState {
  return { ...state, specification: withClothing(state.specification, equipTop(state.specification.clothing, top)) };
}

export function equipClothingBottom(state: EditorState, bottom: ClothingSettings['bottom']): EditorState {
  return { ...state, specification: withClothing(state.specification, equipBottom(state.specification.clothing, bottom)) };
}

export function equipClothingOutfit(state: EditorState, outfit: ClothingSettings['outfit']): EditorState {
  return { ...state, specification: withClothing(state.specification, equipOutfit(state.specification.clothing, outfit)) };
}

export function resetClothingSetting(state: EditorState, id: ClothingSettingId): EditorState {
  return remember(state, withNeutralClothingSetting(state.specification, id));
}

export function resetCategory(state: EditorState, category: EditorCategory): EditorState {
  let next = state.specification;
  for (const id of sculptIdsInCategory(category)) {
    next = withNeutralParameter(next, id);
  }
  const defaults = createDefaultSpecification();
  if (category === 'skin') next = withSkin(next, defaults.skin);
  if (category === 'hair') next = withHair(next, defaults.hair);
  if (category === 'clothing') next = withClothing(next, defaults.clothing);
  return remember(state, next);
}

/** Return every sculpt control to neutral. The name is kept. Authored model macros are not stored here. */
export function resetCharacter(state: EditorState): EditorState {
  const next = createDefaultSpecification(state.specification.name);
  return remember(state, next);
}

export function undo(state: EditorState): EditorState {
  const previous = state.history[state.history.length - 1];
  if (!previous) return state;
  return {
    category: state.category,
    specification: cloneSpecification(previous),
    history: state.history.slice(0, -1),
    future: [...state.future, cloneSpecification(state.specification)],
  };
}

export function redo(state: EditorState): EditorState {
  const next = state.future[state.future.length - 1];
  if (!next) return state;
  return {
    category: state.category,
    specification: cloneSpecification(next),
    history: [...state.history, cloneSpecification(state.specification)],
    future: state.future.slice(0, -1),
  };
}

export function replaceSculptValues(state: EditorState, values: Partial<Record<SculptParameterId, number>>): EditorState {
  let next = state.specification;
  for (const id of Object.keys(values) as SculptParameterId[]) {
    const value = values[id];
    if (value === undefined) continue;
    next = withSculpt(next, id, value);
  }
  if (specificationsMatch(state.specification, next)) return state;
  return { ...state, specification: next };
}

export function parameterIsNeutral(state: EditorState, id: SculptParameterId): boolean {
  return state.specification.sculpt[id] === SCULPT_PARAMETERS[id].neutral;
}
