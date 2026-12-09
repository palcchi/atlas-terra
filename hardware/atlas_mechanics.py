"""Generate Atlas enclosure solids and the tessellation used by the web assembly."""
import argparse
import array
import base64
import gzip
import json
import sys
from pathlib import Path

import cadquery as cq

def revision_parts():
    source = (Path(__file__).resolve().parents[1] / "r5-parts.js").read_text()
    return json.loads(source.split("export const atlasParts = ", 1)[1].strip().removesuffix(";"))


PARTS = revision_parts()
WIDTH = 242 * 104 / 338
HEIGHT = 104
SEAM = 0.7
CASE_FIXINGS = [(x, y) for x in (-33, 33) for y in (-43, 43)]
PCB_FIXINGS = [(-22, -13), (-22, 40), (24, 40), (24, -13)]


def slab(width, height, bottom, top, radius=0, x=0, y=0):
    solid = cq.Workplane("XY").box(width, height, top - bottom, centered=(True, True, False))
    if radius:
        solid = solid.edges("|Z").fillet(radius)
    return solid.translate((x, y, bottom))


def cylinder(diameter, bottom, top, x, y):
    return cq.Workplane("XY").center(x, y).circle(diameter / 2).extrude(top - bottom).translate((0, 0, bottom))


def ring(width, height, inner_width, inner_height, bottom, top, radius):
    return slab(width, height, bottom, top, radius).cut(
        slab(inner_width, inner_height, bottom - 0.1, top + 0.1, radius - (width - inner_width) / 2)
    )


def cross(width, arm, bottom, top):
    return slab(width, arm, bottom, top, 2.4, -13.2, -26).union(
        slab(arm, width, bottom, top, 2.4, -13.2, -26)
    )


def shell_parts():
    front = slab(WIDTH, HEIGHT, SEAM, 7, 4.8)
    front = front.cut(slab(WIDTH - 3, HEIGHT - 3, SEAM - 0.1, 5.65, 3.3))
    front = front.cut(slab(67, 51, 6.45, 7.1, 3, 0, 22))
    front = front.cut(slab(59.8, 43.4, 5.5, 7.1, 2.6, 0, 22))
    front = front.cut(cross(36.4, 7.9, 5.5, 7.2))
    for y in (-16.7, -37.6):
        front = front.cut(cylinder(15.2, 5.5, 7.2, 20, y))
    rear = slab(WIDTH, HEIGHT, -7, SEAM, 4.8)
    rear = rear.cut(slab(WIDTH - 3, HEIGHT - 3, -5.65, SEAM + 0.1, 3.3))

    # Continuous seam groove and separately keyed side openings.
    dimensions = (WIDTH - 0.95, HEIGHT - 0.95, WIDTH - 2.35, HEIGHT - 2.35)
    front = front.cut(ring(*dimensions, SEAM - 0.04, SEAM + 0.23, 4.3))
    rear = rear.cut(ring(*dimensions, SEAM - 0.37, SEAM + 0.04, 4.3))
    seal = ring(WIDTH - 1.05, HEIGHT - 1.05, WIDTH - 2.25, HEIGHT - 2.25, 0.36, 0.89, 4.25)

    dim = PARTS["wheel"]
    wall = dim["slotDepth"]
    wheel = slab(2 * wall, dim["slotHeight"], -dim["slotWidth"] / 2,
                 dim["slotWidth"] / 2, .35, -WIDTH / 2, dim["y"])
    usb = slab(11.6, 4, -2.05, 2.05, 0.8, 0, -HEIGHT / 2)
    power = slab(4.6, 11.2, -1.6, 1.6, 1.3, WIDTH / 2, 15.7)
    for cut in (wheel, usb, power):
        front = front.cut(cut)
        rear = rear.cut(cut)
        seal = seal.cut(cut)
    # This gasket is interrupted at the controls and port. Local seals remain to be specified.
    rear = rear.cut(slab(10, 4.2, -7.1, -5.55, 1.0, -15, 46))
    for i in range(8):
        slot = slab(1.5, 10.8, -7.1, -5.55, 0.7, 0, 11.8)
        rear = rear.cut(slot.rotate((0, 0, 0), (0, 0, 1), i * 45).translate((0, -23.5, 0)))

    for x, y in CASE_FIXINGS:
        front = front.union(cylinder(4.9, -0.15, 5.73, x, y))
        front = front.cut(cylinder(3.05, -0.25, 4.05, x, y))
        rear = rear.union(cylinder(4.7, -5.75, -0.18, x, y))
        rear = rear.cut(cylinder(2.3, -7.1, -0.12, x, y))
        rear = rear.cut(cylinder(4.2, -7.15, -5.85, x, y))

    for x, y in PCB_FIXINGS:
        rear = rear.union(cylinder(4.4, -5.75, PARTS["carrierZ"] - .6, x, y))
        rear = rear.cut(cylinder(1.65, -3.2, PARTS["carrierZ"] - .55, x, y))
    # Guide the new 500 mAh pack laterally. Keep the harness exit clear.
    for x in (-28.4, 18.1):
        rear = rear.union(slab(.8, 18, -5.74, -4.15, 0, x, -33))
    return front.clean(), rear.clean(), seal.clean()


def hinge_hardware():
    """Nominal pin and sleeves in the same body datum as the web cutaway."""
    dim = PARTS["hinge"]
    pivot = tuple(PARTS["camera"]["pivot"])
    half = dim["shaftLength"] / 2
    pin = cylinder(dim["shaftDiameter"], -half, half, 0, 0)
    yield "Camera_hinge_pin", pin.rotate((0, 0, 0), (0, 1, 0), 90).translate(pivot), 0x9EA7AF
    half_width = dim["clevisWidth"] / 2
    sleeve = cylinder(dim["bushingOD"], -half_width, half_width, 0, 0).cut(
        cylinder(dim["bore"], -half_width - .05, half_width + .05, 0, 0))
    for label, side in (("left", -1), ("right", 1)):
        x, y, z = pivot
        location = (x + side * dim["clevisOffset"], y, z)
        yield f"Bronze_camera_sleeve_{label}", sleeve.rotate((0, 0, 0), (0, 1, 0), 90).translate(location), 0xB6874C


def wheel_solids():
    """Nominal rotor envelope and axle on the display-normal Z axis."""
    dim = PARTS["wheel"]
    x = -WIDTH / 2 + dim["radius"] - dim["protrusion"]
    y, w = dim["y"], dim["treadWidth"]
    tread = cylinder(2 * dim["radius"], -w / 2, w / 2, x, y)
    hub = cylinder(7.3, -1.76, 1.76, x, y)
    axle = cylinder(1.48, -2.9, 2.9, x, y)
    return tread, hub, axle


def camera_pod():
    """Return the part and its conservative bounding solid in hinge-local coordinates."""
    c = PARTS["camera"]
    w,h,d = c["podSize"]
    _,y,z = c["local"]
    wc,hc,dc = c["podInner"]
    # Match the vintage Atlas blade: straight shoulders and a round lower end.
    outer = (
        cq.Workplane("XY").moveTo(-15.7,-1.1).lineTo(15.7,-1.1).lineTo(15.7,-21)
        .threePointArc((0,-36.7),(-15.7,-21)).close().extrude(5.12).translate((0,0,-5.51))
    )
    cavity = slab(wc,hc,-5.14,-.32,1.05,0,y)
    aperture = cylinder(12.6,-5.61,-4.9,0,-23.4)
    return outer.cut(cavity).cut(aperture).clean(), outer


def plate_bridge():
    bridge=slab(61,45,2.8,3.3,2.3,0,22)
    return bridge.cut(slab(8,18,2.7,3.4,1.4,28,22)).clean()


def assemblies():
    front, rear, seal = shell_parts()
    cases, inserts, board = None, None, None
    for x, y in CASE_FIXINGS:
        screw = cylinder(2, -6.05, 2.85, x, y).union(cylinder(3.8, -7, -5.96, x, y))
        screw = screw.cut(slab(2.65, .52, -7.08, -6.65, .12, x, y))
        screw = screw.cut(slab(.52, 2.65, -7.08, -6.65, .12, x, y))
        cases = screw if cases is None else cases.union(screw)
        insert = cylinder(3, -0.05, 3.8, x, y).cut(cylinder(1.8, -0.15, 3.9, x, y))
        for z in (0.45, 1.25, 2.05, 2.85):
            insert = insert.cut(cylinder(3.06, z, z + .18, x, y).cut(cylinder(2.7, z - .04, z + .22, x, y)))
        inserts = insert if inserts is None else inserts.union(insert)
    for x, y in PCB_FIXINGS:
        shift = PARTS["carrierZ"] + 1.4
        screw = cylinder(1.9, -4.9 + shift, -.77 + shift, x, y).union(
            cylinder(3.55, -.86 + shift, .12 + shift, x, y))
        screw = screw.cut(slab(2.5, .48, -.32 + shift, .17 + shift, .1, x, y))
        board = screw if board is None else board.union(screw)
    directional = cross(35.6, 7.25, 5.18, 8.75).union(cross(38.1, 9.6, 4.72, 5.24))
    keys = [("Directional_cap", directional, 0xFF7543)]
    keys += [(name, cylinder(14.5, 5.2, 8.65, 20, y).union(cylinder(16.3, 4.7, 5.28, 20, y)), 0x242628)
             for name, y in [("Shutter_cap", -16.7), ("Terra_cap", -37.6)]]
    specs = {
        "glass": [("Cover_lens", slab(66.7, 50.7, 6.45, 7.25, 2.9, 0, 22), 0x83AAB5)],
        "front": [("Front_shell", front, 0xEEEDEA)],
        "gasket": [("Seam_gasket", seal, 0x36373C)],
        "rear": [("Rear_tray", rear, 0xEEEDEA)],
        "inserts": [("Insert_M2_set", inserts, 0xC9954A)],
        "closure": [("Closure_screw_set", cases, 0xACADB0)],
        "board_screws": [("PCB_screw_set", board, 0xB9B9B6)],
        "keys": keys,
        "lcd_bridge": [("LCD_backing_bridge", plate_bridge(), 0xA1A6AA)],
        "camera_pod": [("Atlas_camera_pod", camera_pod()[0].translate(tuple(PARTS["camera"]["pivot"])), 0x343638)],
    }
    for group in specs.values():
        for name, solid, _ in group:
            assert solid.val().isValid(), name
    return specs


def mesh_data(solid):
    points, faces = solid.val().tessellate(0.17, 0.4)
    coords, indices = array.array("h"), array.array("H")
    seen = {}
    lookup = []
    for point in points:
        xyz = tuple(round(component * 100) for component in point.toTuple())
        if xyz not in seen:
            seen[xyz] = len(coords) // 3
            coords.extend(xyz)
        lookup.append(seen[xyz])
    for face in faces:
        indices.extend(lookup[index] for index in face)
    if sys.byteorder != "little":
        coords.byteswap()
        indices.byteswap()
    return [base64.b64encode(values.tobytes()).decode("ascii") for values in (coords, indices)]


def outputs(step, web):
    models = assemblies()
    if step:
        assembly = cq.Assembly(name="Atlas_Design_Study")
        for group in models.values():
            for name, solid, color in group:
                rgb = [(color >> shift & 255) / 255 for shift in (16, 8, 0)]
                assembly.add(solid, name=name, color=cq.Color(*rgb))
        for name, solid, color in zip(
            ("Mouse-style wheel tread", "Wheel hub envelope", "Encoder axle"),
            wheel_solids(),
            ((.95,.26,.08),(.2,.22,.23),(.63,.69,.74)),
        ):
            assembly.add(solid,name=name,color=cq.Color(*color))
        for name, solid, color in hinge_hardware():
            rgb = [(color >> shift & 255) / 255 for shift in (16, 8, 0)]
            assembly.add(solid, name=name, color=cq.Color(*rgb))
        # Vendor-size reference bodies make the stack inspectable in the STEP viewer.
        for key, label, color in (
            ("lcd", "Atlas_LCD_target", (.16,.30,.35)),
            ("battery", "Atlas_cell_target", (.64,.65,.64)),
            ("camera", "Atlas_camera_CSI_target", (.19,.47,.28)),
        ):
            item=PARTS[key]
            w,h,d=item["size"]
            x,y,z=item.get("at",item.get("local"))
            if key=="camera":
                x,y,z=(a+b for a,b in zip((x,y,z),item["pivot"]))
            solid=slab(w,h,z-d/2,z+d/2,0,x,y)
            assembly.add(solid,name=label,color=cq.Color(*color))
        assembly.export(str(step))
    if web:
        web.mkdir(parents=True, exist_ok=True)
        for key, group in models.items():
            data = [[name, color, *mesh_data(solid)] for name, solid, color in group]
            payload = gzip.compress(json.dumps(data, separators=(",", ":")).encode(), mtime=0)
            (web / f"{key}.b64").write_text(base64.b64encode(payload).decode("ascii") + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--step", type=Path, help="Optional STEP assembly output")
    parser.add_argument("--web", type=Path, help="Optional web mesh directory")
    args = parser.parse_args()
    if not (args.step or args.web):
        parser.error("Specify --step, --web, or both.")
    outputs(args.step, args.web)
