# Atlas

Atlas is an industrial design concept for an iPod-sized device that brings a camera, music playback, and the Terra assistant into a pocket form. Its design study asks how a small number of distinct physical controls can cover those actions. **Atlas** is the product name, **Terra** is the assistant, and **atlas-terra** is the repository.

- [Live engineering preview — camera hinge, animated teardown and PCB copper inspection](https://palcchi.github.io/atlas-terra/engineering-m20.html)
- [Compact mainboard KiCad project](electronics/kicad/m23/) and [populated STEP assembly](assets/engineering/m23/atlas-populated-assembly.step.gz)
- [Portfolio case study](https://www.valliant.works/studycase/atlas)
- [Original Figma design](https://www.figma.com/design/wk9kOcwTPmuqGD1WT8W6J5/-1-Project?node-id=0-1)
- [Product brief, controls, and interaction states](docs/PRODUCT.md)
- [Asset inventory, viewer behavior, and maintenance](docs/VIEWER.md)
- [Open decisions and validation plan](docs/ROADMAP.md)


## Engineering prototype V1

Atlas is evolving from a visual study into a **physical-prototype engineering project**. The interactive 3D viewer remains the visual baseline; it is not evidence of a fabricated device. **SIM cards and cellular modems are excluded from V1**. Wi-Fi and offline-first camera/music features are the connectivity direction.

- [Engineering audit and current implementation status](docs/ENGINEERING_AUDIT.md)
- [Hardware V1 requirements, electrical concept and validation gates](docs/HARDWARE_V1.md)
- [Mechanical assembly hierarchy, hinge and wheel requirements](docs/MECHANICAL_V1.md)
- [M1 parametric internal packaging study](mechanical/m1/README.md) — assembled and exploded geometry generated from the same source; provisional dimensions only.
- [Executable ESP32-S3 controls firmware](firmware/README.md) — host-tested menu logic and USB-powered GPIO bench probe.
- [Physical electronics gate and manufacturer references](docs/PROTOTYPE_ELECTRONICS.md) — component candidates, wiring limits and remaining tests.
- [M2 make-or-buy / manufacturable component strategy](docs/MAKE_OR_BUY_M2.md) — selected vendor data, candidate fit checks, and release blockers.
- [M3 iPod-class dimensions & engineering blockers](docs/IPOD_SIZE_M3.md) — Apple-referenced 62 × 104 × 15.5 mm provisional packaging target; exterior GLB unchanged.
- [M4 camera and LCD sourcing gates](docs/DISPLAY_CAMERA_M4.md) — exact aperture conflict, physical module selection and hinge flex requirements.
- [M4 LCD active-area checker](electronics/check_display_m4.py) and [tests](electronics/tests/test_display_m4.py) — fail-closed 2D geometry study; not manufacturing approval.
- [M5 physical/electrical integration](docs/INTEGRATION_M5.md) — dimension and power-path architecture; explicit blockers before fabrication.
- [M6 ESP32-S3 LCD and wheel bench application](firmware/esp32s3_lcd/README.md) — actual SPI display driver source plus physical GPIO controls; not yet verified on a device.
- [M6 hardware verification status](docs/M6_LCD_STATUS.md) — original portrait display proof baseline.
- [M7 native radial Atlas OS](docs/M7_NATIVE_OS.md) — landscape LCD with angled black wheel-menu pills, orange selected app, tested GPIO encoder and CI-rendered UI previews; still not a physical proof.
- [M8 camera, microSD and GPIO integration](docs/M8_CAMERA_STORAGE_PINPLAN.md) — candidate full-device pin allocation with explicit missing microphone/power lines, testable JPEG storage, and ESP32-S3 capture-to-SD firmware prototype.
- [M9 dual-controller design](docs/M9_DUAL_CONTROLLER.md) — companion MCU candidate frees ESP32-S3 GPIO for microphone input and PMIC status; no fabricated PCB or slave firmware yet.
- [M10 KiCad-native PCB outline and USB 5 V CC schematic](electronics/kicad/m10/README.md) — EDA draft only; **abstract USB-C interface**, no charger or battery circuitry, ERC/DRC issues must be reviewed.
- [M11 manufacturer-grounded USB-C 16-contact schematic](electronics/kicad/m11/README.md) — real GCT pin mapping in KiCad, tested CC1/CC2 topology; VBUS is intentionally disconnected, no charger or routed board yet.
- [M11b TI BQ24074 KiCad pin survey and power feasibility](electronics/kicad/m11/M11B_POWER_REVIEW.md) — verified manufacturer pin numbers, software-tested 3.3 V power budget and explicit charger/battery blockers.
- [M11 component evidence](electronics/m11_components.json) — GCT USB4105, TI BQ24074, and power regulator load limitations.
- [M10 power safety evidence](electronics/m10_power_tree.json) and [automated blockers](electronics/validate_m10_power.py) — fail-closed charger, NTC, protected cell, power latch and supply rail gates.
- [M9 GPIO candidate](electronics/m9_pinplan.json), [validation](electronics/validate_m9.py), [CRC-protected control protocol](firmware/companion/atlas_control_protocol.c).
- [M8 GPIO source](electronics/m8_pinplan.json), [validator](electronics/validate_m8.py), [camera/SD application](firmware/esp32s3_camera_sd/main/main.c) and [photo file writer](firmware/storage/atlas_photo.c).
- [M5 evidence-gate checker](electronics/validate_m5.py) and [evidence inputs](electronics/m5_evidence.json) — generates a fail-closed manufacturing readiness report.
- [Machine-readable candidate inventory](electronics/component_candidates.json) with [2D envelope checker](electronics/check_candidates.py) (not proof of 3D fit).

### Current direction — M20 ESP32-P4X

- [M20 combined power schematic](electronics/kicad/m20/README.md) — 145 component entries, seven DNP isolation links and tested power-key intent; not a functional integrated supply.
- [M19 BQ25895 charger schematic and diagnostics](electronics/kicad/m19/README.md) — separate 22-component reference-derived charging circuit, no cell connector or approved charging operation; portable diagnostic firmware.
- [M18 system regulator and fuel gauge](electronics/kicad/m18/README.md) — isolated reference-based TPS63070 3.3 V and MAX17048 circuits; tested read-only gauge code, no battery/charger release.
- [M17 USB high-speed and input protection draft](electronics/kicad/m17/README.md) — 88-component integrated P4X core + microSD + USB schematic; separate eFuse test output, no charging release.
- [M16 core schematic, official footprints and microSD engineering](electronics/kicad/m16/README.md) — actual KiCad core and storage circuits with netlist/footprint checks, 4-layer unrouted placement generation and CI evidence.
- [M15 ESP32-P4 firmware](firmware/esp32p4_atlas/) — native renderer build passes; panel and physical performance not tested.
- [M16 P4 SDMMC probe](firmware/esp32p4_sd_probe/) — reference-board read-only storage probe builds; real card and final mainboard untested.
- [ESP32-P4 camera shutter](firmware/esp32p4_camera_sd/) — BOOT-triggered JPEG capture to microSD on the ESP32-P4 evaluation board. Physical acceptance tests are pending.

The compact board has 114 copper segments and nine vias. The [native PCB check](electronics/kicad/m23/README.md) records 192 unconnected items. The [assembly check](assets/engineering/case/packaging-fit.json) measures interference between the populated board and two display bodies. Power integration, complete routing, final panel and battery fit, and hardware testing are open. Fabrication release is blocked.

The [wide case study](mechanical/case/README.md#wider-case-with-the-original-display-aperture) preserves the display aperture around a sourced 3.5-inch panel. Its rigid-body study measures 0.780 mm clearance to the populated PCB at the selected position.

The [camera sweep](assets/engineering/m22/camera-sweep.json) checks the moving housing and optics against the exterior at 181 positions. A concentric relief gives the housing approximately 0.25 mm radial clearance to the fixed cap. The pin, bushing, camera flex and tolerance stack still need engineering. Select **Camera hinge** in the live preview to inspect the motion.

## Start detailing the model

Open [atlas.blend](assets/models/atlas.blend) in Blender 4.3 or later. It contains editable geometry, materials, packaged textures, hardware anchors, and the imported camera animation. This is a Blender scene reconstructed from the exported GLB. The project also includes the [canonical portfolio GLB](assets/models/atlas.glb) used by the live preview.

Use the [design board](assets/reference/atlas-design-board.png) and the separate front, rear, and side views in [assets/reference](assets/reference/) for shape review. Housing, wheel, and camera objects are individually editable. Preserve the named parts listed in [Viewer maintenance](docs/VIEWER.md) when you make a web export.

## Run the current viewer

From the repository root:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000/. The viewer is plain HTML, CSS, and JavaScript with a bundled Three.js runtime. The product spins automatically when motion is allowed. Drag to inspect it, use the callouts to focus on parts, and drag the orange wheel to browse the display menu. **Flip camera** plays the hinge animation. A poster and GLB download are available when WebGL cannot initialize.

The [archived offline viewer](archive/atlas-360-offline.html) is a self-contained earlier version. Download the raw HTML to open it as a local file. The root viewer is the version to maintain.

## Scope of this prototype

The 3D study demonstrates form, control placement, the radial display menu, and the camera hinge. Camera capture, audio playback, microphone input, and the Terra assistant are product intentions. The exact physical dimensions, engineering specifications, and original logo export are open items.

[Post-M20 engineering changes and validation](docs/POST-M20-ENGINEERING.md)
