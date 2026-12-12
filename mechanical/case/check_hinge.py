"""Measure moving-leaf interference with the case solids at one degree steps."""

import json
from pathlib import Path
import runpy


def measure_hinge(model):
    axis = tuple(model[key] for key in ("hx", "hy", "hz"))
    end = (axis[0] + 1, axis[1], axis[2])
    leaf = next(shape.val() for _, shape, _, group in model["parts"] if group == "Hinge barrel")
    fixed_parts = [
        (name, shape.val(), shape.val().BoundingBox())
        for name, shape, _, group in model["parts"] if group != "Hinge barrel"
    ]
    hits = {}
    for angle in range(181):
        moving = leaf.rotate(axis, end, angle)
        bounds = moving.BoundingBox()
        for name, solid, fixed_bounds in fixed_parts:
            if any(
                getattr(bounds, a + "min") >= getattr(fixed_bounds, a + "max")
                or getattr(fixed_bounds, a + "min") >= getattr(bounds, a + "max")
                for a in "xyz"
            ):
                continue
            if moving.intersect(solid).Volume() > .001:
                hits.setdefault(name, []).append(angle)
    return {
        "axis_mm": axis,
        "axis_direction": [1, 0, 0],
        "angles_deg": [0, 180],
        "samples": 181,
        "threshold_mm3": .001,
        "intersections": hits,
        "scope": "Moving barrel and leaf against the other 23 nominal case solids. Camera module, optical housing, flex and tolerances excluded.",
    }


def main():
    model = runpy.run_path(str(Path(__file__).with_name("build_case.py")))
    result = measure_hinge(model)
    (model["OUT"] / "hinge-sweep.json").write_text(json.dumps(result, indent=2) + "\n")
    print(result)
    if result["intersections"]:
        raise SystemExit("Assembly interference found; inspect report")


if __name__ == "__main__":
    main()
