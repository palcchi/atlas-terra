#!/usr/bin/env python3
"""Validate native KiCad-exported GCT 16-contact USB-C sink study.
DO NOT interpret passing as authorization to power hardware or fabricate PCB.
"""
import json
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[3]
sys.path.insert(0,str(ROOT/"electronics/kicad/m10"))
from validate_netlist import graph,parse

PIN_SIGNALS={
"A1":"GND","A4":"VBUS","A5":"CC1","A6":"D+","A7":"D-","A8":"SBU1","A9":"VBUS","A12":"GND",
"B1":"GND","B4":"VBUS","B5":"CC2","B6":"D+","B7":"D-","B8":"SBU2","B9":"VBUS","B12":"GND"
}
def check(netlist):
    root=parse(netlist)
    g=graph(root)
    errors=[]
    def same(*nodes):
        missing=[str(x) for x in nodes if x not in g]
        if missing:errors.append("MISSING:"+",".join(missing));return
        s=set(nodes)
        if any(g[node]!=frozenset(s) for node in nodes):
            errors.append("UNEXPECTED_OR_MISSING_NET:"+str(nodes))
    same(("J1","A5"),("R1","1"))
    same(("J1","B5"),("R2","1"))
    same(("J1","A1"),("J1","A12"),("J1","B1"),("J1","B12"),("R1","2"),("R2","2"))
    for pin in PIN_SIGNALS:
        if pin not in ("A1","A5","A12","B1","B5","B12") and ("J1",pin) in g:
            errors.append("UNPROTECTED_OR_UNUSED_CONTACT_CONNECTED:"+pin)
    if ("J1","SHIELD") in g:
        errors.append("SHIELD_POLICY_UNVERIFIED")
    expected={("J1",p) for p in ("A1","A5","A12","B1","B5","B12")}
    expected|={("R1","1"),("R1","2"),("R2","1"),("R2","2")}
    if set(g)!=expected:
        errors.append("UNEXPECTED_EXPORTED_CONNECTIONS:"+str(sorted(set(g)^expected)))
    return {"status":"PASS_UNPOWERED_CC_ONLY" if not errors else "INVALID_USB_C_STUDY",
            "errors":sorted(errors),"actual_net_nodes":len(g),
            "warning":"This connector has NO verified footprint or ESD/current protection; VBUS is intentionally isolated. Passing does not approve fabrication."}

if __name__=="__main__":
    r=check(Path(sys.argv[1]).read_text())
    print(json.dumps(r,indent=2))
    raise SystemExit(bool(r["errors"]))
