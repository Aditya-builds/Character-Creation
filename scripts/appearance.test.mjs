import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let server;
let appearance;
let defaults;
let metadata;
let catalogue;
let schema;

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'error',
  });
  appearance = await server.ssrLoadModule('/src/game/appearance/validate.ts');
  defaults = await server.ssrLoadModule('/src/game/appearance/defaults.ts');
  metadata = await server.ssrLoadModule('/src/game/appearance/metadata.ts');
  catalogue = await server.ssrLoadModule('/src/game/appearance/catalogue.ts');
  schema = await server.ssrLoadModule('/src/game/appearance/schema.ts');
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

  assert.notEqual(result.appearance, input);
  assert.notEqual(result.appearance.face, input.face);
  assert.notEqual(result.appearance.clothing, input.clothing);
  assert.notEqual(result.appearance.clothing.accessories, input.clothing.accessories);

  result.appearance.face.faceWidth = 0.9;
  result.appearance.clothing.accessories.push('scarf');
  assert.equal(input.face.faceWidth, 0.2);
  assert.deepEqual(input.clothing.accessories, ['hat']);
});

test('unexpected top-level properties are rejected', () => {
  const input = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
  input.note = 'extra';
  const result = appearance.validatePlayerAppearance(input);
  assert.equal(result.ok, false);
  assert.match(result.reason, /unexpected property "note"/);
});

test('unexpected nested properties are rejected', () => {
  const input = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
  input.face.extra = 1;
  const result = appearance.validatePlayerAppearance(input);
  assert.equal(result.ok, false);
  assert.match(result.reason, /Face has an unexpected property "extra"/);

  const clothing = clone(defaults.DEFAULT_PLAYER_APPEARANCE);
  clothing.clothing.note = 'extra';
  assert.match(appearance.validatePlayerAppearance(clothing).reason, /Clothing has an unexpected property "note"/);
});

test('metadata ranges are valid', () => {
  const ids = new Set();
  for (const [path, control] of Object.entries(metadata.SLIDER_CONTROLS)) {
    assert.equal(control.property, path);
    assert.equal(ids.has(control.id), false);
    ids.add(control.id);
    for (const number of [control.min, control.max, control.default, control.neutral]) {
      assert.equal(Number.isFinite(number), true);
    }
    assert.ok(control.min < control.max);
    assert.ok(control.default >= control.min && control.default <= control.max);
    assert.ok(control.neutral >= control.min && control.neutral <= control.max);
    assert.ok(control.label.length > 0);
    assert.ok(control.description.length > 0);
  }
  assert.match(metadata.NORMALISED_BODY.neutral, /base human/);
  assert.match(metadata.NORMALISED_BODY.mapping, /morph/);
  assert.match(metadata.NORMALISED_BODY.min, /metres/);
});

test('every numerical appearance property has metadata', () => {
  const paths = [];
  for (const [group, value] of Object.entries(defaults.DEFAULT_PLAYER_APPEARANCE)) {
    for (const [key, field] of Object.entries(value)) {
      if (typeof field === 'number') paths.push(`${group}.${key}`);
    }
  }
  assert.deepEqual(paths.sort(), Object.keys(metadata.SLIDER_CONTROLS).sort());
});

test('asset catalogue ids are unique', () => {
  const keys = catalogue.ASSET_CATALOGUE.map((asset) => `${asset.category}:${asset.id}`);
  assert.equal(new Set(keys).size, keys.length);
  const byCategory = {
    chin: catalogue.CHIN_SHAPES,
    'eye-shape': catalogue.EYE_SHAPES,
    eyebrow: catalogue.EYEBROW_SHAPES,
    'nose-tip': catalogue.NOSE_TIP_SHAPES,
    'skin-undertone': catalogue.SKIN_UNDERTONES,
    'skin-detail': catalogue.SKIN_DETAILS,
    hairstyle: catalogue.HAIRSTYLES,
    makeup: catalogue.MAKEUP_PRESETS,
    outfit: catalogue.OUTFITS,
    top: catalogue.TOPS,
    bottom: catalogue.BOTTOMS,
    footwear: catalogue.FOOTWEAR,
    accessory: catalogue.ACCESSORY_IDS,
  };
  for (const [category, expected] of Object.entries(byCategory)) {
    const actual = catalogue.ASSET_CATALOGUE.filter((asset) => asset.category === category).map((asset) => asset.id);
    assert.equal(new Set(actual).size, actual.length);
    assert.deepEqual(actual, [...expected]);
  }
  for (const asset of catalogue.ASSET_CATALOGUE) {
    assert.ok(asset.name.length > 0);
    assert.equal(asset.listing, 'listed');
    assert.equal(asset.model, 'unconnected');
  }
  const hair = catalogue.ASSET_CATALOGUE.find(
    (asset) => asset.category === 'hairstyle' && asset.id === defaults.DEFAULT_PLAYER_APPEARANCE.hair.hairstyle,
  );
  assert.equal(hair.model, 'unconnected');
  assert.equal(appearance.validatePlayerAppearance(defaults.DEFAULT_PLAYER_APPEARANCE).ok, true);
});

test('version handling accepts the current schema and rejects others', () => {
  const current = {
    version: schema.APPEARANCE_SCHEMA_VERSION,
    appearance: defaults.DEFAULT_PLAYER_APPEARANCE,
  };
  const snapshot = clone(current);
  const migrated = schema.migrateAppearance(current);
  assert.equal(migrated.migrated, false);
  assert.deepEqual(current, snapshot);

  const parsed = schema.validateAppearanceDocument(JSON.parse(JSON.stringify(current)));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.migrated, false);
  assert.equal(parsed.document.version, 1);
  assert.deepEqual(parsed.document.appearance, defaults.DEFAULT_PLAYER_APPEARANCE);
  assert.notEqual(parsed.document.appearance, current.appearance);

  for (const version of [0, 2, '1']) {
    const result = schema.validateAppearanceDocument({
      version,
      appearance: defaults.DEFAULT_PLAYER_APPEARANCE,
    });
    assert.equal(result.ok, false);
    assert.match(result.reason, /unsupported/);
  }
  assert.equal(schema.validateAppearanceDocument({ appearance: defaults.DEFAULT_PLAYER_APPEARANCE }).ok, false);
  assert.equal(schema.validateAppearanceDocument(null).ok, false);

  const extra = clone(current);
  extra.note = 'nope';
  const extraResult = schema.validateAppearanceDocument(extra);
  assert.equal(extraResult.ok, false);
  assert.match(extraResult.reason, /unexpected property "note"/);

  const bad = clone(current);
  bad.appearance.hair.hairstyle = 'mohawk';
  assert.equal(schema.validateAppearanceDocument(bad).ok, false);
});
