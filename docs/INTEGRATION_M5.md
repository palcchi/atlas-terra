# Atlas M5 — accountable mechanical and electrical integration

Date: 2026-12-09. Status: **blocked for fabrication**, despite passing automated *code* tests.

## Verified sources and measurements
- Existing design target: 62 x 104 x 15.5 mm, **not a measured Figma dimension**.
- With two hypothetical 2.0 mm face walls, total straight-through nominal cavity thickness = **11.5 mm**. This does NOT establish free depth at a specific point; local bosses, ribs, gasket and recesses reduce it.
- [Espressif ESP32-S3-WROOM-1 datasheet](https://documentation.espressif.com/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf): module nominal 18 x 25.5 x 3.1 mm; antenna PCB keepout and actual pinmux still needed.
- [Waveshare LCD 1.69 inch documentation](https://www.waveshare.com/wiki/1.69inch_LCD_Module): breakout outline 31.5 x 39 mm; active region 27.972 x 32.634 mm; SPI/ST7789V2; **does not currently match opening**.
- [TI BQ24074 product page](https://www.ti.com/product/BQ24074): 3 x 3 mm IC supports one-cell charging and power-path, **not** a full safe charger implementation.

## Minimum physical assembly breakdown
1. Exterior front face / display window + gasket / backer.
2. Display panel + interface flex / optional custom daughterboard.
3. Midframe containing antenna keepout, PCB pillars and separately serviceable thin scroll wheel assembly.
4. Mounted main PCB (processor module, charger circuit, regulators, ESD and connectors); FPC strain relief before camera hinge.
5. Battery (approved supplier protected cell and NTC), compression-limited cushion/retainer, not improvised cells.
6. Speaker with sealed pocket and grille; microphone with acoustic port.
7. Camera head on rotating carrier; independent positive stops, bearing and pin; dynamic flex routed away from pinch points.
8. Removable rear face and actual fasteners. Verify assembly order and tool access.

These are intended subassemblies, **not existing geometry**. An exploded rendering must derive from the same physical part identities and transforms as assembled state, rather than a separate bespoke illustration.

## Electrical function and return path
```
USB-C VBUS -> source/CC and ESD protections -> charger IN
USB-C GND --------------------------------------> board GND
Protected 1S pack + NTC <-----------------------> charger BAT/TS (exact connections per validated schematic)
charger OUT -> regulated system power rails -> ESP32-S3, panel + backlight, camera, audio
Each subsystem load ----------------------------> board return / ground plane
MCU GPIO/SPI -> LCD, SD, wheel and controls (exact multiplexing unassigned)
MCU camera interface -> stationary connector -> hinge-rated moving flex -> camera module
MCU audio interface -> amplifier -> speaker; microphone -> MCU signal input
```
Power path must handle running from USB, charging, battery alone and brownout events. Charger current, rail sequencing, thermal copper and worst-case peak load **cannot be fixed** before real part numbers and testing. Do not connect a lithium cell on unreviewed hardware.

## Critical design decisions
- Keep iPod-size **ergonomics** and Figma look; do not copy iPod exterior.
- The LCD module currently has an active-area mismatch with front opening; select an appropriate bare panel or revise mask only after comparing Figma.
- For initial camera bench tests, use a camera on a static harness. Do not exercise a hinge with an ordinary unknown FPC and claim cycle life.
- Buy sensor, processor, charger, speaker/mic, encoder and protected cell; custom manufacture carrier, housing, main PCB, brackets and qualified flex as appropriate.
- No SIM / LTE / cellular.

## Testable gate
`python3 electronics/validate_m5.py` reads `electronics/m5_evidence.json`. Unknown full stack dimensions, supplier parts, 3D placement, hinge bend radius, peak battery draw, ERC or DRC cause explicit **BLOCKED** entries. Unblocking these software checks only progresses to **REQUIRES_PHYSICAL_VALIDATION**, never automatic production approval.

## What M5 has not achieved
No parametric external enclosure matched to Figma in millimeters, hinge sweep against full shell, exact camera FPC SKU, completed schematic/PCB routing, ESD/thermal review, or physical assembly measurements. The 3D viewer and M1 block study remain illustrative.

## Next executable bench gates
- E1: choose supplier LCD with drawing, wire SPI and render faithful radial menu on screen.
- E2: demonstrate shutter capture to microSD using a specific supported camera module (stationary first).
- E3: select and test thin encoder mechanics, push switch, detent direction and wear.
- E4: measure simultaneous load and choose protected battery and charger circuit.
- E5: create actual KiCad symbols/footprints, circuit/ERC and routed board/DRC after the above.
