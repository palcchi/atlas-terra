"""Blender: test the rigid camera meshes on the exported X pivot every degree."""
from pathlib import Path
from math import radians
import json

import bpy
from mathutils import Matrix
from mathutils.bvhtree import BVHTree

root = Path(__file__).resolve().parents[2]
bpy.ops.wm.open_mainfile(filepath=str(root / "assets/models/atlas.blend"))
scene = bpy.context.scene
scene.frame_set(0)
hinge = bpy.data.objects["Camera hinge"]
datum = hinge.matrix_world.copy()
moving = [obj for obj in hinge.children_recursive if obj.type == "MESH"]
fixed = [bpy.data.objects[n] for n in ("Mid-frame", "Front shell", "Rear shell", "Camera hinge cap", "Keyring mount", "Keyring eyelet", "Keyring inner trim")]


def geometry(obj):
    evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = evaluated.to_mesh()
    vertices = [evaluated.matrix_world @ v.co for v in mesh.vertices]
    faces = [tuple(p.vertices) for p in mesh.polygons]
    evaluated.to_mesh_clear()
    return vertices, faces


static = {o.name: BVHTree.FromPolygons(*geometry(o)) for o in fixed}
parts = {o.name: geometry(o) for o in moving}
hits = {}
for angle in range(181):
    motion = datum @ Matrix.Rotation(radians(angle), 4, 'X') @ datum.inverted()
    for part, (vertices, faces) in parts.items():
        tree = BVHTree.FromPolygons([motion @ v for v in vertices], faces)
        for name, obstacle in static.items():
            if tree.overlap(obstacle):
                hits.setdefault(f"{part} / {name}", []).append(angle)
report = {"units": "degrees", "samples": 181, "step": 1, "angle_range": [0, 180],
          "pivot_lift_mm": hinge.get("atlas_pivot_lift_mm", 0.0),
          "pivot_origin_blender": list(datum.translation),
          "first_non_mount_contact_deg": min((a for pair, angles in hits.items() if not pair.endswith("/ Camera hinge cap") for a in angles), default=None),
          "pivot_axis": "+X in original Blender world", "moving": list(parts), "fixed": list(static),
          "triangle_intersections_by_pair": hits,
          "scope": "Sampled surface intersections in the exterior model. The cap remains a hinge interface with unresolved interference. The report does not validate clearance between samples, internal hardware, flex or tolerances."}
(root/"assets/engineering/m22/camera-sweep.json").write_text(json.dumps(report,indent=2)+"\n")
print({pair:(min(angles),max(angles),len(angles)) for pair,angles in hits.items()})
