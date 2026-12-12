import { validatePlayerAppearance } from './game/appearance/validate';
import { DEFAULT_PLAYER_APPEARANCE } from './game/appearance/defaults';
import { describeSupport } from './character/model-adapters/adapter';
import { adapterForModel } from './character/model-adapters/mpfb-test-female';
import type { ModelAdapter } from './character/model-adapters/adapter';
import type { MorphSurface } from './character/model-adapters/surface';
import { renderDebugPanel } from './character/controls/debug-panel';
import { renderCategoryPanel, syncSculptInputs } from './character/controls/panel';
import { renderSkinPanel } from './character/controls/skin-panel';
import { renderHairPanel } from './character/controls/hair-panel';
import { renderClothingPanel } from './character/controls/clothing-panel';
import { controlsForCategory, type SculptAvailability, type SkinAvailability } from './character/controls/sections';
import {
  canRedo,
  canUndo,
  commitName,
  commitPreview,
  createEditorState,
  previewSculpt,
  previewSkin,
  previewHair,
  equipClothingTop,
  equipClothingBottom,
  equipClothingOutfit,
  previewClothing,
  redo,
  replaceSculptValues,
  resetCategory,
  resetCharacter,
  resetParameter,
  resetSkinSetting,
  resetHairSetting,
  resetClothingSetting,
  selectCategory,
  undo,
  type EditorState,
} from './character/state/editor-state';
import {
  EDITOR_CATEGORIES,
  SCULPT_PARAMETER_IDS,
  type EditorCategory,
  type SculptParameterId,
} from './character/specification/parameters';
import type { CharacterSpecification } from './character/specification/document';
import type { SkinSettings } from './character/specification/skin';
import type { HairSettings } from './character/specification/hair';
import type { ClothingSettings } from './character/specification/clothing';
import { mountCharacterViewer, type ViewerHandle } from './rendering/character-viewer';
import './style.css';

const root = document.querySelector('#app');
if (!root) throw new Error('Missing #app');

const checked = validatePlayerAppearance(DEFAULT_PLAYER_APPEARANCE);
let state: EditorState = createEditorState();
let adapter: ModelAdapter = adapterForModel('mpfb-test-female');
let surface: MorphSurface | null = null;
let viewer: ViewerHandle | null = null;
let loaded = false;
let loadError: string | null = null;
let currentView: 'body' | 'front' | 'face' | 'side' | 'rear' | null = null;
let gestureBefore: CharacterSpecification | null = null;
let morphNames: string[] = [];
let skinSupport: SkinAvailability = { available: false, reason: 'The character is still loading.' };

const app = document.createElement('div');
app.className = 'app';

const topbar = document.createElement('header');
topbar.className = 'topbar';
const brand = document.createElement('div');
brand.className = 'brand';
const title = document.createElement('h1');
title.textContent = 'Character Creation';
const modelStatus = document.createElement('p');
modelStatus.className = 'model-status';
modelStatus.textContent = checked.ok ? 'Loading character' : 'Appearance record invalid';
brand.append(title, modelStatus);

const nameField = document.createElement('label');
nameField.className = 'name-field';
const nameCaption = document.createElement('span');
nameCaption.textContent = 'Character';
const nameInput = document.createElement('input');
nameInput.type = 'text';
nameInput.maxLength = 80;
nameInput.value = state.specification.name;
nameInput.setAttribute('aria-label', 'Character name');
nameField.append(nameCaption, nameInput);

const actions = document.createElement('div');
actions.className = 'top-actions';
const newButton = actionButton('New', true, 'Not built yet');
const saveButton = actionButton('Save', true, 'Not built yet');
const undoButton = actionButton('Undo', true);
const redoButton = actionButton('Redo', true);
const debugButton = actionButton('Debug', true);
actions.append(newButton, saveButton, undoButton, redoButton, debugButton);
topbar.append(brand, nameField, actions);

const workspace = document.createElement('div');
workspace.className = 'workspace';

const nav = document.createElement('nav');
nav.className = 'nav';
nav.setAttribute('aria-label', 'Character categories');
const categoryButtons = new Map<EditorCategory, HTMLButtonElement>();
for (const category of EDITOR_CATEGORIES) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = category.label;
  button.addEventListener('click', () => chooseCategory(category.id));
  categoryButtons.set(category.id, button);
  nav.append(button);
}

const viewport = document.createElement('section');
viewport.className = 'viewport';
viewport.setAttribute('aria-label', 'Character viewport');
const canvas = document.createElement('canvas');
const overlay = document.createElement('p');
overlay.className = 'overlay';
overlay.textContent = checked.ok ? 'Loading the character…' : 'The default appearance must validate before the model is shown.';
if (!checked.ok) overlay.classList.add('error');
const dock = document.createElement('div');
dock.className = 'dock';
const hint = document.createElement('p');
hint.className = 'hint';
hint.textContent = 'Drag to rotate · Scroll to zoom · Right-drag to pan';
const viewbar = document.createElement('div');
viewbar.className = 'viewbar';
const viewButtons: { id: 'body' | 'front' | 'face' | 'side' | 'rear'; label: string; run: () => void }[] = [
  { id: 'body', label: 'Full body', run: () => viewer?.showBody() },
  { id: 'face', label: 'Face', run: () => viewer?.showFace() },
  { id: 'front', label: 'Front', run: () => viewer?.showFront() },
  { id: 'side', label: 'Side', run: () => viewer?.showSide() },
  { id: 'rear', label: 'Rear', run: () => viewer?.showRear() },
];
const viewButtonElements: HTMLButtonElement[] = [];
for (const view of viewButtons) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = view.label;
  button.disabled = true;
  button.dataset.view = view.id;
  button.addEventListener('click', () => {
    view.run();
    currentView = view.id;
    paintViews();
  });
  viewButtonElements.push(button);
  viewbar.append(button);
}
const resetView = document.createElement('button');
resetView.type = 'button';
resetView.textContent = 'Reset';
resetView.disabled = true;
resetView.addEventListener('click', () => {
  viewer?.resetCamera();
  currentView = 'body';
  paintViews();
});
viewbar.append(resetView);
dock.append(hint, viewbar);
viewport.append(canvas, overlay, dock);

const inspector = document.createElement('aside');
inspector.className = 'inspector';
inspector.setAttribute('aria-label', 'Customisation');

workspace.append(nav, viewport, inspector);
app.append(topbar, workspace);

const debugDialog = document.createElement('dialog');
debugDialog.className = 'debug';
const debugBar = document.createElement('div');
debugBar.className = 'debug-bar';
const closeDebug = document.createElement('button');
closeDebug.type = 'button';
closeDebug.textContent = 'Close';
closeDebug.addEventListener('click', () => debugDialog.close());
debugBar.append(closeDebug);
const debugRoot = document.createElement('div');
debugDialog.append(debugBar, debugRoot);

root.append(app, debugDialog);
paint();

nameInput.addEventListener('change', () => {
  state = commitName(state, nameInput.value);
  nameInput.value = state.specification.name;
  paintHistory();
});

undoButton.addEventListener('click', () => applyHistory(undo(state)));
redoButton.addEventListener('click', () => applyHistory(redo(state)));
debugButton.addEventListener('click', openDebug);

window.addEventListener('keydown', (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z') return;
  if (event.target instanceof HTMLInputElement && event.target.type === 'text') return;
  event.preventDefault();
  applyHistory(event.shiftKey ? redo(state) : undo(state));
});

if (checked.ok) {
  viewer = mountCharacterViewer(viewport, canvas, (character) => {
    loaded = true;
    overlay.hidden = true;
    adapter = adapterForModel(character.modelId);
    surface = {
      has: (name) => viewer?.hasMorph(name) ?? false,
      get: (name) => viewer?.readMorph(name) ?? 0,
      set: (name, value) => viewer?.setMorph(name, value),
    };
    morphNames = character.morphNames;
    skinSupport = character.modelId === 'mpfb-test-female' && !character.usedFallback
      ? { available: true, reason: null }
      : { available: false, reason: 'This model has no painted skin texture, so skin tone, undertone, freckles, and beauty marks are unavailable.' };
    adapter.applyAll(surface, state.specification);
    applyLook();
    viewer?.syncFigure(state.specification.sculpt, true);
    modelStatus.textContent = character.usedFallback ? `${character.modelLabel} · fallback` : character.modelLabel;
    for (const button of viewButtonElements) button.disabled = false;
    resetView.disabled = false;
    debugButton.disabled = false;
    currentView = 'body';
    paint();
  }, (message) => {
    loadError = message;
    overlay.textContent = message;
    overlay.classList.add('error');
    modelStatus.textContent = 'Character model failed to load';
    paint();
  }, () => {
    currentView = null;
    paintViews();
  });
}

window.addEventListener('pagehide', () => viewer?.dispose());

function actionButton(label: string, disabled: boolean, title?: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.disabled = disabled;
  if (title) button.title = title;
  return button;
}

function availability(): SculptAvailability {
  return {
    available(id) {
      if (!loaded || !surface) return false;
      return describeSupport(adapter, surface, id).available;
    },
    reason(id) {
      if (loadError) return loadError;
      if (!checked.ok) return 'The model was not loaded because the default appearance record is invalid.';
      if (!surface) return 'The character is still loading.';
      return describeSupport(adapter, surface, id).reason;
    },
  };
}

function paint(): void {
  paintNav();
  paintPanel();
  paintHistory();
  paintViews();
}

function paintNav(): void {
  for (const [id, button] of categoryButtons) {
    const selected = id === state.category;
    button.setAttribute('aria-pressed', selected ? 'true' : 'false');
  }
}

function paintPanel(): void {
  const panel = controlsForCategory(state.category, availability(), skinSupport);
  if (panel.skin) {
    renderSkinPanel(inspector, panel, state.specification.skin, {
      onBegin: beginGesture,
      onTone: (tone) => updateSkin({ tone }),
      onCommit: () => {
        commitGesture();
        paint();
      },
      onUndertone: (undertone) => commitSkin({ undertone }),
      onFreckleIntensity: (freckleIntensity) => updateSkin({ freckleIntensity }),
      onFreckleSize: (freckleSize) => updateSkin({ freckleSize }),
      onBeautyPlacement: (beautyPlacement) => commitSkin({ beautyPlacement }),
      onBeautyIntensity: (beautyIntensity) => updateSkin({ beautyIntensity }),
      onResetSetting: (id) => {
        gestureBefore = null;
        state = resetSkinSetting(state, id);
        applyLook();
        paint();
      },
      onResetCategory: () => {
        gestureBefore = null;
        state = resetCategory(state, 'skin');
        applyLook();
        paint();
      },
      onResetCharacter: resetWholeCharacter,
    });
    return;
  }
  if (panel.hair) {
    renderHairPanel(inspector, panel, state.specification.hair, {
      onBegin: beginGesture,
      onStyle: (style) => commitHair({ style }),
      onColor: (color) => updateHair({ color }),
      onHighlight: (highlight) => updateHair({ highlight }),
      onHighlightAmount: (highlightAmount) => updateHair({ highlightAmount }),
      onCommit: () => {
        commitGesture();
        paint();
      },
      onResetSetting: (id) => {
        gestureBefore = null;
        state = resetHairSetting(state, id);
        applyLook();
        paint();
      },
      onResetCategory: () => {
        gestureBefore = null;
        state = resetCategory(state, 'hair');
        applyLook();
        paint();
      },
      onResetCharacter: resetWholeCharacter,
    });
    return;
  }
  if (panel.clothing) {
    renderClothingPanel(inspector, panel, state.specification.clothing, {
      onBegin: beginGesture,
      onTop: (top) => commitWorn(equipClothingTop(state, top)),
      onBottom: (bottom) => commitWorn(equipClothingBottom(state, bottom)),
      onOutfit: (outfit) => commitWorn(equipClothingOutfit(state, outfit)),
      onTopColor: (topColor) => updateClothing({ topColor }),
      onBottomColor: (bottomColor) => updateClothing({ bottomColor }),
      onOutfitColor: (outfitColor) => updateClothing({ outfitColor }),
      onCommit: () => {
        commitGesture();
        paint();
      },
      onResetSetting: (id) => {
        gestureBefore = null;
        state = resetClothingSetting(state, id);
        applyLook();
        paint();
      },
      onResetCategory: () => {
        gestureBefore = null;
        state = resetCategory(state, 'clothing');
        applyLook();
        paint();
      },
      onResetCharacter: resetWholeCharacter,
    });
    return;
  }
  renderCategoryPanel(inspector, panel, state.specification.sculpt, {
    onBegin: beginGesture,
    onInput: (id, value) => {
      state = previewSculpt(state, id, value);
      if (surface) adapter.applyParameter(surface, id, state.specification.sculpt[id]);
      viewer?.syncFigure(state.specification.sculpt, id === 'height');
    },
    onCommit: commitGesture,
    onResetParameter: (id) => {
      gestureBefore = null;
      state = resetParameter(state, id);
      if (surface) adapter.applyParameter(surface, id, state.specification.sculpt[id]);
      viewer?.syncFigure(state.specification.sculpt, id === 'height');
      paint();
    },
    onResetCategory: () => {
      gestureBefore = null;
      state = resetCategory(state, state.category);
      if (surface) adapter.applyAll(surface, state.specification);
      viewer?.syncFigure(state.specification.sculpt, state.category === 'body');
      paint();
    },
    onResetCharacter: resetWholeCharacter,
  });
}

function beginGesture(): void {
  if (!gestureBefore) gestureBefore = state.specification;
}

function commitGesture(): void {
  if (gestureBefore) state = commitPreview(state, gestureBefore);
  gestureBefore = null;
  paintHistory();
}

function applyLook(): void {
  viewer?.applySkin(state.specification.skin);
  viewer?.applyWardrobe(state.specification.hair, state.specification.clothing);
}

function updateHair(patch: Partial<HairSettings>): void {
  state = previewHair(state, patch);
  applyLook();
}

function commitHair(patch: Partial<HairSettings>): void {
  gestureBefore = null;
  const before = state.specification;
  state = previewHair(state, patch);
  state = commitPreview(state, before);
  applyLook();
  paint();
}

function updateClothing(patch: Partial<ClothingSettings>): void {
  state = previewClothing(state, patch);
  applyLook();
}

function commitWorn(next: EditorState): void {
  gestureBefore = null;
  const before = state.specification;
  state = next;
  state = commitPreview(state, before);
  applyLook();
  paint();
}

function updateSkin(patch: Partial<SkinSettings>): void {
  state = previewSkin(state, patch);
  applyLook();
}

function commitSkin(patch: Partial<SkinSettings>): void {
  gestureBefore = null;
  const before = state.specification;
  state = previewSkin(state, patch);
  state = commitPreview(state, before);
  applyLook();
  paint();
}

function resetWholeCharacter(): void {
  gestureBefore = null;
  state = resetCharacter(state);
  viewer?.restoreAuthoredMorphs();
  if (surface) adapter.applyAll(surface, state.specification);
  applyLook();
  viewer?.syncFigure(state.specification.sculpt, true);
  paint();
}

function paintHistory(): void {
  undoButton.disabled = !canUndo(state);
  redoButton.disabled = !canRedo(state);
  if (document.activeElement !== nameInput) nameInput.value = state.specification.name;
}

function paintViews(): void {
  for (const button of viewButtonElements) {
    button.setAttribute('aria-pressed', button.dataset.view === currentView ? 'true' : 'false');
  }
}

function chooseCategory(category: EditorCategory): void {
  if (gestureBefore) state = commitPreview(state, gestureBefore);
  gestureBefore = null;
  state = selectCategory(state, category);
  paint();
}

function applyHistory(next: EditorState): void {
  if (next === state) return;
  gestureBefore = null;
  state = next;
  if (surface) adapter.applyAll(surface, state.specification);
  applyLook();
  viewer?.syncFigure(state.specification.sculpt, false);
  paint();
}

function openDebug(): void {
  renderDebugPanel(debugRoot, morphNames, (name) => viewer?.readMorph(name) ?? 0, (name, value) => {
    viewer?.setMorph(name, value);
    pullSculptFromMesh();
  }, () => {
    viewer?.resetMorphs();
    pullSculptFromMesh();
    openDebug();
  });
  if (!debugDialog.open) debugDialog.show();
}

function pullSculptFromMesh(): void {
  if (!surface) return;
  const values: Partial<Record<SculptParameterId, number>> = {};
  for (const id of SCULPT_PARAMETER_IDS) {
    const value = adapter.readParameter(surface, id);
    if (value !== null) values[id] = value;
  }
  state = replaceSculptValues(state, values);
  syncSculptInputs(inspector, state.specification.sculpt);
}
