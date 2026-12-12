import type { CategoryPanel } from './sections';
import { createResetButton } from './widgets';
import {
  CLOTHING_BOTTOMS,
  CLOTHING_OUTFITS,
  CLOTHING_TOPS,
  wornGarments,
  type ClothingBottom,
  type ClothingOutfit,
  type ClothingSettingId,
  type ClothingSettings,
  type ClothingTop,
} from '../specification/clothing';

const TOP_LABELS: Record<ClothingTop, string> = { none: 'None', tee: 'T-shirt' };
const BOTTOM_LABELS: Record<ClothingBottom, string> = { none: 'None', trousers: 'Trousers' };
const OUTFIT_LABELS: Record<ClothingOutfit, string> = { none: 'None', dress: 'Dress' };

export type ClothingPanelHandlers = {
  onBegin: () => void;
  onTop: (top: ClothingTop) => void;
  onBottom: (bottom: ClothingBottom) => void;
  onOutfit: (outfit: ClothingOutfit) => void;
  onTopColor: (color: string) => void;
  onBottomColor: (color: string) => void;
  onOutfitColor: (color: string) => void;
  onCommit: () => void;
  onResetSetting: (id: ClothingSettingId) => void;
  onResetCategory: () => void;
  onResetCharacter: () => void;
};

export function renderClothingPanel(
  parent: HTMLElement,
  panel: CategoryPanel,
  clothing: ClothingSettings,
  handlers: ClothingPanelHandlers,
): void {
  const available = panel.clothing?.available ?? false;
  const worn = wornGarments(clothing);
  parent.replaceChildren();
  const head = document.createElement('div');
  head.className = 'inspector-head';
  const title = document.createElement('h2');
  title.textContent = panel.label;
  head.append(title);
  if (available) head.append(createResetButton('Reset category', handlers.onResetCategory));
  const intro = document.createElement('p');
  intro.className = 'intro';
  intro.textContent = panel.intro;
  parent.append(head, intro);
  const wearing = document.createElement('p');
  wearing.className = 'control-copy';
  wearing.textContent = worn.length === 0 ? 'Nothing is equipped.' : `Wearing ${worn.join(' and ')}.`;
  parent.append(wearing);
  parent.append(choices('Top', TOP_LABELS, CLOTHING_TOPS, clothing.top, available, handlers.onTop, () => handlers.onResetSetting('top')));
  parent.append(colorControl('Top colour', clothing.topColor, available && worn.includes('tee'), 'top-color', handlers.onBegin, handlers.onTopColor, handlers.onCommit, () => handlers.onResetSetting('topColor')));
  parent.append(choices('Bottom', BOTTOM_LABELS, CLOTHING_BOTTOMS, clothing.bottom, available, handlers.onBottom, () => handlers.onResetSetting('bottom')));
  parent.append(colorControl('Trouser colour', clothing.bottomColor, available && worn.includes('trousers'), 'bottom-color', handlers.onBegin, handlers.onBottomColor, handlers.onCommit, () => handlers.onResetSetting('bottomColor')));
  parent.append(choices('Full outfit', OUTFIT_LABELS, CLOTHING_OUTFITS, clothing.outfit, available, handlers.onOutfit, () => handlers.onResetSetting('outfit')));
  parent.append(colorControl('Dress colour', clothing.outfitColor, available && worn.includes('dress'), 'outfit-color', handlers.onBegin, handlers.onOutfitColor, handlers.onCommit, () => handlers.onResetSetting('outfitColor')));
  const note = document.createElement('p');
  note.className = 'control-copy';
  note.textContent = 'These pieces are shells of this body, so chest, waist, hip, and limb sculpt moves them. Shoes, jackets, and the other catalogue outfits have no mesh. The dress replaces the t-shirt and trousers while it is equipped.';
  parent.append(note);
  const footer = document.createElement('div');
  footer.className = 'panel-footer';
  footer.append(createResetButton('Reset character', handlers.onResetCharacter));
  parent.append(footer);
}

function choices<T extends string>(
  label: string,
  labels: Record<T, string>,
  values: readonly T[],
  selected: T,
  available: boolean,
  onSelect: (value: T) => void,
  onReset: () => void,
): HTMLElement {
  const row = document.createElement('div');
  row.className = available ? 'control' : 'control is-unavailable';
  const title = document.createElement('p');
  title.className = 'control-label';
  title.textContent = label;
  const list = document.createElement('div');
  list.className = 'choice-list';
  for (const value of values) {
    const button = document.createElement('button');
    button.type = 'button';
    button.disabled = !available;
    button.textContent = labels[value];
    button.setAttribute('aria-pressed', value === selected ? 'true' : 'false');
    button.addEventListener('click', () => onSelect(value));
    list.append(button);
  }
  row.append(title, list);
  if (available) {
    const reset = createResetButton('Reset', onReset);
    reset.setAttribute('aria-label', `Reset ${label}`);
    row.append(reset);
  }
  return row;
}

function colorControl(
  label: string,
  value: string,
  available: boolean,
  id: string,
  onBegin: () => void,
  onInput: (value: string) => void,
  onCommit: () => void,
  onReset: () => void,
): HTMLElement {
  const row = document.createElement('div');
  row.className = available ? 'control' : 'control is-unavailable';
  const title = document.createElement('label');
  title.htmlFor = id;
  title.textContent = label;
  const input = document.createElement('input');
  input.id = id;
  input.type = 'color';
  input.value = value;
  input.disabled = !available;
  input.addEventListener('pointerdown', onBegin);
  input.addEventListener('input', () => onInput(input.value));
  input.addEventListener('change', onCommit);
  row.append(title, input);
  if (available) {
    const reset = createResetButton('Reset', onReset);
    reset.setAttribute('aria-label', `Reset ${label}`);
    row.append(reset);
  } else {
    const reason = document.createElement('p');
    reason.className = 'control-reason';
    reason.textContent = 'Colour applies when this piece is equipped.';
    row.append(reason);
  }
  return row;
}
