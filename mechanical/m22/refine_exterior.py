"""Export the Atlas exterior, thin wheel and revised camera pivot."""
import bpy
from pathlib import Path
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
source = root / "assets/models/atlas.blend"
output = root / "assets/models/atlas.glb"
bpy.ops.wm.open_mainfile(filepath=str(source))
wheel = bpy.data.objects["Orange scroll wheel tread"]
case = bpy.data.objects["Front shell"]
case_vertices = [case.matrix_world @ Vector(v) for v in case.bound_box]
case_height = max(v.z for v in case_vertices) - min(v.z for v in case_vertices)
target_depth = 1.5 * case_height / 104.0
current_depth = wheel.dimensions.z
wheel.scale.z *= target_depth / current_depth
wheel["atlas_nominal_thickness_mm_at_104mm_case_height"] = 1.5
bpy.context.view_layer.update()
hinge = bpy.data.objects["Camera hinge"]
if not hinge.animation_data or not hinge.animation_data.action:
    raise RuntimeError("Missing source camera flip action")
hinge.animation_data.action.name = "Camera flip"
scene = bpy.context.scene
scene.frame_set(0)
# Lift the pivot but preserve every moving object's closed world transform.
target_lift_mm = 1.0
prior_lift_mm = hinge.get("atlas_pivot_lift_mm", 0.0)
child_poses = [(child, child.matrix_world.copy()) for child in hinge.children]
hinge.location.z += (target_lift_mm - prior_lift_mm) * case_height / 104
bpy.context.view_layer.update()
for child, pose in child_poses:
    child.matrix_world = pose
hinge["atlas_pivot_lift_mm"] = target_lift_mm
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(source))
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=str(output), export_format="GLB", export_animations=True, use_selection=True)
print(f"Atlas wheel depth: {current_depth:.6f} -> {wheel.dimensions.z:.6f} model units; 1.5 mm at 104 mm case height")
