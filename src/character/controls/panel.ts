import { formatSculptReadout } from '../specification/height';
import { sculptIdsInCategory, type SculptParameterId } from '../specification/parameters';
import type { CategoryPanel } from './sections';
import {
  createAssetGrid,
  createChoiceList,
  createColorControl,
  createNoteControl,
  createResetButton,
  createSliderControl,
} from './widgets';

export type PanelHandlers = {
  onBegin: () => void;
  onInput: (id: SculptParameterId, value: number) => void;
  onCommit: (id: SculptParameterId) => void;
  onResetParameter: (id: SculptParameterId) => void;
  onResetCategory: () => void;
  onResetCharacter: () => void;
};

export function renderCategoryPanel(
  parent: HTMLElement,
  panel: CategoryPanel,
  values: Record<SculptParameterId, number>,
  handlers: PanelHandlers,
): void {
  parent.replaceChildren();
  const head = document.createElement('div');
  head.className = 'inspector-head';
  const title = document.createElement('h2');
  title.textContent = panel.label;
  head.append(title);
  if (sculptIdsInCategory(panel.category).length > 0) {
    head.append(createResetButton('Reset category', handlers.onResetCategory));
  }
  const intro = document.createElement('p');
  intro.className = 'intro';
  intro.textContent = panel.intro;
  parent.append(head, intro);

  for (const section of panel.sections) {
    const block = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent = section.title;
    block.append(heading);
    for (const control of section.controls) {
      if (control.kind === 'slider') {
        block.append(createSliderControl(control, values[control.id], {
          onBegin: () => handlers.onBegin(),
          onInput: (value) => handlers.onInput(control.id, value),
          onCommit: () => handlers.onCommit(control.id),
          onReset: () => handlers.onResetParameter(control.id),
        }));
      } else if (control.kind === 'color') {
        block.append(createColorControl(control));
      } else if (control.kind === 'choices') {
        block.append(createChoiceList(control));
      } else if (control.kind === 'assets') {
        block.append(createAssetGrid(control));
      } else {
        block.append(createNoteControl(control));
      }
    }
    parent.append(block);
  }

  const footer = document.createElement('div');
  footer.className = 'panel-footer';
  footer.append(createResetButton('Reset character', handlers.onResetCharacter));
  const note = document.createElement('p');
  note.className = 'control-copy';
  note.textContent = 'Reset character returns the body to the reference figure, clears any other morph a debug slider changed, and restores the two authored body macros.';
  footer.append(note);
  parent.append(footer);
}

export function syncSculptInputs(parent: ParentNode, values: Record<SculptParameterId, number>): void {
  parent.querySelectorAll<HTMLInputElement>('input[data-sculpt]').forEach((input) => {
    const id = input.dataset.sculpt as SculptParameterId;
    const value = values[id];
    if (value === undefined || document.activeElement === input) return;
    input.value = String(value);
    const readout = input.parentElement?.querySelector('.control-value');
    if (readout) readout.textContent = formatSculptReadout(id, value);
  });
}
