# Atlas M11 — Exact USB-C contact study & power part selection

**Engineering status:** candidate manufacturer connector with a real-contact KiCad schematic and machine-audited **unpowered** CC network; **NOT** a finished charger or routed manufacturable board. Date: 2026-12-09.

## Scope delivered
- `atlas_m11_usb_c_sink.kicad_sch` — native KiCad file, new manufacturer-mapped **GCT USB4105-GF-A** USB 2.0 connector, showing 16 individual contacts **A1,A4,A5,A6,A7,A8,A9,A12,B1,B4,B5,B6,B7,B8,B9,B12** and abstract shield, with two distinct 5.1 kΩ CC pull-down resistors.
- `validate_usb_c.py` — reads KiCad **exported netlist**; checks CC1=A5 to R1, CC2=B5 to R2, common ground terminals to resistor returns, and ensures VBUS, data, SBU and unapproved shield are **NOT connected**. A passing check means **no USB voltage is supplied to other components**.
- `electronics/m11_components.json` — source-backed candidate GCT connector, TI BQ24074 charger, and TI TPS63031 regulator assessment. TPS63031 is explicitly **not approved** pending current/thermal measurements, especially in boost mode.
- `.github/workflows/kicad-m11.yml` — KiCad export, netlist checks and ERC report artifact. ERC warnings must be reviewed; no Gerber generation here.

## Official supplier references
- [GCT USB4105 drawing supplied via Mouser](https://www.mouser.com/datasheet/2/837/Global_Connector_Technology_usb4105-3106202.pdf): USB 2.0 16 electrical contacts; A5 CC1, B5 CC2; A4/A9/B4/B9 VBUS; A1/A12/B1/B12 GND; D+ A6/B6, D- A7/B7. **Confirm precise USB4105-GF-A connector revision, shell stakes, mating depth and stencil/land pattern against the actual purchased part**.
- [TI BQ24074](https://www.ti.com/product/BQ24074): 3 × 3 mm 16-pin PowerPath linear 1S charger, NTC monitoring, USB current constraints; this *does not* include cell pack protection, true hard off or finished safe design. BQ24075/79 include SYSOFF but BQ24074 **does not**.
- [TI TPS63031](https://www.ti.com/product/TPS63031): fixed 3.3 V buck-boost with 1 A switches, supplier states up to ~500 mA output in boost mode under specified conditions; insufficient evidence for all Atlas worst-case simultaneous loads.

## Explicitly unimplemented
- KiCad footprint for connector: manufacturer candidate **named**, but footprint dimensions/pad mapping and 3D geometry **not yet validated or assigned**. Do not order PCB based on this.
- Connector VBUS is intentionally no-connect. D+/D-, SBU and shield are also no-connect in the *study*. This would be unacceptable as a complete connected Atlas design without further electrical/ESD review.
- USB 5 V current protection, CC/detection current policy, ESD diodes, charger input, charger resistor/TS networks, 1S protected pouch cell with NTC and safety/thermal review.
- Main processor/ATtiny, audio, camera, microSD, display and physical button circuits and board routing.
- The 46 × 40 mm provisional main board outline is not currently a routed/populated board. Reuse M10 enclosure study as a dimensional **target**, not validated fit.
- Mechanical mating clearance for the selected connector, solder mask, USB insertion/retention strength and enclosure service access not checked.

## Physical prototype release gates
1. Independently confirm drawing revision and physical package for purchased GCT USB4105-GF-A.
2. Create/assign actual KiCad footprint, check pin/pad map, shell retention and enclosure position, and validate against manufacturer dimensions.
3. Design USB protection and a true 5 V low-voltage **USB-only** bring-up option separately from the battery charger.
4. Draw full BQ24074 schematic using exact datasheet: CE, EN1/EN2, ILIM, ISET, ITERM, TS/NTC, input/output caps and thermal land; no guessed resistor values.
5. Select a protected Li-ion battery pack and regulator by real load calculation; check running and charging simultaneously before connecting any cell.
6. Combine power, ESP32-S3/companion, LCD, camera, microSD, microphone and amplifier in linked KiCad schematic and custom PCB with ERC/DRC, full mechanical assembly and physical tests.

Do **not** use M11 file to order PCB, connect USB power to the prototype assembly, or charge a battery.

## CI evidence (2026-12-09)
The first GitHub Actions KiCad audit succeeded: [run #1](https://github.com/palcchi/atlas-terra/actions/runs/48288384458). It exported an actual KiCad netlist and validated the independent CC pull-downs, four GND contacts, all other contacts safely **unconnected**. Result: `PASS_UNPOWERED_CC_ONLY` with no netlist connectivity errors. KiCad ERC reported **0 errors, 3 library-registration warnings**; these are not fabrication approvals. A later CI change enforces zero ERC errors explicitly. The only electrical connections are CC-to-GND study nets.
