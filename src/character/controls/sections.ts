import { ASSET_CATALOGUE, type AssetCategory } from '../../game/appearance/catalogue';
import { DEFAULT_PLAYER_APPEARANCE } from '../../game/appearance/defaults';
import {
  EDITOR_CATEGORIES,
  SCULPT_PARAMETERS,
  sculptIdsInCategory,
  type EditorCategory,
  type SculptParameterId,
} from '../specification/parameters';

const UNCONNECTED = 'Listed in the catalogue. No 3D asset is connected.';
const NO_MATERIAL = 'No material control is connected for this model.';

export type SliderControlModel = {
  kind: 'slider';
  id: SculptParameterId;
  label: string;
  description: string;
  available: boolean;
  reason: string | null;
};

export type ChoiceControlModel = {
  kind: 'choices';
  id: string;
  label: string;
  detail: string;
  connected: false;
  choices: { id: string; name: string }[];
};

export type ColorControlModel = {
  kind: 'color';
  id: string;
  label: string;
  detail: string;
  connected: false;
  value: string;
};

export type AssetControlModel = {
  kind: 'assets';
  id: string;
  label: string;
  detail: string;
  connected: false;
  assets: { id: string; name: string }[];
};

export type NoteControlModel = {
  kind: 'note';
  id: string;
  label: string;
  detail: string;
  connected: false;
};

export type ControlModel = SliderControlModel | ChoiceControlModel | ColorControlModel | AssetControlModel | NoteControlModel;

export type ControlSection = {
  title: string;
  controls: ControlModel[];
};

export type SkinAvailability = {
  available: boolean;
  reason: string | null;
};

export type CategoryPanel = {
  category: EditorCategory;
  label: string;
  intro: string;
  sections: ControlSection[];
  skin?: SkinAvailability;
};

export type SculptAvailability = {
  available(id: SculptParameterId): boolean;
  reason(id: SculptParameterId): string | null;
};

function catalogueChoices(category: AssetCategory): { id: string; name: string }[] {
  return ASSET_CATALOGUE.filter((asset) => asset.category === category).map((asset) => ({ id: asset.id, name: asset.name }));
}

function choices(id: string, label: string, category: AssetCategory): ChoiceControlModel {
  return { kind: 'choices', id, label, detail: UNCONNECTED, connected: false, choices: catalogueChoices(category) };
}

function color(id: string, label: string, value: string): ColorControlModel {
  return { kind: 'color', id, label, detail: NO_MATERIAL, connected: false, value };
}

function assets(id: string, label: string, category: AssetCategory, exclude: readonly string[] = []): AssetControlModel {
  return {
    kind: 'assets',
    id,
    label,
    detail: UNCONNECTED,
    connected: false,
    assets: catalogueChoices(category).filter((asset) => !exclude.includes(asset.id)),
  };
}

function note(id: string, label: string, detail: string): NoteControlModel {
  return { kind: 'note', id, label, detail, connected: false };
}

function sculptSection(category: 'face' | 'body', availability: SculptAvailability): ControlSection {
  return {
    title: 'Sculpt',
    controls: sculptIdsInCategory(category).map((id) => {
      const parameter = SCULPT_PARAMETERS[id];
      const available = availability.available(id);
      return {
        kind: 'slider' as const,
        id,
        label: parameter.label,
        description: parameter.description,
        available,
        reason: available ? null : availability.reason(id),
      };
    }),
  };
}

const FACE_UNAVAILABLE: ControlModel[] = [
  note('face.width', 'Face width', 'Widening the whole face would leave the eyes, brows, and lashes in place. Cheekbones are a separate control.'),
  note('face.length', 'Face length', 'Lengthening the face would leave the eyes, teeth, and tongue in place.'),
  note('face.jawShape', 'Jaw shape', 'Jaw width is a slider. There is no jaw-shape preset on this mesh.'),
  note('eyes.size', 'Eye size', 'The eyeballs are a separate mesh and do not follow body morphs. Eye height only moves the lids.'),
  note('eyes.depth', 'Eye depth', 'Moving the sockets in or out would leave the eyeballs behind.'),
  choices('eyes.shape', 'Eye shape', 'eye-shape'),
  choices('eyes.brows', 'Eyebrow shape', 'eyebrow'),
  color('eyes.color', 'Eye colour', DEFAULT_PLAYER_APPEARANCE.eyes.eyeColor),
  color('eyes.browColor', 'Eyebrow colour', DEFAULT_PLAYER_APPEARANCE.eyes.eyebrowColor),
  choices('nose.tipShape', 'Nose tip shape', 'nose-tip'),
  note('nose.nostrilShape', 'Nostril shape', 'Nostril width is the nose-width slider. There is no nostril-shape target.'),
  note('mouth.position', 'Mouth position', 'Moving the mouth would leave the teeth and tongue in place.'),
  note('mouth.upper', 'Upper lip', 'Lip fullness moves both lips together. A separate upper lip would open the mouth onto the teeth.'),
  note('mouth.lower', 'Lower lip', 'Lip fullness moves both lips together. A separate lower lip would open the mouth onto the teeth.'),
  color('mouth.color', 'Lip colour', DEFAULT_PLAYER_APPEARANCE.mouth.lipColor),
];

const BODY_UNAVAILABLE: ControlModel[] = [
  note('body.height', 'Height', 'A height morph on the body would lift the head mesh off the eyes, hair, teeth, and tongue. The bones would stay put.'),
  note('body.torso', 'Torso length', 'Lengthening the torso would lift the head mesh off the eyes, hair, teeth, and tongue.'),
  note('body.arm', 'Overall arm length', 'Upper-arm length is a slider. There is no forearm-length target, and the hand would separate from the bones.'),
  note('body.leg', 'Overall leg length', 'Upper-leg and lower-leg length are separate controls.'),
  note('body.shoulderShape', 'Shoulder shape', 'Shoulder width is a slider. There is no shoulder-shape target on this mesh.'),
  note('body.ankle', 'Ankle size', 'The ankle has too little separate geometry for a reliable thickness control.'),
  note('body.shape', 'Body-type presets', 'Slimmer or fuller proportions come from the width and thickness sliders. There is no body-type target.'),
];

export function controlsForCategory(
  category: EditorCategory,
  availability: SculptAvailability,
  skin: SkinAvailability = { available: false, reason: 'This model has no painted skin texture to adjust.' },
): CategoryPanel {
  const label = EDITOR_CATEGORIES.find((entry) => entry.id === category)?.label ?? category;
  if (category === 'face') {
    return {
      category,
      label,
      intro: 'Sliders drive morph targets on the loaded body. 0.50 is the exported neutral.',
      sections: [sculptSection('face', availability), { title: 'Not on this model', controls: FACE_UNAVAILABLE }],
    };
  }
  if (category === 'body') {
    return {
      category,
      label,
      intro: 'Body sliders drive morph targets on the loaded body. 0.50 is the exported neutral.',
      sections: [sculptSection('body', availability), { title: 'Not on this model', controls: BODY_UNAVAILABLE }],
    };
  }
  if (category === 'skin') {
    return {
      category,
      label,
      intro: skin.available
        ? 'Tone and undertone recolour the painted body texture and keep its detail. Freckles and beauty marks are drawn on the face. Eyes, teeth, tongue, hair, brows, and lashes stay on their own materials.'
        : 'This model has no painted skin texture, so skin tone, undertone, freckles, and beauty marks are unavailable.',
      sections: [],
      skin,
    };
  }
  if (category === 'hair') {
    return {
      category,
      label,
      intro: 'The model includes one hair mesh. Catalogue hairstyles are not connected to it.',
      sections: [
        {
          title: 'Hair',
          controls: [
            assets('hair.style', 'Hairstyle', 'hairstyle'),
            note('hair.length', 'Hair length', 'No hair-length asset or control is connected.'),
            note('hair.texture', 'Hair texture', 'No hair-texture asset or control is connected.'),
            color('hair.color', 'Hair colour', DEFAULT_PLAYER_APPEARANCE.hair.hairColor),
            color('hair.highlight', 'Highlights', DEFAULT_PLAYER_APPEARANCE.hair.hairHighlightColor),
          ],
        },
      ],
    };
  }
  if (category === 'makeup') {
    return {
      category,
      label,
      intro: 'No makeup materials are connected.',
      sections: [
        {
          title: 'Makeup',
          controls: [
            assets('makeup.preset', 'Preset', 'makeup'),
            note('makeup.foundation', 'Foundation', NO_MATERIAL),
            color('makeup.eyeshadow', 'Eyeshadow', DEFAULT_PLAYER_APPEARANCE.makeup.eyeshadowColor),
            note('makeup.eyeliner', 'Eyeliner', NO_MATERIAL),
            note('makeup.mascara', 'Mascara', NO_MATERIAL),
            color('makeup.lipstick', 'Lipstick', DEFAULT_PLAYER_APPEARANCE.makeup.lipstickColor),
            note('makeup.blush', 'Blush', NO_MATERIAL),
          ],
        },
      ],
    };
  }
  if (category === 'clothing') {
    const dress = catalogueChoices('outfit').filter((asset) => asset.id === 'simple-dress');
    return {
      category,
      label,
      intro: 'No clothing meshes are connected.',
      sections: [
        { title: 'Dresses', controls: [{ kind: 'assets', id: 'clothing.dresses', label: 'Dresses', detail: UNCONNECTED, connected: false, assets: dress }] },
        { title: 'Outfits', controls: [assets('clothing.outfits', 'Outfits', 'outfit', ['simple-dress'])] },
        { title: 'Tops', controls: [assets('clothing.tops', 'Tops', 'top')] },
        { title: 'Bottoms', controls: [assets('clothing.bottoms', 'Bottoms', 'bottom')] },
        { title: 'Shoes', controls: [assets('clothing.shoes', 'Shoes', 'footwear')] },
      ],
    };
  }
  return {
    category,
    label,
    intro: 'No accessory meshes are connected.',
    sections: [
      {
        title: 'Accessories',
        controls: [assets('accessories.items', 'Glasses, earrings, necklaces, and other accessories', 'accessory')],
      },
    ],
  };
}
