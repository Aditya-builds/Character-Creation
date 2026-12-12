# MPFB test character

This file is a pipeline test. It does not replace `assets/models/base-human.glb`.

## Files

- `assets/blender/mpfb-test-female.blend`
- `assets/models/mpfb-test-female.glb`

## What was generated

Blender 5.4.0 Alpha (hash 353a351c3e3f) with MPFB 2.0.18, in an isolated Blender profile. The open Blender session was not modified.

The character is an adult female (gender 0, age 0.5, caucasian 1, other macros at 0.5) on the MakeHuman hm08 basemesh. Helpers were removed. The game-engine rig has 53 bones. 44 modelling targets were loaded as shape keys at weight 0, plus two macro keys. The body and the rest bones were rotated 180 degrees around Z so the face points the same way as the production model. The eyes, eyebrows, eyelashes, teeth, and tongue were then seated on the front of the head. The first export had left them on the back, which showed the red eye sockets and mouth interior painted into the skin texture. The hair cap was still facing the back of the skull, and the tongue still sat just behind the neck. The hair was turned to match the body and seated on the scalp, and the tongue and teeth were moved forward into the mouth. The eyes, eyebrows, and eyelashes were still inside the skull, so the painted eye sockets showed instead of the eyeballs. Those three meshes were moved forward onto the face. Shape-key pairs were then added on the body mesh, stored as offsets from the basis so they do not double the female macros. The face pairs are jaw width, chin projection, lip fullness, and nose-bridge height. The body pairs are chest width, upper-arm thickness, forearm thickness, thigh thickness, calf thickness, and bust projection. They change the body mesh only. The eyes, hair, teeth, tongue, brows, and lashes do not inherit them, and the bones stay in the authored pose. Each added pair exports at weight 0. The two macro shape keys stay at their exported weights. Reset character restores those weights and clears every other morph. Zeroing every morph in the debug panel clears the macros as well.

Assets, all from the official CC0 system pack:

- Skin: `young_caucasian_female`
- Eyes: `low-poly` with `brown.mhmat`
- Eyebrows: `eyebrow001`
- Eyelashes: `eyelashes01`
- Teeth: `teeth_base`
- Tongue: `tongue01`
- Hair: `short04`

No clothing was added. No subdivision was applied. Textures are 2048 or smaller.

## Skin

The body mesh `base` uses one material, `TestFemale.body`. Its base colour is the PNG `young_lightskinned_female_diffuse`, 2048×2048, 8-bit RGB, about 4.4 MB compressed. There is no normal map, roughness map, or metalness map. Metallic is 0 and roughness is 0.5. That one texture covers the face, body, and hands. Eyes, eyebrows, eyelashes, teeth, tongue, and hair each have their own material and are not recolored.

Skin tone, undertone, freckles, and beauty marks are applied in a shader on `TestFemale.body` only. The shader divides each painted texel by the measured face colour `#e0b79c` and multiplies by the chosen tone, so the painted detail stays. Undertone is a cool, neutral, or warm shift that is scaled back to the same luminance. Freckles are a deterministic hash in the face UV island (about U 0.74–0.99, V 0.28–0.70) and fade out around the measured lip UV. Beauty marks are two fixed positions measured on the mesh: a cheek at UV 0.889, 0.449 and a chin at UV 0.978, 0.517. No extra texture is generated, and the character specification stores only the settings. The fallback model has a flat `Skin` material and no texture, so these controls stay unavailable there.

## Reference body

The editor opens on a reference figure rather than the exported average: about 178 cm tall, with a 91 cm bust, a 61 cm waist, and 91 cm hips, long legs, and pale skin. Height scales the whole scene graph. Waist, hips, bust, thighs, and leg length use the exported shape keys. Bust projection, the seat, the thighs, and a little extra waist shape also use runtime deltas in `src/rendering/body-shape.ts`, because the exported bust and thigh keys only move the surface by about a centimetre.

The body stays covered by a plum bra and briefs generated from the body mesh (`src/rendering/underwear.ts`), so those sliders move the cloth. Nipple colour is painted out of the skin texture, and the groin is relaxed to a smooth surface (`src/rendering/mannequin.ts`). No extra mesh file was added. The body is still the CC0 MakeHuman hm08 mesh described above.

## Hair and clothing

The hair mesh is `short04`: 983 vertices, 1,050 triangles, a card cap with the RGBA texture `short04_diffuse` (2048×2048). It is skinned to the body skeleton and has no morph targets. It covers the top of the head and leaves the back of the skull bare. Eyebrows and eyelashes are separate materials and are not recolored.

Short hair keeps those cards and adds a shell over the back of the head, generated from the body surface, so the occiput is no longer bare. Bob and long hair replace the cards with a thicker shell of the same head. Long hair continues down the upper back. These shells follow the scalp, so the hairline is the edge of the body triangles and the ears can still show. They are not strand cards. Wavy, curly, ponytail, and tied-back styles are not offered because there is no mesh for them.

Hair colour on the cards divides each texel by the painted hair colour `#222323` and multiplies by the chosen colour, so the strand variation remains. Highlight strength tints the brighter strands. The shells use the same colour, darker at the roots, over a generated strand texture. Eyebrows and eyelashes are separate materials and are not recolored.

Clothing is not in the exported model. The only outfit built so far is a black halter mini dress (`src/rendering/outfits/halter-dress.ts`), toggled in the Clothing panel between "Underwear only" and "Halter mini dress" (`ClothingSettings.outfit` in `src/character/specification/clothing.ts`). Like the underwear, it is a shell cut from the body surface (`buildFittedShell`, with a small set of region predicates in `src/rendering/garment-regions.ts`), so it carries the body's skin weights and morph deltas and follows the bust, waist, and hip sliders.

The dress has a fitted bodice and a wraparound, mid-thigh skirt, a high choker collar, a small keyhole cutout above the bust, an open back, and side slits on the skirt. The criss-cross lacing down each side is a canvas-generated, alpha-tested texture strip, not modelled cords, so the gaps between the laces show skin. A few small unskinned ribbon meshes sit where the laces end near the hip. There is no modelled footwear; the base body stays barefoot. Equipping the dress hides the default underwear layer so it does not show through the keyhole or the slits. These are body-surface cuts, not tailored patterns, so the hems and the lace edges are a little jagged up close, same as the underwear. Shoes and the other catalogue garments have no mesh and are not listed.

These shells are generated in the editor from the CC0 body. No extra third-party clothing or hair file was added. To add another outfit later: give it an id in `CLOTHING_OUTFITS`, a region predicate (or predicates) in `garment-regions.ts`, and a builder module beside `halter-dress.ts`.

## Licence

The system assets and the hm08 basemesh are CC0. Copyright 2020 Data Collection AB, Joel Palmius, and Jonas Hauquier.

https://static.makehumancommunity.org/about/license.html

The MPFB addon itself is GPL-3.0-or-later. The addon code is not included in this repository. The exported mesh is the CC0 basemesh, not a copy of the addon.

This specimen is one phenotype chosen so the skin and the body match. It is not the application's default person.
