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

## Licence

The system assets and the hm08 basemesh are CC0. Copyright 2020 Data Collection AB, Joel Palmius, and Jonas Hauquier.

https://static.makehumancommunity.org/about/license.html

The MPFB addon itself is GPL-3.0-or-later. The addon code is not included in this repository. The exported mesh is the CC0 basemesh, not a copy of the addon.

This specimen is one phenotype chosen so the skin and the body match. It is not the application's default person.
