#!/usr/bin/env python3
"""M10 power design review gate. No claims of functional electrical verification."""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def check(data):
 blockers=[]
 usb=data["source_usb"];battery=data["battery"];charger=data["charging"]
 if usb["cc1_rd_ohms"]!=5100 or usb["cc2_rd_ohms"]!=5100 or not usb["cc_resistors_independent"]:
  blockers.append("INVALID_USB_C_RD")
 for key in ("receptacle_part_number","usb_esd_part","input_overcurrent_part","shield_chassis_strategy"):
  if not usb.get(key):blockers.append("USB_"+key.upper()+"_MISSING")
 if usb["cc_symbol_in_schematic"]!="physical-verified":
  blockers.append("ABSTRACT_USB_C_NOT_FABRICATION_READY")
 for key in ("cell_pack_part_number","protected_cell","ntc_verified","max_charge_voltage_verified","mechanical_clearance_verified"):
  if not battery.get(key):blockers.append("BATTERY_"+key.upper()+"_MISSING")
 for key in ("schematic_complete","ts_network_verified","programming_resistors_verified","charge_current_thermal_verified","powerpath_reviewed"):
  if not charger.get(key):blockers.append("CHARGER_"+key.upper()+"_MISSING")
 for rail in data["regulated_rails"]:
  if not rail.get("regulator_part") or not rail.get("load_tested") or rail["voltage"] is None:
   blockers.append("RAIL_"+rail["name"]+"_UNVERIFIED")
 for k,v in data["power_state"].items():
  if not v:blockers.append("POWER_"+k.upper()+"_UNVERIFIED")
 if not data.get("fabrication_release_permitted"):blockers.append("FABRICATION_RELEASE_NOT_AUTHORIZED")
 return {"revision":data["revision"],"status":"BLOCKED" if blockers else "PENDING_INDEPENDENT_ENGINEERING_SIGNOFF",
         "blockers":blockers,"disclaimer":"Automatic completeness only; cannot establish battery safety or hardware integrity."}
if __name__=="__main__":
 result=check(json.loads((ROOT/"electronics/m10_power_tree.json").read_text()))
 (ROOT/"electronics/m10_power_gate_report.json").write_text(json.dumps(result,indent=2)+"\n")
 print(json.dumps(result,indent=2))
