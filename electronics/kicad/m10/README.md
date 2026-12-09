# Atlas M10 — KiCad EDA entry-point (2026-12-09)

## Deliverables, explicitly DRAFT
- `atlas_m10_usb5v.kicad_sch`: **native KiCad schematic** of only the USB 5 V interface abstraction and separate CC1/CC2 5.1 kΩ pull-down resistor legs to GND. **The VBUS pin is intentionally marked no-connect to prevent any unprotected supply output.** J1 is a **deliberately abstract 4-pin electrical symbol**, NOT a physical USB-C connector. It has no selected footprint and does not replicate the duplicated USB-C VBUS/GND pins, D+/D-, shield, or assembly protection.
- `atlas_m10_board.kicad_pcb`: **native KiCad board outline study** 46 × 40 mm, 1.6 mm nominal board thickness and two *nonmanufacturing* display/processor envelope rectangles. No footprints, holes, routed copper, power planes, Gerbers or assembly drawings are provided.
- `.github/workflows/kicad-m10.yml`: KiCad CLI parsing, schematic netlist export, ERC report, PCB outline SVG, DRC report. This is a **parser/review gate**; reports must be read and warnings must be fixed before a release. No approval comes from merely running commands.

## Electrical safety and fabrication restrictions
**Do NOT order or connect this schematic to a battery, USB port or processor.** These files are geometry/electrical source skeletons only, not a safe power supply or complete USB-C device.

The physical USB-C circuit must be designed with the *exact manufacturer receptacle and footprint*, confirmed CC1/CC2 Rd = 5.1 kΩ ± tolerance and rating, correct duplicate A/B VBUS/GND/shield routing, ESD/TVS, fuse/current limit, correct power-path charger and system rails. USB PD and data are not designed. No 5 V power output is provided; **VBUS is intentionally not connected** until input protection and a physical connector have been specified. USB-C source voltage/current behavior must be verified by actual measurements.

The charger part candidate BQ24074 is not a completed safe battery design. Missing: TS/NTC, protected 1S pouch battery, charge-current programming, SYS load-switch, power dissipation, ground and ESD return, back-power conditions, dedicated regulated sensor rails, rail enable sequencing and load budget. No fabrication release until all are specified and tested.

## Mechanical constraints
Exterior target 62 × 104 × 15.5 mm provisional. Maximum main PCB zone 46 × 40 mm is an *unmeasured planar concept*, not a PCB which has been proven to fit. Specific connectors/FPC locations, antenna keep-out, module overlap, assembly fasteners and stack depth are unverified. PCB shape and enclosure silhouette cannot be frozen until Figma scaling and actual packages are measured.

## How to review
Use KiCad 9 or any version accepting the saved file format, and the official CLI:
```sh
kicad-cli sch export netlist -o /tmp/atlas_m10.net electronics/kicad/m10/atlas_m10_usb5v.kicad_sch
kicad-cli sch erc -o /tmp/atlas_m10_erc.rpt electronics/kicad/m10/atlas_m10_usb5v.kicad_sch
kicad-cli pcb drc -o /tmp/atlas_m10_drc.rpt electronics/kicad/m10/atlas_m10_board.kicad_pcb
```
CI now checks the actual exported KiCad CC net relationships and requires **zero KiCad ERC errors**, while reporting any symbol-library warnings. Current CI installs distro KiCad. If its supported file-version differs, upgrade CI to KiCad 9 package or save with compatible syntax—do not treat a parser-version failure as electrical test success.

## Acceptance gates for next increment
1. Replace J1 abstract interface with exact manufactured USB-C receptacle symbol/footprint and connect all valid pins.
2. Complete, verify and ERC-review input protection / charger / battery and regulated rails against OEM datasheets.
3. Build full KiCad actual-schematic with ESP32-S3/ATtiny, control protocol, I2S, camera, microSD and LCD connectors, proper firmware mapping, and testpoints.
4. Select real packages with 3D bodies; place into the 46 × 40 mm board limit and re-run mechanical overlap.
5. Run DRC with proper fabrication stackup and independently review electric power/ESD and lithium safety.
6. Verify a USB-only functional board first; test charging later under controlled conditions.

## Last verified GitHub CI
[KiCad run #16](https://github.com/palcchi/atlas-terra/actions/runs/48285032060) **passed** on 2026-12-09 using KiCad 9.0.8. Confirmed: netlist exports, automated CC1/CC2/GND connectivity check passes, VBUS intentionally has no connection, ERC has **0 errors / 3 remaining warnings**, board outline SVG exports, and empty-board DRC reports **0 violations**. Power safety evidence tests pass while returning **BLOCKED** as designed.

**Remaining three ERC warnings**: custom `Atlas` symbol library is not included in the CLI symbol library configuration even though the symbols are embedded and the local library files are committed. These warnings require library table/project configuration review. A zero-error draft is not an approved electrical design, and the 0 DRC count does not validate unrouted copper/footprints.
