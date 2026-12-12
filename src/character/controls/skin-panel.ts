import type { CategoryPanel } from './sections';
import { createResetButton } from './widgets';
import {
  BEAUTY_PLACEMENTS,
  SKIN_TONE_PRESETS,
  SKIN_UNDERTONES,
  type BeautyPlacement,
  type SkinSettingId,
  type SkinSettings,
  type SkinUndertone,
} from '../specification/skin';

const UNDERTONE_LABELS: Record<SkinUndertone, string> = {
  cool: 'Cool',
  neutral: 'Neutral',
  warm: 'Warm',
};

const BEAUTY_LABELS: Record<BeautyPlacement, string> = {
  none: 'None',
  cheek: 'Cheek',
  chin: 'Chin',
};

export type SkinPanelHandlers = {
  onBegin: () => void;
  onTone: (tone: string) => void;
  onCommit: () => void;
  onUndertone: (undertone: SkinUndertone) => void;
  onFreckleIntensity: (value: number) => void;
  onFreckleSize: (value: number) => void;
  onBeautyPlacement: (placement: BeautyPlacement) => void;
  onBeautyIntensity: (value: number) => void;
  onResetSetting: (id: SkinSettingId) => void;
  onResetCategory: () => void;
  onResetCharacter: () => void;
};

export function renderSkinPanel(
  parent: HTMLElement,
  panel: CategoryPanel,
  skin: SkinSettings,
  handlers: SkinPanelHandlers,
): void {
  const available = panel.skin?.available ?? false;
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

  parent.append(toneControl(skin, available, panel.skin?.reason ?? null, handlers));
  parent.append(choiceControl('Undertone', 'Shifts the colour without changing how light or dark the skin is.', UNDERTONE_LABELS, SKIN_UNDERTONES, skin.undertone, available, (value) => handlers.onUndertone(value), () => handlers.onResetSetting('undertone')));
  parent.append(unitControl('Freckles', 'Density of spots on the face. The lips are left clear.', skin.freckleIntensity, available, 'freckleIntensity', handlers.onBegin, handlers.onFreckleIntensity, handlers.onCommit, () => handlers.onResetSetting('freckleIntensity')));
  parent.append(unitControl('Freckle size', 'Lower is larger spots. Higher is smaller spots.', skin.freckleSize, available, 'freckleSize', handlers.onBegin, handlers.onFreckleSize, handlers.onCommit, () => handlers.onResetSetting('freckleSize')));
  parent.append(choiceControl('Beauty mark', 'One mark on a measured face position. Free placement is not available on this UV layout.', BEAUTY_LABELS, BEAUTY_PLACEMENTS, skin.beautyPlacement, available, (value) => handlers.onBeautyPlacement(value), () => handlers.onResetSetting('beautyPlacement')));
  parent.append(unitControl('Beauty mark strength', 'How dark the selected mark is. None hides it.', skin.beautyIntensity, available, 'beautyIntensity', handlers.onBegin, handlers.onBeautyIntensity, handlers.onCommit, () => handlers.onResetSetting('beautyIntensity')));

  const detail = document.createElement('p');
  detail.className = 'control-copy';
  detail.textContent = 'This material has no normal map and no roughness map. Roughness stays at 0.5. The painted colour variation remains. Freckles and the beauty mark are generated from these settings, so a saved character draws the same marks again.';
  parent.append(detail);

  const footer = document.createElement('div');
  footer.className = 'panel-footer';
  footer.append(createResetButton('Reset character', handlers.onResetCharacter));
  const note = document.createElement('p');
  note.className = 'control-copy';
  note.textContent = 'Reset character returns every sculpt control to 0.50, clears any other morph a debug slider changed, restores the two authored body macros, and returns skin to the painted defaults.';
  footer.append(note);
  parent.append(footer);
}

function toneControl(skin: SkinSettings, available: boolean, reason: string | null, handlers: SkinPanelHandlers): HTMLElement {
  const row = document.createElement('div');
  row.className = available ? 'control' : 'control is-unavailable';
  const title = document.createElement('label');
  title.htmlFor = 'skin-tone';
  title.textContent = 'Skin tone';
  const copy = document.createElement('p');
  copy.className = 'control-copy';
  copy.textContent = 'A continuous colour. Values outside a natural skin range are pulled back into it. Presets are starting points.';
  const presets = document.createElement('div');
  presets.className = 'choice-list';
  for (const preset of SKIN_TONE_PRESETS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tone-swatch';
    button.disabled = !available;
    button.textContent = preset.label;
    button.style.background = preset.tone;
    button.setAttribute('aria-pressed', skin.tone === preset.tone ? 'true' : 'false');
    button.addEventListener('click', () => {
      handlers.onBegin();
      handlers.onTone(preset.tone);
      handlers.onCommit();
    });
    presets.append(button);
  }
  const input = document.createElement('input');
  input.id = 'skin-tone';
  input.type = 'color';
  input.value = skin.tone;
  input.disabled = !available;
  input.addEventListener('pointerdown', handlers.onBegin);
  input.addEventListener('keydown', handlers.onBegin);
  input.addEventListener('input', () => handlers.onTone(input.value));
  input.addEventListener('change', handlers.onCommit);
  row.append(title, copy, presets, input);
  if (available) {
    const reset = createResetButton('Reset', () => handlers.onResetSetting('tone'));
    reset.setAttribute('aria-label', 'Reset Skin tone');
    row.append(reset);
  } else if (reason) {
    const explanation = document.createElement('p');
    explanation.className = 'control-reason';
    explanation.textContent = reason;
    row.append(explanation);
  }
  return row;
}

function choiceControl<T extends string>(
  label: string,
  description: string,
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
  const copy = document.createElement('p');
  copy.className = 'control-copy';
  copy.textContent = description;
  const list = document.createElement('div');
  list.className = 'choice-list';
  list.setAttribute('role', 'list');
  for (const value of values) {
    const button = document.createElement('button');
    button.type = 'button';
    button.disabled = !available;
    button.textContent = labels[value];
    button.setAttribute('aria-pressed', value === selected ? 'true' : 'false');
    button.addEventListener('click', () => onSelect(value));
    list.append(button);
  }
  row.append(title, copy, list);
  if (available) {
    const reset = createResetButton('Reset', onReset);
    reset.setAttribute('aria-label', `Reset ${label}`);
    row.append(reset);
  }
  return row;
}

function unitControl(
  label: string,
  description: string,
  value: number,
  available: boolean,
  id: string,
  onBegin: () => void,
  onInput: (value: number) => void,
  onCommit: () => void,
  onReset: () => void,
): HTMLElement {
  const row = document.createElement('div');
  row.className = available ? 'control' : 'control is-unavailable';
  const heading = document.createElement('div');
  heading.className = 'control-heading';
  const title = document.createElement('label');
  title.htmlFor = `skin-${id}`;
  title.textContent = label;
  const readout = document.createElement('span');
  readout.className = 'control-value';
  readout.textContent = value.toFixed(2);
  heading.append(title, readout);
  const copy = document.createElement('p');
  copy.className = 'control-copy';
  copy.textContent = description;
  const slider = document.createElement('input');
  slider.id = `skin-${id}`;
  slider.type = 'range';
  slider.min = '0';
  slider.max = '1';
  slider.step = '0.01';
  slider.value = String(value);
  slider.disabled = !available;
  slider.setAttribute('aria-label', label);
  slider.addEventListener('pointerdown', onBegin);
  slider.addEventListener('keydown', onBegin);
  slider.addEventListener('input', () => {
    const next = Number(slider.value);
    readout.textContent = next.toFixed(2);
    onInput(next);
  });
  slider.addEventListener('change', onCommit);
  row.append(heading, copy, slider);
  if (available) {
    const reset = createResetButton('Reset', onReset);
    reset.setAttribute('aria-label', `Reset ${label}`);
    row.append(reset);
  }
  return row;
}
