#!/usr/bin/env python3
"""Bounded Atlas M11b system-power worksheet; assumptions ARE NOT current measurements."""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def evaluate(data):
    v=float(data["rail_3v3_v"]);eff=float(data["regulator_efficiency_assumed"])
    if not (0<eff<=1) or v<=0 or float(data["battery_voltage_nominal_v"])<=0:
        raise ValueError("invalid voltage or efficiency")
    rows={}
    for mode in ("idle","peak"):
        ma=sum(float(load[mode+"_ma"]) for load in data["loads"])
        watt=ma*v/1000
        rows[mode]={"sum_load_ma":ma,"regulated_w":round(watt,3),
          "source_input_w_at_assumed_efficiency":round(watt/eff,3),
          "estimated_5v_input_ma":round(1000*watt/(eff*5),1),
          "estimated_battery_input_ma":round(1000*watt/(eff*float(data["battery_voltage_nominal_v"])),1)}
    source_modes={name:{"nominal_5v_budget_w":round(ma*5/1000,3),
        "peak_feasible_under_sum_of_assumed_loads":(rows["peak"]["estimated_5v_input_ma"]<=ma),
        "idle_feasible_under_sum_of_assumed_loads":(rows["idle"]["estimated_5v_input_ma"]<=ma)}
      for name,ma in data["usb_input_5v_current_modes_ma"].items()}
    blockers=list(data["release_blockers"])
    if not source_modes["USB500"]["peak_feasible_under_sum_of_assumed_loads"]:
        blockers.append("ASSUMED_SIMULTANEOUS_PEAK_EXCEEDS_USB500")
    return {"revision":data["revision"],"load_cases":rows,"source_modes":source_modes,
      "status":"BLOCKED_FOR_CHARGER_REGULATOR_AND_BATTERY_SIZING",
      "blockers":blockers,
      "caveat":"Peak total is arithmetic coincidence bound, not measured transient; camera multi-rail, conversion, losses, charge thermal and USB Type-C source policy are not modeled."}
if __name__=="__main__":
    result=evaluate(json.loads((ROOT/"electronics/m11b_load_budget.json").read_text()))
    (ROOT/"electronics/m11b_load_budget_report.json").write_text(json.dumps(result,indent=2)+"\n")
    print(json.dumps(result,indent=2))
