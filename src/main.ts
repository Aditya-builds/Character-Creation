import { ASSET_CATALOGUE, type AssetCategory } from './game/appearance/catalogue';
import { DEFAULT_PLAYER_APPEARANCE } from './game/appearance/defaults';
import { validatePlayerAppearance } from './game/appearance/validate';
import { mountCharacterViewer, type ViewerHandle } from './rendering/character-viewer';
import type { LoadedCharacter } from './rendering/model-loader';
import './style.css';

const CATEGORY_LABELS: Record<AssetCategory, string> = {
  chin: 'Chin',
  'eye-shape': 'Eye shape',
  eyebrow: 'Eyebrows',
  'nose-tip': 'Nose tip',
  'skin-undertone': 'Skin undertone',
  'skin-detail': 'Skin detail',
  hairstyle: 'Hairstyle',
  makeup: 'Makeup',
  outfit: 'Outfit',
  top: 'Top',
  bottom: 'Bottom',
  footwear: 'Footwear',
  accessory: 'Accessory',
};

const root = document.querySelector('#app');
if (!root) throw new Error('Missing #app');

const checked = validatePlayerAppearance(DEFAULT_PLAYER_APPEARANCE);
const connected = ASSET_CATALOGUE.filter((asset) => asset.model === 'connected').length;

const shell = document.createElement('div');
shell.className = 'shell';

const header = document.createElement('header');
const title = document.createElement('h1');
title.textContent = 'Character Creation';
const status = document.createElement('p');
status.className = 'status';
status.textContent = checked.ok
  ? 'Base human · loading model'
  : `Default appearance failed validation. ${checked.reason}`;
header.append(title, status);

const stage = document.createElement('div');
stage.className = 'stage';

const viewport = document.createElement('section');
viewport.className = 'viewport';
viewport.setAttribute('aria-label', 'Character viewport');
const canvas = document.createElement('canvas');
const overlay = document.createElement('p');
overlay.className = 'overlay';
overlay.textContent = 'Loading the base human…';
const hint = document.createElement('p');
hint.className = 'hint';
hint.textContent = 'Drag to rotate · Scroll to zoom · Right-drag to pan';
viewport.append(canvas, overlay, hint);

const panel = document.createElement('aside');
panel.className = 'panel';

const controls = document.createElement('div');
controls.className = 'controls';
const resetButton = document.createElement('button');
resetButton.type = 'button';
resetButton.textContent = 'Full body';
const faceButton = document.createElement('button');
faceButton.type = 'button';
faceButton.textContent = 'Face';
resetButton.disabled = true;
faceButton.disabled = true;
controls.append(resetButton, faceButton);

const facts = document.createElement('dl');
facts.className = 'facts';

const appearance = document.createElement('section');
const appearanceTitle = document.createElement('h2');
appearanceTitle.textContent = 'Appearance data';
const appearanceCopy = document.createElement('p');
appearanceCopy.textContent = checked.ok
  ? `The default appearance record is valid and kept separate from the mesh. ${ASSET_CATALOGUE.length} catalogue options are listed. ${connected} of them are connected to a 3D asset. Hair, clothing, makeup, and face sliders do not change this model.`
  : 'The viewer is waiting because the default appearance record is invalid.';
appearance.append(appearanceTitle, appearanceCopy);

const catalogue = document.createElement('details');
const catalogueSummary = document.createElement('summary');
catalogueSummary.textContent = 'Catalogue options';
catalogue.append(catalogueSummary);
for (const category of Object.keys(CATEGORY_LABELS) as AssetCategory[]) {
  const heading = document.createElement('h3');
  heading.textContent = CATEGORY_LABELS[category];
  const list = document.createElement('ul');
  for (const asset of ASSET_CATALOGUE.filter((entry) => entry.category === category)) {
    const item = document.createElement('li');
    item.textContent = `${asset.name} — ${asset.model === 'connected' ? '3D asset connected' : 'listed, no 3D asset'}`;
    list.append(item);
  }
  catalogue.append(heading, list);
}

panel.append(controls, facts, appearance, catalogue);
stage.append(viewport, panel);
shell.append(header, stage);
root.append(shell);

function addFact(label: string, value: string): void {
  const term = document.createElement('dt');
  term.textContent = label;
  const detail = document.createElement('dd');
  detail.textContent = value;
  facts.append(term, detail);
}

function showLoaded(character: LoadedCharacter): void {
  overlay.hidden = true;
  status.textContent = 'Base human';
  resetButton.disabled = false;
  faceButton.disabled = false;
  facts.replaceChildren();
  addFact('Model', 'MakeHuman hm08 base');
  addFact('Triangles', Math.round(character.triangles).toLocaleString('en'));
  addFact('Skeleton', character.hasSkeleton ? 'Present' : 'None on this mesh');
  addFact('Facial morphs', character.morphTargets > 0 ? String(character.morphTargets) : 'None on this mesh');
  addFact('Implemented', 'View, rotate, zoom, and pan the base body');
  addFact('Planned', 'Face, body, hair, makeup, and clothing controls');
}

function showError(message: string): void {
  overlay.textContent = message;
  overlay.classList.add('error');
  status.textContent = 'Base human · model failed to load';
}

let viewer: ViewerHandle | null = null;
if (checked.ok) {
  viewer = mountCharacterViewer(viewport, canvas, showLoaded, showError);
  resetButton.addEventListener('click', () => viewer?.showBody());
  faceButton.addEventListener('click', () => viewer?.showFace());
} else {
  overlay.textContent = 'The default appearance must validate before the model is shown.';
  overlay.classList.add('error');
}

window.addEventListener('pagehide', () => viewer?.dispose());
