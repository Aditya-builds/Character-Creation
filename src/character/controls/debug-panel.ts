export function renderDebugPanel(
  parent: HTMLElement,
  morphNames: readonly string[],
  read: (name: string) => number,
  write: (name: string, value: number) => void,
  zeroAll: () => void,
): void {
  parent.replaceChildren();
  const title = document.createElement('h2');
  title.textContent = 'Morph debug';
  const copy = document.createElement('p');
  copy.className = 'control-copy';
  copy.textContent = 'Raw morph targets on the loaded mesh. The editor uses readable names. These sliders write influences directly.';
  const zero = document.createElement('button');
  zero.type = 'button';
  zero.textContent = 'Zero every morph';
  zero.addEventListener('click', zeroAll);
  const warning = document.createElement('p');
  warning.className = 'control-reason';
  warning.textContent = 'This clears every morph, including the authored macro keys, so the body returns to the basis mesh. Reset character restores those macros and clears every other morph.';
  parent.append(title, copy, zero, warning);

  if (morphNames.length === 0) {
    const empty = document.createElement('p');
    empty.textContent = 'This model has no morph targets.';
    parent.append(empty);
    return;
  }

  const names = [...morphNames].sort((left, right) => left.localeCompare(right));
  for (const name of names) {
    const row = document.createElement('label');
    row.className = 'morph';
    const heading = document.createElement('span');
    heading.className = 'morph-name';
    heading.textContent = name;
    const readout = document.createElement('span');
    const initial = read(name);
    readout.textContent = initial.toFixed(2);
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '1';
    slider.step = '0.01';
    slider.value = String(initial);
    slider.setAttribute('aria-label', name);
    slider.addEventListener('input', () => {
      const next = Number(slider.value);
      readout.textContent = next.toFixed(2);
      write(name, next);
    });
    row.append(heading, readout, slider);
    parent.append(row);
  }
}
