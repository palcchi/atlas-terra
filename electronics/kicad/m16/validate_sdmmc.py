#!/usr/bin/env python3
"""Audit the actual exported M16 KiCad netlist; build expected net graph independently
from the design specification. This does not approve a fabricated circuit."""
import sys,json
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/"m10"))
from validate_netlist import parse,graph,elements
def validate(source,spec):
    root=parse(source)
    expected={}
    for part in spec["components"]:
        for pad,net in part["pins"].items():
            expected.setdefault(net,set()).add((part["ref"],pad))
    actual=graph(root)
    errors=[]
    expected_nodes=set().union(*expected.values())
    if set(actual)!=expected_nodes:
        errors.append("Node mismatch: "+repr(sorted(set(actual)^expected_nodes)))
    for net,nodes in expected.items():
        for node in nodes:
            if actual.get(node)!=frozenset(nodes):
                errors.append("Incorrect net "+net+" at "+str(node))
    components=elements(root,"components")
    if not components:errors.append("Missing component export")
    else:
        footprints={}
        for comp in elements(components[0],"comp"):
            ref=elements(comp,"ref")
            fp=elements(comp,"footprint")
            if ref and fp:footprints[ref[0][1]]=fp[0][1]
        for part in spec["components"]:
            if footprints.get(part["ref"])!=part["footprint"]:
                errors.append("Footprint mismatch "+part["ref"])
    return {"status":"PASS_SDMMC_CONNECTIVITY_DRAFT" if not errors else "FAIL_SDMMC_CONNECTIVITY",
            "errors":errors,"checked_nodes":len(expected_nodes),"net_count":len(expected),
            "fabrication_allowed":False,"blockers":spec["blocking"]}
if __name__=="__main__":
    spec=json.loads((HERE/"sdmmc_design.json").read_text())
    result=validate(Path(sys.argv[1]).read_text(),spec)
    print(json.dumps(result,indent=2))
    raise SystemExit(bool(result["errors"]))
