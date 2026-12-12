import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let server;
let documentModel;
let parameters;
let editorState;
let pairs;
let adapters;
let support;
let sections;
let authored;
let skinModel;
let skinAdjust;
let hairModel;
let clothingModel;
let garmentRegions;
let hairAdjust;
let wardrobe;

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'error',
  });
  documentModel = await server.ssrLoadModule('/src/character/specification/document.ts');
  parameters = await server.ssrLoadModule('/src/character/specification/parameters.ts');
  editorState = await server.ssrLoadModule('/src/character/state/editor-state.ts');
  pairs = await server.ssrLoadModule('/src/character/model-adapters/pairs.ts');
  adapters = await server.ssrLoadModule('/src/character/model-adapters/mpfb-test-female.ts');
  support = await server.ssrLoadModule('/src/character/model-adapters/adapter.ts');
  sections = await server.ssrLoadModule('/src/character/controls/sections.ts');
  authored = await server.ssrLoadModule('/src/character/model-adapters/authored.ts');
  skinModel = await server.ssrLoadModule('/src/character/specification/skin.ts');
  skinAdjust = await server.ssrLoadModule('/src/rendering/skin-adjust.ts');
  hairModel = await server.ssrLoadModule('/src/character/specification/hair.ts');
  clothingModel = await server.ssrLoadModule('/src/character/specification/clothing.ts');
  garmentRegions = await server.ssrLoadModule('/src/rendering/garment-regions.ts');
  hairAdjust = await server.ssrLoadModule('/src/rendering/hair-adjust.ts');
  wardrobe = await server.ssrLoadModule('/src/rendering/wardrobe.ts');
});

after(async () => {
  await server?.close();
});

function morphNames(relativePath) {
  const buf = readFileSync(path.join(root, relativePath));
  const length = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + length).toString('utf8'));
  const names = [];
  for (const mesh of json.meshes ?? []) {
    const targets = mesh.extras?.targetNames ?? mesh.primitives?.[0]?.extras?.targetNames;
    if (Array.isArray(targets)) names.push(...targets);
  }
  return names;
}

function surfaceFrom(names, initial = 0) {
  const values = new Map(names.map((name) => [name, initial]));
  return {
    has(name) {
      return values.has(name);
    },
    get(name) {
      return values.get(name) ?? 0;
    },
    set(name, value) {
      if (values.has(name)) values.set(name, value);
    },
    values,
  };
}

function weights(surface, names) {
  return names.map((name) => surface.get(name));
}

const ORIGINAL_TARGETS = [
  '$md-$ca-$fe-$yn',
  '$md-universal-$fe-$yn-$av$mu-$av$wg',
  'l-eye-height1-decr',
  'l-eye-height1-incr',
  'r-eye-height1-decr',
  'r-eye-height1-incr',
  'l-eye-trans-in',
  'l-eye-trans-out',
  'r-eye-trans-in',
  'r-eye-trans-out',
  'measure-shoulder-dist-decr',
  'measure-shoulder-dist-incr',
  'measure-waist-circ-decr',
  'measure-waist-circ-incr',
  'nose-nostrils-width-decr',
  'nose-nostrils-width-incr',
  'nose-scale-vert-decr',
  'nose-scale-vert-incr',
  'nose-point-width-decr',
  'nose-point-width-incr',
  'mouth-scale-vert-decr',
  'mouth-scale-vert-incr',
  'mouth-scale-horiz-decr',
  'mouth-scale-horiz-incr',
  'chin-width-decr',
  'chin-width-incr',
  'chin-height-decr',
  'chin-height-incr',
  'l-cheek-bones-decr',
  'l-cheek-bones-incr',
  'r-cheek-bones-decr',
  'r-cheek-bones-incr',
  'forehead-nubian-decr',
  'forehead-nubian-incr',
  'measure-upperarm-length-decr',
  'measure-upperarm-length-incr',
  'upperlegs-height-decr',
  'upperlegs-height-incr',
  'lowerlegs-height-decr',
  'lowerlegs-height-incr',
  'hip-scale-horiz-decr',
  'hip-scale-horiz-incr',
  'breast-volume-vert-down',
  'breast-volume-vert-up',
  'torso-scale-horiz-decr',
  'torso-scale-horiz-incr',
];

const FACIAL_TARGETS = [
  'jaw-width-incr',
  'jaw-width-decr',
  'chin-projection-incr',
  'chin-projection-decr',
  'lip-fullness-incr',
  'lip-fullness-decr',
  'nose-bridge-height-incr',
  'nose-bridge-height-decr',
];

const BODY_TARGETS = [
  'chest-width-incr',
  'chest-width-decr',
  'upper-arm-thickness-incr',
  'upper-arm-thickness-decr',
  'forearm-thickness-incr',
  'forearm-thickness-decr',
  'thigh-thickness-incr',
  'thigh-thickness-decr',
  'calf-thickness-incr',
  'calf-thickness-decr',
  'bust-projection-incr',
  'bust-projection-decr',
];

function readModel(relativePath) {
  const buf = readFileSync(path.join(root, relativePath));
  const length = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + length).toString('utf8'));
  const bin = buf.subarray(20 + length + 8);
  const mesh = json.meshes.find((entry) => entry.name === 'base');
  return {
    json,
    bin,
    mesh,
    names: mesh.extras.targetNames,
    weights: mesh.weights,
    otherMorphCounts: json.meshes.filter((entry) => entry.name !== 'base').map((entry) => entry.extras?.targetNames?.length ?? 0),
  };
}

function sparsePositions(model, targetName) {
  const targetIndex = model.names.indexOf(targetName);
  assert.ok(targetIndex >= 0, targetName);
  const accessor = model.json.accessors[model.mesh.primitives[0].targets[targetIndex].POSITION];
  assert.ok(accessor.sparse, `${targetName} has no position deltas`);
  const sparse = accessor.sparse;
  const indexView = model.json.bufferViews[sparse.indices.bufferView];
  const valueView = model.json.bufferViews[sparse.values.bufferView];
  const indexStart = indexView.byteOffset || 0;
  const valueStart = valueView.byteOffset || 0;
  const indexSize = sparse.indices.componentType === 5123 ? 2 : 4;
  const deltas = new Map();
  for (let entry = 0; entry < sparse.count; entry += 1) {
    const indexOffset = indexStart + entry * indexSize;
    const vertex = indexSize === 2 ? model.bin.readUInt16LE(indexOffset) : model.bin.readUInt32LE(indexOffset);
    const valueOffset = valueStart + entry * 12;
    const delta = [
      model.bin.readFloatLE(valueOffset),
      model.bin.readFloatLE(valueOffset + 4),
      model.bin.readFloatLE(valueOffset + 8),
    ];
    assert.ok(delta.every((component) => Number.isFinite(component)), targetName);
    deltas.set(vertex, delta);
  }
  return deltas;
}

function combinedDisplacement(model, influences) {
  const layers = influences.map((influence) => ({
    weight: influence.weight,
    deltas: sparsePositions(model, influence.name),
  }));
  const vertices = new Set(layers.flatMap((layer) => [...layer.deltas.keys()]));
  let maximum = 0;
  for (const vertex of vertices) {
    let x = 0;
    let y = 0;
    let z = 0;
    for (const layer of layers) {
      const delta = layer.deltas.get(vertex);
      if (!delta) continue;
      x += delta[0] * layer.weight;
      y += delta[1] * layer.weight;
      z += delta[2] * layer.weight;
    }
    assert.ok([x, y, z].every((component) => Number.isFinite(component)));
    maximum = Math.max(maximum, Math.hypot(x, y, z));
  }
  return { vertices: vertices.size, maximum };
}

let exportedModel;

function femaleModel() {
  exportedModel ??= readModel('assets/models/mpfb-test-female.glb');
  return exportedModel;
}

test('the default specification is valid neutral data without morph names', () => {
  const specification = documentModel.createDefaultSpecification();
  const result = documentModel.validateCharacterSpecification(specification);
  assert.equal(result.ok, true);
  assert.equal(result.specification.version, 1);
  assert.equal(result.specification.name, 'New character');
  assert.notEqual(result.specification, specification);
  for (const id of parameters.SCULPT_PARAMETER_IDS) {
    assert.equal(result.specification.sculpt[id], parameters.SCULPT_PARAMETERS[id].start);
  }
  const json = JSON.stringify(result.specification);
  assert.equal(json.includes('nose-'), false);
  assert.equal(json.includes('measure-'), false);
  assert.equal(json.includes('forehead-nubian'), false);
});

test('specification validation rejects malformed documents', () => {
  const specification = documentModel.createDefaultSpecification();
  assert.equal(documentModel.validateCharacterSpecification(null).ok, false);
  assert.equal(documentModel.validateCharacterSpecification({ ...specification, extra: 1 }).ok, false);
  assert.equal(documentModel.validateCharacterSpecification({ ...specification, version: 2 }).ok, false);
  assert.equal(documentModel.validateCharacterSpecification({ ...specification, name: '   ' }).ok, false);

  const missing = documentModel.cloneSpecification(specification);
  delete missing.sculpt.noseWidth;
  assert.equal(documentModel.validateCharacterSpecification(missing).ok, false);

  const unknown = documentModel.cloneSpecification(specification);
  unknown.sculpt['nose-scale-vert-incr'] = 1;
  assert.equal(documentModel.validateCharacterSpecification(unknown).ok, false);

  const nan = documentModel.cloneSpecification(specification);
  nan.sculpt.chinWidth = Number.NaN;
  assert.equal(documentModel.validateCharacterSpecification(nan).ok, false);

  const high = documentModel.cloneSpecification(specification);
  high.sculpt.shoulderWidth = 1.2;
  assert.equal(documentModel.validateCharacterSpecification(high).ok, false);
});

test('sculpt updates clamp into the supported range', () => {
  const specification = documentModel.createDefaultSpecification();
  assert.equal(documentModel.withSculpt(specification, 'waistWidth', 2).sculpt.waistWidth, 1);
  assert.equal(documentModel.withSculpt(specification, 'waistWidth', -1).sculpt.waistWidth, 0);
  assert.equal(specification.sculpt.waistWidth, parameters.SCULPT_PARAMETERS.waistWidth.start);
});

test('paired morphs use only one side at a time', () => {
  assert.deepEqual(pairs.pairWeights(0.5), { decrease: 0, increase: 0 });
  assert.deepEqual(pairs.pairWeights(1), { decrease: 0, increase: 1 });
  assert.deepEqual(pairs.pairWeights(0), { decrease: 1, increase: 0 });
  assert.deepEqual(pairs.pairWeights(0.75), { decrease: 0, increase: 0.5 });
  assert.deepEqual(pairs.pairWeights(0.25), { decrease: 0.5, increase: 0 });
  assert.equal(pairs.valueFromPair(0, 1), 1);
  assert.equal(pairs.valueFromPair(1, 0), 0);
  assert.equal(pairs.valueFromPair(0.4, 0.4), 0.5);
});

test('the MPFB adapter maps sculpt ids onto exported morph targets', () => {
  const adapter = adapters.mpfbTestFemaleAdapter;
  const exported = new Set(morphNames('assets/models/mpfb-test-female.glb'));
  const mapped = adapter.targetNames();
  assert.ok(mapped.length > 0);
  for (const name of mapped) assert.ok(exported.has(name), name);

  const unmapped = [...exported].filter((name) => !mapped.includes(name)).sort();
  assert.deepEqual(unmapped, [
    '$md-$ca-$fe-$yn',
    '$md-universal-$fe-$yn-$av$mu-$av$wg',
    'torso-scale-horiz-decr',
    'torso-scale-horiz-incr',
  ]);

  assert.deepEqual(adapter.mapping('noseWidth'), {
    decrease: ['nose-nostrils-width-decr'],
    increase: ['nose-nostrils-width-incr'],
  });
  assert.deepEqual(adapter.mapping('eyeSpacing'), {
    decrease: ['l-eye-trans-in', 'r-eye-trans-in'],
    increase: ['l-eye-trans-out', 'r-eye-trans-out'],
  });
  assert.deepEqual(adapter.mapping('forehead'), {
    decrease: ['forehead-nubian-decr'],
    increase: ['forehead-nubian-incr'],
  });
  assert.deepEqual(adapter.mapping('jawWidth'), {
    decrease: ['jaw-width-decr'],
    increase: ['jaw-width-incr'],
  });
  assert.deepEqual(adapter.mapping('chinProjection'), {
    decrease: ['chin-projection-decr'],
    increase: ['chin-projection-incr'],
  });
  assert.deepEqual(adapter.mapping('lipFullness'), {
    decrease: ['lip-fullness-decr'],
    increase: ['lip-fullness-incr'],
  });
  assert.deepEqual(adapter.mapping('noseBridgeHeight'), {
    decrease: ['nose-bridge-height-decr'],
    increase: ['nose-bridge-height-incr'],
  });
  assert.deepEqual(adapter.mapping('chestWidth'), {
    decrease: ['chest-width-decr'],
    increase: ['chest-width-incr'],
  });
  assert.deepEqual(adapter.mapping('bustProjection'), {
    decrease: ['bust-projection-decr'],
    increase: ['bust-projection-incr'],
  });
  assert.deepEqual(adapter.mapping('upperArmThickness'), {
    decrease: ['upper-arm-thickness-decr'],
    increase: ['upper-arm-thickness-incr'],
  });
  assert.deepEqual(adapter.mapping('forearmThickness'), {
    decrease: ['forearm-thickness-decr'],
    increase: ['forearm-thickness-incr'],
  });
  assert.deepEqual(adapter.mapping('thighThickness'), {
    decrease: ['thigh-thickness-decr'],
    increase: ['thigh-thickness-incr'],
  });
  assert.deepEqual(adapter.mapping('calfThickness'), {
    decrease: ['calf-thickness-decr'],
    increase: ['calf-thickness-incr'],
  });
  assert.deepEqual(adapter.mapping('shoulderWidth'), {
    decrease: ['measure-shoulder-dist-decr'],
    increase: ['measure-shoulder-dist-incr'],
  });
  assert.deepEqual(adapter.mapping('waistWidth'), {
    decrease: ['measure-waist-circ-decr'],
    increase: ['measure-waist-circ-incr'],
  });
  assert.deepEqual(adapter.mapping('hipWidth'), {
    decrease: ['hip-scale-horiz-decr'],
    increase: ['hip-scale-horiz-incr'],
  });
  assert.deepEqual(adapter.mapping('bust'), {
    decrease: ['breast-volume-vert-down'],
    increase: ['breast-volume-vert-up'],
  });
  assert.deepEqual(adapter.mapping('upperArmLength'), {
    decrease: ['measure-upperarm-length-decr'],
    increase: ['measure-upperarm-length-incr'],
  });
  assert.deepEqual(adapter.mapping('upperLegLength'), {
    decrease: ['upperlegs-height-decr'],
    increase: ['upperlegs-height-incr'],
  });
  assert.deepEqual(adapter.mapping('lowerLegLength'), {
    decrease: ['lowerlegs-height-decr'],
    increase: ['lowerlegs-height-incr'],
  });
  assert.deepEqual(morphNames('assets/models/base-human.glb'), []);
  assert.equal(adapters.adapterForModel('base-human').mapping('noseWidth'), null);
  assert.equal(support.describeSupport(adapters.adapterForModel('base-human'), null, 'chinWidth').available, false);
});

test('applying a sculpt value writes the pair and leaves the other side and macros alone', () => {
  const adapter = adapters.mpfbTestFemaleAdapter;
  const names = [...adapter.targetNames(), '$md-$ca-$fe-$yn'];
  const surface = surfaceFrom(names);
  surface.set('$md-$ca-$fe-$yn', 0.99);

  const raised = adapter.applyParameter(surface, 'noseWidth', 1);
  assert.equal(raised.applied, true);
  assert.deepEqual(weights(surface, ['nose-nostrils-width-decr', 'nose-nostrils-width-incr']), [0, 1]);

  const lowered = adapter.applyParameter(surface, 'eyeHeight', 0);
  assert.equal(lowered.applied, true);
  assert.deepEqual(weights(surface, ['l-eye-height1-decr', 'r-eye-height1-decr', 'l-eye-height1-incr', 'r-eye-height1-incr']), [1, 1, 0, 0]);

  adapter.applyParameter(surface, 'cheekbones', 0.5);
  assert.deepEqual(weights(surface, ['l-cheek-bones-decr', 'r-cheek-bones-decr', 'l-cheek-bones-incr', 'r-cheek-bones-incr']), [0, 0, 0, 0]);
  assert.equal(surface.get('$md-$ca-$fe-$yn'), 0.99);
  assert.equal(adapter.readParameter(surface, 'noseWidth'), 1);

  adapter.applyParameter(surface, 'jawWidth', 1);
  adapter.applyParameter(surface, 'chinProjection', 0);
  adapter.applyParameter(surface, 'lipFullness', 0.75);
  adapter.applyParameter(surface, 'noseBridgeHeight', 0.5);
  assert.deepEqual(weights(surface, ['jaw-width-decr', 'jaw-width-incr']), [0, 1]);
  assert.deepEqual(weights(surface, ['chin-projection-decr', 'chin-projection-incr']), [1, 0]);
  assert.deepEqual(weights(surface, ['lip-fullness-decr', 'lip-fullness-incr']), [0, 0.5]);
  assert.deepEqual(weights(surface, ['nose-bridge-height-decr', 'nose-bridge-height-incr']), [0, 0]);
  assert.equal(surface.get('$md-$ca-$fe-$yn'), 0.99);
});

test('a missing morph target marks the control unavailable and writes nothing', () => {
  const adapter = adapters.mpfbTestFemaleAdapter;
  const names = adapter.targetNames().filter((name) => name !== 'r-eye-trans-out');
  const surface = surfaceFrom(names, 0.2);
  const result = adapter.applyParameter(surface, 'eyeSpacing', 1);
  assert.equal(result.applied, false);
  assert.match(result.reason, /does not include/);
  assert.equal(surface.get('l-eye-trans-out'), 0.2);
  assert.equal(surface.get('l-eye-trans-in'), 0.2);
  assert.equal(adapter.readParameter(surface, 'eyeSpacing'), null);
});

test('reset operations restore neutral sculpt values without renaming the character', () => {
  let state = editorState.createEditorState();
  state = editorState.commitName(state, 'Ada');
  state = editorState.previewSculpt(state, 'chinWidth', 1);
  state = editorState.commitPreview(state, editorState.createEditorState().specification);
  state = editorState.previewSculpt(state, 'shoulderWidth', 0);
  state = editorState.commitPreview(state, { ...state.specification, sculpt: { ...state.specification.sculpt, shoulderWidth: 0.5 } });

  state = editorState.resetParameter(state, 'chinWidth');
  assert.equal(state.specification.sculpt.chinWidth, 0.5);
  assert.equal(state.specification.sculpt.shoulderWidth, 0);

  state = editorState.resetCategory(state, 'body');
  assert.equal(state.specification.sculpt.shoulderWidth, parameters.SCULPT_PARAMETERS.shoulderWidth.start);
  assert.equal(state.specification.name, 'Ada');

  state = editorState.previewSculpt(state, 'noseLength', 1);
  state = editorState.commitPreview(state, { ...state.specification, sculpt: { ...state.specification.sculpt, noseLength: 0.5 } });
  state = editorState.resetCharacter(state);
  assert.equal(state.specification.name, 'Ada');
  for (const id of parameters.SCULPT_PARAMETER_IDS) assert.equal(state.specification.sculpt[id], parameters.SCULPT_PARAMETERS[id].start);

  const undone = editorState.undo(state);
  assert.equal(undone.specification.sculpt.noseLength, 1);
  const redone = editorState.redo(undone);
  assert.equal(redone.specification.sculpt.noseLength, 0.5);
  assert.equal(editorState.canUndo(redone), true);
  assert.equal(editorState.canRedo(redone), false);
});

test('character reset clears hidden morphs and restores authored macros', () => {
  assert.equal(authored.isAuthoredMacro('$md-$ca-$fe-$yn'), true);
  assert.equal(authored.isAuthoredMacro('$md-universal-$fe-$yn-$av$mu-$av$wg'), true);
  assert.equal(authored.isAuthoredMacro('torso-scale-horiz-incr'), false);
  assert.equal(authored.influenceAfterCharacterReset('$md-$ca-$fe-$yn', 0.9902), 0.9902);
  assert.equal(authored.influenceAfterCharacterReset('torso-scale-horiz-incr', 0.8), 0);
  assert.equal(authored.influenceAfterCharacterReset('nose-nostrils-width-incr', 1), 0);
  assert.equal(authored.influenceAfterCharacterReset('$md-$ca-$fe-$yn', Number.NaN), 0);

  const adapter = adapters.mpfbTestFemaleAdapter;
  const surface = surfaceFrom([...adapter.targetNames(), '$md-$ca-$fe-$yn', 'torso-scale-horiz-incr']);
  surface.set('$md-$ca-$fe-$yn', 0);
  surface.set('torso-scale-horiz-incr', 0.8);
  surface.set('nose-nostrils-width-incr', 1);
  surface.set('$md-$ca-$fe-$yn', authored.influenceAfterCharacterReset('$md-$ca-$fe-$yn', 0.9902));
  surface.set('torso-scale-horiz-incr', authored.influenceAfterCharacterReset('torso-scale-horiz-incr', 0.8));
  surface.set('nose-nostrils-width-incr', authored.influenceAfterCharacterReset('nose-nostrils-width-incr', 1));
  adapter.applyAll(surface, documentModel.createDefaultSpecification());
  assert.equal(surface.get('$md-$ca-$fe-$yn'), 0.9902);
  assert.equal(surface.get('torso-scale-horiz-incr'), 0);
  assert.equal(surface.get('nose-nostrils-width-incr'), 0);
  assert.equal(surface.get('nose-nostrils-width-decr'), 0);
});

test('undo restores the specification from before a committed sculpt change', () => {
  let state = editorState.createEditorState();
  const before = state.specification;
  state = editorState.previewSculpt(state, 'waistWidth', 0.8);
  assert.equal(editorState.canUndo(state), false);
  state = editorState.commitPreview(state, before);
  assert.equal(state.specification.sculpt.waistWidth, 0.8);
  state = editorState.undo(state);
  assert.equal(state.specification.sculpt.waistWidth, parameters.SCULPT_PARAMETERS.waistWidth.start);
  state = editorState.redo(state);
  assert.equal(state.specification.sculpt.waistWidth, 0.8);
});

test('unsupported catalogue controls stay disconnected', () => {
  const adapter = adapters.mpfbTestFemaleAdapter;
  const names = new Set(adapter.targetNames());
  const surface = surfaceFrom([...names]);
  const availability = {
    available(id) {
      return support.describeSupport(adapter, surface, id).available;
    },
    reason(id) {
      return support.describeSupport(adapter, surface, id).reason;
    },
  };
  const face = sections.controlsForCategory('face', availability);
  const sliders = face.sections.flatMap((section) => section.controls).filter((control) => control.kind === 'slider');
  assert.equal(sliders.find((control) => control.id === 'jawWidth').available, true);
  assert.equal(sliders.find((control) => control.id === 'lipFullness').available, true);
  for (const id of parameters.sculptIdsInCategory('face')) {
    assert.equal(sliders.find((control) => control.id === id).available, true, id);
  }
  assert.equal(sliders.some((control) => control.id === 'faceWidth'), false);
  const unavailable = face.sections.flatMap((section) => section.controls).filter((control) => control.kind !== 'slider');
  assert.ok(unavailable.some((control) => control.label === 'Face width'));
  assert.ok(unavailable.some((control) => control.label === 'Eye size'));
  assert.ok(unavailable.every((control) => control.connected === false));

  const body = sections.controlsForCategory('body', availability);
  const bodySliders = body.sections.flatMap((section) => section.controls).filter((control) => control.kind === 'slider');
  for (const id of ['shoulderWidth', 'chestWidth', 'waistWidth', 'hipWidth', 'bust', 'bustProjection', 'upperArmLength', 'upperArmThickness', 'forearmThickness', 'upperLegLength', 'thighThickness', 'lowerLegLength', 'calfThickness']) {
    assert.equal(bodySliders.find((control) => control.id === id).available, true, id);
  }
  const bodyNotes = body.sections.flatMap((section) => section.controls).filter((control) => control.kind !== 'slider');
  assert.equal(bodySliders.find((control) => control.id === 'height').available, true);
  assert.ok(bodyNotes.every((control) => control.label !== 'Height'));
  assert.ok(bodyNotes.some((control) => control.label === 'Torso length'));
  assert.ok(bodyNotes.every((control) => control.connected === false));

  const clothing = sections.controlsForCategory('clothing', availability);
  assert.equal(clothing.clothing.available, false);
  assert.match(clothing.intro, /no body/);
  assert.equal(clothing.sections.length, 0);
  const fitted = sections.controlsForCategory('clothing', availability, { available: true, reason: null });
  assert.equal(fitted.clothing.available, true);
  assert.match(fitted.intro, /dress/i);
});

test('the exported GLB keeps the original morphs and stores added shape keys at neutral', () => {
  const model = femaleModel();
  assert.deepEqual(model.names.slice(0, ORIGINAL_TARGETS.length), ORIGINAL_TARGETS);
  for (const name of [...FACIAL_TARGETS, ...BODY_TARGETS]) {
    const index = model.names.indexOf(name);
    assert.ok(index >= ORIGINAL_TARGETS.length, name);
    assert.equal(model.weights[index], 0, name);
    assert.ok(sparsePositions(model, name).size > 20, name);
  }
  for (const name of ['$md-$ca-$fe-$yn', '$md-universal-$fe-$yn-$av$mu-$av$wg']) {
    const weight = model.weights[model.names.indexOf(name)];
    assert.ok(weight > 0.98 && weight < 0.995, `${name} ${weight}`);
  }
  assert.ok(model.otherMorphCounts.every((count) => count === 0));
});

test('combined sculpt controls keep one side of each pair and bounded mesh deltas', () => {
  const adapter = adapters.mpfbTestFemaleAdapter;
  const model = femaleModel();
  const combinations = [
    [['jawWidth', 1], ['chinWidth', 0.2]],
    [['chinProjection', 0.8], ['chinWidth', 1]],
    [['lipFullness', 1], ['mouthWidth', 0.15]],
    [['noseBridgeHeight', 1], ['noseLength', 0]],
    [['noseBridgeHeight', 0.85], ['noseTipWidth', 1]],
    [['chestWidth', 1], ['bust', 0.2]],
    [['bustProjection', 1], ['bust', 1]],
    [['upperArmThickness', 1], ['upperArmLength', 0]],
    [['forearmThickness', 0.8], ['upperArmThickness', 1]],
    [['thighThickness', 1], ['hipWidth', 0.25]],
    [['calfThickness', 1], ['lowerLegLength', 0.8]],
  ];

  for (const combination of combinations) {
    const surface = surfaceFrom(model.names);
    surface.set('$md-$ca-$fe-$yn', 0.9902);
    surface.set('$md-universal-$fe-$yn-$av$mu-$av$wg', 0.9902);
    const influences = [];
    for (const [id, value] of combination) {
      const applied = adapter.applyParameter(surface, id, value);
      assert.equal(applied.applied, true, id);
      const mapping = adapter.mapping(id);
      const expected = pairs.pairWeights(value);
      for (const name of mapping.decrease) assert.equal(surface.get(name), expected.decrease, name);
      for (const name of mapping.increase) assert.equal(surface.get(name), expected.increase, name);
      const decreaseActive = mapping.decrease.some((name) => surface.get(name) > 0);
      const increaseActive = mapping.increase.some((name) => surface.get(name) > 0);
      assert.equal(decreaseActive && increaseActive, false, id);
      for (const name of mapping.decrease) {
        if (expected.decrease > 0) influences.push({ name, weight: expected.decrease });
      }
      for (const name of mapping.increase) {
        if (expected.increase > 0) influences.push({ name, weight: expected.increase });
      }
    }
    assert.equal(surface.get('$md-$ca-$fe-$yn'), 0.9902);
    assert.equal(surface.get('$md-universal-$fe-$yn-$av$mu-$av$wg'), 0.9902);
    const displacement = combinedDisplacement(model, influences);
    assert.ok(displacement.vertices > 0);
    assert.ok(displacement.maximum < 0.12, `${combination.map(([id]) => id).join('+')} moved ${displacement.maximum}`);

    const reference = documentModel.createDefaultSpecification();
    adapter.applyAll(surface, reference);
    for (const id of parameters.SCULPT_PARAMETER_IDS) {
      const mapping = adapter.mapping(id);
      if (!mapping) continue;
      const expected = pairs.pairWeights(reference.sculpt[id]);
      for (const name of mapping.decrease) assert.equal(surface.get(name), expected.decrease, name);
      for (const name of mapping.increase) assert.equal(surface.get(name), expected.increase, name);
    }
    assert.equal(surface.get('$md-$ca-$fe-$yn'), 0.9902);
    assert.equal(surface.get('$md-universal-$fe-$yn-$av$mu-$av$wg'), 0.9902);
  }
});

test('undo and redo restore a new body control without touching the other sculpt values', () => {
  let state = editorState.createEditorState();
  const before = state.specification;
  state = editorState.previewSculpt(state, 'chestWidth', 0.1);
  state = editorState.commitPreview(state, before);
  assert.equal(state.specification.sculpt.chestWidth, 0.1);
  assert.equal(state.specification.sculpt.lipFullness, 0.5);
  state = editorState.undo(state);
  assert.equal(state.specification.sculpt.chestWidth, parameters.SCULPT_PARAMETERS.chestWidth.start);
  state = editorState.redo(state);
  assert.equal(state.specification.sculpt.chestWidth, 0.1);
  state = editorState.resetCharacter(state);
  for (const id of parameters.SCULPT_PARAMETER_IDS) assert.equal(state.specification.sculpt[id], parameters.SCULPT_PARAMETERS[id].start);
});

function luma(rgb) {
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}

test('default skin is the painted tone with no freckles or beauty mark', () => {
  const skin = skinModel.defaultSkin();
  assert.equal(skin.tone, skinModel.REFERENCE_SKIN_TONE);
  assert.equal(skin.undertone, 'neutral');
  assert.equal(skin.freckleIntensity, 0);
  assert.equal(skin.beautyPlacement, 'none');
  assert.equal(skinModel.skinToneInRange(skin.tone), true);
  for (const preset of skinModel.SKIN_TONE_PRESETS) {
    assert.equal(skinModel.clampSkinTone(preset.tone), preset.tone, preset.id);
  }
  const specification = documentModel.createDefaultSpecification();
  assert.deepEqual(specification.skin, skin);
});

test('skin validation keeps natural tones and rejects the rest', () => {
  const specification = documentModel.createDefaultSpecification();
  const saved = JSON.parse(JSON.stringify(specification));
  saved.skin.tone = '#8d552f';
  saved.skin.undertone = 'warm';
  saved.skin.freckleIntensity = 0.4;
  saved.skin.freckleSize = 0.2;
  saved.skin.beautyPlacement = 'cheek';
  saved.skin.beautyIntensity = 0.8;
  const restored = documentModel.validateCharacterSpecification(saved);
  assert.equal(restored.ok, true);
  assert.equal(restored.specification.skin.tone, '#8d552f');
  assert.equal(restored.specification.skin.undertone, 'warm');
  assert.equal(restored.specification.skin.beautyPlacement, 'cheek');
  assert.equal(documentModel.specificationsMatch(restored.specification, documentModel.cloneSpecification(restored.specification)), true);

  const neon = documentModel.cloneSpecification(specification);
  neon.skin.tone = '#00ff00';
  assert.equal(documentModel.validateCharacterSpecification(neon).ok, false);
  const extra = documentModel.cloneSpecification(specification);
  extra.skin.pores = 1;
  assert.equal(documentModel.validateCharacterSpecification(extra).ok, false);
  const missing = documentModel.cloneSpecification(specification);
  delete missing.skin;
  assert.equal(documentModel.validateCharacterSpecification(missing).ok, false);
});

test('skin tone, undertone, freckles, and beauty marks change the sampled colour', () => {
  const reference = skinAdjust.paintedReferenceLinear();
  const cheek = [0.889, 0.4486];
  const body = [0.46, 0.34];
  const lip = [0.9464, 0.5168];
  const albedo = [0.62, 0.4, 0.28];
  const neutral = { ...skinModel.defaultSkin(), tone: skinModel.PAINTED_SKIN_TONE };
  const unchanged = skinAdjust.adjustSkinColor(albedo, neutral, cheek, reference);
  for (let channel = 0; channel < 3; channel += 1) {
    assert.ok(Math.abs(unchanged[channel] - albedo[channel]) < 0.0001);
  }

  const light = skinAdjust.adjustSkinColor(albedo, { ...neutral, tone: '#edd0b4' }, cheek, reference);
  const deep = skinAdjust.adjustSkinColor(albedo, { ...neutral, tone: '#5c3317' }, cheek, reference);
  assert.ok(luma(light) > luma(unchanged));
  assert.ok(luma(deep) < luma(unchanged));

  const warm = skinAdjust.adjustSkinColor(albedo, { ...neutral, undertone: 'warm' }, body, reference);
  const cool = skinAdjust.adjustSkinColor(albedo, { ...neutral, undertone: 'cool' }, body, reference);
  assert.ok(Math.abs(luma(warm) - luma(unchanged)) < 0.02);
  assert.ok(Math.abs(luma(cool) - luma(unchanged)) < 0.02);
  assert.ok(warm[0] > cool[0]);
  assert.ok(cool[2] > warm[2]);

  const freckled = { ...neutral, freckleIntensity: 1, freckleSize: 0.45 };
  let spotted = null;
  for (let u = 80; u < 94 && !spotted; u += 1) {
    for (let v = 36; v < 60; v += 1) {
      const uv = [u / 100, v / 100];
      if (skinAdjust.freckleMask(uv, 0.45) > 0.4 && skinAdjust.faceWindow(uv) > 0.8 && skinAdjust.lipWindow(uv) < 0.2) {
        spotted = uv;
      }
    }
  }
  assert.ok(spotted, 'expected a freckle inside the face window');
  const faceFreckles = skinAdjust.adjustSkinColor(albedo, freckled, spotted, reference);
  const bodyFreckles = skinAdjust.adjustSkinColor(albedo, freckled, body, reference);
  const lipFreckles = skinAdjust.adjustSkinColor(albedo, freckled, lip, reference);
  const again = skinAdjust.adjustSkinColor(albedo, freckled, spotted, reference);
  assert.ok(luma(faceFreckles) < luma(unchanged));
  assert.deepEqual(faceFreckles, again);
  assert.ok(Math.abs(luma(bodyFreckles) - luma(unchanged)) < 0.0001);
  assert.ok(luma(lipFreckles) > luma(faceFreckles));

  const marked = skinAdjust.adjustSkinColor(albedo, { ...neutral, beautyPlacement: 'cheek', beautyIntensity: 1 }, cheek, reference);
  const unmarked = skinAdjust.adjustSkinColor(albedo, { ...neutral, beautyPlacement: 'none', beautyIntensity: 1 }, cheek, reference);
  assert.ok(luma(marked) < luma(unchanged));
  assert.ok(Math.abs(luma(unmarked) - luma(unchanged)) < 0.0001);
});

test('skin adjustment targets only the painted body material and allocates no texture', () => {
  assert.equal(skinAdjust.materialReceivesSkin('TestFemale.body'), true);
  for (const name of skinAdjust.SKIN_EXCLUDED_MATERIALS) {
    assert.equal(skinAdjust.materialReceivesSkin(name), false, name);
  }
  assert.equal(skinAdjust.skinAppearanceAllocatesTextures(), false);
  const source = skinAdjust.skinFragmentSource();
  assert.match(source, /0\.889/);
  assert.match(source, /0\.9775/);
  assert.equal(source.includes('eyebrow'), false);
  assert.equal(source.includes('uFreckleAmount'), true);
});

test('skin changes undo, redo, reset, and round-trip without touching sculpt', () => {
  let state = editorState.createEditorState();
  const before = state.specification;
  state = editorState.previewSkin(state, { tone: '#8d552f', freckleIntensity: 0.6 });
  assert.equal(editorState.canUndo(state), false);
  state = editorState.commitPreview(state, before);
  assert.equal(state.specification.skin.tone, '#8d552f');
  assert.equal(state.specification.sculpt.jawWidth, 0.5);
  state = editorState.undo(state);
  assert.equal(state.specification.skin.tone, skinModel.REFERENCE_SKIN_TONE);
  assert.equal(state.specification.skin.freckleIntensity, 0);
  state = editorState.redo(state);
  assert.equal(state.specification.skin.freckleIntensity, 0.6);

  state = editorState.resetSkinSetting(state, 'freckleIntensity');
  assert.equal(state.specification.skin.freckleIntensity, 0);
  assert.equal(state.specification.skin.tone, '#8d552f');
  state = editorState.previewSculpt(state, 'jawWidth', 0.2);
  state = editorState.commitPreview(state, state.specification);
  state = editorState.resetCategory(state, 'skin');
  assert.equal(state.specification.skin.tone, skinModel.REFERENCE_SKIN_TONE);
  assert.equal(state.specification.sculpt.jawWidth, 0.2);
  state = editorState.resetCharacter(state);
  assert.equal(state.specification.skin.beautyPlacement, 'none');
  assert.equal(state.specification.sculpt.jawWidth, 0.5);

  const reloaded = documentModel.validateCharacterSpecification(JSON.parse(JSON.stringify(before)));
  assert.equal(reloaded.ok, true);
  assert.deepEqual(reloaded.specification.skin, skinModel.defaultSkin());
});

test('skin controls are available on the painted model and unavailable without one', () => {
  const availability = { available: () => false, reason: () => null };
  const painted = sections.controlsForCategory('skin', availability, { available: true, reason: null });
  assert.equal(painted.skin.available, true);
  assert.match(painted.intro, /painted body texture/);
  const flat = sections.controlsForCategory('skin', availability, {
    available: false,
    reason: 'This model has no painted skin texture, so skin tone, undertone, freckles, and beauty marks are unavailable.',
  });
  assert.equal(flat.skin.available, false);
  assert.match(flat.intro, /unavailable/);
  assert.match(flat.skin.reason, /no painted skin texture/);
});

test('default hair is the painted short cap and clothing starts empty', () => {
  const hair = hairModel.defaultHair();
  const clothing = clothingModel.defaultClothing();
  assert.equal(hair.style, 'short');
  assert.equal(hair.color, '#222323');
  assert.equal(hair.highlightAmount, 0);
  assert.equal(clothing.outfit, 'none');
  assert.deepEqual(clothingModel.wornGarments(clothing), []);
  const specification = documentModel.createDefaultSpecification();
  assert.deepEqual(specification.hair, hair);
  assert.deepEqual(specification.clothing, clothing);
  assert.equal(hairModel.HAIR_STYLES.includes('curls'), false);
  assert.equal(hairModel.HAIR_STYLES.includes('short'), true);
});

test('hair and clothing validation accepts supported choices only', () => {
  const specification = documentModel.createDefaultSpecification();
  const saved = JSON.parse(JSON.stringify(specification));
  saved.hair.style = 'bob';
  saved.hair.color = '#E6C48A';
  saved.hair.highlight = '#fff1d6';
  saved.hair.highlightAmount = 0.4;
  saved.clothing.outfit = 'halter-dress';
  const restored = documentModel.validateCharacterSpecification(saved);
  assert.equal(restored.ok, true);
  assert.equal(restored.specification.hair.style, 'bob');
  assert.equal(restored.specification.hair.color, '#e6c48a');
  assert.deepEqual(clothingModel.wornGarments(restored.specification.clothing), ['halter-dress']);

  const curls = documentModel.cloneSpecification(specification);
  curls.hair.style = 'curls';
  assert.equal(documentModel.validateCharacterSpecification(curls).ok, false);
  const shoes = documentModel.cloneSpecification(specification);
  shoes.clothing.outfit = 'boots';
  assert.equal(documentModel.validateCharacterSpecification(shoes).ok, false);
  const missing = documentModel.cloneSpecification(specification);
  delete missing.hair;
  assert.equal(documentModel.validateCharacterSpecification(missing).ok, false);
});

test('the halter dress outfit toggles on and off', () => {
  let clothing = clothingModel.defaultClothing();
  assert.deepEqual(clothingModel.wornGarments(clothing), []);
  clothing = clothingModel.equipOutfit(clothing, 'halter-dress');
  assert.deepEqual(clothingModel.wornGarments(clothing), ['halter-dress']);
  clothing = clothingModel.equipOutfit(clothing, 'none');
  assert.deepEqual(clothingModel.wornGarments(clothing), []);
});

function insideConvexRegion(point, planes) {
  return planes.every((plane) => point[0] * plane.normal[0] + point[1] * plane.normal[1] + point[2] * plane.normal[2] + plane.constant <= 0);
}

function insideAnyRegion(point, regions) {
  return regions.some((region) => insideConvexRegion(point, region));
}

test('garment plane regions stay on the body and off the face, and hair colour keeps strand brightness', () => {
  assert.equal(insideAnyRegion([0.1, 1.2, 0.05], garmentRegions.bodiceRegions()), true);
  assert.equal(insideAnyRegion([0.1, 1.2, -0.05], garmentRegions.bodiceRegions()), false);
  assert.equal(insideAnyRegion([0.02, 1.41, 0.02], garmentRegions.chokerRegions()), true);
  assert.equal(insideAnyRegion([0.02, 1.5, 0.02], garmentRegions.chokerRegions()), false);
  assert.equal(insideAnyRegion([0.1, 1.1, 0.05], garmentRegions.braRegions()), true);
  assert.equal(insideAnyRegion([0.3, 1.1, 0.05], garmentRegions.braRegions()), false);
  assert.equal(insideAnyRegion([0.02, 0.95, 0], garmentRegions.briefsRegions()), true);
  assert.equal(insideAnyRegion([0.15, 0.95, 0], garmentRegions.briefsRegions()), false);
  assert.equal(garmentRegions.inBob([0, 1.55, -0.04]), true);
  assert.equal(garmentRegions.inBob([0.02, 1.5, 0.12]), false);
  assert.equal(garmentRegions.inScalpCap([0, 1.55, -0.04]), true);
  assert.equal(garmentRegions.inLongHair([0, 1.25, -0.04]), true);
  assert.equal(garmentRegions.styleUsesCards('short'), true);
  assert.equal(garmentRegions.styleUsesCards('long'), false);

  const reference = hairAdjust.paintedHairLinear();
  const albedo = reference.slice();
  const same = hairAdjust.adjustHairColor(albedo, '#222323', '#8a6a52', 0, reference);
  for (let channel = 0; channel < 3; channel += 1) {
    assert.ok(Math.abs(same[channel] - albedo[channel]) < 0.02, same[channel]);
  }
  const blonde = hairAdjust.adjustHairColor(albedo, '#e6c48a', '#fff1d6', 0, reference);
  const black = hairAdjust.adjustHairColor(albedo, '#1c1c1c', '#fff1d6', 0, reference);
  const blondeLuma = blonde[0] * 0.2126 + blonde[1] * 0.7152 + blonde[2] * 0.0722;
  const blackLuma = black[0] * 0.2126 + black[1] * 0.7152 + black[2] * 0.0722;
  assert.ok(blondeLuma > blackLuma);
  const highlighted = hairAdjust.adjustHairColor([0.2, 0.2, 0.2], '#222323', '#e6c48a', 1, reference);
  const plain = hairAdjust.adjustHairColor([0.2, 0.2, 0.2], '#222323', '#e6c48a', 0, reference);
  assert.ok(highlighted[0] > plain[0]);
  assert.equal(hairAdjust.materialReceivesHairColor('TestFemale.short04'), true);
  for (const name of hairAdjust.HAIR_EXCLUDED_MATERIALS) {
    assert.equal(hairAdjust.materialReceivesHairColor(name), false, name);
  }
  assert.equal(wardrobe.appearanceSwapAllocatesGeometry(), false);
});

test('hair and clothing undo, redo, and reset without touching sculpt', () => {
  let state = editorState.createEditorState();
  const beforeHair = state.specification;
  state = editorState.previewHair(state, { style: 'long', color: '#e6c48a' });
  state = editorState.commitPreview(state, beforeHair);
  const beforeDress = state.specification;
  state = editorState.equipClothingOutfit(state, 'halter-dress');
  state = editorState.commitPreview(state, beforeDress);
  assert.equal(state.specification.hair.style, 'long');
  assert.equal(state.specification.clothing.outfit, 'halter-dress');
  assert.equal(state.specification.sculpt.chestWidth, parameters.SCULPT_PARAMETERS.chestWidth.start);
  state = editorState.undo(state);
  assert.equal(state.specification.clothing.outfit, 'none');
  assert.equal(state.specification.hair.style, 'long');
  state = editorState.undo(state);
  assert.equal(state.specification.hair.style, 'short');
  state = editorState.redo(state);
  assert.equal(state.specification.hair.style, 'long');
  state = editorState.resetCategory(state, 'hair');
  assert.equal(state.specification.hair.style, 'short');
  assert.equal(state.specification.clothing.outfit, 'none');
  state = editorState.resetCharacter(state);
  assert.equal(state.specification.clothing.outfit, 'none');
  assert.equal(state.specification.hair.color, '#222323');
  assert.equal(state.specification.sculpt.chestWidth, parameters.SCULPT_PARAMETERS.chestWidth.start);
  const roundTrip = documentModel.validateCharacterSpecification(JSON.parse(JSON.stringify(documentModel.createDefaultSpecification())));
  assert.equal(roundTrip.ok, true);
  assert.equal(roundTrip.specification.hair.style, 'short');
  assert.deepEqual(clothingModel.wornGarments(roundTrip.specification.clothing), []);
});

