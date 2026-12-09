import json,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/"m10"))
from validate_netlist import parse,graph,elements
spec=json.loads((HERE/"regulator_gauge.json").read_text())
root=parse(Path(sys.argv[1]).read_text())
actual={n:frozenset(x for x in ns if not x[0].startswith("#")) for n,ns in graph(root).items() if not n[0].startswith("#")}
groups={}
for p in spec["components"]:
    for pin,net in p["pins"].items():
        groups.setdefault(net,set()).add((p["ref"],pin))
expected={n:frozenset(ns) for ns in groups.values() for n in ns}
assert actual==expected, "actual KiCad graph differs from expected"
p={x["ref"]:x["pins"] for x in spec["components"]}
assert p["U1"]["12"]==p["U1"]["13"]=="REG_VIN_TEST"
assert p["U1"]["7"]==p["U1"]["8"]=="REG_3V3_TEST"
assert p["U2"]["2"]==p["U2"]["3"]=="GAUGE_CELL_TEST"
assert not set(groups)&{"SYS_3V3","USB_5V_PROTECTED","BAT_PACK_POS"}
assert p["R4"]=={"1":"REG_ENABLE","2":"GND"}
print(json.dumps({"status":"PASS_ISOLATED_REGULATOR_GAUGE_DRAFT","physical_components":len(p),"physical_connected_nodes":len(actual),"nets":len(groups),"fabrication_allowed":False,"unassigned_footprints":[x["ref"] for x in spec["components"] if not x["footprint"]]},indent=2))
