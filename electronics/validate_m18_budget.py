import json
from pathlib import Path
ROOT=Path(__file__).resolve().parent
def estimate(d):
    for k in ("system_conversion_efficiency","charger_path_efficiency"):
        if not 0<d[k]<=1: raise ValueError(k)
    if any(i<0 for i in d["scenario_equivalent_3v3_load_ma"].values()):raise ValueError("negative load")
    result={}
    for mode,ma in d["scenario_equivalent_3v3_load_ma"].items():
        power=ma*d["rail_v"]/1000
        sys_input=power/d["system_conversion_efficiency"]
        usb_input=sys_input/d["charger_path_efficiency"]
        result[mode]={"rail_w":round(power,3),"hypothetical_usb_input_ma":round(usb_input/d["source_v"]*1000,1),"battery_emulator_input_ma":{str(v):round(sys_input/v*1000,1) for v in d["battery_emulator_voltages"]},"source_modes":{str(i):{"remaining_input_w_before_charge":round(d["source_v"]*i/1000-usb_input,3),"supports_assumed_load":d["source_v"]*i/1000>=usb_input} for i in d["source_modes_ma"]}}
    return {"status":"BLOCKED_NO_MEASURED_LOAD_OR_APPROVED_PACK","scenarios":result,"caveats":d["notes"]}
if __name__=="__main__":
    print(json.dumps(estimate(json.loads((ROOT/"m18_power_scenarios.json").read_text())),indent=2))
