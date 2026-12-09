# Atlas M3 — iPod classic class ergonomic envelope (2026-12-09)

## Verified outside reference: Apple iPod classic 160GB (Late 2009)
- Width **61.8 mm**, height **103.5 mm**, thickness **10.5 mm**, mass **140 g**, per [Apple technical specifications](https://support.apple.com/en-ie/112601).
- This is a **size/hand-feel benchmark**, not a proposal to copy the Apple click wheel, appearance, internal assembly or OS.
- 2007 older 160 GB thick iPod classic is **13.5 mm**; don't confuse with the 2009 thin 160 GB model.

## Atlas working envelope (revision M3-0)
| Parameter | Current target | Evidence |
| --- | --- | --- |
| Width | **62.0 mm** | Concept target near Apple width; Figma not dimensionally measured |
| Height | **104.0 mm** | Concept target near Apple height; Figma not dimensionally measured |
| Depth/thickness | **15.5 mm** | Provisional design allowance for hinge/camera, protruding buttons, stack and battery; **not fit-proven** |
| Mass | TBD | Requires final assembly mass properties |
| Housing wall | 2.0 mm provisional | Material/manufacturing route not selected |
| LCD front cutout | 42 × 34 mm provisional | Known conflict with candidate Waveshare active display size |
| Main PCB maximum planar rectangle | 46 × 40 mm provisional | **Not** a routed PCB, antenna region and mounting clearance unverified |
| Battery package bounding study | 43 × 38 × 5 mm | **Not** an approved available battery part |

The bounds apply only to the provisional `mechanical/m1/atlas_m1.scad` study. The accepted visible `assets/models/atlas.glb` and `.blend` are **unaltered**.

## Why 15.5 mm is not 10.5 mm
Atlas has unlike-for-like hardware: a moving flip camera, axle/wheel mechanism, raised front buttons, speakers and a modern processor/radio system. Exact stack must be proven through a supplier-specific dimensioned sectional drawing. Forcing 10.5 mm without evidence risks an impossible hinge/cell/connector arrangement. **15.5 mm is a target for investigation, not an approved or guaranteed minimum**. If measured stack permits, reduce it.

## M3 feasibility blockers
1. Map the Figma exterior and GLB camera/button coordinates onto a **calibrated mm coordinate system** and compare overlays in front, back, side and both flip positions.
2. Camera: select sensor SKU, exact 3D outline and optics; hinge pivot axis, hard stops, bearings and a manufacturer-rated dynamic FPC with bending radius/cycle target. Test full 0–180 sweep.
3. LCD: the temporary 42 × 34 mm aperture exceeds the approximate 27.97 × 32.63 mm active area of the Waveshare 1.69-inch screen. Revise visible aperture to suit Figma and select a compatible LCD or specific bare panel.
4. MCU PCB: ESP32-S3-WROOM module has an external antenna keepout and RF restrictions. A mere 2D fit into a 46 × 40 mm board limit is insufficient. Full pinmux, connector footprints, screw bosses and cables may force more than one board.
5. Battery, charger and USB-C: get verified protected 1S pack dimensions, regulator/power-path schematic, connector keepouts and current/thermal budget before finalizing depth.
6. Wheel: physical encoder, push-switch stack, bearing arrangement, slip/travel and usable thumb position; no assumption that orange rotor geometry equals electrical encoder.
7. Verify sealed/assembled and exploded variants are **transforms of same parts**, but note current M1 SCAD is a placeholder block study only; don't call it final CAD.

## Next acceptance evidence
- Scaled orthographic Figma-vs-CAD overlays.
- A dimension table populated by **real manufacturer drawing part numbers**.
- STEP assembly with named mechanical datums, hinge collision envelope and fastener access.
- Actual KiCad schematic and verified electrical/thermal design.
- Real 3D-fit collision check and bench proof-of-concept, before Gerber and battery tests.

See [component candidates](../electronics/component_candidates.json) and [make-or-buy M2](MAKE_OR_BUY_M2.md). No cellular/SIM parts are planned.
