"""Check that the routed PCB and native schematic contain the source pin map."""
import json
from pathlib import Path
import sys

import pcbnew

root=Path(__file__).resolve().parent
sys.path.insert(0,str(root.parent/"m10"))
from validate_netlist import elements, parse

parts=json.loads((root/"latch.json").read_text())["components"]
expected={(ref,number):net for ref,(_,_,_,pins) in parts.items() for number,net in pins.items() if net}
root_export=parse(Path(sys.argv[1]).read_text())
actual={}
for net in elements(elements(root_export,"nets")[0],"net"):
    name=elements(net,"name")[0][1].removeprefix("/")
    if name.startswith("unconnected-("):
        continue
    for node in elements(net,"node"):
        actual[(elements(node,"ref")[0][1],elements(node,"pin")[0][1])]=name
if expected!=actual:
    raise SystemExit(f"Schematic net mismatch: {expected.items() ^ actual.items()}")
board=pcbnew.LoadBoard(str(Path(sys.argv[2])))
pads={(fp.GetReference(),pad.GetNumber()):pad.GetNetname() for fp in board.GetFootprints()
      for pad in fp.Pads() if pad.GetNetname()}
if expected!=pads:
    raise SystemExit(f"PCB net mismatch: {expected.items() ^ pads.items()}")
print(f"Verified {len(pads)} connected pads, {len(set(pads.values()))} nets and {len(board.GetTracks())} routed segments/vias")
