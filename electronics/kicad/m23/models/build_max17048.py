"""Nominal MAX17048G+T10 package in mm. Seating plane Z=0, pin 1 at -X,+Y.

MAX17048/MAX17049 datasheet rev 7 p18 specifies T822+3 and drawing 21-0168.
https://www.analog.com/media/en/technical-documentation/data-sheets/max17048-max17049.pdf
https://www.analog.com/media/en/package-pcb-resources/package/pkg_pdf/tdfn/21-0168.pdf
21-0168 rev M gives 2 x 2 x 0.75 nominal, 0.50 pitch, 0.25 lead width,
0.30 lead length, and a 0.80 x 1.20 exposed pad. Terminal metal thickness
uses A2 reference 0.20. Body standoff 0.025 is the midpoint of A1 limits.
Pin-one print is illustrative. This is a package study for fit, without solder.
"""
from pathlib import Path
import cadquery as cq

step = Path(__file__).with_name("MAX17048G-T822-3.step")
assembly = cq.Assembly(name="MAX17048G-T822-3")
metal = cq.Color(.76,.75,.71)
mould = cq.Workplane("XY").box(2,2,.725,centered=(True,True,False)).translate((0,0,.025))
terminals = []
for pin in range(1,9):
    left = pin <= 4
    x = -.85 if left else .85
    y = .75 - (pin-1)*.5 if left else -.75 + (pin-5)*.5
    terminals.append((f"pin_{pin}",cq.Workplane("XY").box(.30,.25,.20,centered=(True,True,False)).translate((x,y,0))))
terminals.append(("exposed_pad",cq.Workplane("XY").box(.8,1.2,.20,centered=(True,True,False))))
for name, lead in terminals:
    mould = mould.cut(lead)
    assembly.add(lead,name=name,color=metal)

# Flush inlay keeps the package within its specified height.
mark = cq.Workplane("XY").center(-.68,.68).circle(.105).extrude(.01).translate((0,0,.74))
assembly.add(mould.cut(mark),name="mould",color=cq.Color(.13,.14,.15))
assembly.add(mark,name="pin_one_index",color=cq.Color(.56,.57,.56))
assembly.export(str(step))
restored = cq.importers.importStep(str(step))
box = restored.val().BoundingBox()
assert len(restored.solids().vals()) == 11
assert all(abs(a-b)<1e-5 for a,b in zip((box.xlen,box.ylen,box.zlen,box.zmin),(2,2,.75,0)))
