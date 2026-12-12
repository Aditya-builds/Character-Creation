import { sliderByPath } from './metadata';
import type { PlayerAppearance } from './types';

const faceWidth = sliderByPath('face.faceWidth').default;
const faceLength = sliderByPath('face.faceLength').default;
const jawWidth = sliderByPath('face.jawWidth').default;
const cheekboneDefinition = sliderByPath('face.cheekboneDefinition').default;
const foreheadProportion = sliderByPath('face.foreheadProportion').default;
const eyeSize = sliderByPath('eyes.eyeSize').default;
const eyeSpacing = sliderByPath('eyes.eyeSpacing').default;
const noseWidth = sliderByPath('nose.noseWidth').default;
const noseLength = sliderByPath('nose.noseLength').default;
const noseBridge = sliderByPath('nose.noseBridge').default;
const lipFullness = sliderByPath('mouth.lipFullness').default;
const upperLipProportion = sliderByPath('mouth.upperLipProportion').default;
const lowerLipProportion = sliderByPath('mouth.lowerLipProportion').default;
const mouthWidth = sliderByPath('mouth.mouthWidth').default;
const height = sliderByPath('body.height').default;
const shoulderWidth = sliderByPath('body.shoulderWidth').default;
const waistProportion = sliderByPath('body.waistProportion').default;
const hipProportion = sliderByPath('body.hipProportion').default;
const armProportion = sliderByPath('body.armProportion').default;
const legProportion = sliderByPath('body.legProportion').default;
const foundationIntensity = sliderByPath('makeup.foundationIntensity').default;
const blushIntensity = sliderByPath('makeup.blushIntensity').default;
const eyelinerIntensity = sliderByPath('makeup.eyelinerIntensity').default;
const mascaraIntensity = sliderByPath('makeup.mascaraIntensity').default;

/**
 * A natural starting person: warm skin, brown hair and eyes, no makeup,
 * and everyday clothes. Not based on a real person.
 * Numeric defaults come from the slider metadata.
 */
export const DEFAULT_PLAYER_APPEARANCE = {
  face: {
    faceWidth,
    faceLength,
    jawWidth,
    chinShape: 'soft',
    cheekboneDefinition,
    foreheadProportion,
  },
  eyes: {
    eyeShape: 'almond',
    eyeSize,
    eyeSpacing,
    eyeColor: '#6a4a38',
    eyebrowShape: 'soft-arch',
    eyebrowColor: '#3f2c24',
  },
  nose: {
    noseWidth,
    noseLength,
    noseBridge,
    noseTipShape: 'rounded',
  },
  mouth: {
    lipFullness,
    upperLipProportion,
    lowerLipProportion,
    mouthWidth,
    lipColor: '#c48b80',
  },
  skin: {
    skinTone: '#e4b896',
    skinUndertone: 'warm',
    skinDetailPreset: 'clear',
  },
  body: {
    height,
    shoulderWidth,
    waistProportion,
    hipProportion,
    armProportion,
    legProportion,
  },
  hair: {
    hairstyle: 'side-part',
    hairColor: '#3f2c24',
    hairHighlightColor: '#6e5344',
  },
  makeup: {
    makeupPreset: 'none',
    foundationIntensity,
    blushIntensity,
    eyeshadowColor: '#c4a494',
    eyelinerIntensity,
    mascaraIntensity,
    lipstickColor: '#c48b80',
  },
  clothing: {
    outfit: 'cove-casual',
    top: 'tee',
    bottom: 'trousers',
    footwear: 'sneakers',
    accessories: [],
  },
} satisfies PlayerAppearance;
