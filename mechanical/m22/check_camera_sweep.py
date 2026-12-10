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
    mesh.calc_loop_triangles()
    faces = [tuple(t.vertices) for t in mesh.loop_triangles]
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
# Rotation about X preserves the radial distance of every point. Project the
# moving triangles onto YZ and find their nearest point to the hinge axis.
def radial_bounds(obj):
    from math import hypot
    vertices, faces = geometry(obj)
    points = [(v.y-datum.translation.y, v.z-datum.translation.z) for v in vertices]
    minimum = float("inf")
    for face in faces:
        for j in range(1, len(face)-1):
            tri = [points[i] for i in (face[0], face[j], face[j+1])]
            cross = []
            for a, b in zip(tri, tri[1:]+tri[:1]):
                dy, dz = b[0]-a[0], b[1]-a[1]
                norm = dy*dy+dz*dz
                t = max(0, min(1, -(a[0]*dy+a[1]*dz)/norm)) if norm else 0
                minimum = min(minimum, hypot(a[0]+t*dy, a[1]+t*dz))
                cross.append(a[0]*b[1]-a[1]*b[0])
            if min(cross)>0 or max(cross)<0:
                minimum = 0
    return minimum, max(hypot(y,z) for y,z in points)


case_verts, _ = geometry(bpy.data.objects["Front shell"])
mm_per_unit = 104 / (max(v.z for v in case_verts)-min(v.z for v in case_verts))
housing_min = radial_bounds(bpy.data.objects["Moving camera body"])[0]
cap_max = radial_bounds(bpy.data.objects["Camera hinge cap"])[1]
gap_mm = (housing_min-cap_max)*mm_per_unit

report = {"cap_to_housing_radial_lower_bound_mm": gap_mm,"units": "degrees", "samples": 181, "step": 1, "angle_range": [0, 180],
          "pivot_lift_mm": hinge.get("atlas_pivot_lift_mm", 0.0),
          "cap_relief_design_mm": bpy.data.objects["Moving camera body"].get("atlas_cap_relief_mm"),
          "pivot_origin_blender": list(datum.translation),
          "first_non_mount_contact_deg": min((a for pair, angles in hits.items() if not pair.endswith("/ Camera hinge cap") for a in angles), default=None),
          "pivot_axis": "+X in original Blender world", "moving": list(parts), "fixed": list(static),
          "triangle_intersections_by_pair": hits,
          "scope": "Sampled surface intersections in the exterior model. The moving body has a provisional concentric relief around the fixed cap. The report does not validate clearance between samples, internal hardware, flex or tolerances."}
(root/"assets/engineering/m22/camera-sweep.json").write_text(json.dumps(report,indent=2)+"\n")
if hits or gap_mm < 0.249:
    raise RuntimeError(f"Exterior sweep regression: {hits}, radial gap {gap_mm:.4f} mm")
print({pair:(min(angles),max(angles),len(angles)) for pair,angles in hits.items()})
