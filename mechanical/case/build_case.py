"""Case mechanism study, mm. X right, Y up, Z toward the display."""
from pathlib import Path
import gzip
import json
import struct
import tempfile
import cadquery as cq

ASSETS = Path(__file__).resolve().parents[2] / "assets/engineering"
OUT = globals().get("case_output", ASSETS / "case")
settings = globals().get("case_settings", {})
OUT.mkdir(parents=True, exist_ok=True)
assembly = cq.Assembly(name="AtlasCase")
parts = []
alloy, polymer, steel, rubber, bronze = range(5)
colors = [(0.56,.57,.55),(.21,.22,.21),(.75,.76,.74),(.16,.15,.14),(.72,.53,.31)]

def box(w,h,d,at,r=0):
    body=cq.Workplane("XY").box(w,h,d)
    if r:
        body=body.edges("|Z").fillet(r)
    return body.translate(at)

def post(radius,length,at):
    return cq.Workplane("XY").circle(radius).extrude(length).translate(at)

def sleeve(ro,ri,length,at):
    return cq.Workplane("XY").circle(ro).circle(ri).extrude(length).translate(at)

def add(name,shape,material,group):
    assert shape.val().isValid() and shape.val().Volume()>0, name
    assembly.add(shape,name=name,color=cq.Color(*colors[material]))
    parts.append((name,shape,material,group))

# Nominal internal details. Control centres come from the original GLB,
# normalized to the 104 mm height of its front shell.
scale=104/3.38
wheel_x,wheel_y,wheel_z=[v*scale for v in (-1.117,.534,.014)]
width = settings.get("width_mm", 74.46)
width_offset = (width - 74.46) / 2
front_offset = settings.get("front_offset_mm", 0)
front_z = 7.315 + front_offset
screen_width, screen_height = settings.get("aperture_mm", (66.77, 50.77))
screen_y = settings.get("aperture_y_mm", .715 * scale)
shutter_y = -.53 * scale + settings.get("shutter_offset_mm", 0)
terra_y = -1.21 * scale
wheel_x -= width_offset
rear_screw_x = 32.8 + width_offset
rail=box(width,104,13.54+front_offset,(0,0,front_offset/2),5.4).cut(
    box(width-2.4,101.6,15+front_offset,(0,0,front_offset/2),4.2))
for size,at in [((6,13,7.4),(wheel_x-2,wheel_y,wheel_z)),
                ((5,10,3.4),(36.7+width_offset,wheel_y,.49)),
                ((10,5,4.2),(0,-51,0)),((21,9,4),(-.56*scale,1.6725*scale,-.254*scale))]:
    rail=rail.cut(box(*size,at))
for x in [-rear_screw_x,rear_screw_x]:
    for y in [-46,46]:
        boss=sleeve(2.35,.95,7.2,(x,y,-3.6))
        rib=box(4.2,1.4,6,(x+(2 if x>0 else -2),y,0))
        rail=rail.union(boss).union(rib).cut(post(.95,9,(x,y,-4.5)))
        add(f"Rear screw {x} {y}",post(.83,6.6,(x,y,-7.2)).union(post(1.65,.7,(x,y,-7.85))).cut(box(2.4,.4,.35,(x,y,-7.79))),steel,"Fasteners")
channel=json.loads((ASSETS/'m22/assembly.json').read_text())['harness_reserve']
for sign in (-1,1):
    tab_y=wheel_y+sign*7.6
    shelf=box(3.6,2,1.2,(-35.1-width_offset,tab_y,wheel_z-1.15),.4)
    rail=rail.union(shelf).cut(post(.4,1.5,(-34.25-width_offset,tab_y,wheel_z-1.8)))
rail=rail.cut(box(*(v+.30 for v in channel['size']),channel['at'],.55))
if (panel_seat := settings.get("panel_seat")):
    inside_wall_x = width / 2 - 1.2
    shelf_outer_x = inside_wall_x + .30
    shelf_inner_x = panel_seat["support_inner_x_mm"]
    for sign in (-1,1):
        for y in panel_seat["support_y_mm"]:
            shelf = box(shelf_outer_x-shelf_inner_x,8,.9,
                        (sign*(shelf_outer_x+shelf_inner_x)/2,y,
                                panel_seat["support_top_z_mm"]-.45),.35)
            rail = rail.union(shelf)
add("Perimeter frame with port openings and four ribbed bosses",rail,alloy,"Frame")

# Inner mouldings follow the exterior outline. Screen and button openings
# are cut through the front plate. The rear lip nests inside the rail.
front=box(width,104,1.09,(0,0,front_z),5.4)
front=front.cut(box(screen_width,screen_height,3,(-.005*scale,screen_y,front_z),1.8))
for x,y,r in [(.66*scale,shutter_y,6.85),(.66*scale,terra_y,6.85),(-.43*scale,-.87*scale,10.8)]:
    front=front.cut(post(r,3,(x,y,6+front_offset)))
for y in (shutter_y,terra_y):
    front=front.union(sleeve(7.15,3.3,.47,(.66*scale,y,6.55+front_offset)))
add("Front inner face with screen and control apertures",front,polymer,"Front cover")
rear=box(width,104,1.09,(0,0,-7.315),5.4)
lip=box(width-2.76,101.24,1,(0,0,-6.27),4).cut(
    box(width-4.26,99.74,2,(0,0,-6.27),3.25))
rear=rear.union(lip).cut(box(21,13,6,(-.56*scale,1.6725*scale,-.254*scale)))
for px in (-rear_screw_x,rear_screw_x):
    for py in (-46,46):
        rear=rear.cut(post(1,3,(px,py,-8))).cut(post(1.8,.86,(px,py,-7.96)))
for offset in (-7,5):
    px=-.56*scale+offset+1
    py=1.6725*scale-8
    rear=rear.cut(box(2.2,5,2,(px,py,-.254*scale+.3)))
    # Blind seat for the ear at the bottom of the local recess
    seat=box(3.4,4.2,.65,(px,py,-.254*scale-.125),.4)
    rear=rear.union(seat).cut(post(.62,3,(px,py,-9)))
from math import sin,cos,pi
for i in range(8):
    a=i*pi/4
    rear=rear.cut(post(1.35,2,((-.005+.405*sin(a))*scale,(-.77+.405*cos(a))*scale,-8)))
speaker_xy=(-.005*scale,-.77*scale)
rear=rear.cut(sleeve(13.95,12.30,.55,(*speaker_xy,-7.05)))
add("Rear inner cover with register lip and recessed screw seats",rear,polymer,"Rear cover")
side_y=.534*scale
add("Power slider inner shoe",box(1.1,7,2.4,(35.82+width_offset,side_y,.49),.38)
    .union(box(1.4,2,1.3,(34.8+width_offset,side_y,.49))),polymer,"Power slider")
# Fork cheeks are joined on their inboard side. Bearing holes share the rotor axis.
fork=box(1.2,9,5.5,(wheel_x+6.45,wheel_y,wheel_z),.3)
for z in (-2.45,2.45):
    cheek=box(9.5,8,.8,(wheel_x+2.4,wheel_y,wheel_z+z),2)
    fork=fork.union(cheek.cut(post(1.48,2,(wheel_x,wheel_y,wheel_z+z-1))))
    add(f"Wheel flanged bushing {z}",sleeve(1.45,.85,.8,(wheel_x,wheel_y,wheel_z+z-.4)).union(sleeve(1.8,.85,.24,(wheel_x,wheel_y,wheel_z+z+(.4 if z>0 else -.64)))),bronze,"Wheel bearings")
# Two mounting tabs return from the fork to the side rail outside the tread.
for sign in (-1,1):
    tab_y=wheel_y+sign*7.6
    fork=fork.union(box(1.2,4.8,1.1,(wheel_x+6.45,wheel_y+sign*5.9,wheel_z)))
    tab=box(8.35,1.9,1.1,(-31.78-width_offset,tab_y,wheel_z),.4)
    fork=fork.union(tab.cut(post(.5,2,(-34.25-width_offset,tab_y,wheel_z-1))))
add("Wheel fork",fork,polymer,"Wheel carrier")
add("Wheel spindle",post(.78,6.8,(wheel_x,wheel_y,wheel_z-3.4)),steel,"Wheel bearings")

x=.66*scale
for name,y in [("Shutter",shutter_y),("Terra",terra_y)]:
    add(name+" guide with retention flange",sleeve(3.2,1.75,2.15,(x,y,4.4+front_offset)).union(sleeve(4.2,1.75,.4,(x,y,6.15+front_offset))),polymer,"Button guides")
    add(name+" stepped plunger",post(1.55,2.8,(x,y,4.1+front_offset)).union(post(2.2,.4,(x,y,3.8+front_offset))),polymer,"Button plungers")
x,y=-.43*scale,-.87*scale
rocker=post(6.5,.75,(x,y,5.7+front_offset)).union(cq.Workplane("XY").sphere(1.25).translate((x,y,5.65+front_offset)))
for dx,dy in [(5,0),(-5,0),(0,5),(0,-5)]:
    rocker=rocker.union(post(.95,1.3,(x+dx,y+dy,4.45+front_offset)))
add("D pad rocker with four contact feet",rocker,polymer,"Button plungers")
add("D pad pivot seat",post(2.5,1.5,(x,y,3.5+front_offset)).cut(cq.Workplane("XY").sphere(1.4).translate((x,y,5.65+front_offset))),alloy,"Button guides")

# Coaxial pin, two stationary ears and moving centre sleeve at the Blender pivot.
hx,hy,hz=[v*scale for v in (-.56,1.6725,-.254)]
def along_x(shape,x):
    return shape.rotate((0,0,0),(0,1,0),90).translate((x,hy,hz))
for offset in (-7,5):
    ear=sleeve(2.0,.84,2,(0,0,0)).union(box(2.6,2.5,2,(0,-1.85,1))).cut(post(.84,2,(0,0,0)))
    foot=box(2,8,.8,(hx+offset+1,hy-5.0,hz+.6),.35)
    foot=foot.cut(post(.62,2,(hx+offset+1,hy-8,hz-.25)))
    add("Camera pivot ear "+str(offset),along_x(ear,hx+offset).union(foot),alloy,"Hinge mounts")
pin=post(.77,14.8,(0,0,0)).union(post(1.15,.35,(0,0,-.35)))
pin=pin.cut(sleeve(.8,.58,.32,(0,0,14.27)))
add("Headed hinge pin with retaining groove",along_x(pin,hx-7.25),steel,"Hinge pin")
clip=sleeve(1.12,.61,.22,(0,0,0)).cut(box(.82,1.3,.5,(0,-.86,.11)))
add("Hinge retaining clip",along_x(clip,hx+7.07),steel,"Hinge clip")
leaf=box(9.2,5,.75,(hx,hy-2.9,hz-1.25),.65)
for x in (-2.8,2.8):
    leaf=leaf.cut(post(.65,2,(hx+x,hy-4.25,hz-2)))
add("Moving barrel with two hole leaf",along_x(sleeve(1.75,.85,9.6,(0,0,0)),hx-4.8).union(leaf),bronze,"Hinge barrel")
add("Speaker perimeter gasket",sleeve(13.8,12.45,.7,(*speaker_xy,-7.05)),rubber,"Speaker seal")

# Check nominal positive-volume interference in the closed mechanism study.
from itertools import combinations
collisions=[]
for (name,a,*_), (other,b,*_) in combinations(parts,2):
    volume=a.val().intersect(b.val()).Volume()
    if volume>.001:
        collisions.append([name,other,round(volume,4)])
report=dict(parts=len(parts), pairs=len(parts)*(len(parts)-1)//2, threshold_mm3=.001,
            contacts=collisions, scope="Case study solids only at nominal closed pose. PCB, cell, switch hardware, flex and moving sweep excluded.")
(OUT/'closed-fit.json').write_text(json.dumps(report,indent=2)+'\n')
print(report)
if collisions:
    raise SystemExit("Case interference found; inspect closed-fit.json")
# Use identical solids in STEP and browser geometry. Positions here are mm.
data=bytearray(); views=[]; accessors=[]; meshes=[]; nodes=[]
def attribute(rows,fmt,component,kind):
    start=len(data)
    for row in rows:data.extend(struct.pack(fmt,*row))
    views.append(dict(buffer=0,byteOffset=start,byteLength=len(data)-start))
    data.extend(b'\0'*(-len(data)%4))
    item=dict(bufferView=len(views)-1,componentType=component,count=len(rows),type=kind)
    if kind=="VEC3":
        item.update(min=list(map(min,zip(*rows))),max=list(map(max,zip(*rows))))
    accessors.append(item)
    return len(accessors)-1

for name,shape,material,group in parts:
    verts,tris=shape.val().tessellate(.05,.18)
    pos=attribute([v.toTuple() for v in verts],'<3f',5126,'VEC3')
    idx=attribute([(i,) for face in tris for i in face],'<H',5123,'SCALAR')
    meshes.append(dict(primitives=[dict(attributes=dict(POSITION=pos),indices=idx,material=material)]))
    nodes.append(dict(name=name,mesh=len(meshes)-1,extras=dict(group=group)))
# glTF standard length unit is metres.
for node in nodes:node['scale']=[.001]*3
doc=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],
         nodes=nodes,meshes=meshes,materials=[dict(pbrMetallicRoughness=dict(baseColorFactor=[*c,1],
         metallicFactor=.6 if i in (alloy,steel,bronze) else 0,roughnessFactor=.52)) for i,c in enumerate(colors)],
         buffers=[dict(byteLength=len(data))],bufferViews=views,accessors=accessors)
header=json.dumps(doc,separators=(',',':')).encode()
header+=b' '*(-len(header)%4)
glb=struct.pack('<4s4I',b'glTF',2,28+len(header)+len(data),len(header),0x4E4F534A)+header+struct.pack('<2I',len(data),0x004E4942)+data
(OUT/'case.glb').write_bytes(glb)
with tempfile.TemporaryDirectory() as folder:
    path=Path(folder)/'case.step'
    assembly.export(str(path))
    (OUT/'case.step.gz').write_bytes(gzip.compress(path.read_bytes(),mtime=0))
print(len(parts),"parts",len(glb),"GLB bytes")
