"""Run with Blender in background to screen purchased camera candidates in millimetres."""
import json
from pathlib import Path
import bpy

root = Path(__file__).resolve().parents[2]
bpy.ops.wm.open_mainfile(filepath=str(root / "assets/models/atlas.blend"))
bpy.context.scene.frame_set(0)

def extent(name):
    obj = bpy.data.objects[name].evaluated_get(bpy.context.evaluated_depsgraph_get())
    points = [obj.matrix_world @ v.co for v in obj.data.vertices]
    return [max(v[i] for v in points) - min(v[i] for v in points) for i in range(3)]

scale = 104 / extent("Front shell")[2]
width, depth, height = [v * scale for v in extent("Moving camera body")]
def rounding(values):
    return [round(v, 3) for v in values]

# The manufacturer dimension is for the EV carrier PCB, without the optical head.
pcb_w, pcb_h = 32, 24
# Waveshare quotes the total module including its flexible tail.
length, tail_width, optical_depth = 60, 11.5, 5
report = {
    "housing_outer_width_height_depth_mm": rounding([width, height, depth]),
    "ev_sc2336_carrier": {
        "source": "https://dl.espressif.com/dl/schematics/esp32-p4-function-ev-board-camera-subboard-pcb-layout.pdf",
        "drawing_page": 7, "board_width_height_mm": [pcb_w, pcb_h],
        "planar_margin_straight_mm": rounding([width-pcb_w, height-pcb_h]),
        "planar_margin_quarter_turn_mm": rounding([width-pcb_h, height-pcb_w]),
        "status": "Planar screen only. Sensor head, populated height, connector access and lens datum unknown."
    },
    "waveshare_12039": {
        "source": "https://www.waveshare.com/product/rpi-zero-v1.3-camera.htm",
        "supplier_total_length_width_height_mm": [length, tail_width, optical_depth],
        "outer_depth_minus_module_height_mm": round(depth-optical_depth, 3),
        "status": "Bare-body thickness budget only. Lens bezel, adhesive, carrier, walls, tolerances and dynamic FPC bend remain unqualified."
    },
    "scope": "Evaluated exterior mesh at rest in Blender world axes, scaled uniformly to 104 mm front-shell height. Outer bounding boxes do not establish cavity fit.",
}
out = root / "assets/engineering/case/camera-candidates.json"
out.write_text(json.dumps(report, indent=2) + "\n")
print(report)
