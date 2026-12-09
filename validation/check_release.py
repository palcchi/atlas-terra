"""Gate engineering release against KiCad reports and checked-in design evidence."""
import argparse
import json
from pathlib import Path
import re

p = argparse.ArgumentParser(description=__doc__)
p.add_argument("erc", type=Path)
p.add_argument("drc", type=Path)
p.add_argument("placement", type=Path)
p.add_argument("package", type=Path)
args = p.parse_args()
blocking = []

erc = re.search(r"Errors\s+(\d+)\s+Warnings\s+(\d+)", args.erc.read_text())
if not erc or tuple(map(int, erc.groups())) != (0, 0):
    blocking.append("ERC error or warning, or unrecognized report")
drc = args.drc.read_text()
if not re.search(r"Found 0 DRC violations", drc) or not re.search(r"Found 0 unconnected pads", drc):
    blocking.append("DRC violation or unrouted connection, or unrecognized report")
placement = json.loads(args.placement.read_text())
if placement.get("missing_footprints") or not placement.get("routed_tracks"):
    blocking.append("Missing footprints or absent board routing")
if placement.get("dnp_count", 7):
    blocking.append("Inter-domain power and bus integration remains unapproved")
for pattern in ("*.gbr", "*.drl", "*.step", "*.bin", "*.kicad_pcb", "*.kicad_pro"):
    if not any(args.package.glob(pattern)):
        blocking.append(f"Missing release file {pattern}")
print(json.dumps({"fabrication_candidate": not blocking, "blocking": blocking}, indent=2))
raise SystemExit(bool(blocking))
