"""Independent rigid CAD packaging study using the unscaled KiCad board solid."""
import argparse
import json
from pathlib import Path

import cadquery as cq

root = Path(__file__).resolve().parents[2]
spec = json.loads((root / "assets/engineering/m21/assembly.json").read_text())

def solid(size, location=(0,0,0), radius=0):
    result=cq.Workplane("XY").box(*size)
    if radius:
        result=result.edges("|Z").fillet(radius)
    return result.translate(location)

def check_and_export(pcb_path, output):
    parts=cq.importers.importStep(str(pcb_path))
    box=parts.val().BoundingBox()
    dimensions=[box.xlen,box.ylen,box.zlen]
    if any(abs(a-b)>.035 for a,b in zip(dimensions,spec["pcb"]["size"])):
        raise ValueError(f"Expected substrate-only KiCad STEP in mm, got {dimensions}")
    pcb=parts.translate(tuple(a-b for a,b in zip(spec["pcb"]["at"],box.center.toTuple())))
    reserve=solid(spec["battery"]["reserve"],spec["battery"]["at"])
    battery=solid(spec["battery"]["size_max"],spec["battery"]["at"],.65)
    display=solid(spec["display"]["size"],spec["display"]["at"])
    harness=solid(spec["harness_reserve"]["size"],spec["harness_reserve"]["at"])
    inner=solid(spec["inner"])
    # Inspection shell envelope. Cut the display aperture and give each shell a physical centre seam.
    shell=solid(spec["body"],radius=4).cut(solid(spec["inner"],radius=2))
    shell=shell.cut(solid([39.3,31.8,5],[0,24,6.5]))
    front=shell.intersect(solid([64,106,8],[0,0,4]))
    rear=shell.intersect(solid([64,106,8],[0,0,-4]))
    pairs={"pcb_to_battery_reserve":(pcb,reserve),"battery_reserve_to_lcd":(reserve,display),
           "battery_reserve_to_harness":(reserve,harness),"pcb_to_harness":(pcb,harness)}
    result={}
    for label,(a,b) in pairs.items():
        if a.intersect(b).val().Volume()>1e-6:
            raise ValueError("Collision: "+label)
        result[label]=round(a.val().distance(b.val()),3)
    for part in (pcb,reserve,harness,display):
        if part.cut(inner).val().Volume()>1e-6:
            raise ValueError("Outside inner envelope")
    assembly=cq.Assembly(name="Atlas_62mm_Packaging_Study")
    for name,part,color in [
        ("Front_envelope_shell",front,(.89,.89,.9)),("Rear_envelope_shell",rear,(.82,.82,.83)),
        ("LP503035_max_pack",battery,(.65,.67,.69)),("PCB_KiCad_substrate",pcb,(.11,.38,.27)),
        ("LCD_envelope",display,(.1,.17,.27)),("Harness_reserve",harness,(.79,.54,.25)),
    ]:
        assembly.add(part,name=name,color=cq.Color(*color))
    assembly.export(str(output))
    print(json.dumps({"pcb_actual_mm":[round(v,3) for v in dimensions],"separation_mm":result,
          "limitations":"substrate-to-pack envelope only; board top-side components, camera, mounting and battery fatigue pending"},indent=2))

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("board_step",type=Path)
    parser.add_argument("output_step",type=Path)
    args=parser.parse_args()
    check_and_export(args.board_step,args.output_step)
