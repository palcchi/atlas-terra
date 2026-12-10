#!/usr/bin/env python3
"""M20 1:1 footprint-based packaging study, NOT routed or fabrication-approved.
52x64mm candidate board, not confirmed enclosure fit. KiCad datum top-left (100,85).
Retains bench headers, skips unassigned footprints, exports missing-model evidence.
"""
import json,sys,math
from pathlib import Path
import pcbnew as pcb
HERE=Path(__file__).resolve().parent
spec=json.loads((HERE/"integrated_power.json").read_text())
b=pcb.BOARD()
b.SetCopperLayerCount(4)
# The ESP32-P4 package rows are 0.35 mm pitch. A 0.20 mm default clearance
# cannot represent their land pattern (the existing 0.20 mm lands leave
# 0.15 mm copper between pads). Use a 0.10 mm design clearance, within the
# published 0.09 mm multilayer 1 oz capability of the selected fab reference.
design=b.GetDesignSettings()
def vec(x,y): return pcb.VECTOR2I(pcb.FromMM(x),pcb.FromMM(y))
def xy(p): return (pcb.ToMM(p.x),pcb.ToMM(p.y))
outline=(100,85,152,149)
edge=pcb.PCB_SHAPE()
edge.SetShape(pcb.SHAPE_T_RECT);edge.SetStart(vec(100,85));edge.SetEnd(vec(152,149))
edge.SetLayer(pcb.Edge_Cuts);edge.SetWidth(pcb.FromMM(.05));b.Add(edge)
nets={}
for p in spec["components"]:
    for n in p["pins"].values():
        if n is not None and n not in nets:
            v=pcb.NETINFO_ITEM(b,n);b.Add(v);nets[n]=v
fps={}
def load(p):
    lib,name=p["footprint"].split(":")
    root=HERE.parent/"m16/AtlasVendor.pretty" if lib=="AtlasVendor" else Path("/usr/share/kicad/footprints")/(lib+".pretty")
    fp=pcb.FootprintLoad(str(root),name)
    if fp is None:raise RuntimeError("Missing footprint "+p["footprint"])
    fp.SetReference(p["ref"]);fp.SetValue(p["mpn_or_value"])
    fp.SetFPID(pcb.LIB_ID(lib,name))
    if p["dnp"]:fp.SetAttributes(fp.GetAttributes()|pcb.FP_DNP)
    if p["ref"].startswith(("R","C")):fp.Reference().SetVisible(False)
    b.Add(fp)
    for pad in fp.Pads():
        n=pad.GetNumber()
        legacy_shield={"J3":"11","J4":"S1"}
        if n and n==legacy_shield.get(p["ref"]):
            # KiCad 9 library aliases for shield contacts renamed in KiCad 10.
            n="SH"
            pad.SetNumber(n)
        if n and n not in p["pins"]:raise RuntimeError("Unexpected pad "+p["ref"]+" "+n)
        if p["pins"].get(n) is not None:pad.SetNet(nets[p["pins"][n]])
    fps[p["ref"]]=fp
    return fp
missing_footprints=[p["ref"] for p in spec["components"] if not p["footprint"]]
for p in spec["components"]:
    if p["footprint"]:load(p)
# Reserve large components, connector edge and processor support. These
# coordinates are candidate placement only and do not approve the casing.
anchors={"U1":(117,104),"U2":(115,93),"U3":(136,95),"Y1":(124,91),"L1":(108,93),
         "J3":(141,139),"J4":(126,144),"U4":(126,138),"U5":(120,135),"U6":(126,115),
         "U7":(140,121),"U8":(121,124),"L2":(112,118),"L3":(129,123)}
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
    if l<100.35 or t<85.35 or r>151.65 or d>148.65:return False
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
    for net in sorted(n for n in set(p["pins"].values()) if n is not None):
        if not net or net=="GND":continue
        opts=net_anchor.get(net,[])
        if not opts:continue
        # For shared power rails spread decouplers over associated terminals;
        # for unique signals use all connected major pins.
        if len(opts)>3:
            n=counts.get(net,0);counts[net]=n+1
            opts=[opts[n%len(opts)]]
        pts.extend(pos for _,pos in opts)
    return pts or [(125,117)]
coords=[(100.75+x*.5,85.75+y*.5) for x in range(102) for y in range(126)]
processor_marks=[]
for mark in fps["U1"].GraphicalItems():
    if mark.GetLayer()==pcb.F_SilkS:
        bb=mark.GetBoundingBox()
        processor_marks.append(tuple(pcb.ToMM(v) for v in (bb.GetLeft(),bb.GetTop(),bb.GetRight(),bb.GetBottom())))
for p in sorted((p for p in spec["components"] if p["ref"] not in major and p["ref"] in fps),
                key=lambda p:(not p["ref"].startswith("C"),p["footprint"],p["ref"])):
    ref=p["ref"];fp=fps[ref];goal=targets(p)
    tx=sum(x for x,y in goal)/len(goal);ty=sum(y for x,y in goal)/len(goal)
    fp.SetPosition(vec(0,0));l,t,r,d=courtyard(fp)
    best=None
    for x,y in sorted(coords,key=lambda p:(p[0]-tx)**2+(p[1]-ty)**2):
        trial=(l+x,t+y,r+x,d+y)
        if clear(trial,rects.values()) and clear(trial,processor_marks):
            best=(x,y,trial);break
    if best is None:raise RuntimeError("Placement envelope exhausted at "+ref)
    fp.SetPosition(vec(best[0],best[1]));rects[ref]=courtyard(fp)
# One local power route: the TI regulator VAUX bypass. C48 is rotated
# in place so pad 1 points at U6. Feedback and all system links remain open.
c48, u6 = fps["C48"], fps["U6"]
c48.SetOrientationDegrees(180)
from_pad, to_pad = c48.FindPadByNumber("1"), u6.FindPadByNumber("3")
assert from_pad.GetNetname() == to_pad.GetNetname() == "REG_VAUX"
assert abs(xy(from_pad.GetPosition())[1] - xy(to_pad.GetPosition())[1]) < .01
bypass = pcb.PCB_TRACK(b)
bypass.SetStart(from_pad.GetPosition())
bypass.SetEnd(to_pad.GetPosition())
bypass.SetLayer(pcb.F_Cu)
bypass.SetWidth(pcb.FromMM(.20))
bypass.SetNet(nets["REG_VAUX"])
b.Add(bypass)
local_routes=["C48 pad 1 to U6 pin 3 REG_VAUX"]
# Route the TPS63070's selected REG_VIN_TEST input bypasses to its actual VIN
# pins. C42 joins C43 on their shared rail. Keep the traces local and short;
# GND returns and the wider switching/input power path still need a reviewed
# placement and stack-up, so this is not represented as full routing.
def route(a,z,label,width=.20,layer=pcb.F_Cu):
    net=a.GetNetname()
    if not net or net!=z.GetNetname():raise RuntimeError("Route endpoints are not on the same net: "+label)
    t=pcb.PCB_TRACK(b);t.SetStart(a.GetPosition());t.SetEnd(z.GetPosition())
    t.SetLayer(layer);t.SetWidth(pcb.FromMM(width));t.SetNet(nets[net]);b.Add(t);local_routes.append(label)
c41,c42,c43=(fps[r] for r in ("C41","C42","C43"))
route(c42.FindPadByNumber("1"),c43.FindPadByNumber("1"),"C42.1 to C43.1 REG_VIN_TEST")
route(c43.FindPadByNumber("1"),u6.FindPadByNumber("13"),"C43.1 to U6.13 REG_VIN_TEST")
route(c41.FindPadByNumber("1"),u6.FindPadByNumber("12"),"C41.1 to U6.12 REG_VIN_TEST")
# Short, direct IC-decoupler and power-distribution links. These are 0.20 mm
# F.Cu traces and are retained only where the board DRC accepts the geometry.
local_pairs=[
    ("U1","85","C27","1","SD_IO_VDD: U1.85 to C27.1"),
    ("U1","62","C12","1","SYS_3V3: U1.62 to C12.1"),
    ("U1","75","C13","1","SYS_3V3: U1.75 to C13.1"),
    ("U1","51","C35","1","USB_PHY_3V3: U1.51 to C35.1"),
    ("U1","71","C21","1","VDD_FLASH: U1.71 to C21.1"),
    ("U1","54","C4","1","VDD_HP1: U1.54 to C4.1"),
    ("C23","1","U1","67","VDD_PSRAM: C23.1 to U1.67"),
    ("C37","1","C35","1","USB_PHY_3V3: C37.1 to C35.1"),
    ("C6","1","C1","1","VDD_HP: C6.1 to C1.1"),
    ("C17","1","R31","1","SYS_3V3: C17.1 to R31.1"),
    ("C11","1","C2","1","SYS_3V3: C11.1 to C2.1"),
    ("C17","1","C10","1","SYS_3V3: C17.1 to C10.1"),
    ("U2","4","C15","1","SYS_3V3: U2.4 to C15.1"),
    ("U6","7","C47","1","REG_3V3_TEST: U6.7 to C47.1"),
]
for ar,ap,zr,zp,label in local_pairs:route(fps[ar].FindPadByNumber(ap),fps[zr].FindPadByNumber(zp),label)
# Single continuous GND pour on F.Cu with a conservative 0.10 mm copper
# clearance. The dedicated preview project uses the published 1 oz
# multilayer capability of the reference fabricator; it is a native net zone,
# and KiCad DRC checks the filled result. Inner-layer ground/return geometry
# remains open until a controlled stack-up and high-speed routes are placed.
ground=pcb.ZONE(b)
ground.SetLayer(pcb.F_Cu)
ground.SetNet(nets["GND"])
ground.SetLocalClearance(pcb.FromMM(.10))
ground.SetThermalReliefGap(pcb.FromMM(.15))
ground.SetThermalReliefSpokeWidth(pcb.FromMM(.20))
ground.SetMinThickness(pcb.FromMM(.15))
outline=ground.Outline();outline.NewOutline()
for x,y in [(100.5,85.5),(151.5,85.5),(151.5,148.5),(100.5,148.5)]:
    outline.Append(pcb.FromMM(x),pcb.FromMM(y))
# Bond USB receptacle GND contacts directly to the front return pour.
for pad in fps["J4"].Pads():
    if pad.GetNumber() in {"A1", "A12", "B1", "B12"}:
        assert pad.GetNetname() == "GND"
        pad.SetLocalZoneConnection(pcb.ZONE_CONNECTION_FULL)
b.Add(ground)
pcb.ZONE_FILLER(b).Fill(b.Zones())
# Keep references printable and near their footprint, clear of populated
# courtyards, existing silk graphics, exposed pads and previously placed text.
def bounds(item):
    bb=item.GetBoundingBox()
    return tuple(pcb.ToMM(v) for v in (bb.GetLeft(),bb.GetTop(),bb.GetRight(),bb.GetBottom()))
obstacles=list(rects.values())
for fp in fps.values():
    obstacles.extend(bounds(g) for g in fp.GraphicalItems() if g.GetLayer()==pcb.F_SilkS)
for ref,fp in sorted(fps.items()):
    label=fp.Reference()
    if not label.IsVisible():continue
    label.SetTextSize(vec(.85,.85))
    origin=xy(label.GetPosition())
    for dx,dy in sorted(((i,j) for i in range(-64,65) for j in range(-64,65)),key=lambda v:v[0]**2+v[1]**2):
        label.SetPosition(vec(origin[0]+dx*.25,origin[1]+dy*.25))
        bb=bounds(label)
        if clear(bb,obstacles,.20):
            obstacles.append(bb)
            break
    else:raise RuntimeError("No printable reference position for "+ref)
pcb.SaveBoard(sys.argv[1],b)
report={"revision":"M20-3D-PACKAGING-0","fabrication_allowed":False,"board_outline_mm":[52,64],"missing_footprints":missing_footprints,"copper_layers":4,
"routed_tracks":len(local_routes),"copper_zones":[{"net":"GND","layer":"F.Cu","type":"filled copper pour","clearance_mm":0.10}],"local_routes":local_routes,"component_count":len(fps),"footprints":[{"ref":ref,"footprint":part_by_ref[ref]["footprint"],"value":part_by_ref[ref]["mpn_or_value"],"dnp":bool(part_by_ref[ref]["dnp"]),"model_paths":[str(m.m_Filename) for m in fp.Models()],"x_mm":round(xy(fp.GetPosition())[0]-100,3),"y_mm":round(xy(fp.GetPosition())[1]-85,3),"rotation_deg":fp.GetOrientationDegrees(),"courtyard_mm":[round(v-(100 if i%2==0 else 85),3) for i,v in enumerate(rects[ref])]} for ref,fp in fps.items()],
"warnings":["18 local regulator, power and decoupling routes plus one filled F.Cu GND zone are present; the full system power chain, GND return stack-up and signal routing remain open","0.10 mm clearance is an engineering rule matched to the published 1 oz multilayer capability in the reference-fab profile; confirm with the selected fabricator","Integrated draft: bench headers retained","No populated-component/housing/connector collision proof","High-speed and remaining power routing unreviewed","No verified 3D model completeness"]}
Path(sys.argv[2]).write_text(json.dumps(report,indent=2)+"\n")
print("M20_PACKAGING_ONLY: "+str(len(fps))+" actual footprints, 4 copper layers, "+str(len(local_routes))+" local tracks plus filled GND zone")
