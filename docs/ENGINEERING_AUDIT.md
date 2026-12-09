# Atlas Terra engineering audit — 2026-12-09

Status: **concept / interactive 3D**, not a fabricated or validated handheld prototype.

## Confirmed repository inventory
- `assets/models/atlas.blend`: editable Blender scene reconstructed from GLB; **not** dimensioned manufacturing CAD.
- `assets/models/atlas.glb`: canonical portfolio visual and camera flip animation.
- `assets/reference/`: Figma design board, front, back, side and prototype references.
- `viewer.js`: Three.js viewer; camera hinge animation, white Home LCD, rotating Terra / Camera / Music / Album menu, wheel interaction, callouts and fallback.
- `docs/PRODUCT.md`, `docs/ROADMAP.md`, `docs/VIEWER.md`: design intentions and maintenance notes.

## Feature reality check
| Feature | Current evidence | Physical readiness |
| --- | --- | --- |
| Exterior shell and controls | 3D meshes, Blender and GLB | No dimensional, tolerance or material validation |
| Thin left orange scroll wheel | Mesh and browser input | No selected encoder, bearing, switch or detent prototype |
| Reversible 180-degree camera | Animated pivot | No hinge stops, bearing, flex-cable lifetime or collision test |
| Atlas radial OS | Browser canvas display/menu | No embedded screen driver or app firmware |
| Camera photo capture | Concept only | Sensor, lens, connector, storage and ISP not validated |
| Music and speaker | Concept only | Audio chain, codec/amp, file decode and speaker not validated |
| Terra push-to-talk | Concept only | Microphone driver, recognition and command pipeline not built |
| USB-C | Exterior mesh | No charger, USB protection, power-path or physical PCB |
| Battery | Intended | No selected approved pack or power/thermal budget |
| Wi-Fi connectivity | Planned | No radio validation, antenna keep-out or software |
| SIM/cellular | Removed from V1 scope | No modem, SIM, antennas or cellular data plan |
| PCB / enclosure fabrication | No KiCad/STEP/Gerber | Not ready for fabrication |

## Decision log
- D-001: **No SIM card or cellular modem** in Atlas V1. No SIM tray or cellular antenna is to be added. Online features, if feasible, use Wi-Fi; offline MP3, photos and local controls come first.
- D-002: Preserve **accepted Figma exterior** and current baseline 3D; engineering geometry goes underneath it. Do not silently reshape the device to fit electronics.
- D-003: Assembled and exploded views must derive from the **same named physical assembly**, with verified transforms, not a separate visual-only model.
- D-004: The left wheel is intended to be **thin like a mouse scroll wheel**, with rotation plus a press/click function. Final dimensions only after available encoder and mechanical stack are checked.
- D-005: Single flip camera is a target, not proof of feasibility. Validate 0–180 degree swept clearance, stops, axle retention and dynamic flex bend/fatigue.
- D-006: ESP32-S3 is a **candidate evaluation platform**, not a final SoC selection; video streaming, simultaneous peripherals and codec performance must be benchmarked.
- D-007: Battery charging, power rails and antenna design require independent electrical design reviews and bench tests before plugging in a cell.

## Required engineering evidence before fabrication
1. Accept front / back / side silhouette against Figma and freeze a scaled master reference.
2. Establish common CAD coordinate frame, part envelopes, fastener type, assembly datums and tolerance assumptions.
3. Produce enclosure CAD and collision-free mechanical motion study.
4. Identify exact purchasable LCD, camera, battery pack, wheel encoder, speaker, microphone, USB-C and SoC modules.
5. Calculate peak / idle current, charging / battery power-path and thermal design.
6. Produce real KiCad schematic, footprints and routed PCB, pass ERC and DRC; independently inspect USB and battery protection.
7. Export real fabrication files only after pin mapping, datasheets, physical fit and ERC/DRC are checked.
8. Prototype and measure battery temperature, radio, camera flex and button / hinge mechanical lifetime.

## Explicit limitations of this audit
This review checks the GitHub file tree and text content, **not** a Blender mesh-level tolerance test, verified schematic, or actual hardware. No STEP, Gerber, physical assembly, or working firmware is claimed.
