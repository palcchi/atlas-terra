#!/usr/bin/env python3
"""Atlas M5 evidence gate, not a CAD simulation or a production approval."""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def evaluate(data):
    size=data["enclosure_target_mm"]
    depth=round(size["depth"]-2*size["wall_each_face"],3)
    blocks=[]
    if depth<=0: blocks.append("NO_INTERIOR_DEPTH")
    for name,part in data["critical_requirements"].items():
        if not part.get("exact_supplier_part"): blocks.append("MISSING_PART:"+name)
        if part.get("verified_total_z_mm") is None: blocks.append("MISSING_Z_STACK:"+name)
        if not part.get("verified_3d_placement"): blocks.append("UNVERIFIED_3D_PLACEMENT:"+name)
    gate=data["gates"]
    for field,code in [("measured_flex_dynamic_bend_radius_mm","UNKNOWN_CAMERA_FLEX_BEND_RADIUS"),
                       ("battery_peak_current_measured_ma","NO_BATTERY_PEAK_CURRENT_MEASUREMENT"),
                       ("complete_schematic_passed_erc","NO_ERC_PASSED_SCHEMATIC"),
                       ("routed_board_passed_drc","NO_DRC_PASSED_PCB")]:
        if not gate.get(field): blocks.append(code)
    return {"revision":data["revision"],"interior_depth_budget_mm":depth,
            "readiness":"BLOCKED" if blocks else "REQUIRES_PHYSICAL_VALIDATION",
            "blockers":blocks,
            "warning":"Physical fit, thermals, flex fatigue and power-up tests required even after documentation is complete."}
if __name__=="__main__":
    data=json.loads((ROOT/"electronics/m5_evidence.json").read_text())
    result=evaluate(data)
    (ROOT/"electronics/m5_gate_report.json").write_text(json.dumps(result,indent=2)+"\n")
    print(json.dumps(result,indent=2))
