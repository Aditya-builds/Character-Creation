import { formatSculptReadout } from '../specification/height';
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
  readout: (value: number) => string;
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
  hair?: SkinAvailability;
  clothing?: SkinAvailability;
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
        readout: (value) => formatSculptReadout(id, value),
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
      intro: 'The starting body is the 178 cm reference: about a 91 cm bust, a 61 cm waist, and 91 cm hips, with long legs. 0.50 on a shape slider is still the exported mesh. A plum bra and briefs stay on so the base body is shown covered.',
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
      intro: skin.available
        ? 'Short keeps the painted hair cards and covers the back of the head. Bob and long hair are separate shapes. Wavy, curly, and tied-back styles are not listed because this character has no mesh for them.'
        : 'This model has no hair mesh to recolour or replace.',
      sections: [],
      hair: skin,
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
    return {
      category,
      label,
      intro: skin.available
        ? 'A dress is worn on its own. A t-shirt and trousers can be worn together. Other catalogue pieces are not listed because they have no mesh.'
        : 'This model has no body to fit clothing to.',
      sections: [],
      clothing: skin,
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
