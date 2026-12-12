/**
 * Stable sculpt ids for the character editor.
 * Morph target names belong to a model adapter, not to this description.
 * 0 is the smaller extreme, 0.5 is the exported neutral, 1 is the larger extreme.
 * `start` is the reference body the editor opens on. Face controls stay at the exported neutral.
 */

export const CHARACTER_SPECIFICATION_VERSION = 1;

export const EDITOR_CATEGORIES = [
  { id: 'face', label: 'Face' },
  { id: 'body', label: 'Body' },
  { id: 'skin', label: 'Skin' },
  { id: 'hair', label: 'Hair' },
  { id: 'makeup', label: 'Makeup' },
  { id: 'clothing', label: 'Clothing' },
  { id: 'accessories', label: 'Accessories' },
] as const;

export type EditorCategory = (typeof EDITOR_CATEGORIES)[number]['id'];

export const SCULPT_PARAMETER_IDS = [
  'eyeHeight',
  'eyeSpacing',
  'noseWidth',
  'noseLength',
  'noseBridgeHeight',
  'noseTipWidth',
  'mouthWidth',
  'mouthHeight',
  'lipFullness',
  'jawWidth',
  'chinWidth',
  'chinHeight',
  'chinProjection',
  'cheekbones',
  'forehead',
  'height',
  'shoulderWidth',
  'chestWidth',
  'waistWidth',
  'hipWidth',
  'bust',
  'bustProjection',
  'upperArmLength',
  'upperArmThickness',
  'forearmThickness',
  'upperLegLength',
  'thighThickness',
  'lowerLegLength',
  'calfThickness',
] as const;

export type SculptParameterId = (typeof SCULPT_PARAMETER_IDS)[number];

export type SculptParameter = {
  id: SculptParameterId;
  label: string;
  description: string;
  category: 'face' | 'body';
  min: 0;
  max: 1;
  neutral: 0.5;
  /** Value restored by reset and used for a new character. */
  start: number;
  /** Applied by the viewer rather than a morph target. */
  direct?: boolean;
};

const FACE = 'face' as const;
const BODY = 'body' as const;

function sculpt(
  id: SculptParameterId,
  label: string,
  description: string,
  category: 'face' | 'body',
  start = 0.5,
  direct = false,
): SculptParameter {
  return { id, label, description, category, min: 0, max: 1, neutral: 0.5, start, direct };
}

export const SCULPT_PARAMETERS: Record<SculptParameterId, SculptParameter> = {
  eyeHeight: sculpt('eyeHeight', 'Eye height', 'Raises or lowers both eyes together.', FACE),
  eyeSpacing: sculpt('eyeSpacing', 'Eye spacing', '0 brings the eyes closer. 1 moves them apart.', FACE),
  noseWidth: sculpt('noseWidth', 'Nose width', 'Width across the nostrils.', FACE),
  noseLength: sculpt('noseLength', 'Nose length', 'Vertical length of the nose.', FACE),
  noseBridgeHeight: sculpt('noseBridgeHeight', 'Nose bridge', 'How far the bridge projects. This does not change nostril width, nose length, or tip width.', FACE),
  noseTipWidth: sculpt('noseTipWidth', 'Nose tip width', 'Width of the nose tip. This is not a tip-shape preset.', FACE),
  mouthWidth: sculpt('mouthWidth', 'Mouth width', 'Width of the mouth.', FACE),
  mouthHeight: sculpt('mouthHeight', 'Mouth height', 'Vertical scale of the mouth. Lip fullness is a separate control.', FACE),
  lipFullness: sculpt('lipFullness', 'Lip fullness', 'Fullness of both lips. The change stays in front of the teeth.', FACE),
  jawWidth: sculpt('jawWidth', 'Jaw width', 'Width across the jaw angles. Chin width is a separate control.', FACE),
  chinWidth: sculpt('chinWidth', 'Chin width', 'Width of the chin.', FACE),
  chinHeight: sculpt('chinHeight', 'Chin height', 'Height of the chin. Projection is a separate control.', FACE),
  chinProjection: sculpt('chinProjection', 'Chin projection', 'How far the chin projects forward. This does not change chin height.', FACE),
  cheekbones: sculpt('cheekbones', 'Cheekbones', 'Prominence of both cheekbones.', FACE),
  forehead: sculpt(
    'forehead',
    'Forehead',
    'The only exported forehead pair is a nubian forehead shape, so this slider drives that shape.',
    FACE,
  ),
  height: sculpt(
    'height',
    'Height',
    'Standing height. 0.50 is 178 cm, the reference figure. The whole body scales together.',
    BODY,
    0.5,
    true,
  ),
  shoulderWidth: sculpt('shoulderWidth', 'Shoulder width', 'Distance between the shoulders.', BODY, 0.38),
  chestWidth: sculpt('chestWidth', 'Chest width', 'Width of the ribcage. This does not move the arms or the bust.', BODY, 0.4),
  waistWidth: sculpt('waistWidth', 'Waist width', 'Circumference of the waist. The reference is a 61 cm waist.', BODY, 0.18),
  hipWidth: sculpt('hipWidth', 'Hip width', 'Width of the hips and the seat. Thigh thickness is a separate control.', BODY, 0.66),
  bust: sculpt('bust', 'Bust', 'Breast volume. The reference bust is 91 cm. Projection is a separate control.', BODY, 0.82),
  bustProjection: sculpt('bustProjection', 'Bust projection', 'How far the bust projects forward. Volume is a separate control.', BODY, 0.86),
  upperArmLength: sculpt('upperArmLength', 'Upper-arm length', 'Length of the upper arm. Forearm length has no separate target.', BODY, 0.48),
  upperArmThickness: sculpt('upperArmThickness', 'Upper-arm thickness', 'Thickness of the upper arm. Length is a separate control.', BODY, 0.38),
  forearmThickness: sculpt('forearmThickness', 'Forearm thickness', 'Thickness of the forearm, stopping before the hand.', BODY, 0.4),
  upperLegLength: sculpt('upperLegLength', 'Upper-leg length', 'Length of the thigh. Thigh thickness is a separate control.', BODY, 0.78),
  thighThickness: sculpt('thighThickness', 'Thigh thickness', 'Thickness of the thigh. Hip width and leg length are separate controls.', BODY, 0.8),
  lowerLegLength: sculpt('lowerLegLength', 'Lower-leg length', 'Length of the lower leg. Calf thickness is a separate control.', BODY, 0.72),
  calfThickness: sculpt('calfThickness', 'Calf thickness', 'Thickness of the calf, between the knee and the ankle.', BODY, 0.44),
};

export function isSculptParameterId(value: string): value is SculptParameterId {
  return (SCULPT_PARAMETER_IDS as readonly string[]).includes(value);
}

export function sculptIdsInCategory(category: EditorCategory): SculptParameterId[] {
  return SCULPT_PARAMETER_IDS.filter((id) => SCULPT_PARAMETERS[id].category === category);
}
