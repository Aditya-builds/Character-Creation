import type {
  BodyAppearance,
  EyeAppearance,
  FaceAppearance,
  MakeupAppearance,
  MouthAppearance,
  NoseAppearance,
} from './types';

/**
 * Numerical controls are normalised weights for a future base mesh.
 * They are not metres, kilograms, or physics dimensions.
 *
 * For sculpt sliders (face and body):
 * - 0 is the smaller authored extreme of that mesh.
 * - 0.5 is the neutral base human the mesh is modelled at.
 * - 1 is the larger authored extreme.
 * A renderer later maps (value - neutral) onto that model's morph targets or
 * bone scales. How far those extremes move in centimetres stays on the model,
 * not in this data, so a different mesh can reuse the same appearance.
 *
 * Makeup intensities use the same 0–1 numbers with a different neutral:
 * 0 means no product, which matches the unmade-up base skin. 1 is full strength.
 */
export const PROPORTION = { min: 0, max: 1, neutral: 0.5 } as const;

export const NORMALISED_BODY = {
  min: 'Smaller authored extreme of the base mesh. Not a measurement in metres.',
  neutral: 'Proportions of the authored base human model.',
  max: 'Larger authored extreme of the base mesh. Not a measurement in metres.',
  mapping:
    'A renderer maps (value - neutral) onto the model morph targets or bone scales. Centimetre limits stay with the model.',
} as const;

export type SliderControl = {
  id: string;
  label: string;
  description: string;
  min: number;
  max: number;
  default: number;
  neutral: number;
  /** Path into PlayerAppearance, such as "face.faceWidth". */
  property: string;
};

type SliderSeed = Omit<SliderControl, 'property'>;

function sculpt(id: string, label: string, description: string, fallback: number = PROPORTION.neutral): SliderSeed {
  return {
    id,
    label,
    description,
    min: PROPORTION.min,
    max: PROPORTION.max,
    default: fallback,
    neutral: PROPORTION.neutral,
  };
}

function intensity(id: string, label: string, description: string): SliderSeed {
  return {
    id,
    label,
    description,
    min: PROPORTION.min,
    max: PROPORTION.max,
    default: 0,
    neutral: 0,
  };
}

function defineControls<T extends Record<string, SliderSeed>>(controls: T): { [K in keyof T]: SliderSeed & { property: K } } {
  const defined = {} as { [K in keyof T]: SliderSeed & { property: K } };
  for (const key of Object.keys(controls) as (keyof T)[]) {
    defined[key] = { ...controls[key], property: key };
  }
  return defined;
}

export const SLIDER_CONTROLS = defineControls({
  'face.faceWidth': sculpt('face-width', 'Face width', 'Width of the face across the cheeks.'),
  'face.faceLength': sculpt('face-length', 'Face length', 'Length of the face from hairline to chin.'),
  'face.jawWidth': sculpt('jaw-width', 'Jaw width', 'Width of the jaw.'),
  'face.cheekboneDefinition': sculpt('cheekbone-definition', 'Cheekbone definition', 'How pronounced the cheekbones are.'),
  'face.foreheadProportion': sculpt('forehead-proportion', 'Forehead proportion', 'Height of the forehead relative to the rest of the face.'),
  'eyes.eyeSize': sculpt('eye-size', 'Eye size', 'Size of the eye opening.'),
  'eyes.eyeSpacing': sculpt('eye-spacing', 'Eye spacing', 'Distance between the eyes.'),
  'nose.noseWidth': sculpt('nose-width', 'Nose width', 'Width of the nose.'),
  'nose.noseLength': sculpt('nose-length', 'Nose length', 'Length of the nose.'),
  'nose.noseBridge': sculpt('nose-bridge', 'Nose bridge', 'Height of the nasal bridge.'),
  'mouth.lipFullness': sculpt('lip-fullness', 'Lip fullness', 'Overall fullness of the lips.', 0.45),
  'mouth.upperLipProportion': sculpt('upper-lip-proportion', 'Upper lip proportion', 'Fullness of the upper lip relative to the lower lip.'),
  'mouth.lowerLipProportion': sculpt('lower-lip-proportion', 'Lower lip proportion', 'Fullness of the lower lip relative to the upper lip.', 0.48),
  'mouth.mouthWidth': sculpt('mouth-width', 'Mouth width', 'Width of the mouth.'),
  'body.height': sculpt('height', 'Height', `Overall body height. ${NORMALISED_BODY.neutral}`),
  'body.shoulderWidth': sculpt('shoulder-width', 'Shoulder width', `Width of the shoulders. ${NORMALISED_BODY.mapping}`),
  'body.waistProportion': sculpt('waist-proportion', 'Waist proportion', `Waist relative to the base torso. ${NORMALISED_BODY.min}`),
  'body.hipProportion': sculpt('hip-proportion', 'Hip proportion', `Hips relative to the base torso. ${NORMALISED_BODY.max}`),
  'body.armProportion': sculpt('arm-proportion', 'Arm proportion', 'Arm length relative to the base body.'),
  'body.legProportion': sculpt('leg-proportion', 'Leg proportion', 'Leg length relative to the base body.'),
  'makeup.foundationIntensity': intensity('foundation-intensity', 'Foundation intensity', 'Coverage strength. 0 is bare skin and is the neutral value.'),
  'makeup.blushIntensity': intensity('blush-intensity', 'Blush intensity', 'Blush strength. 0 is none and is the neutral value.'),
  'makeup.eyelinerIntensity': intensity('eyeliner-intensity', 'Eyeliner intensity', 'Eyeliner strength. 0 is none and is the neutral value.'),
  'makeup.mascaraIntensity': intensity('mascara-intensity', 'Mascara intensity', 'Mascara strength. 0 is none and is the neutral value.'),
});

export type SliderPath = keyof typeof SLIDER_CONTROLS;

type NumericKeys<T> = { [K in keyof T]-?: T[K] extends number ? K : never }[keyof T];

type ExpectedSliderPath =
  | `face.${NumericKeys<FaceAppearance>}`
  | `eyes.${NumericKeys<EyeAppearance>}`
  | `nose.${NumericKeys<NoseAppearance>}`
  | `mouth.${NumericKeys<MouthAppearance>}`
  | `body.${NumericKeys<BodyAppearance>}`
  | `makeup.${NumericKeys<MakeupAppearance>}`;

type Assert<T extends true> = T;

/** Compile-time check: every numeric appearance field has one slider, and no extra sliders exist. */
export type SliderMetadataCoversAppearance = Assert<
  [Exclude<ExpectedSliderPath, SliderPath>] extends [never]
    ? [Exclude<SliderPath, ExpectedSliderPath>] extends [never]
      ? true
      : false
    : false
>;

export function sliderByPath(path: SliderPath): (typeof SLIDER_CONTROLS)[SliderPath] {
  return SLIDER_CONTROLS[path];
}
