"""Measure packaging in the Atlas assembly datum and optionally export a review STEP."""

import argparse
import gzip
import json
from pathlib import Path
from tempfile import TemporaryDirectory

import cadquery as cq

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "assets/engineering"
THRESHOLD_MM3 = 0.001
PACKAGING = (
    "KiCad_populated_mainboard",
    "LP475085_clearance_reserve",
    "LCD_provisional_stack_envelope",
    "Battery_lead_side_channel",
)
P4X_DRAWING = "https://documentation.espressif.com/esp32-p4_datasheet_en.pdf#page=93"
DISPLAY_DRAWING = "https://newhavendisplay.com/content/specs/NHD-2.8-240320AF-CSXP-F.pdf#page=4"


def import_package(path, folder):
    destination = Path(folder) / path.stem
    destination.write_bytes(gzip.decompress(path.read_bytes()))
    return cq.Assembly.importStep(str(destination))


def solid_bounds(shape):
    return [(solid, solid.BoundingBox()) for solid in shape.Solids()]


def have_overlapping_bounds(a, b):
    return all(
        getattr(a, axis + "min") < getattr(b, axis + "max")
        and getattr(b, axis + "min") < getattr(a, axis + "max")
        for axis in "xyz"
    )


def overlap_volume(parts, obstacles):
    return sum(
        part.intersect(obstacle).Volume()
        for part, bounds in parts
        for obstacle, other_bounds in obstacles
        if have_overlapping_bounds(bounds, other_bounds)
    )


def thin_display_volume():
    spec = json.loads((ASSETS / "m22/assembly.json").read_text())["display"]["full_aperture_study"]
    thickness = spec["target_thickness_mm"]
    center = (*spec["centre_xy_mm"], spec["package_front_z_mm"] - thickness / 2)
    return cq.Workplane("XY").box(*spec["surface_width_height_mm"], thickness).translate(center).val()


def newhaven_panel_envelope():
    # Rev 1B drawing. Rotate the maximum flat body outline to landscape.
    # Place its front against the existing cover's flat inner face for a fit study.
    size = (69.4, 50.2, 2.59)
    center = (-0.154, 22, 6.77 - size[2] / 2)
    shape = cq.Workplane("XY").box(*size).translate(center).val()
    return shape, {
        "part": "NHD-2.8-240320AF-CSXP-F",
        "size_mm": size,
        "active_area_mm": [57.6, 43.2],
        "center_mm": center,
        "drawing": DISPLAY_DRAWING,
        "excluded": ["FPC", "adhesive", "bezel", "installation clearance"],
    }


def processor_envelope(placement):
    pcb = json.loads((ASSETS / "m22/assembly.json").read_text())["pcb"]
    processor = next(part for part in placement["footprints"] if part["ref"] == "U1")
    if processor["value"] != "ESP32-P4NRW32X" or processor["rotation_deg"] != 0:
        raise ValueError("Reconfirm the U1 package and orientation before using its envelope")
    x, y, z = pcb["at"]
    width, height, thickness = pcb["size"]
    # Figure 6-1 gives a 10 mm body, a 0.1 mm edge tolerance and a 0.9 mm
    # maximum package height. Reserve another 0.05 mm above the board for solder.
    size = (10.2, 10.2, 0.95)
    center = (x - width / 2 + processor["x_mm"],
              y + height / 2 - processor["y_mm"],
              z + thickness / 2 + size[2] / 2)
    shape = cq.Workplane("XY").box(*size).translate(center).val()
    return shape, {"size_mm": size, "center_mm": center, "drawing": P4X_DRAWING}


def display_result(display, board, board_solids, case_parts):
    display_solids = solid_bounds(display)
    return {
        "board_gap_mm": round(board.distance(display), 3),
        "board_overlap_mm3": round(overlap_volume(display_solids, board_solids), 4),
        "case_overlap_pairs": case_overlaps(case_parts, display_solids),
    }


def case_overlaps(parts, obstacles):
    overlaps = []
    for name, solids in parts.items():
        volume = overlap_volume(solids, obstacles)
        if volume > THRESHOLD_MM3:
            overlaps.append([name, round(volume, 4)])
    return overlaps


def export_assembly(case, packaging, processor, display, name, destination):
    assembly = cq.Assembly(name="Atlas_nominal_integration_review")
    assembly.add(case, name="Case_mechanisms")
    assembly.add(packaging.objects["KiCad_populated_mainboard"], name="Populated_KiCad_mainboard")
    assembly.add(processor, name="U1_ESP32_P4X_package_envelope", color=cq.Color(0.20, 0.22, 0.24))
    assembly.add(packaging.objects["Cellevia_LP475085_maximum_pack_envelope"],
                 name="Battery_candidate_envelope")
    assembly.add(packaging.objects["Battery_lead_side_channel"], name="Battery_lead_envelope")
    assembly.add(display, name=name, color=cq.Color(0.20, 0.42, 0.54))
    assembly.export(str(destination))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report", type=Path, default=ASSETS / "case/packaging-fit.json")
    parser.add_argument("--assembly-out", type=Path, help="Export a nominal review assembly as STEP")
    parser.add_argument("--display", choices=("legacy", "thin", "newhaven"), default="thin",
                        help="Display envelope included in the optional STEP")
    args = parser.parse_args()

    with TemporaryDirectory() as folder:
        case = import_package(ASSETS / "case/case.step.gz", folder)
        packaging = import_package(ASSETS / "m23/atlas-populated-assembly.step.gz", folder)

    placement = json.loads((ASSETS / "m23/placement.json").read_text())
    processor, processor_data = processor_envelope(placement)
    parts = {child.name: solid_bounds(child.toCompound()) for child in case.children}
    packaging_shapes = {name: packaging.objects[name].toCompound() for name in PACKAGING}
    packaging_shapes["U1_package_envelope"] = processor
    overlaps = [
        [part, subsystem, volume]
        for subsystem, shape in packaging_shapes.items()
        for part, volume in case_overlaps(parts, solid_bounds(shape))
    ]
    published_pcb = packaging_shapes["KiCad_populated_mainboard"]
    pcb = cq.Compound.makeCompound([published_pcb, processor])
    pcb_solids = solid_bounds(pcb)
    panel, panel_data = newhaven_panel_envelope()
    displays = {
        "legacy": packaging_shapes["LCD_provisional_stack_envelope"],
        "thin": thin_display_volume(),
        "newhaven": panel,
    }
    display_results = {
        name: display_result(shape, pcb, pcb_solids, parts)
        for name, shape in displays.items()
    }
    display_results["newhaven"].update(panel_data)
    report = {
        "threshold_mm3": THRESHOLD_MM3,
        "overlap_pairs": overlaps,
        "case_parts": len(parts),
        "pcb_solids": len(pcb_solids),
        "missing_populated_library_models": placement["missing_populated_library_models"],
        "additional_component_envelopes": {"U1": processor_data},
        "display_studies": display_results,
        "fabrication_allowed": False,
        "scope": (
            "Closed nominal assembly using the published STEP solids. "
            "The display volumes, leads, and battery are envelopes. "
            "This check excludes optical housing, flex, fastener installation, and tolerances."
        ),
    }
    args.report.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))

    if args.assembly_out:
        export_assembly(case, packaging, processor, displays[args.display],
                        f"Display_{args.display}_envelope", args.assembly_out)

    selected = display_results[args.display]
    active_overlaps = [pair for pair in overlaps if pair[1] != PACKAGING[2]]
    if active_overlaps or selected["case_overlap_pairs"] or selected["board_gap_mm"] <= 0:
        raise SystemExit("Assembly interference found; inspect the report")


if __name__ == "__main__":
    main()
