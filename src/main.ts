import { ASSET_CATALOGUE, type AssetCategory } from './game/appearance/catalogue';
import { DEFAULT_PLAYER_APPEARANCE } from './game/appearance/defaults';
import { validatePlayerAppearance } from './game/appearance/validate';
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

const title = document.createElement('h1');
title.textContent = 'Character Creation';
root.append(title);

const lead = document.createElement('p');
lead.textContent = checked.ok
  ? 'The default appearance is valid. Catalogue entries below are choices only. No hairstyle, clothing, or other 3D model is connected yet.'
  : `The default appearance failed validation. ${checked.reason}`;
root.append(lead);

const summary = document.createElement('div');
summary.className = 'summary';
for (const text of [
  `${ASSET_CATALOGUE.length} catalogue options`,
  `${connected} connected 3D assets`,
]) {
  const chip = document.createElement('span');
  chip.textContent = text;
  summary.append(chip);
}
root.append(summary);

for (const category of Object.keys(CATEGORY_LABELS) as AssetCategory[]) {
  const heading = document.createElement('h2');
  heading.textContent = CATEGORY_LABELS[category];
  const list = document.createElement('ul');
  for (const asset of ASSET_CATALOGUE.filter((entry) => entry.category === category)) {
    const item = document.createElement('li');
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = asset.name;
    const model = document.createElement('span');
    model.className = 'model';
    model.textContent = asset.model === 'connected' ? '3D asset connected' : 'Catalogue option, no 3D asset';
    item.append(name, model);
    list.append(item);
  }
  root.append(heading, list);
}
