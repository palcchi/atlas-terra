"""Preserve the Atlas display aperture around a sourced, larger LCD body."""

import argparse
import json
from pathlib import Path
import runpy
from tempfile import TemporaryDirectory

import cadquery as cq

from check_hinge import measure_hinge
from check_packaging import (
    ASSETS, PACKAGING, THRESHOLD_MM3, case_overlaps, display_result, export_assembly,
    import_package, processor_envelope, solid_bounds,
)

DRAWING = "https://newhavendisplay.com/content/specs/NHD-3.5-320240JF-ASXP.pdf#page=4"
PANEL = "NHD-3.5-320240JF-ASXP"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="Directory for CAD and fit evidence")
    args = parser.parse_args()
    out = args.output.resolve()

    # Drawing rev 1B. The active-area centre is 29.4 mm below the top edge.
    panel_size = (77.1, 64.1, 3.45)
    original_aperture = (66.769, 50.769)
    aperture_y = 20.3
    aperture_x = -.005 * (104 / 3.38)
    front_offset = 2.25
    cover_inner_face = 6.77 + front_offset
    panel_front = cover_inner_face - .30
    panel_back = panel_front - panel_size[2]
    panel_y = aperture_y - (63.9 / 2 - 29.4)
    panel_center = (aperture_x, panel_y, panel_front - panel_size[2] / 2)
    settings = {
        "width_mm": 84,
        "front_offset_mm": front_offset,
        "aperture_mm": original_aperture,
        "aperture_y_mm": aperture_y,
        "shutter_offset_mm": -6,
        "panel_seat": {"support_y_mm": [-1, 37], "support_inner_x_mm": 37.7,
                       "support_top_z_mm": panel_back - .20},
    }
    model = runpy.run_path(str(Path(__file__).with_name("build_case.py")),
                            init_globals={"case_settings": settings, "case_output": out})
    hinge = measure_hinge(model)
    (out / "hinge-sweep.json").write_text(json.dumps(hinge, indent=2) + "\n")
    case_parts = {child.name: solid_bounds(child.toCompound())
                  for child in model["assembly"].children}
    with TemporaryDirectory() as folder:
        packaging = import_package(ASSETS / "m23/atlas-populated-assembly.step.gz", folder)

    placement = json.loads((ASSETS / "m23/placement.json").read_text())
    processor, _ = processor_envelope(placement)
    pcb = cq.Compound.makeCompound([packaging.objects[PACKAGING[0]].toCompound(), processor])
    display = cq.Workplane("XY").box(*panel_size).translate(panel_center).val()
    display_fit = display_result(display, pcb, solid_bounds(pcb), case_parts)
    package_shapes = {PACKAGING[0]: pcb}
    for key in (PACKAGING[1], PACKAGING[3]):
        package_shapes[key] = packaging.objects[key].toCompound()
    package_collisions = [
        [part, name, volume]
        for name, shape in package_shapes.items()
        for part, volume in case_overlaps(case_parts, solid_bounds(shape))
    ]
    report = {
        "panel": PANEL,
        "drawing": DRAWING,
        "case_body_mm": [settings["width_mm"], 104, 15.75 + front_offset],
        "aperture_mm": original_aperture,
        "aperture_y_mm": aperture_y,
        "panel_active_area_mm": [70.08, 52.56],
        "panel_max_body_mm": panel_size,
        "panel_center_mm": panel_center,
        "nominal_cover_to_panel_front_mm": .30,
        "nominal_support_to_panel_back_mm": .20,
        "shutter_y_change_mm": settings["shutter_offset_mm"],
        "display_fit": display_fit,
        "hinge_angle_samples": hinge["samples"],
        "hinge_intersections": hinge["intersections"],
        "case_package_overlap_pairs": package_collisions,
        "overlap_threshold_mm3": THRESHOLD_MM3,
        "scope": "Rigid fit using maximum LCD body size. FPC, support pads, optics, switches, thermal, tolerance stack, and manufacturing process are open.",
        "fabrication_allowed": False,
    }
    (out / "wide-display-fit.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))
    export_assembly(model["assembly"], packaging, processor, display,
                    PANEL + "_max_body", out / "atlas-wide-display-assembly.step")
    if (display_fit["board_gap_mm"] <= 0 or display_fit["case_overlap_pairs"] or hinge["intersections"]
            or package_collisions):
        raise SystemExit("Assembly interference found. Review wide-display-fit.json.")


if __name__ == "__main__":
    main()
