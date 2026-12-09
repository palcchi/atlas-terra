#!/usr/bin/env python3
"""M16 46x40 mm core-board footprint placement. Real KiCad footprints, no
routing or manufacturing output. It is a placement candidate, NOT final PCB.
All coordinates in millimeters; board origin = (100,85); CAD local datum
= board lower-left in KiCad top view, X right, Y down, Z out of board."""
import json,sys,math
from pathlib import Path
import pcbnew as pcb
HERE=Path(__file__).resolve().parent
spec=json.loads((HERE/"p4x_core_design.json").read_text())
b=pcb.BOARD()
b.SetCopperLayerCount(4)
def vec(x,y): return pcb.VECTOR2I(pcb.FromMM(x),pcb.FromMM(y))
def xy(p): return (pcb.ToMM(p.x),pcb.ToMM(p.y))
outline=(100,85,146,125)
edge=pcb.PCB_SHAPE()
edge.SetShape(pcb.SHAPE_T_RECT);edge.SetStart(vec(100,85));edge.SetEnd(vec(146,125))
edge.SetLayer(pcb.Edge_Cuts);edge.SetWidth(pcb.FromMM(.05));b.Add(edge)
nets={}
for p in spec["components"]:
    for n in p["pins"].values():
        if n is not None and n not in nets:
            v=pcb.NETINFO_ITEM(b,n);b.Add(v);nets[n]=v
fps={}
def load(p):
    lib,name=p["footprint"].split(":")
    root=HERE/"AtlasVendor.pretty" if lib=="AtlasVendor" else Path("/usr/share/kicad/footprints")/(lib+".pretty")
    fp=pcb.FootprintLoad(str(root),name)
    if fp is None:raise RuntimeError("Missing footprint "+p["footprint"])
    fp.SetReference(p["ref"]);fp.SetValue(p["mpn_or_value"])
    fp.SetFPID(pcb.LIB_ID(lib,name))
    if p["dnp"]:fp.SetAttributes(fp.GetAttributes()|pcb.FP_DNP)
    if p["ref"].startswith(("R","C")):fp.Reference().SetVisible(False)
    b.Add(fp)
    for pad in fp.Pads():
        n=pad.GetNumber()
        if n and n not in p["pins"]:raise RuntimeError("Unexpected pad "+p["ref"]+" "+n)
        if p["pins"].get(n) is not None:pad.SetNet(nets[p["pins"][n]])
    fps[p["ref"]]=fp
    return fp
for p in spec["components"]:load(p)
# Reserve large components, connector edge and processor support. These
# coordinates are candidate placement only and do not approve the casing.
anchors={"U1":(119,104),"U2":(118,92),"U3":(135,94),"Y1":(125,91),"L1":(111.5,91.5),
         "J1":(103,88),"J2":(103,99),"J3":(136,115.3)}
rects={}
def courtyard(fp):
    shapes=[g.GetBoundingBox() for g in fp.GraphicalItems() if g.GetLayer()==pcb.F_CrtYd]
    if not shapes:
        # Fail rather than silently approximate a missing footprint outline.
        raise RuntimeError("Missing front courtyard: "+fp.GetReference())
    return (min(pcb.ToMM(g.GetLeft()) for g in shapes),min(pcb.ToMM(g.GetTop()) for g in shapes),
            max(pcb.ToMM(g.GetRight()) for g in shapes),max(pcb.ToMM(g.GetBottom()) for g in shapes))
def clear(rect, others, margin=.12):
    l,t,r,d=rect
    # At least 0.35 mm from board edge, apart from mechanical connector
    # courtyard checked separately in DRC (card may intentionally extend).
    if l<100.35 or t<85.35 or r>145.65 or d>124.65:return False
    for a,c,e,f in others:
        if l<e+margin and r>a-margin and t<f+margin and d>c-margin:return False
    return True
for ref,(x,y) in anchors.items():
    fp=fps[ref];fp.SetPosition(vec(x,y))
    rr=courtyard(fp)
    rects[ref]=rr
    print("ANCHOR",ref,rr)
# Small passive placement prefers nearby connected physical terminals and
# prevents courtyard overlap. This is a conservative packing study, NOT an
# electrical decoupling or signal-integrity layout approval.
part_by_ref={p["ref"]:p for p in spec["components"]}
major=set(anchors)
net_anchor={}
for ref in anchors:
    for pad in fps[ref].Pads():
        net=part_by_ref[ref]["pins"].get(pad.GetNumber())
        if net:net_anchor.setdefault(net,[]).append((ref,xy(pad.GetPosition())))
counts={}
def targets(p):
    pts=[]
    for net in set(p["pins"].values()):
        if not net or net=="GND":continue
        opts=net_anchor.get(net,[])
        if not opts:continue
        # For shared power rails spread decouplers over associated terminals;
        # for unique signals use all connected major pins.
        if len(opts)>3:
            n=counts.get(net,0);counts[net]=n+1
            opts=[opts[n%len(opts)]]
        pts.extend(pos for _,pos in opts)
    return pts or [(122,104)]
coords=[(100.75+x*.5,85.75+y*.5) for x in range(90) for y in range(78)]
for p in sorted((p for p in spec["components"] if p["ref"] not in major),
                key=lambda p:(not p["ref"].startswith("C"),p["footprint"],p["ref"])):
    ref=p["ref"];fp=fps[ref];goal=targets(p)
    tx=sum(x for x,y in goal)/len(goal);ty=sum(y for x,y in goal)/len(goal)
    fp.SetPosition(vec(0,0));l,t,r,d=courtyard(fp)
    best=None
    for x,y in sorted(coords,key=lambda p:(p[0]-tx)**2+(p[1]-ty)**2):
        trial=(l+x,t+y,r+x,d+y)
        if clear(trial,rects.values()):
            best=(x,y,trial);break
    if best is None:raise RuntimeError("Placement envelope exhausted at "+ref)
    fp.SetPosition(vec(best[0],best[1]));rects[ref]=courtyard(fp)
pcb.SaveBoard(sys.argv[1],b)
report={"revision":"M16-CORE-PLACEMENT-0","fabrication_allowed":False,"board_outline_mm":[46,40],"copper_layers":4,
"routed_tracks":0,"component_count":len(fps),"footprints":[{"ref":ref,"footprint":part_by_ref[ref]["footprint"],"x_mm":round(xy(fp.GetPosition())[0]-100,3),"y_mm":round(xy(fp.GetPosition())[1]-85,3),"rotation_deg":fp.GetOrientationDegrees(),"courtyard_mm":[round(v-(100 if i%2==0 else 85),3) for i,v in enumerate(rects[ref])]} for ref,fp in fps.items()],
"warnings":["No routing or copper zones","No completed mainboard","No housing/connector/mechanical collision proof","High-speed and power placement unreviewed","No verified 3D model completeness"]}
Path(sys.argv[2]).write_text(json.dumps(report,indent=2)+"\n")
print("CORE_PLACEMENT_ONLY: "+str(len(fps))+" actual footprints, 4 copper layers, no tracks")
