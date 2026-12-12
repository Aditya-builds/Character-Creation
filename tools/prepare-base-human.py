"""Prepare the CC0 MakeHuman base meshes into a Blender project and a GLB.

Run with Blender in the background. This does not touch the currently open Blender file.
"""

import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SOURCE = os.path.join(ROOT, "assets", "source")
BODY_PATH = os.path.join(SOURCE, "makehuman-hm08-base.obj")
EYES_PATH = os.path.join(SOURCE, "makehuman-eyes-low.obj")
BLEND_PATH = os.path.join(ROOT, "assets", "blender", "base-human.blend")
GLB_PATH = os.path.join(ROOT, "assets", "models", "base-human.glb")

os.makedirs(os.path.dirname(BLEND_PATH), exist_ok=True)
os.makedirs(os.path.dirname(GLB_PATH), exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


# The official base file stores the skin in `body`. Teeth and the tongue are
# separate groups in the same file. Hair, clothing, joint markers, and eye
# placeholders are authoring helpers and are not part of the visible character.
VISIBLE_BODY_GROUPS = {"body", "helper-upper-teeth", "helper-lower-teeth", "helper-tongue"}


def import_obj(path, split_groups=False):
    before = set(bpy.data.objects)
    options = {
        "filepath": path,
        "forward_axis": "Z",
        "up_axis": "Y",
    }
    if split_groups:
        options["use_split_groups"] = True
    bpy.ops.wm.obj_import(**options)
    imported = [obj for obj in bpy.data.objects if obj not in before and obj.type == "MESH"]
    if not imported:
        raise RuntimeError(f"No mesh imported from {path}")
    return imported


def keep_visible_body(objects):
    kept = []
    removed = 0
    for obj in objects:
        group = obj.name.split(".")[0]
        if group in VISIBLE_BODY_GROUPS:
            kept.append(obj)
            continue
        removed += 1
        mesh = obj.data
        bpy.data.objects.remove(obj, do_unlink=True)
        if mesh.users == 0:
            bpy.data.meshes.remove(mesh)
    print(f"PREPARE kept {[obj.name for obj in kept]}")
    print(f"PREPARE removed helper groups {removed}")
    if not any(obj.name.split(".")[0] == "body" for obj in kept):
        raise RuntimeError("The body group was not found in the MakeHuman OBJ")
    return kept


def world_bounds(objects):
    points = []
    for obj in objects:
        for corner in obj.bound_box:
            points.append(obj.matrix_world @ Vector(corner))
    low = Vector((min(p.x for p in points), min(p.y for p in points), min(p.z for p in points)))
    high = Vector((max(p.x for p in points), max(p.y for p in points), max(p.z for p in points)))
    return low, high


def stand_upright(objects):
    """Make the longest axis vertical if the importer left the body lying down."""
    low, high = world_bounds(objects)
    size = high - low
    axis = max(range(3), key=lambda index: size[index])
    if axis == 2:
        return "already Z-up"
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    if axis == 1:
        bpy.ops.transform.rotate(value=math.radians(-90), orient_axis="X")
        note = "rotated -90 degrees on X so the Y-up import stands on Z"
    else:
        bpy.ops.transform.rotate(value=math.radians(90), orient_axis="Y")
        note = "rotated 90 degrees on Y so the X-up import stands on Z"
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    return note


def scale_to_metres(objects):
    low, high = world_bounds(objects)
    height = high.z - low.z
    if height <= 0:
        raise RuntimeError("Imported mesh has no height")
    if height > 10:
        factor = 0.1
        reason = "MakeHuman units are decimetres, so the mesh was scaled by 0.1 into metres"
    elif height > 3:
        factor = 1.7 / height
        reason = f"height was {height:.3f}, scaled to about 1.7 metres"
    else:
        factor = 1.0
        reason = f"height {height:.3f} already in a human metre range; scale left at 1"
    if factor != 1.0:
        bpy.ops.object.select_all(action="DESELECT")
        for obj in objects:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = objects[0]
        bpy.ops.transform.resize(value=(factor, factor, factor))
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return reason


def plant_feet(objects):
    low, high = world_bounds(objects)
    center_x = (low.x + high.x) * 0.5
    center_y = (low.y + high.y) * 0.5
    for obj in objects:
        obj.location.x -= center_x
        obj.location.y -= center_y
        obj.location.z -= low.z
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)


def assign_material(obj, name, color, roughness):
    material = bpy.data.materials.new(name)
    principled = next(node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    principled.inputs["Base Color"].default_value = (*color, 1.0)
    principled.inputs["Roughness"].default_value = roughness
    obj.data.materials.clear()
    obj.data.materials.append(material)


def mesh_report(obj):
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    tris = quads = ngons = 0
    for face in bm.faces:
        if len(face.verts) == 3:
            tris += 1
        elif len(face.verts) == 4:
            quads += 1
        else:
            ngons += 1
    loose = sum(1 for vert in bm.verts if not vert.link_faces)
    bm.free()
    loops = sum(len(poly.vertices) for poly in mesh.polygons)
    triangles = sum(len(poly.vertices) - 2 for poly in mesh.polygons)
    return {
        "name": obj.name,
        "vertices": len(mesh.vertices),
        "faces": len(mesh.polygons),
        "triangles": triangles,
        "quads": quads,
        "tris": tris,
        "ngons": ngons,
        "loose_vertices": loose,
        "uv_layers": len(mesh.uv_layers),
        "shape_keys": 0 if mesh.shape_keys is None else len(mesh.shape_keys.key_blocks),
        "vertex_groups": len(obj.vertex_groups),
        "loop_corners": loops,
    }


def main():
    reset_scene()
    body_objects = keep_visible_body(import_obj(BODY_PATH, split_groups=True))
    eye_objects = import_obj(EYES_PATH)

    teeth = [obj for obj in body_objects if obj.name.split(".")[0].endswith("teeth")]
    for obj in body_objects:
        group = obj.name.split(".")[0]
        if group == "body":
            obj.name = "Body"
        elif group == "helper-tongue":
            obj.name = "Tongue"
        elif group.endswith("teeth"):
            obj.name = "Teeth"
    if len(teeth) > 1:
        bpy.ops.object.select_all(action="DESELECT")
        for obj in teeth:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = teeth[0]
        bpy.ops.object.join()
        teeth[0].name = "Teeth"
    body_objects = [obj for obj in bpy.data.objects if obj.type == "MESH" and obj.name.split(".")[0] in {"Body", "Teeth", "Tongue"}]
    for index, obj in enumerate(eye_objects):
        obj.name = "Eyes" if index == 0 else f"Eyes.{index}"
    meshes = body_objects + eye_objects
    for obj in meshes:
        obj.data.name = obj.name

    orientation = stand_upright(meshes)
    scale_note = scale_to_metres(meshes)
    plant_feet(meshes)
    # MakeHuman's face points along +Y after the Y-up import. glTF treats +Z as
    # forward, and Blender's exporter maps Blender -Y onto that axis.
    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.transform.rotate(value=math.radians(180), orient_axis="Z")
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    plant_feet(meshes)
    orientation = f"{orientation}; rotated 180 degrees on Z so the face looks toward Blender -Y (glTF +Z)"

    for obj in body_objects:
        if obj.name.startswith("Teeth"):
            assign_material(obj, "Teeth", (0.95, 0.93, 0.88), 0.38)
        elif obj.name.startswith("Tongue"):
            assign_material(obj, "Tongue", (0.72, 0.4, 0.4), 0.48)
        else:
            assign_material(obj, "Skin", (0.76, 0.56, 0.45), 0.52)
    for obj in eye_objects:
        assign_material(obj, "Eyes", (0.93, 0.93, 0.9), 0.28)

    for obj in meshes:
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.shade_smooth()

    root = bpy.data.objects.new("BaseHuman", None)
    bpy.context.scene.collection.objects.link(root)
    for obj in meshes:
        obj.parent = root
        obj.matrix_parent_inverse = root.matrix_world.inverted()

    low, high = world_bounds(meshes)
    print("PREPARE orientation:", orientation)
    print("PREPARE scale:", scale_note)
    print(f"PREPARE bounds min {tuple(round(v, 4) for v in low)} max {tuple(round(v, 4) for v in high)}")
    print(f"PREPARE height {high.z - low.z:.4f}")
    armatures = [obj for obj in bpy.data.objects if obj.type == "ARMATURE"]
    print(f"PREPARE armatures {len(armatures)}")
    for obj in meshes:
        report = mesh_report(obj)
        print("PREPARE mesh", report)

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)

    bpy.ops.object.select_all(action="DESELECT")
    root.select_set(True)
    for obj in meshes:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(
        filepath=GLB_PATH,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_normals=True,
        export_texcoords=True,
        export_materials="EXPORT",
        export_skins=True,
        export_morph=True,
    )
    print(f"PREPARE wrote {BLEND_PATH}")
    print(f"PREPARE wrote {GLB_PATH} bytes {os.path.getsize(GLB_PATH)}")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print("PREPARE failed:", exc)
        sys.exit(1)
