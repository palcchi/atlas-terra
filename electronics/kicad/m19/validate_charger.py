import json,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/"m10"))
from validate_netlist import parse,graph
d=json.loads((HERE/"charger_design.json").read_text())
actual={n:frozenset(x for x in ns if not x[0].startswith("#")) for n,ns in graph(parse(Path(sys.argv[1]).read_text())).items() if not n[0].startswith("#")}
groups={}
for p in d["components"]:
    for pin,net in p["pins"].items():
        if net is not None:groups.setdefault(net,set()).add((p["ref"],pin))
expected={n:frozenset(ns) for ns in groups.values() for n in ns}
assert actual==expected,"native netlist mismatch"
p={x["ref"]:x["pins"] for x in d["components"]}
assert len(p["U1"])==25
assert p["U1"]["8"]=="GND" and p["U1"]["9"]=="CHG_LOGIC_3V3"
assert all(p["U1"][k] is None for k in ("2","3","12"))
assert groups["CHG_BAT_NO_CELL"]=={("U1","13"),("U1","14"),("C8","1")}
assert not set(groups)&{"USB_5V_PROTECTED","SYS_3V3","BAT_PACK_POS","REG_VIN_TEST"}
print(json.dumps({"status":"PASS_ISOLATED_CHARGER_DRAFT","components":len(p),"nodes":len(actual),"nets":len(groups),"fabrication_allowed":False},indent=2))
