#!/usr/bin/env python3
"""M9 conservative pin allocation gate; not electrical fit or production release."""
import json
from collections import defaultdict
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
REQUIRED={
"LCD":{"SPI_MOSI","SPI_SCLK","CS","DC","RST","BACKLIGHT"},
"CAMERA":{"D0","D1","D2","D3","D4","D5","D6","D7","VSYNC","HREF","PCLK","XCLK","SCCB_SDA","SCCB_SCL"},
"MICROSD":{"MOSI","SCLK","MISO","CS"},
"CONTROL_MCU":{"SDA","SCL"},
"AUDIO":{"I2S_BCLK","I2S_WS","I2S_DOUT","I2S_DIN"},
"POWER":{"PMIC_STATUS"}
}
ALLOWED=(set(range(1,19))-{3})|{21,38,39,40,41,42,43,44,47,48}
def evaluate(plan):
 errors=[];pin_users=defaultdict(list);roles=defaultdict(set);unique=set()
 for role in plan["pin_roles"]:
  key=(role["subsystem"],role["signal"])
  if key in unique:errors.append("DUPLICATE_ROLE:"+"/".join(key))
  unique.add(key);roles[key[0]].add(key[1])
  gpio=role["gpio"]
  if not isinstance(gpio,int) or isinstance(gpio,bool) or gpio not in ALLOWED or gpio in plan["reserved_gpio"]:
   errors.append("INVALID_GPIO:"+str(gpio))
  pin_users[gpio].append(role)
 for sub,signals in REQUIRED.items():
  for signal in sorted(signals-roles[sub]):errors.append("MISSING:"+sub+"/"+signal)
 for pin,users in pin_users.items():
  if len(users)==1:continue
  nets={u["net"] for u in users}
  if len(nets)!=1:errors.append("PIN_COLLISION:"+str(pin));continue
  net=next(iter(nets))
  approved=plan["permitted_multi_user_nets"].get(net)
  if approved is None or set(approved)!={u["subsystem"] for u in users}:
   errors.append("INVALID_SHARED_NET:"+net)
 free=sorted(ALLOWED-pin_users.keys())
 return {
 "revision":plan["revision"],"unique_assigned_gpio":len(pin_users),
 "safe_gpio_budget":len(ALLOWED),"unallocated_safe_gpio":free,
 "errors":sorted(set(errors)),
 "fabrication_blockers":plan["release_blockers"],
 "status":"INVALID_GPIO_PLAN" if errors else "LOGICAL_MAP_ONLY_BLOCKED_FOR_FABRICATION"
 }
if __name__=="__main__":
 result=evaluate(json.loads((ROOT/"electronics/m9_pinplan.json").read_text()))
 (ROOT/"electronics/m9_gpio_report.json").write_text(json.dumps(result,indent=2)+"\n")
 print(json.dumps(result,indent=2))
 raise SystemExit(1 if result["errors"] else 0)
