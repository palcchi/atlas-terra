# Atlas M0 mechanism test fixtures

This directory contains the source generator `bench_mechanisms.py` for **actual parametric CAD solids** using CadQuery 2.x. The model is a small stand-alone **bench fixture** for testing a thin side wheel and a camera hinge; it is **not** the Atlas product enclosure, a fully functioning mechanism, or an approved assembly.

Run:

```bash
pip install cadquery
python mechanical/prototypes/bench_mechanisms.py
```

The generator creates separate STEP and STL parts, matching assembled and exploded STEP assemblies, and `inspection.json` with parameters and a 0–180° sampled rigid-intersection check. Source geometry is reused for both assembly states.

**Provisional fixture geometry, mm:** wheel Ø14 × 3, shaft Ø1.8, hinge pin Ø2, camera-carrier **placeholder** 12 × 5 × 12. These are bench assumptions, **not** supplier-confirmed dimensions and not traced to Figma.

**Engineering limitations:** no selected encoder, switch, stops, real bearing, flex cable, optical module, screw-size fit, shell clearance, FPC cycle test or actual 3D-print verification. An intersection-free rigid hinge sweep does not mean the moving cable or complete Atlas is safe.

Do not substitute this fixture for the baseline `assets/models/atlas.glb` or `atlas.blend`. The accepted exterior is frozen until its scale and real component envelopes are confirmed. See `docs/MECHANICAL_V1.md` and `docs/ENGINEERING_AUDIT.md`.
