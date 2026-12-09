#!/usr/bin/env python3
"""Generate real KiCad footprint placement for a standalone 30x30mm microSD
breakout feasibility study. Unrouted, not Atlas mainboard, no fabrication.
Requires system Python pcbnew and installed KiCad footprints."""
import json,sys
from pathlib import Path
import pcbnew as pcb
HERE=Path(__file__).resolve().parent
spec=json.loads((HERE/"sdmmc_design.json").read_text())
board=pcb.BOARD()
board.SetCopperLayerCount(4)
mm=pcb.FromMM
def vec(x,y):return pcb.VECTOR2I(mm(x),mm(y))
edge=pcb.PCB_SHAPE()
edge.SetShape(pcb.SHAPE_T_RECT)
edge.SetStart(vec(100,85));edge.SetEnd(vec(130,115))
edge.SetLayer(pcb.Edge_Cuts);edge.SetWidth(mm(.05))
board.Add(edge)
positions={"J1":(111,105.3),"J2":(126.5,88.4),"C1":(120.5,97.8),"C2":(122,99),"C3":(122,95.5)}
for i in range(6):
    positions["R"+str(i+1)]=(103+i*3,95)
    positions["R"+str(i+7)]=(103+i*3,90.5)
nets={}
for part in spec["components"]:
    for name in part["pins"].values():
        if name not in nets:
            obj=pcb.NETINFO_ITEM(board,name)
            board.Add(obj);nets[name]=obj
for part in spec["components"]:
    lib,name=part["footprint"].split(":")
    root=Path("/usr/share/kicad/footprints")/(lib+".pretty")
    fp=pcb.FootprintLoad(str(root),name)
    if fp is None: raise RuntimeError("Missing official footprint: "+part["footprint"])
    fp.SetReference(part["ref"]);fp.SetValue(part["mpn_or_value"])
    fp.SetFPID(pcb.LIB_ID(lib,name))
    fp.SetPosition(vec(*positions[part["ref"]]))
    board.Add(fp)
    found=set()
    for pad in fp.Pads():
        num=pad.GetNumber()
        if num in part["pins"]:
            pad.SetNet(nets[part["pins"][num]])
            found.add(num)
        elif num:
            raise RuntimeError("Unexpected pad "+num+" in "+part["ref"])
    if found != set(part["pins"]):
        raise RuntimeError("Missing pads "+str(set(part["pins"])-found))
    if part["dnp"]:
        fp.SetAttributes(fp.GetAttributes() | pcb.FP_DNP)
pcb.SaveBoard(sys.argv[1],board)
print("PLACEMENT_ONLY: "+str(len(spec["components"]))+" actual library footprints, 4 copper layers, zero routed tracks")
