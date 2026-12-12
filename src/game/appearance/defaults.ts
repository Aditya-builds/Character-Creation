import { PROPORTION, type PlayerAppearance } from './types';

const neutral = PROPORTION.neutral;

/**
 * A natural starting person for the cove: warm skin, brown hair and eyes,
 * no makeup, and everyday clothes. Not based on a real person.
 */
export const DEFAULT_PLAYER_APPEARANCE = {
  face: {
    faceWidth: neutral,
    faceLength: neutral,
    jawWidth: neutral,
    chinShape: 'soft',
    cheekboneDefinition: neutral,
    foreheadProportion: neutral,
  },
  eyes: {
    eyeShape: 'almond',
    eyeSize: neutral,
    eyeSpacing: neutral,
    eyeColor: '#6a4a38',
    eyebrowShape: 'soft-arch',
    eyebrowColor: '#3f2c24',
  },
  nose: {
    noseWidth: neutral,
    noseLength: neutral,
    noseBridge: neutral,
    noseTipShape: 'rounded',
  },
  mouth: {
    lipFullness: 0.45,
    upperLipProportion: neutral,
    lowerLipProportion: 0.48,
    mouthWidth: neutral,
    lipColor: '#c48b80',
  },
  skin: {
    skinTone: '#e4b896',
    skinUndertone: 'warm',
    skinDetailPreset: 'clear',
  },
  body: {
    height: neutral,
    shoulderWidth: neutral,
    waistProportion: neutral,
    hipProportion: neutral,
    armProportion: neutral,
    legProportion: neutral,
  },
  hair: {
    hairstyle: 'side-part',
    hairColor: '#3f2c24',
    hairHighlightColor: '#6e5344',
  },
  makeup: {
    makeupPreset: 'none',
    foundationIntensity: 0,
    blushIntensity: 0,
    eyeshadowColor: '#c4a494',
    eyelinerIntensity: 0,
    mascaraIntensity: 0,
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
