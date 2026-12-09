"""Run conservative rigid-body checks for the Atlas packaging at 1-degree increments."""
import json
from pathlib import Path
from atlas_mechanics import PARTS, WIDTH, HEIGHT, camera_pod, cylinder, shell_parts, slab, hinge_hardware, wheel_solids


def put_box(item):
    w,h,d=item["size"]
    x,y,z=item["at"]
    return slab(w,h,z-d/2,z+d/2,0,x,y)


def run():
    front, rear, seal=shell_parts()
    c=PARTS["camera"]
    pivot=tuple(c["pivot"])
    pod, outer=camera_pod()
    cam=dict(size=c["size"],at=c["local"])
    assert pod.intersect(put_box(cam)).val().Volume()<1e-6
    outer=outer.union(cylinder(21.7,-8.35,-5.48,0,-23.4))
    # A full body rectangle is conservative for the actual rounded casing.
    # The strap ring and front keycaps are disjoint from the pod by X or Y.
    body=slab(WIDTH,HEIGHT,-7,7)
    samples=[]
    for angle in range(181):
        rotated=outer.rotate((0,0,0),(1,0,0),angle).translate(pivot)
        assert rotated.intersect(body).val().Volume()<1e-6, angle
        samples.append(round(rotated.val().distance(body.val()),3))
    # A Lipschitz bound covers the maximum travel from any point to its nearest 1-degree sample.
    corner=(36.7,8.35)
    travel=(corner[0]**2+corner[1]**2)**.5*3.141592653589793/360
    minimum=min(samples)
    assert minimum-travel>.5
    units={name:put_box(PARTS[name]) for name in ("lcd","battery")}
    for name,solid in units.items():
        assert front.intersect(solid).val().Volume()<1e-5, name+" front"
        assert rear.intersect(solid).val().Volume()<1e-5, name+" rear"
    assert units["lcd"].intersect(units["battery"]).val().Volume()<1e-5
    for name, solid in zip(("tread","hub","axle"), wheel_solids()):
        for travel in (0, .15, .30):
            shifted = solid.translate((travel, 0, 0))
            for label, shell in (("front", front), ("rear", rear), ("seal", seal)):
                assert shifted.intersect(shell).val().Volume() < 1e-6, (name, travel, label)
    print("Wheel tread, hub and axle clear the case at rest and at 0.15 and 0.30 mm inward.")
    pin, sleeve_a, sleeve_b = [item[1] for item in hinge_hardware()]
    for sleeve in (sleeve_a, sleeve_b):
        assert pin.intersect(sleeve).val().Volume() < 1e-6
        assert abs(pin.val().distance(sleeve.val()) - .05) < 1e-6
    key = PARTS["keyTravel"]
    assert key["freeGap"] + key["switchPretravel"] < key["capStop"]
    print("Nominal pin/sleeve radial gap is 0.05 mm. Button stop follows nominal actuation.")
    result={
        "samples":samples,"minMm":minimum,"atDeg":samples.index(minimum),
        "conservativeMm":round(minimum-travel,3),
        "parkedMm":samples[0],"forwardMm":samples[-1],
        "notes":"Nominal CAD. Moving pod versus rectangular shell envelope; hinge pin contact, flex fatigue, machining and thermal allowances excluded."
    }
    output=Path(__file__).with_name("hinge-clearance.json")
    output.write_text(json.dumps(result,separators=(",",":"))+"\n")
    print(f"Rigid clearance minimum {minimum} mm, continuous lower bound {minimum-travel:.3f} mm.")
    print("Custom LCD and cell targets clear the case shells and each other.")
    return result


if __name__=="__main__":
    run()
