/**
 * Selectable appearance options. Identifiers stay stable.
 * This catalogue describes those options. It does not load meshes or images.
 * `pairsWith` is a hint for a future UI. Validation does not enforce it.
 */

export const CHIN_SHAPES = ['soft', 'rounded', 'square', 'pointed'] as const;
export type ChinShape = (typeof CHIN_SHAPES)[number];

export const EYE_SHAPES = ['almond', 'round', 'hooded', 'upturned', 'downturned'] as const;
export type EyeShape = (typeof EYE_SHAPES)[number];

export const EYEBROW_SHAPES = ['straight', 'soft-arch', 'high-arch', 'angled'] as const;
export type EyebrowShape = (typeof EYEBROW_SHAPES)[number];

export const NOSE_TIP_SHAPES = ['rounded', 'refined', 'upturned', 'broad'] as const;
export type NoseTipShape = (typeof NOSE_TIP_SHAPES)[number];

export const SKIN_UNDERTONES = ['warm', 'neutral', 'cool'] as const;
export type SkinUndertone = (typeof SKIN_UNDERTONES)[number];

export const SKIN_DETAILS = ['clear', 'light-freckles', 'freckles', 'beauty-marks'] as const;
export type SkinDetailPreset = (typeof SKIN_DETAILS)[number];

export const HAIRSTYLES = ['cropped', 'side-part', 'wavy-shoulder', 'long-straight', 'tied-back', 'curls'] as const;
export type HairstyleId = (typeof HAIRSTYLES)[number];

export const MAKEUP_PRESETS = ['none', 'natural', 'day', 'defined'] as const;
export type MakeupPreset = (typeof MAKEUP_PRESETS)[number];

export const OUTFITS = ['cove-casual', 'linen', 'knit-layer', 'simple-dress'] as const;
export type OutfitId = (typeof OUTFITS)[number];

export const TOPS = ['none', 'tee', 'shirt', 'knit', 'blouse'] as const;
export type TopId = (typeof TOPS)[number];

export const BOTTOMS = ['none', 'trousers', 'shorts', 'skirt'] as const;
export type BottomId = (typeof BOTTOMS)[number];

export const FOOTWEAR = ['none', 'sneakers', 'boots', 'sandals', 'flats'] as const;
export type FootwearId = (typeof FOOTWEAR)[number];

export const ACCESSORY_IDS = ['glasses', 'earrings', 'necklace', 'hat', 'scarf'] as const;
export type AccessoryId = (typeof ACCESSORY_IDS)[number];

export type AssetCategory =
  | 'chin'
  | 'eye-shape'
  | 'eyebrow'
  | 'nose-tip'
  | 'skin-undertone'
  | 'skin-detail'
  | 'hairstyle'
  | 'makeup'
  | 'outfit'
  | 'top'
  | 'bottom'
  | 'footwear'
  | 'accessory';

export type AssetAvailability = 'available' | 'unavailable';

export type AssetDefinition = {
  id: string;
  category: AssetCategory;
  name: string;
  description?: string;
  /** Future preview path or key. No file is loaded from this string. */
  preview?: string;
  availability: AssetAvailability;
  /** Other asset ids this option is designed to accompany. Not a restriction. */
  pairsWith?: readonly string[];
};

type AssetInfo = {
  name: string;
  description: string;
  availability: AssetAvailability;
  preview?: string;
  pairsWith?: readonly string[];
};

const chinInfo = {
  soft: { name: 'Soft', description: 'A gentle chin with little projection.', availability: 'available' },
  rounded: { name: 'Rounded', description: 'A curved chin.', availability: 'available' },
  square: { name: 'Square', description: 'A broader, flatter chin.', availability: 'available' },
  pointed: { name: 'Pointed', description: 'A narrower chin.', availability: 'available' },
} as const satisfies Record<ChinShape, AssetInfo>;

const eyeShapeInfo = {
  almond: { name: 'Almond', description: 'A tapered eye opening.', availability: 'available' },
  round: { name: 'Round', description: 'A more open, circular eye.', availability: 'available' },
  hooded: { name: 'Hooded', description: 'A lid that sits lower over the eye.', availability: 'available' },
  upturned: { name: 'Upturned', description: 'An outer corner that lifts.', availability: 'available' },
  downturned: { name: 'Downturned', description: 'An outer corner that drops.', availability: 'available' },
} as const satisfies Record<EyeShape, AssetInfo>;

const eyebrowInfo = {
  straight: { name: 'Straight', description: 'A level brow.', availability: 'available' },
  'soft-arch': { name: 'Soft arch', description: 'A low, gradual arch.', availability: 'available' },
  'high-arch': { name: 'High arch', description: 'A taller arch.', availability: 'available' },
  angled: { name: 'Angled', description: 'A straighter brow with a defined tail.', availability: 'available' },
} as const satisfies Record<EyebrowShape, AssetInfo>;

const noseTipInfo = {
  rounded: { name: 'Rounded', description: 'A soft, curved tip.', availability: 'available' },
  refined: { name: 'Refined', description: 'A narrower, more defined tip.', availability: 'available' },
  upturned: { name: 'Upturned', description: 'A tip that lifts slightly.', availability: 'available' },
  broad: { name: 'Broad', description: 'A wider tip.', availability: 'available' },
} as const satisfies Record<NoseTipShape, AssetInfo>;

const undertoneInfo = {
  warm: { name: 'Warm', description: 'Golden or peach undertone.', availability: 'available' },
  neutral: { name: 'Neutral', description: 'A balance of warm and cool.', availability: 'available' },
  cool: { name: 'Cool', description: 'Pink or olive undertone.', availability: 'available' },
} as const satisfies Record<SkinUndertone, AssetInfo>;

const skinDetailInfo = {
  clear: { name: 'Clear', description: 'Even skin without an extra detail map.', availability: 'available' },
  'light-freckles': { name: 'Light freckles', description: 'A sparse freckle pattern.', availability: 'available' },
  freckles: { name: 'Freckles', description: 'A denser freckle pattern.', availability: 'available' },
  'beauty-marks': { name: 'Beauty marks', description: 'A few small marks.', availability: 'available' },
} as const satisfies Record<SkinDetailPreset, AssetInfo>;

const hairInfo = {
  cropped: { name: 'Cropped', description: 'Short hair close to the head.', availability: 'available' },
  'side-part': { name: 'Side part', description: 'A simple side-parted style.', availability: 'available' },
  'wavy-shoulder': { name: 'Wavy shoulder', description: 'Waves that end near the shoulders.', availability: 'available' },
  'long-straight': { name: 'Long straight', description: 'Straight hair past the shoulders.', availability: 'available' },
  'tied-back': { name: 'Tied back', description: 'Hair pulled away from the face.', availability: 'available' },
  curls: { name: 'Curls', description: 'A curly style.', availability: 'available' },
} as const satisfies Record<HairstyleId, AssetInfo>;

const makeupInfo = {
  none: { name: 'None', description: 'No makeup preset.', availability: 'available' },
  natural: { name: 'Natural', description: 'A light, close-to-skin preset.', availability: 'available' },
  day: { name: 'Day', description: 'A daytime preset.', availability: 'available' },
  defined: { name: 'Defined', description: 'A stronger eye and lip preset.', availability: 'available' },
} as const satisfies Record<MakeupPreset, AssetInfo>;

const outfitInfo = {
  'cove-casual': { name: 'Cove casual', description: 'A plain tee, trousers, and sneakers.', availability: 'available' },
  linen: { name: 'Linen', description: 'A light shirt, shorts, and sandals.', availability: 'available' },
  'knit-layer': { name: 'Knit layer', description: 'A knit top with trousers.', availability: 'available' },
  'simple-dress': { name: 'Simple dress', description: 'A simple dress with flats.', availability: 'available' },
} as const satisfies Record<OutfitId, AssetInfo>;

const topInfo = {
  none: { name: 'None', description: 'No separate top piece.', availability: 'available', pairsWith: ['simple-dress'] },
  tee: { name: 'T-shirt', description: 'A plain short-sleeve tee.', availability: 'available', pairsWith: ['cove-casual'] },
  shirt: { name: 'Shirt', description: 'A light collared shirt.', availability: 'available', pairsWith: ['linen'] },
  knit: { name: 'Knit', description: 'A simple knit top.', availability: 'available', pairsWith: ['knit-layer'] },
  blouse: { name: 'Blouse', description: 'A soft blouse.', availability: 'available', pairsWith: ['simple-dress'] },
} as const satisfies Record<TopId, AssetInfo>;

const bottomInfo = {
  none: { name: 'None', description: 'No separate bottom piece.', availability: 'available', pairsWith: ['simple-dress'] },
  trousers: { name: 'Trousers', description: 'Straight trousers.', availability: 'available', pairsWith: ['cove-casual', 'knit-layer'] },
  shorts: { name: 'Shorts', description: 'Knee-length shorts.', availability: 'available', pairsWith: ['linen'] },
  skirt: { name: 'Skirt', description: 'A simple skirt.', availability: 'available', pairsWith: ['simple-dress'] },
} as const satisfies Record<BottomId, AssetInfo>;

const footwearInfo = {
  none: { name: 'None', description: 'No footwear piece.', availability: 'available' },
  sneakers: { name: 'Sneakers', description: 'Plain sneakers.', availability: 'available', pairsWith: ['cove-casual'] },
  boots: { name: 'Boots', description: 'Ankle boots.', availability: 'available', pairsWith: ['knit-layer'] },
  sandals: { name: 'Sandals', description: 'Open sandals.', availability: 'available', pairsWith: ['linen'] },
  flats: { name: 'Flats', description: 'Simple flats.', availability: 'available', pairsWith: ['simple-dress'] },
} as const satisfies Record<FootwearId, AssetInfo>;

const accessoryInfo = {
  glasses: { name: 'Glasses', description: 'A simple pair of glasses.', availability: 'available' },
  earrings: { name: 'Earrings', description: 'Small earrings.', availability: 'available' },
  necklace: { name: 'Necklace', description: 'A thin necklace.', availability: 'available' },
  hat: { name: 'Hat', description: 'A soft hat.', availability: 'available' },
  scarf: { name: 'Scarf', description: 'A light scarf.', availability: 'available' },
} as const satisfies Record<AccessoryId, AssetInfo>;

function publish<T extends string>(
  category: AssetCategory,
  ids: readonly T[],
  info: Record<T, AssetInfo>,
): AssetDefinition[] {
  return ids.map((id) => {
    const item = info[id];
    const asset: AssetDefinition = {
      id,
      category,
      name: item.name,
      description: item.description,
      availability: item.availability,
    };
    if (item.preview !== undefined) asset.preview = item.preview;
    if (item.pairsWith !== undefined) asset.pairsWith = [...item.pairsWith];
    return asset;
  });
}

/** Every selectable option, in category order. Ids are unique across the list. */
export const ASSET_CATALOGUE: readonly AssetDefinition[] = [
  ...publish('chin', CHIN_SHAPES, chinInfo),
  ...publish('eye-shape', EYE_SHAPES, eyeShapeInfo),
  ...publish('eyebrow', EYEBROW_SHAPES, eyebrowInfo),
  ...publish('nose-tip', NOSE_TIP_SHAPES, noseTipInfo),
  ...publish('skin-undertone', SKIN_UNDERTONES, undertoneInfo),
  ...publish('skin-detail', SKIN_DETAILS, skinDetailInfo),
  ...publish('hairstyle', HAIRSTYLES, hairInfo),
  ...publish('makeup', MAKEUP_PRESETS, makeupInfo),
  ...publish('outfit', OUTFITS, outfitInfo),
  ...publish('top', TOPS, topInfo),
  ...publish('bottom', BOTTOMS, bottomInfo),
  ...publish('footwear', FOOTWEAR, footwearInfo),
  ...publish('accessory', ACCESSORY_IDS, accessoryInfo),
];
