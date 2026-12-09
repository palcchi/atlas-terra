"""Run conservative rigid-body checks for the Atlas R4 packaging at 1-degree increments."""
import json
from pathlib import Path
from atlas_mechanics import PARTS, WIDTH, HEIGHT, camera_pod, cylinder, shell_parts, slab


def put_box(item):
    w,h,d=item["size"]
    x,y,z=item["at"]
    return slab(w,h,z-d/2,z+d/2,0,x,y)


def run():
    front, rear, _=shell_parts()
    c=PARTS["camera"]
    pivot=tuple(c["pivot"])
    pod, outer=camera_pod()
    cam=dict(size=c["size"],at=c["local"])
    assert pod.intersect(put_box(cam)).val().Volume()<1e-6
    lens_z=c["local"][2]-c["podSize"][2]/2
    outer=outer.union(cylinder(10.2,lens_z-.5,lens_z+.15,0,c["local"][1]))
    # A full body rectangle is conservative for the actual rounded casing.
    # The strap ring and front keycaps are disjoint from the pod by X or Y.
    body=slab(WIDTH,HEIGHT,-7,7)
    samples=[]
    for angle in range(181):
        rotated=outer.rotate((0,0,0),(1,0,0),angle).translate(pivot)
        assert rotated.intersect(body).val().Volume()<1e-6, angle
        samples.append(round(rotated.val().distance(body.val()),3))
    # A Lipschitz bound covers the maximum travel from any point to its nearest 1-degree sample.
    corner=(abs(c["local"][1])+c["podSize"][1]/2,abs(c["local"][2])+c["podSize"][2]/2+.5)
    travel=(corner[0]**2+corner[1]**2)**.5*3.141592653589793/360
    minimum=min(samples)
    assert minimum-travel>.5
    units={name:put_box(PARTS[name]) for name in ("lcd","battery","compute")}
    for name,solid in units.items():
        assert front.intersect(solid).val().Volume()<1e-5, name+" front"
        assert rear.intersect(solid).val().Volume()<1e-5, name+" rear"
    for a,b in (("lcd","compute"),("lcd","battery"),("compute","battery")):
        assert units[a].intersect(units[b]).val().Volume()<1e-5,(a,b)
    result={
        "samples":samples,"minMm":minimum,"atDeg":samples.index(minimum),
        "conservativeMm":round(minimum-travel,3),
        "parkedMm":samples[0],"forwardMm":samples[-1],
        "notes":"Nominal CAD. Moving pod versus rectangular shell envelope; hinge pin contact, flex fatigue, machining and thermal allowances excluded."
    }
    output=Path(__file__).with_name("hinge-clearance.json")
    output.write_text(json.dumps(result,separators=(",",":"))+"\n")
    print(f"Rigid clearance minimum {minimum} mm, continuous lower bound {minimum-travel:.3f} mm.")
    print("LCD, cell and CM4 reference stack clear the case shells and each other.")
    return result


if __name__=="__main__":
    run()
