#!/usr/bin/env python3
"""Atlas M8 GPIO allocation checker.
This is a *logical allocation check*, not a physical PCB or bus timing test.
"""
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLAN = ROOT / "electronics/m8_pinplan.json"

REQUIRED = {
 "LCD": {"SPI_MOSI","SPI_SCLK","CS","DC","RST","BACKLIGHT"},
 "WHEEL": {"A","B"},
 "CAMERA": {"D0","D1","D2","D3","D4","D5","D6","D7",
            "VSYNC","HREF","PCLK","XCLK","SCCB_SDA","SCCB_SCL"},
 "MICROSD": {"MOSI","SCLK","MISO","CS"},
 "BUTTON_EXPANDER": {"SDA","SCL"},
 "AUDIO": {"I2S_BCLK","I2S_WS","I2S_DOUT"}
}
# Conservative S3 octal-PSRAM pin set, with UART0 GPIO43/44 knowingly
# repurposed (not compatible with ordinary UART0 bridge debugging).
USABLE = (set(range(1,19)) - {3}) | {21,38,39,40,41,42,43,44,47,48}
BOOT_STRAPS = {0,3,45,46}
FLASH_PSRAM = set(range(26,38))
USB_JTAG = {19,20}

def evaluate(plan):
    errors=[]
    seen=set()
    gpio_users=defaultdict(list)
    by_subsystem=defaultdict(set)
    reserved=set(plan["reserved_gpio"])
    for item in plan["pin_roles"]:
        sub=item["subsystem"]
        sig=item["signal"]
        gpio=item["gpio"]
        net=item["net"]
        if (sub,sig) in seen:
            errors.append("DUPLICATE_SIGNAL:%s/%s"%(sub,sig))
        seen.add((sub,sig))
        by_subsystem[sub].add(sig)
        if not isinstance(gpio,int) or isinstance(gpio,bool) or gpio not in USABLE:
            errors.append("UNSAFE_OR_UNAVAILABLE_GPIO:%s/%s=%s"%(sub,sig,gpio))
        if gpio in reserved:
            errors.append("RESERVED_GPIO:%d"%gpio)
        gpio_users[gpio].append(item)
    for sub,signals in REQUIRED.items():
        for sig in sorted(signals-by_subsystem[sub]):
            errors.append("MISSING_SIGNAL:%s/%s"%(sub,sig))
    permitted=plan["permitted_multi_user_nets"]
    for gpio,users in gpio_users.items():
        if len(users)==1:
            continue
        netset={u["net"] for u in users}
        if len(netset)!=1:
            errors.append("PIN_COLLISION:%d"%gpio)
            continue
        net=next(iter(netset))
        if net not in permitted:
            errors.append("UNAPPROVED_SHARED_NET:%s"%net)
            continue
        if {u["subsystem"] for u in users}!=set(permitted[net]):
            errors.append("INVALID_SHARED_NET_MEMBERS:%s"%net)
    free=sorted(USABLE-set(gpio_users))
    blockers=list(plan["release_blockers"])
    if not free:
        blockers.append("ZERO_UNUSED_SAFE_GPIO")
    if not errors and not blockers:
        blockers.append("PHYSICAL_AND_ELECTRICAL_VALIDATION_REQUIRED")
    return {
      "revision":plan["revision"],
      "allocation_errors":sorted(set(errors)),
      "used_unique_gpio_count":len(gpio_users),
      "available_assumed_gpio_count":len(USABLE),
      "spare_gpio":free,
      "release_blockers":sorted(set(blockers)),
      "readiness":"INVALID_PINPLAN" if errors else ("BLOCKED_FOR_FABRICATION" if blockers else "BENCH_REVIEW_REQUIRED"),
      "warning":"Passing logic checks does not validate module pin availability, bus ownership, signal integrity, boot straps, electrical or camera flex."
    }

if __name__=="__main__":
    plan=json.loads(PLAN.read_text())
    result=evaluate(plan)
    path=ROOT/"electronics/m8_gpio_report.json"
    path.write_text(json.dumps(result,indent=2)+"\n")
    print(json.dumps(result,indent=2))
    # Fail CI on a dangerous accidental mapping, but keep honest BLOCKED status
    # for a logically consistent yet non-manufacturable plan.
    raise SystemExit(1 if result["allocation_errors"] else 0)
