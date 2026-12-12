import { createAdapter, type ModelAdapter, type MorphPair } from './adapter';
import type { SculptParameterId } from '../specification/parameters';

/**
 * Morph names read from mesh `base` in assets/models/mpfb-test-female.glb.
 * Decrease is the smaller extreme. Increase is the larger extreme.
 * Left and right channels share one slider.
 * The authored macro keys and torso-scale-horiz are intentionally unmapped.
 */
const MPFB_MAPPINGS: Partial<Record<SculptParameterId, MorphPair>> = {
  eyeHeight: {
    decrease: ['l-eye-height1-decr', 'r-eye-height1-decr'],
    increase: ['l-eye-height1-incr', 'r-eye-height1-incr'],
  },
  eyeSpacing: {
    decrease: ['l-eye-trans-in', 'r-eye-trans-in'],
    increase: ['l-eye-trans-out', 'r-eye-trans-out'],
  },
  noseWidth: {
    decrease: ['nose-nostrils-width-decr'],
    increase: ['nose-nostrils-width-incr'],
  },
  noseLength: {
    decrease: ['nose-scale-vert-decr'],
    increase: ['nose-scale-vert-incr'],
  },
  noseBridgeHeight: {
    decrease: ['nose-bridge-height-decr'],
    increase: ['nose-bridge-height-incr'],
  },
  noseTipWidth: {
    decrease: ['nose-point-width-decr'],
    increase: ['nose-point-width-incr'],
  },
  mouthWidth: {
    decrease: ['mouth-scale-horiz-decr'],
    increase: ['mouth-scale-horiz-incr'],
  },
  mouthHeight: {
    decrease: ['mouth-scale-vert-decr'],
    increase: ['mouth-scale-vert-incr'],
  },
  lipFullness: {
    decrease: ['lip-fullness-decr'],
    increase: ['lip-fullness-incr'],
  },
  jawWidth: {
    decrease: ['jaw-width-decr'],
    increase: ['jaw-width-incr'],
  },
  chinWidth: {
    decrease: ['chin-width-decr'],
    increase: ['chin-width-incr'],
  },
  chinHeight: {
    decrease: ['chin-height-decr'],
    increase: ['chin-height-incr'],
  },
  chinProjection: {
    decrease: ['chin-projection-decr'],
    increase: ['chin-projection-incr'],
  },
  cheekbones: {
    decrease: ['l-cheek-bones-decr', 'r-cheek-bones-decr'],
    increase: ['l-cheek-bones-incr', 'r-cheek-bones-incr'],
  },
  forehead: {
    decrease: ['forehead-nubian-decr'],
    increase: ['forehead-nubian-incr'],
  },
  shoulderWidth: {
    decrease: ['measure-shoulder-dist-decr'],
    increase: ['measure-shoulder-dist-incr'],
  },
  chestWidth: {
    decrease: ['chest-width-decr'],
    increase: ['chest-width-incr'],
  },
  waistWidth: {
    decrease: ['measure-waist-circ-decr'],
    increase: ['measure-waist-circ-incr'],
  },
  hipWidth: {
    decrease: ['hip-scale-horiz-decr'],
    increase: ['hip-scale-horiz-incr'],
  },
  bust: {
    decrease: ['breast-volume-vert-down'],
    increase: ['breast-volume-vert-up'],
  },
  bustProjection: {
    decrease: ['bust-projection-decr'],
    increase: ['bust-projection-incr'],
  },
  upperArmLength: {
    decrease: ['measure-upperarm-length-decr'],
    increase: ['measure-upperarm-length-incr'],
  },
  upperArmThickness: {
    decrease: ['upper-arm-thickness-decr'],
    increase: ['upper-arm-thickness-incr'],
  },
  forearmThickness: {
    decrease: ['forearm-thickness-decr'],
    increase: ['forearm-thickness-incr'],
  },
  upperLegLength: {
    decrease: ['upperlegs-height-decr'],
    increase: ['upperlegs-height-incr'],
  },
  thighThickness: {
    decrease: ['thigh-thickness-decr'],
    increase: ['thigh-thickness-incr'],
  },
  lowerLegLength: {
    decrease: ['lowerlegs-height-decr'],
    increase: ['lowerlegs-height-incr'],
  },
  calfThickness: {
    decrease: ['calf-thickness-decr'],
    increase: ['calf-thickness-incr'],
  },
};

export const mpfbTestFemaleAdapter: ModelAdapter = createAdapter(
  'mpfb-test-female',
  'MPFB test female',
  MPFB_MAPPINGS,
  'No morph mapping is defined for this control.',
);

export function adapterForModel(modelId: string): ModelAdapter {
  if (modelId === 'mpfb-test-female') return mpfbTestFemaleAdapter;
  return createAdapter(modelId, modelId, {}, 'This model has no morph mapping for this control.');
}
