import json,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/"m10"))
from validate_netlist import parse,graph,elements
d=json.loads((HERE/"integrated_power.json").read_text())
root=parse(Path(sys.argv[1]).read_text())
declared_no_connect = {(part["ref"], pin) for part in d["components"]
                       for pin, net in part["pins"].items() if net is None}
for net in elements(elements(root, "nets")[0], "net"):
    name = elements(net, "name")[0][1]
    if name.startswith("unconnected-("):
        nodes = elements(net, "node")
        assert len(nodes) == 1, name
        pin = (elements(nodes[0], "ref")[0][1], elements(nodes[0], "pin")[0][1])
        assert pin in declared_no_connect, (name, pin)
        net[0] = "isolated_net"
actual={n:frozenset(x for x in ns if not x[0].startswith("#")) for n,ns in graph(root).items() if not n[0].startswith("#")}
groups={}
for p in d["components"]:
    for pin,net in p["pins"].items():
        if net is not None:groups.setdefault(net,set()).add((p["ref"],pin))
expected={n:frozenset(ns) for ns in groups.values() for n in ns}
if actual!=expected:
    print("missing nodes",sorted(set(expected)-set(actual)))
    print("unexpected nodes",sorted(set(actual)-set(expected)))
    print("different groups",[(n,sorted(expected[n]),sorted(actual[n])) for n in expected.keys()&actual.keys() if expected[n]!=actual[n]][:15])
    raise SystemExit("native graph mismatch")
p={x["ref"]:x for x in d["components"]}
# Verify DNP property in the real KiCad schematic, not just design intent.
sch=parse((HERE/"atlas_m20_power_integration.kicad_sch").read_text())
instances={}
for s in elements(sch,"symbol"):
    props={x[1]:x[2] for x in elements(s,"property")}
    ref=props.get("Reference")
    if ref:instances[ref]=s
for link in d["links"]:
    ref=link["ref"]
    assert p[ref]["dnp"] and elements(instances[ref],"dnp")==[["dnp","yes"]],ref
    assert p[ref]["pins"]=={"1":link["source"],"2":link["destination"]}
assert len(d["links"])==7
assert groups["CHG_BAT_NO_CELL"]=={(d["refmap"]["m19"]["U1"],"13"),(d["refmap"]["m19"]["U1"],"14"),(d["refmap"]["m19"]["C8"],"1")}
assert p["U1"]["pins"]["8"]=="POWER_KEY_N"
print(json.dumps({"status":"PASS_COMBINED_DNP_DRAFT","physical_components":len(p),"connected_nodes":len(actual),"nets":len(groups),"dnp_isolation_links":len(d["links"]),"fabrication_allowed":False,"unassigned_footprints":[x["ref"] for x in p.values() if not x["footprint"]]},indent=2))
