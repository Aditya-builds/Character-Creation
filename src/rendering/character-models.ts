import baseHumanUrl from '../../assets/models/base-human.glb?url';
import baseMeshFemaleUrl from '../../assets/models/base-mesh-female.glb?url';
import mpfbTestFemaleUrl from '../../assets/models/mpfb-test-female.glb?url';

export type CharacterModelId = 'base-mesh-female' | 'mpfb-test-female' | 'base-human';

export type CharacterModel = {
  id: CharacterModelId;
  url: string;
  label: string;
};

export const CHARACTER_MODELS: Record<CharacterModelId, CharacterModel> = {
  'base-mesh-female': {
    id: 'base-mesh-female',
    url: baseMeshFemaleUrl,
    label: 'Base mesh female · CC BY 4.0, massimojaver. Hair · CC BY 4.0, Marc Sawyer',
  },
  'mpfb-test-female': {
    id: 'mpfb-test-female',
    url: mpfbTestFemaleUrl,
    label: 'MPFB test female',
  },
  'base-human': {
    id: 'base-human',
    url: baseHumanUrl,
    label: 'MakeHuman hm08 base',
  },
};

/** The viewer loads this model. The hm08 file remains the fallback. */
export const ACTIVE_CHARACTER_MODEL: CharacterModelId = 'base-mesh-female';

export const FALLBACK_CHARACTER_MODEL: CharacterModelId = 'base-human';
