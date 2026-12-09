"""Atlas mechanical M0: provisional, standalone wheel and hinge test-fixture CAD.
Not Figma-scaled, not full enclosure and not ready for product fabrication.
Run: python mechanical/prototypes/bench_mechanisms.py (CadQuery >=2)
"""
from pathlib import Path
import json
import cadquery as cq

OUT = Path(__file__).resolve().parent / "exports"
OUT.mkdir(exist_ok=True)
WHEEL = dict(outer_diameter=14.0, axial_width=3.0, bore_diameter=2.0,
             axle_diameter=1.8, axle_length=17.0, bearing_clearance=0.25,
             bracket_wall=2.0, bracket_gap=0.8)
HINGE = dict(pin_diameter=2.0, pin_clearance=0.25, pin_length=22.0,
             knuckle_outer_diameter=5.0, support_width=3.5,
             carrier_width=12.0, carrier_height=12.0, carrier_depth=5.0)

def cyl_x(r, length, x0=0, y0=0, z0=0):
    return cq.Workplane("YZ", origin=(x0, y0, z0)).circle(r).extrude(length)

def export(part, name):
    cq.exporters.export(part, str(OUT / (name + ".step")))
    cq.exporters.export(part, str(OUT / (name + ".stl")), tolerance=0.08)

w = WHEEL
rotor = cyl_x(w["outer_diameter"]/2, w["axial_width"], -w["axial_width"]/2)
rotor = rotor.cut(cyl_x(w["bore_diameter"]/2, w["axial_width"]+2, -w["axial_width"]/2-1))
rotor = rotor.edges("%Circle").fillet(0.22)
axle = cyl_x(w["axle_diameter"]/2, w["axle_length"], -w["axle_length"]/2)
plates = []
wall = w["bracket_wall"]
inside = w["axial_width"]/2 + w["bracket_gap"]
for sign in [-1, 1]:
    mx = sign*(inside+wall/2)
    cheek = cq.Workplane("XY").box(wall, 19, 20).translate((mx,0,-1))
    cheek = cheek.cut(cyl_x(w["axle_diameter"]/2+w["bearing_clearance"], wall+2, mx-wall/2-1))
    cheek = cheek.cut(cyl_x(1.5, wall+2, mx-wall/2-1, 0, -7))
    plates.append(cheek)
wheel = {"wheel_rotor":rotor, "wheel_axle":axle,
         "wheel_bracket_left":plates[0], "wheel_bracket_right":plates[1]}

h = HINGE
offset = h["carrier_width"]/2+h["support_width"]/2+0.5
supports = []
for sign in [-1,1]:
    mx = sign*offset
    bracket = cq.Workplane("XY").box(h["support_width"], 10, 8).translate((mx,-2,-2))
    bracket = bracket.union(cyl_x(h["knuckle_outer_diameter"]/2, h["support_width"], mx-h["support_width"]/2))
    bracket = bracket.cut(cyl_x((h["pin_diameter"]+h["pin_clearance"])/2,
                                 h["support_width"]+2, mx-h["support_width"]/2-1))
    supports.append(bracket)
carrier = cq.Workplane("XY").box(h["carrier_width"],h["carrier_depth"],h["carrier_height"])
carrier = carrier.translate((0,h["carrier_depth"]/2+2.5,0))
carrier = carrier.union(cyl_x(2.4,h["carrier_width"],-h["carrier_width"]/2))
carrier = carrier.cut(cyl_x((h["pin_diameter"]+h["pin_clearance"])/2,
                            h["carrier_width"]+2,-h["carrier_width"]/2-1))
pin = cyl_x(h["pin_diameter"]/2,h["pin_length"],-h["pin_length"]/2)
hinge = {"hinge_support_left":supports[0], "hinge_support_right":supports[1],
         "hinge_camera_carrier_envelope":carrier, "hinge_pin":pin}
parts = {**wheel, **hinge}
for key, part in parts.items():
    export(part,key)

def assembly(explode):
    root = cq.Assembly(name="atlas_mechanism_bench_M0")
    for key,part in parts.items():
        shift=[0,0,0] if key.startswith("wheel") else [0,37,0]
        if explode:
            delta = ([-11,0,0] if key.endswith("left") else
                     [11,0,0] if key.endswith("right") else
                     [0,0,12] if key.endswith(("axle","pin")) else [0,0,5])
            shift=[a+b for a,b in zip(shift,delta)]
        color = cq.Color(1,.42,.17) if key=="wheel_rotor" else cq.Color(.7,.7,.72)
        root.add(part,name=key,loc=cq.Location(cq.Vector(*shift)),color=color)
    return root

for state in ("assembled","exploded"):
    assembly(state=="exploded").save(str(OUT/("atlas_mechanism_bench_M0_"+state+".step")))

# Rigid-only hinge sweep at 2-degree increments. Moving FPC is NOT simulated.
collisions=[]
for angle in range(0,181,2):
    turned=carrier.rotate((0,0,0),(1,0,0),angle)
    for i,support in enumerate(supports):
        volume=turned.intersect(support).val().Volume()
        if volume>0.001:
            collisions.append({"angle_deg":angle,"support":i,"volume_mm3":round(volume,4)})
manifest={
  "revision":"M0", "units":"mm", "status":"provisional bench fixture; not Atlas-fit validated",
  "wheel_parameters":WHEEL, "hinge_parameters":HINGE,
  "parts":list(parts), "sweep_sample_step_deg":2,
  "rigid_intersection_count":len(collisions), "rigid_intersections":collisions[:20],
  "unverified":["Figma exterior scale","actual encoder and switch","camera sensor and lens",
                "dynamic hinge flex routing","hinge stop and fatigue","wheel detent and click",
                "battery and PCB fit","manufacturing tolerances"]
}
(OUT/"inspection.json").write_text(json.dumps(manifest,indent=2)+"\n")
print("Exported",len(parts),"parts; rigid hinge collisions",len(collisions))
