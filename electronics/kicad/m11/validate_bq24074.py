#!/usr/bin/env python3
"""Validate exported KiCad BQ24074 symbol against manufacturer pin table.
NO electrical charger circuit exists; every pin remains NO-CONNECT.
"""
import json,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
sys.path.insert(0,str(ROOT/"electronics/kicad/m10"))
from validate_netlist import parse,elements,graph
def audit(source,truth):
    parsed=parse(source)
    libparts=elements(parsed,"libparts")
    errors=[]
    if len(libparts)!=1:errors.append("LIBPARTS_MISSING")
    entries=elements(libparts[0],"libpart") if libparts else []
    target=next((x for x in entries if any(y[0]=="part" and len(y)>1 and y[1]=="BQ24074_PIN_SURVEY" for y in x if isinstance(y,list))),None)
    if target is None:
        errors.append("BQ24074_SYMBOL_MISSING")
    else:
        pins=elements(target,"pins")
        pins=elements(pins[0],"pin") if pins else []
        actual={}
        for pin in pins:
            num=elements(pin,"num");name=elements(pin,"name")
            if num and name: actual[num[0][1]]=name[0][1]
        if actual != truth["pins"]:
            errors.append("MANUFACTURER_PIN_MAP_MISMATCH")
    nets=graph(parsed)
    if nets:errors.append("POWER_OR_IO_PINS_CONNECTED_IN_UNPOWERED_STUDY")
    return {"status":"UNPOWERED_PINOUT_PASS" if not errors else "INVALID_CHARGER_PINOUT",
            "errors":errors,"verified_pin_count":len(truth["pins"]),
            "release":"BLOCKED_NO_BATTERY_OR_CHARGER_CIRCUIT"}
if __name__=="__main__":
    expected=json.loads((Path(__file__).parent/"bq24074_pinmap.json").read_text())
    r=audit(Path(sys.argv[1]).read_text(),expected)
    print(json.dumps(r,indent=2))
    raise SystemExit(bool(r["errors"]))
