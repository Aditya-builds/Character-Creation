import type { SculptParameterId } from '../specification/parameters';
import type { AssetControlModel, ChoiceControlModel, ColorControlModel, NoteControlModel, SliderControlModel } from './sections';

export function createResetButton(label: string, onClick: () => void): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'text-button';
  button.textContent = label;
  button.addEventListener('click', onClick);
  return button;
}

export function createSliderControl(
  control: SliderControlModel,
  value: number,
  handlers: {
    onBegin: () => void;
    onInput: (value: number) => void;
    onCommit: () => void;
    onReset: () => void;
  },
): HTMLElement {
  const row = document.createElement('div');
  row.className = control.available ? 'control' : 'control is-unavailable';

  const heading = document.createElement('div');
  heading.className = 'control-heading';
  const title = document.createElement('label');
  const inputId = `sculpt-${control.id}`;
  title.htmlFor = inputId;
  title.textContent = control.label;
  const readout = document.createElement('span');
  readout.className = 'control-value';
  readout.textContent = control.readout(value);
  heading.append(title, readout);

  const description = document.createElement('p');
  description.className = 'control-copy';
  description.textContent = control.description;

  const slider = document.createElement('input');
  slider.id = inputId;
  slider.type = 'range';
  slider.min = '0';
  slider.max = '1';
  slider.step = '0.01';
  slider.value = String(value);
  slider.disabled = !control.available;
  slider.dataset.sculpt = control.id;
  slider.setAttribute('aria-label', control.label);
  slider.addEventListener('pointerdown', handlers.onBegin);
  slider.addEventListener('keydown', handlers.onBegin);
  slider.addEventListener('input', () => {
    const next = Number(slider.value);
    readout.textContent = control.readout(next);
    handlers.onInput(next);
  });
  slider.addEventListener('change', handlers.onCommit);

  row.append(heading, description, slider);
  if (control.available) {
    const reset = createResetButton('Reset', handlers.onReset);
    reset.setAttribute('aria-label', `Reset ${control.label}`);
    row.append(reset);
  } else if (control.reason) {
    const reason = document.createElement('p');
    reason.className = 'control-reason';
    reason.textContent = control.reason;
    row.append(reason);
  }
  return row;
}

export function createColorControl(control: ColorControlModel): HTMLElement {
  const row = document.createElement('div');
  row.className = 'control is-unavailable';
  const title = document.createElement('label');
  const inputId = `color-${control.id}`;
  title.htmlFor = inputId;
  title.textContent = control.label;
  const input = document.createElement('input');
  input.id = inputId;
  input.type = 'color';
  input.value = control.value;
  input.disabled = true;
  const reason = document.createElement('p');
  reason.className = 'control-reason';
  reason.textContent = control.detail;
  row.append(title, input, reason);
  return row;
}

export function createChoiceList(control: ChoiceControlModel): HTMLElement {
  const group = document.createElement('div');
  group.className = 'control is-unavailable';
  const title = document.createElement('p');
  title.className = 'control-label';
  title.textContent = control.label;
  const list = document.createElement('div');
  list.className = 'choice-list';
  list.setAttribute('role', 'list');
  for (const choice of control.choices) {
    const item = document.createElement('button');
    item.type = 'button';
    item.disabled = true;
    item.textContent = choice.name;
    item.setAttribute('role', 'listitem');
    list.append(item);
  }
  const reason = document.createElement('p');
  reason.className = 'control-reason';
  reason.textContent = control.detail;
  group.append(title, list, reason);
  return group;
}

export function createAssetGrid(control: AssetControlModel): HTMLElement {
  const group = document.createElement('div');
  group.className = 'control is-unavailable';
  const title = document.createElement('p');
  title.className = 'control-label';
  title.textContent = control.label;
  const grid = document.createElement('div');
  grid.className = 'asset-grid';
  for (const asset of control.assets) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'asset-card';
    card.disabled = true;
    const swatch = document.createElement('span');
    swatch.className = 'asset-swatch';
    swatch.setAttribute('aria-hidden', 'true');
    const name = document.createElement('span');
    name.className = 'asset-name';
    name.textContent = asset.name;
    const status = document.createElement('span');
    status.className = 'asset-status';
    status.textContent = 'No 3D asset';
    card.append(swatch, name, status);
    grid.append(card);
  }
  const reason = document.createElement('p');
  reason.className = 'control-reason';
  reason.textContent = control.detail;
  group.append(title, grid, reason);
  return group;
}

export function createNoteControl(control: NoteControlModel): HTMLElement {
  const row = document.createElement('div');
  row.className = 'control is-unavailable';
  const title = document.createElement('p');
  title.className = 'control-label';
  title.textContent = control.label;
  const reason = document.createElement('p');
  reason.className = 'control-reason';
  reason.textContent = control.detail;
  row.append(title, reason);
  return row;
}

export function sculptIdFrom(input: HTMLInputElement): SculptParameterId | null {
  const id = input.dataset.sculpt;
  return id ? (id as SculptParameterId) : null;
}
