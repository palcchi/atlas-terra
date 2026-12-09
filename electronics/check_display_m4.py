#!/usr/bin/env python3
"""M4 fit gate: compares separate LCD active area, front aperture and module outline.
This is a 2D geometry check only, not full Atlas 3D approval.
"""
from dataclasses import dataclass
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
@dataclass(frozen=True)
class Rectangle:
    width: float
    height: float
    def contains(self, other, margin=0):
        return self.width >= other.width + 2*margin and self.height >= other.height + 2*margin

def validate_lcd(module, active, aperture, cabinet):
    """Return independent, fail-closed findings; no invented physical stack."""
    assert all(v > 0 for r in (module,active,aperture,cabinet) for v in (r.width,r.height))
    return {
        "module_within_cabinet_front_2d": cabinet.contains(module),
        "active_area_within_module": module.contains(active),
        "aperture_entirely_covered_by_active_area": active.contains(aperture),
        "aperture_width_excess_mm": round(max(0,aperture.width-active.width),3),
        "aperture_height_excess_mm": round(max(0,aperture.height-active.height),3),
        "status":"WINDOW_MISMATCH" if not active.contains(aperture) else "PLANAR_ONLY_NOT_APPROVED"
    }

def main():
    data=json.loads((ROOT/"electronics"/"component_candidates.json").read_text())
    box=data["outer_envelope"]
    cut=next(z for z in data["zones"] if z["id"]=="display_cutout")
    result=validate_lcd(
        Rectangle(31.5,39.0), Rectangle(27.972,32.634),
        Rectangle(cut["width"],cut["height"]), Rectangle(box["width"],box["height"])
    )
    report={
      "revision":"M4 display screen 2D only",
      "basis":data["revision"],"vendor":"Waveshare 1.69inch LCD Module",
      "vendor_source":"https://www.waveshare.com/wiki/1.69inch_LCD_Module",
      "front_aperture_mm":[cut["width"],cut["height"]],
      "module_outline_mm":[31.5,39.0],"active_area_mm":[27.972,32.634],
      "result":result,
      "unverified":["Figma front mask","module thickness and FPC exit","PCB height/keepout",
                    "rotating camera clearance","battery package","3D collisions","lens and optical stack"]
    }
    (ROOT/"electronics"/"display_fit_m4_results.json").write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps(report,indent=2))
    # Mismatch is an expected engineering finding; nonzero only for corrupted input/tests.
    return 0
if __name__=="__main__":
    raise SystemExit(main())
