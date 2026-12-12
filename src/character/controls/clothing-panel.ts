import type { CategoryPanel } from './sections';
import { createResetButton } from './widgets';
import { CLOTHING_OUTFITS, wornGarments, type ClothingOutfit, type ClothingSettingId, type ClothingSettings } from '../specification/clothing';

const OUTFIT_LABELS: Record<ClothingOutfit, string> = { none: 'Underwear only', 'halter-dress': 'Halter mini dress' };

export type ClothingPanelHandlers = {
  onOutfit: (outfit: ClothingOutfit) => void;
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
  wearing.textContent = worn.length === 0 ? 'Wearing the default underwear layer only.' : 'Wearing the halter mini dress.';
  parent.append(wearing);
  parent.append(choices('Outfit', OUTFIT_LABELS, CLOTHING_OUTFITS, clothing.outfit, available, handlers.onOutfit, () => handlers.onResetSetting('outfit')));
  const note = document.createElement('p');
  note.className = 'control-copy';
  note.textContent = 'The dress is a shell of this body, so chest, waist, and hip sculpt moves it. More outfits can be added to this same list later.';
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
