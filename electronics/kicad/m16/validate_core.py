#!/usr/bin/env python3
"""Validate actual KiCad export against physical P4X pin map, schematic draft and
critical v3.0 connections. No pass here certifies power-on or manufacturability."""
import sys,json
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/"m10"))
from validate_netlist import parse,graph,elements
def validate(text,spec,pinmap):
    root=parse(text)
    expected={}
    for part in spec["components"]:
        for pin,net in part["pins"].items():
            if net is not None: expected.setdefault(net,set()).add((part["ref"],pin))
    actual=graph(root)
    errors=[]
    def physical(nodes):
        return frozenset(x for x in nodes if not x[0].startswith("#"))
    actual={node:physical(nodes) for node,nodes in actual.items() if not node[0].startswith("#")}
    expected_nodes=set().union(*expected.values())
    if set(actual)!=expected_nodes: errors.append("Physical connected pin mismatch: "+repr(sorted(set(actual)^expected_nodes)))
    for net,nodes in expected.items():
        for node in nodes:
            if actual.get(node)!=frozenset(nodes):errors.append("Net mismatch "+net+" "+str(node))
    libparts=elements(root,"libparts")
    entries=elements(libparts[0],"libpart") if libparts else []
    core=next((x for x in entries if any(y[0]=="part" and len(y)>1 and y[1]=="ESP32_P4X" for y in x if isinstance(y,list))),None)
    extracted={}
    if core:
        p=elements(core,"pins")
        for pin in elements(p[0],"pin") if p else []:
            num=elements(pin,"num"); name=elements(pin,"name")
            if num and name:extracted[num[0][1]]=name[0][1]
    if extracted!={p["pin"]:p["name"] for p in pinmap["pins"]}: errors.append("P4X vendor 105-pad symbol map mismatch")
    components=elements(root,"components")
    fp={}
    if components:
        for comp in elements(components[0],"comp"):
            ref=elements(comp,"ref"); f=elements(comp,"footprint")
            if ref:fp[ref[0][1]]=f[0][1] if f else ""
    for part in spec["components"]:
        if fp.get(part["ref"],None)!=part["footprint"]:
            errors.append("Footprint assignment mismatch "+part["ref"])
    mandatory={"54":"VDD_HP1","26":"VDD_HP","76":"VDD_HP","91":"VDD_HP","105":"GND","79":"EN_DCDC","78":"FB_DCDC","85":"SD_IO_VDD","74":"SD_IO_VDD","102":"VDD_BAT","71":"VDD_FLASH","30":"VDD_FLASH","72":"VDD_PSRAM","59":"VDD_PSRAM","67":"VDD_PSRAM"}
    u1=next(x for x in spec["components"] if x["ref"]=="U1")
    for pad,net in mandatory.items():
        if u1["pins"][pad]!=net:errors.append("Mandatory P4 v3 core net "+pad)
    return {"status":"PASS_CORE_NETLIST_DRAFT" if not errors else "FAIL_CORE_NETLIST","errors":errors,"physical_connected_nodes":len(actual),"nets":len(expected),"p4x_vendor_pins":len(extracted),"physical_components":len(spec["components"]),"unassigned_footprints":[x["ref"] for x in spec["components"] if not x["footprint"]],"fabrication_allowed":False}
if __name__=="__main__":
    r=validate(Path(sys.argv[1]).read_text(),json.loads((HERE/"p4x_core_design.json").read_text()),json.loads((HERE/"p4x_vendor_pinmap.json").read_text()))
    print(json.dumps(r,indent=2))
    raise SystemExit(bool(r["errors"]))
