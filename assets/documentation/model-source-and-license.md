# Base human — source and licence

## What this asset is

The character in `assets/models/base-human.glb` and `assets/blender/base-human.blend` is the official MakeHuman **hm08** base mesh plus the official **low-poly eyes**. It is a real human body mesh: head and face, ears, oral cavity, neck, torso, arms, hands, legs, and feet, with the eyes as a second mesh.

These files were copied from the official MakeHuman source repository. No paid, ripped, or game-extracted model was used. MakeHuman's application source code was not copied. Only these two mesh files were used:

- Body: https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj
- Eyes: https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/eyes/low-poly/low-poly.obj

Local copies, unchanged, are in `assets/source/`:

- `makehuman-hm08-base.obj`
- `makehuman-eyes-low.obj`

## Licence

The downloaded file headers, checked on the copies in this repository, say:

> MakeHuman is a completely free, open source, tool for creating realistic 3D human characters.
> Copyright © 2015-2020 MakeHuman Team
> This file is part of the MakeHuman Assets.
> This file is copyright (c) 2020 Data Collection AB, Joel Palmius, Jonas Hauquier.
> This asset is released as CC0.
> Homepage: http://www.makehumancommunity.org
> Assets were created by various members of the MakeHuman development team and the MakeHuman community.

The official project states the same split:

- Bundled graphical assets are **CC0 1.0 Universal**.
- MakeHuman application source code is AGPL. That code is not included here.
- Assets downloaded separately from the MakeHuman Community asset repository are not covered by this CC0 grant. None of those were used.

References:

- https://static.makehumancommunity.org/about/license.html
- https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md
- https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.ASSETS.md
- https://static.makehumancommunity.org/faq/index.html

CC0 waives copyright in the asset, so this mesh may be used in this application, including a later closed-source build, without attribution. Attribution is still recorded here so the provenance stays clear.

## What was changed

Blender 5.4.0 Alpha imported both OBJ files in a new empty background file. The Blender window that was already open was not modified.

1. Import used `wm.obj_import` with the file's up axis set to Y and its forward axis set to Z. After import the body was already standing on Blender's Z axis. The face pointed along Blender +Y. It was rotated 180 degrees around Z so the face points toward Blender -Y. The glTF exporter maps that direction to +Z, which is forward for Three.js.
2. The source unit is decimetres. Both meshes were scaled by **0.1** and the scale was applied. After the helper geometry was removed, the standing height is **1.666 metres**.
3. The meshes were centred on X and Y, and the lowest point was placed on Z = 0 so the feet sit on the ground. Location was applied.
4. The OBJ stores the skin in a group named `body`, and it also stores authoring helpers: hair sheets, clothing shells, joint markers, and placeholder eyes. Those helpers were removed. The upper teeth, lower teeth, and tongue groups were kept, and the two teeth groups were joined. Body, teeth, tongue, and the separate low-poly eyes stayed as their own objects, parented to an empty named `BaseHuman`.
5. A flat skin Principled material (`#c28f73`, roughness 0.52) and a flat eye material (`#edede6`, roughness 0.28) replaced the empty OBJ material slots. No image textures were added.
6. Source normals and the single UV layer on each mesh were kept. Normals were not recalculated, so the mouth interior was not flipped.
7. Smooth shading was enabled.
8. The prepared scene was saved, then exported as a binary glTF with Y-up, normals, UVs, and materials. Nothing was Draco-compressed.

## What this mesh does not include

- No skeleton or skin weights.
- No facial shape keys or morph targets.
- No hair, clothing, teeth as a separate object, or high-resolution skin texture.
- MakeHuman's target files, which would be needed for its own morph system, were not imported. Their presence in the upstream project does not mean this GLB can already change the face.
