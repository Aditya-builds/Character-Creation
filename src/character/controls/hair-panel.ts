import type { CategoryPanel } from './sections';
import { createResetButton } from './widgets';
import {
  HAIR_COLOR_PRESETS,
  HAIR_STYLES,
  type HairSettingId,
  type HairSettings,
  type HairStyle,
} from '../specification/hair';

const STYLE_LABELS: Record<HairStyle, string> = {
  short: 'Short',
  bob: 'Bob',
  long: 'Long',
};

export type HairPanelHandlers = {
  onBegin: () => void;
  onStyle: (style: HairStyle) => void;
  onColor: (color: string) => void;
  onHighlight: (color: string) => void;
  onHighlightAmount: (value: number) => void;
  onCommit: () => void;
  onResetSetting: (id: HairSettingId) => void;
  onResetCategory: () => void;
  onResetCharacter: () => void;
};

export function renderHairPanel(parent: HTMLElement, panel: CategoryPanel, hair: HairSettings, handlers: HairPanelHandlers): void {
  const available = panel.hair?.available ?? false;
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
  parent.append(styles(hair, available, handlers));
  parent.append(colors('Hair colour', 'Colour keeps the strand variation in the painted cards.', hair.color, available, 'color', handlers.onBegin, handlers.onColor, handlers.onCommit, () => handlers.onResetSetting('color')));
  parent.append(colors('Highlights', 'Brighter strands pick up this colour. Zero intensity leaves the hair colour alone.', hair.highlight, available, 'highlight', handlers.onBegin, handlers.onHighlight, handlers.onCommit, () => handlers.onResetSetting('highlight')));
  parent.append(amount(hair, available, handlers));
  const note = document.createElement('p');
  note.className = 'control-copy';
  note.textContent = 'Length is the hairstyle itself. Stretching one mesh would warp it, so short, bob, and long are separate shapes. Eyebrows and eyelashes are not recolored.';
  parent.append(note);
  parent.append(footer(handlers.onResetCharacter));
}

function styles(hair: HairSettings, available: boolean, handlers: HairPanelHandlers): HTMLElement {
  const row = document.createElement('div');
  row.className = available ? 'control' : 'control is-unavailable';
  const title = document.createElement('p');
  title.className = 'control-label';
  title.textContent = 'Hairstyle';
  const list = document.createElement('div');
  list.className = 'choice-list';
  for (const style of HAIR_STYLES) {
    const button = document.createElement('button');
    button.type = 'button';
    button.disabled = !available;
    button.textContent = STYLE_LABELS[style];
    button.setAttribute('aria-pressed', hair.style === style ? 'true' : 'false');
    button.addEventListener('click', () => handlers.onStyle(style));
    list.append(button);
  }
  row.append(title, list);
  if (available) {
    const reset = createResetButton('Reset', () => handlers.onResetSetting('style'));
    reset.setAttribute('aria-label', 'Reset Hairstyle');
    row.append(reset);
  }
  return row;
}

function colors(
  label: string,
  description: string,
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
  title.htmlFor = `hair-${id}`;
  title.textContent = label;
  const copy = document.createElement('p');
  copy.className = 'control-copy';
  copy.textContent = description;
  const presets = document.createElement('div');
  presets.className = 'choice-list';
  for (const preset of HAIR_COLOR_PRESETS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tone-swatch';
    button.disabled = !available;
    button.textContent = preset.label;
    button.style.background = preset.color;
    button.style.color = preset.color === '#1c1c1c' || preset.color === '#3b2618' || preset.color === '#8a3b24' || preset.color === '#a33b2b' ? '#fff' : '#2c241c';
    button.setAttribute('aria-pressed', value === preset.color ? 'true' : 'false');
    button.addEventListener('click', () => {
      onBegin();
      onInput(preset.color);
      onCommit();
    });
    presets.append(button);
  }
  const input = document.createElement('input');
  input.id = `hair-${id}`;
  input.type = 'color';
  input.value = value;
  input.disabled = !available;
  input.addEventListener('pointerdown', onBegin);
  input.addEventListener('input', () => onInput(input.value));
  input.addEventListener('change', onCommit);
  row.append(title, copy, presets, input);
  if (available) {
    const reset = createResetButton('Reset', onReset);
    reset.setAttribute('aria-label', `Reset ${label}`);
    row.append(reset);
  }
  return row;
}

function amount(hair: HairSettings, available: boolean, handlers: HairPanelHandlers): HTMLElement {
  const row = document.createElement('div');
  row.className = available ? 'control' : 'control is-unavailable';
  const heading = document.createElement('div');
  heading.className = 'control-heading';
  const title = document.createElement('label');
  title.htmlFor = 'hair-highlight-amount';
  title.textContent = 'Highlight strength';
  const readout = document.createElement('span');
  readout.className = 'control-value';
  readout.textContent = hair.highlightAmount.toFixed(2);
  heading.append(title, readout);
  const slider = document.createElement('input');
  slider.id = 'hair-highlight-amount';
  slider.type = 'range';
  slider.min = '0';
  slider.max = '1';
  slider.step = '0.01';
  slider.value = String(hair.highlightAmount);
  slider.disabled = !available;
  slider.setAttribute('aria-label', 'Highlight strength');
  slider.addEventListener('pointerdown', handlers.onBegin);
  slider.addEventListener('input', () => {
    const next = Number(slider.value);
    readout.textContent = next.toFixed(2);
    handlers.onHighlightAmount(next);
  });
  slider.addEventListener('change', handlers.onCommit);
  row.append(heading, slider);
  if (available) {
    const reset = createResetButton('Reset', () => handlers.onResetSetting('highlightAmount'));
    reset.setAttribute('aria-label', 'Reset Highlight strength');
    row.append(reset);
  }
  return row;
}

function footer(onResetCharacter: () => void): HTMLElement {
  const footer = document.createElement('div');
  footer.className = 'panel-footer';
  footer.append(createResetButton('Reset character', onResetCharacter));
  const note = document.createElement('p');
  note.className = 'control-copy';
  note.textContent = 'Reset character returns sculpt, skin, hair, and clothing to their defaults and restores the two authored body macros.';
  footer.append(note);
  return footer;
}
