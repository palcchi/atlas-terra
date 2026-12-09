# Atlas Terra M1 — provisional internal packaging model

This is an **editable OpenSCAD source study**, not a Figma-matched manufacturing design, actual wiring, or approved enclosure. The existing `assets/models/atlas.glb` and `assets/models/atlas.blend` remain the visual baselines.

## What is modeled
- Front and rear placeholder shells, midframe and mounting-boss proxies
- Display stack, main PCB and battery **spatial envelopes**, not actual manufacturer components
- Speaker, USB-C, thin left wheel and shaft, front buttons and camera hinge placeholders
- Assembled and exploded positions from the **same part modules**

**Provisional dimensions:** enclosure 65 × 108 × 19 mm; wheel Ø14 × 3 mm; PCB envelope 49 × 44 × 1.6 mm; battery envelope 43 × 38 × 5 mm. **Not measured from the Figma design or vendor datasheets.** Modify these top-level parameters after design acceptance. Provisional internal objects may intersect. No physical-fit clearance, hinge cable/fatigue, screw-boss support, thermal, antenna, regulatory or battery-safety validation is claimed.

## Build with OpenSCAD
```sh
openscad -o atlas_m1_assembled.stl -D 'exploded=false' mechanical/m1/atlas_m1.scad
openscad -o atlas_m1_exploded.stl -D 'exploded=true' mechanical/m1/atlas_m1.scad
```
Use `-D 'camera_flip_deg=90'` or `180` to visualize rotation states; this is **not** collision analysis.

On 2026-12-09, local OpenSCAD successfully exported both assembled and exploded STL variants. This checks syntax and mesh generation only. GitHub Actions can regenerate the exports as downloadable build artifacts.

## Next engineering gates
1. Measure canonical 3D exterior against front/back/side Figma references; approve a millimeter scale.
2. Replace placeholders with named, sourced LCD, cell pack, SoC module, encoder and camera geometry.
3. Split front shell, midframe, wheel bearing, camera stops and seals into assembly-rated CAD solids with fastener/clearance drawings.
4. Verify rigid swept volumes for the entire camera assembly and wheel; independently validate camera flex cable bend radius and lifetime.
5. Run layout and electrical design in KiCad, including real ERC/DRC and actual component footprints.
6. Fabricate fit coupons and proof-of-concept dev-kit electronics, then revise.

**No SIM tray or cellular modem** is in V1 scope.
