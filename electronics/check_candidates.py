#!/usr/bin/env python3
"""Atlas M2 candidate envelope checks (2D only, not a mechanical fit approval).
Uses only Python standard library. Run from repo root:
python3 electronics/check_candidates.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "electronics" / "component_candidates.json"

def evaluate(data):
    zones = {zone["id"]: zone for zone in data["zones"]}
    results = []
    for part in data["candidates"]:
        zone_name = part.get("placement_zone")
        dims = (part.get("width"), part.get("height"))
        result = {"id": part["id"], "name": part["name"], "zone": zone_name}
        if not zone_name or any(v is None for v in dims):
            result.update(status="BLOCKED_MISSING_PART_OR_DIMENSIONS",
                          reason="No verified complete physical part dimensions and/or zone.")
        elif zone_name not in zones:
            result.update(status="BLOCKED_UNKNOWN_ZONE", reason="Zone is not defined.")
        else:
            zone = zones[zone_name]
            w, h = dims
            orientations = [(w, h)]
            if part.get("rotation_allowed"):
                orientations.append((h, w))
            possible = [tuple(a) for a in orientations
                        if a[0] <= zone["width"] and a[1] <= zone["height"]]
            if possible:
                dims_fit = possible[0]
                result.update(status="PLANAR_ENVELOPE_ONLY",
                              orientation_mm=list(dims_fit),
                              spare_width_mm=round(zone["width"]-dims_fit[0], 3),
                              spare_height_mm=round(zone["height"]-dims_fit[1], 3),
                              reason="2D projection fits provisional zone; mounting, stack, tolerances and actual interface NOT checked.")
            else:
                result.update(status="BLOCKED_2D_ENVELOPE",
                              reason="Part does not fit provisional zone in either allowed planar orientation.")
        results.append(result)
    return results

def main():
    data = json.loads(DATA.read_text(encoding="utf-8"))
    results = evaluate(data)
    print("Atlas candidate audit - 2D envelope only, NOT production approval")
    for result in results:
        print(f"{result['id']:10s} {result['status']:36s} {result['reason']}")
    output = ROOT / "electronics" / "candidate_fit_results.json"
    output.write_text(json.dumps({
        "basis": data["revision"],
        "disclaimer": "Geometry-only check; Figma scale, flex, electrical, battery, 3D collisions and tolerances unverified",
        "results": results
    }, indent=2) + "\n", encoding="utf-8")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
