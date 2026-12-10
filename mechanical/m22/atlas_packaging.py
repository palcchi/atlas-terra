"""M22 rigid battery/display/PCB packaging check; dimensions are in millimetres."""
import argparse
import json
from pathlib import Path

import cadquery as cq

root = Path(__file__).resolve().parents[2]
spec = json.loads((root / "assets/engineering/m22/assembly.json").read_text())


def box(size, at=(0, 0, 0), radius=0):
    part = cq.Workplane("XY").box(*size)
    if radius:
        part = part.edges("|Z").fillet(radius)
    return part.translate(at)


def gap(a, b, name):
    inter = a.intersect(b)
    if inter.val().Volume() > 1e-6:
        raise ValueError(f"Rigid collision: {name}; overlap volume {inter.val().Volume():.4f} mm^3")
    return round(a.val().distance(b.val()), 3)


def build(board_step: Path, out_step: Path, out_json: Path, populated_step=None):
    imported = cq.importers.importStep(str(board_step))
    source = imported.val().BoundingBox()
    actual = [source.xlen, source.ylen, source.zlen]
    expected = spec["pcb"]["size"]
    if any(abs(a - b) > 0.035 for a, b in zip(actual, expected)):
        raise ValueError(f"Expected substrate-only KiCad STEP in mm; got {actual}")
    translation = tuple(a - b for a, b in zip(spec["pcb"]["at"], source.center.toTuple()))
    board = imported.translate(translation)
    physical_board = board
    if populated_step:
        # Both native STEP exports use the same KiCad user-origin. Using the
        # populated bounding-box centre here would move the board's datum.
        physical_board = cq.importers.importStep(str(populated_step)).translate(translation)
        if len(physical_board.solids().vals()) <= len(board.solids().vals()):
            raise ValueError("Populated STEP contains no additional package solids")

    pack = box(spec["battery"]["size_max"], spec["battery"]["at"], 0.8)
    pack_keepout = box(spec["battery"]["reserve"], spec["battery"]["at"], 0.8)
    lcd = box(spec["display"]["size"], spec["display"]["at"])
    cable = box(spec["harness_reserve"]["size"], spec["harness_reserve"]["at"], 0.5)
    inner = box(spec["inner"])
    body = box(spec["body"], radius=4)
    shell = body.cut(inner).cut(box([40, 32, 5], spec["display"]["at"]))
    front = shell.intersect(box([80, 110, spec["body"][2] / 2], (0, 0, spec["body"][2] / 4)))
    rear = shell.intersect(box([80, 110, spec["body"][2] / 2], (0, 0, -spec["body"][2] / 4)))

    clearances = {
        "battery_reserve_to_pcb_substrate": gap(pack_keepout, board, "battery reserve / PCB substrate"),
        "battery_reserve_to_display": gap(pack_keepout, lcd, "battery reserve / display"),
        "battery_reserve_to_cable_channel": gap(pack_keepout, cable, "battery reserve / cable channel"),
        "pcb_substrate_to_cable_channel": gap(board, cable, "PCB substrate / cable channel"),
    }
    for label, part in (("pack", pack), ("pack reserve", pack_keepout), ("PCB substrate", board),
                        ("display envelope", lcd), ("cable channel", cable)):
        if part.cut(inner).val().Volume() > 1e-6:
            raise ValueError(f"Outside inner enclosure envelope: {label}")

    contacts = []
    display_option = None
    if populated_step:
        for key, solid in (("battery_reserve", pack_keepout), ("lcd_envelope", lcd),
                           ("lead_channel", cable)):
            distance = physical_board.val().distance(solid.val())
            if distance <= 1e-6:
                contacts.append(["populated_pcb", key])
            clearances[f"populated_pcb_to_{key}"] = round(distance, 3)

        # Test a thin volume under the complete Figma display surface.
        # The envelope does not represent a sourced panel.
        study = spec["display"]["full_aperture_study"]
        thickness = study["target_thickness_mm"]
        size = [*study["surface_width_height_mm"], thickness]
        centre = [*study["centre_xy_mm"], study["package_front_z_mm"]-thickness/2]
        option = box(size, centre)
        display_option = {
            "size_mm": size,
            "centre_mm": centre,
            "populated_pcb_clearance_mm": round(physical_board.val().distance(option.val()),3),
            "status": "Packaging alternative. Panel, bracket, FPC and tolerances not selected.",
        }

    assembly = cq.Assembly(name="Atlas_M22_Mech_Packaging_Candidate")
    for name, part, color in (
        ("Provisional_front_shell_envelope", front, (0.90, 0.90, 0.88)),
        ("Provisional_rear_shell_envelope", rear, (0.82, 0.83, 0.82)),
        ("Cellevia_LP475085_maximum_pack_envelope", pack, (0.43, 0.45, 0.48)),
        ("LP475085_clearance_reserve", pack_keepout, (0.71, 0.75, 0.80)),
        ("KiCad_populated_mainboard" if populated_step else "KiCad_substrate", physical_board, (0.10, 0.38, 0.28)),
        ("LCD_provisional_stack_envelope", lcd, (0.10, 0.17, 0.28)),
        ("Battery_lead_side_channel", cable, (0.78, 0.52, 0.20)),
    ):
        assembly.add(part, name=name, color=cq.Color(*color))
    assembly.export(str(out_step))

    report = {
        "units": "mm",
        "revision": spec["revision"],
        "outer_body": spec["body"],
        "inner_envelope": spec["inner"],
        "pcb_step_import_bounds": [round(v, 3) for v in actual],
        "populated_step_included": bool(populated_step),
        "rigid_clearance_mm": clearances,
        "rigid_contact_pairs": contacts,
        "populated_clearance_pass": not contacts if populated_step else None,
        "thin_display_envelope_study": display_option,
        "fabrication_allowed": False,
        "status": "Rigid-envelope check only. Coverage is limited to the supplied CAD. Missing packages, swelling, flex fatigue, heat, fasteners and production tolerances require separate checks.",
        "battery": spec["battery"],
    }
    out_json.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("board_step", type=Path)
    parser.add_argument("assembly_step", type=Path)
    parser.add_argument("clearance_json", type=Path)
    parser.add_argument("--populated-step", type=Path)
    args = parser.parse_args()
    build(args.board_step, args.assembly_step, args.clearance_json, args.populated_step)
