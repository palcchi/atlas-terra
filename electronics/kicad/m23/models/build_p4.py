"""ESP32-P4NRW32X nominal package, mm. Datasheet v0.7 figure 6-1.
https://www.espressif.com/sites/default/files/documentation/esp32-p4_datasheet_en.pdf
Top-view pin 1 is at -X,+Y. The continuous package EP overlays the
nine stencil/land islands of footprint pad 105. Seating plane is Z=0.
Lead tips and pin-one mark are pictorial; no marking, solder or tolerance claim.
"""
from pathlib import Path
import cadquery as cq

out = Path(__file__).with_name("ESP32-P4NRW32X.step")
a = cq.Assembly(name="ESP32-P4NRW32X")
metal = cq.Color(.75,.74,.7)
body = cq.Workplane("XY").box(10,10,.83,centered=(True,True,False)).translate((0,0,.02))
terminals = []
for side in range(4):
    for i in range(26):
        # Figure 6-1: the two end leads per side use L1 rather than L.
        length = .35 if i in (0,25) else .40
        y = (12.5-i)*.35
        lead = (cq.Workplane("XY").moveTo(-5,y-.09).lineTo(-5+length-.09,y-.09)
                .threePointArc((-5+length,y),(-5+length-.09,y+.09))
                .lineTo(-5,y+.09).close().extrude(.203)
                .rotate((0,0,0),(0,0,1),90*side))
        terminals.append(lead.val())
        a.add(lead,name=f"Pin_{side*26+i+1:03d}",color=metal)
ep = cq.Workplane("XY").box(7.5,7.5,.203,centered=(True,True,False))
a.add(ep,name="Exposed_pad_105",color=metal)
dot = cq.Workplane("XY").center(-4.15,4.15).circle(.18).extrude(.01).translate((0,0,.84))
cutters = cq.Compound.makeCompound([*terminals,ep.val(),dot.val()])
a.add(body.cut(cutters),name="Mould",color=cq.Color(.14,.14,.15))
a.add(dot,name="Pin_one_index",color=cq.Color(.52,.52,.51))
for pin in range(1, 105):
    assert a.objects[f"Pin_{pin:03d}"].obj.val().isValid()
a.export(str(out))
restored = cq.importers.importStep(str(out)).val()
size = restored.BoundingBox()
assert len(restored.Solids()) == 107
assert all(abs(measured-expected)<1e-4 for measured,expected in
           zip((size.xlen,size.ylen,size.zlen,size.zmin),(10,10,.85,0)))
