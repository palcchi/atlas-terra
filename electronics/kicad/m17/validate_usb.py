#!/usr/bin/env python3
"""Check M17 actual KiCad export; no USB compliance or battery approval."""
import sys,json
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/"m16"))
from validate_core import validate
spec=json.loads((HERE/"core_usb_design.json").read_text())
pinmap=json.loads((HERE.parent/"m16/p4x_vendor_pinmap.json").read_text())
r=validate(Path(sys.argv[1]).read_text(),spec,pinmap)
p={p["ref"]:p["pins"] for p in spec["components"]}
assert p["U1"]["49"]=="USB_HS_DM" and p["U1"]["50"]=="USB_HS_DP" and p["U1"]["51"]=="USB_PHY_3V3"
assert p["J4"]["A6"]==p["J4"]["B6"]=="USB_HS_DP"
assert p["J4"]["A7"]==p["J4"]["B7"]=="USB_HS_DM"
assert p["J4"]["A5"]!=p["J4"]["B5"]
assert p["U5"]["3"]==p["U5"]["4"]=="USB_VBUS_RAW"
assert p["U5"]["5"]=="USB_5V_PROTECTED"
assert {ref for ref,pins in p.items() if "USB_5V_PROTECTED" in pins.values()}=={"U5","J5"}|{ref for ref,pins in p.items() if ref.startswith(("C","R")) and "USB_5V_PROTECTED" in pins.values()}
assert all(not (set(pins.values()) & {"USB_VBUS_RAW","USB_5V_PROTECTED"} and "SYS_3V3" in pins.values()) for pins in p.values())
r["release"]="BLOCKED_USB_VBUS_MONITOR_SOURCE_POLICY_CHARGER_LAYOUT"
print(json.dumps(r,indent=2))
raise SystemExit(bool(r["errors"]))
