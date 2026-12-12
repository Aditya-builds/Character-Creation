import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let server;
let appearance;
let defaults;

before(async () => {
  server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'error',
  });
  appearance = await server.ssrLoadModule('/src/game/appearance/validate.ts');
  defaults = await server.ssrLoadModule('/src/game/appearance/defaults.ts');
});

after(async () => {
  await server?.close();
});

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

test('the default appearance passes validation', () => {
  const result = appearance.validatePlayerAppearance(defaults.DEFAULT_PLAYER_APPEARANCE);
  assert.equal(result.ok, true);
  assert.deepEqual(result.appearance, defaults.DEFAULT_PLAYER_APPEARANCE);
  assert.notEqual(result.appearance, defaults.DEFAULT_PLAYER_APPEARANCE);
  assert.notEqual(result.appearance.clothing.accessories, defaults.DEFAULT_PLAYER_APPEARANCE.clothing.accessories);
});

test('a customised appearance passes validation', () => {
  const custom = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
  custom.face.faceWidth = 0;
  custom.face.chinShape = 'pointed';
  custom.eyes.eyeShape = 'hooded';
  custom.eyes.eyeColor = '#2F4A3C';
  custom.nose.noseTipShape = 'refined';
  custom.body.height = 1;
  custom.body.shoulderWidth = 0.72;
  custom.hair.hairstyle = 'curls';
  custom.hair.hairHighlightColor = '#A67C52';
  custom.makeup.makeupPreset = 'day';
  custom.makeup.blushIntensity = 0.35;
  custom.clothing.outfit = 'linen';
  custom.clothing.top = 'shirt';
  custom.clothing.bottom = 'shorts';
  custom.clothing.footwear = 'sandals';
  custom.clothing.accessories = ['glasses', 'necklace'];

  const result = appearance.validatePlayerAppearance(custom);
  assert.equal(result.ok, true);
  assert.equal(result.appearance.face.faceWidth, 0);
  assert.equal(result.appearance.body.height, 1);
  assert.equal(result.appearance.hair.hairstyle, 'curls');
  assert.deepEqual(result.appearance.clothing.accessories, ['glasses', 'necklace']);
});

test('invalid numerical values are rejected', () => {
  for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, '0.5', null]) {
    const input = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
    input.face.jawWidth = bad;
    assert.equal(appearance.validatePlayerAppearance(input).ok, false);
  }
});

test('values outside the permitted range are rejected', () => {
  for (const bad of [-0.001, 1.001]) {
    const input = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
    input.body.height = bad;
    const result = appearance.validatePlayerAppearance(input);
    assert.equal(result.ok, false);
  }
});

test('invalid colour formats are rejected', () => {
  for (const bad of ['red', '#fff', '#e4b89', '#e4b896ff', 'e4b896', '#gg0000', '#E4B89G']) {
    const input = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
    input.skin.skinTone = bad;
    assert.equal(appearance.validatePlayerAppearance(input).ok, false);
  }
});

test('unknown hairstyle identifiers are rejected', () => {
  const input = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
  input.hair.hairstyle = 'mohawk';
  assert.equal(appearance.validatePlayerAppearance(input).ok, false);
});

test('invalid clothing identifiers are rejected', () => {
  const outfit = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
  outfit.clothing.outfit = 'royal-robe';
  assert.equal(appearance.validatePlayerAppearance(outfit).ok, false);

  const top = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
  top.clothing.top = 'cape';
  assert.equal(appearance.validatePlayerAppearance(top).ok, false);

  const footwear = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
  footwear.clothing.footwear = 'heels';
  assert.equal(appearance.validatePlayerAppearance(footwear).ok, false);
});

test('invalid accessory collections are rejected', () => {
  const unknown = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
  unknown.clothing.accessories = ['cape'];
  assert.equal(appearance.validatePlayerAppearance(unknown).ok, false);

  const duplicate = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
  duplicate.clothing.accessories = ['glasses', 'glasses'];
  assert.equal(appearance.validatePlayerAppearance(duplicate).ok, false);

  const tooMany = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
  tooMany.clothing.accessories = ['glasses', 'earrings', 'necklace', 'hat', 'scarf'];
  assert.equal(appearance.validatePlayerAppearance(tooMany).ok, false);

  const notAList = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
  notAList.clothing.accessories = 'glasses';
  assert.equal(appearance.validatePlayerAppearance(notAList).ok, false);
});

test('missing required fields are rejected', () => {
  assert.equal(appearance.validatePlayerAppearance(null).ok, false);
  assert.equal(appearance.validatePlayerAppearance([]).ok, false);

  const missingFace = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
  delete missingFace.face;
  assert.equal(appearance.validatePlayerAppearance(missingFace).ok, false);

  const missingWidth = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
  delete missingWidth.face.faceWidth;
  assert.equal(appearance.validatePlayerAppearance(missingWidth).ok, false);

  const missingAccessories = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
  delete missingAccessories.clothing.accessories;
  assert.equal(appearance.validatePlayerAppearance(missingAccessories).ok, false);
});

test('validation does not mutate the input', () => {
  const input = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
  input.face.faceWidth = 0.2;
  input.clothing.accessories = ['hat'];
  const snapshot = clone(input);

  const result = appearance.validatePlayerAppearance(input);
  assert.equal(result.ok, true);
  assert.deepEqual(input, snapshot);

  result.appearance.face.faceWidth = 0.9;
  result.appearance.clothing.accessories.push('scarf');
  assert.equal(input.face.faceWidth, 0.2);
  assert.deepEqual(input.clothing.accessories, ['hat']);
});
