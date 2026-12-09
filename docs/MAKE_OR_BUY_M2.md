# Atlas M2 — real manufacturable parts strategy

Engineering status (2026-12-09): **supplier candidate and enclosure-envelope study**, NOT approved sourcing, electrical connection, or physical fit. Prioritize an exterior faithful to the accepted Figma model; do not alter it to fit a random dev board.

## Make or buy rules

| Assembly | Approach | Reason | Gate before claiming feasible |
| --- | --- | --- | --- |
| Exterior shell + midframe | **Make**: 3D-printed prototype or CNC | Atlas-specific form | mm reference scale, wall sections, fastener bosses, min feature size, realistic assembly order |
| Main PCB | **Make**: custom KiCad PCB, manufactured by board house | Fit exterior and connector layout | schematic ERC, layout DRC, impedance/power, solderability, board fit |
| Processor/RF | **Buy**: certified ESP32-S3 module first | Designing silicon and RF is unjustified for prototype | correct variant, RAM, pin allocation, antenna keep-out, simultaneous peripheral benchmark |
| LCD | **Buy** display; potentially **make** separate carrier/interconnect board | Making an LCD panel itself is not economical for V1 | match display **active area**, module mechanical outer envelope, driver bus and flex |
| Camera | **Buy** imaging module; **make** hinge carrier / connector flex | CMOS sensor custom design not realistic | specific SKU/module drawing; hinge stops; moving-FPC dynamic bend and cycle tests |
| Wheel | **Make** thin thumb tire, shaft, bracket; **buy** actual encoder/switch | Preserves user-approved mouse-wheel feel | real encoder footprint, pinout, hand force, cycle testing and no enclosure collision |
| USB-C | **Buy** standard connector + ESD, **make** PCB mounting | Standard interoperable port | 5 V sink CC1/CC2 resistors, ESD, proper footprint and insertion clearance |
| Charger | **Buy** BQ24074 IC; **make** supporting circuit | Safety and power path better use proven silicon | complete schematic, NTC, protect cell, input current, power/thermal bench measurements |
| Battery | **Buy** protected pouch pack with integrated NTC where possible | Never fabricate a loose lithium cell for V1 | authorized pack with datasheet, charging voltage, clearance and thermal test |
| Speaker/mic/audio | **Buy** transducers and audio IC; **make** gasket/enclosure | acoustic performance requires real parts | verified output power, enclosure leakage, sound and EMI tests |

## Actual sourced candidates and known dimensions
- Espressif ESP32-S3-WROOM-1 module is 18 ±0.2 mm wide, 25.5 ±0.2 mm tall, ~3.1 ±0.15 mm thick according to Espressif dimensions. Source: https://documentation.espressif.com/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf
- Waveshare 1.69-inch ST7789V2 SPI LCD breakout has a **31.5 × 39 mm module outline** and an **approximately 27.972 × 32.634 mm illuminated area**, 240 × 280 pixels. Source: https://www.waveshare.com/wiki/1.69inch_LCD_Module
- TI BQ24074 is a 3 × 3 mm (16-pin VQFN) one-cell power-path Li-ion charger **IC**; this is not the final circuit area. Source: https://www.ti.com/product/BQ24074
- Arducam OV2640 is a promising JPEG-capable 2 MP module family, but an exact flex configuration and dimensioned part number have **not** been selected. Source: https://www.arducam.com/2mp-ov2640-camera-module.html

## Fit audit interpretation
Run `python3 electronics/check_candidates.py`. It determines whether an individual outer **2D** candidate rectangle fits one temporary study zone in either permitted orientation and writes `electronics/candidate_fit_results.json`. A pass does **not** prove PCB placement, display visibility, thickness, antenna keep-out, cable routes, performance, or production readiness.

**Important discrepancy:** the temporary M1 screen opening is 42 × 34 mm, while the candidate LCD **active area** is only ~27.97 × 32.63 mm. An aperture larger than the active area exposes border/unused space and cannot be called a valid screen-stack fit. Treat display geometry as a mismatch requiring a new window/backer design, selection of another LCD, or measured Figma geometry. Also note current housing 65 × 108 × 19 mm is only a concept bounding box.

## Unresolved high-risk design decisions
1. Figma-approved exterior millimetre scale. This must come first.
2. Camera angle 0–180 with mechanical stops and physical movement of FPC through hinge; rigid animation insufficient.
3. Processor GPIO bandwidth/RAM for LCD SPI + OV2640 DVP + SD + I2S and Wi-Fi under real workloads.
4. A real protected battery pack plus NTC, thermal isolation and peak current. Charging circuit must not be guessed.
5. Wheel actual mechanical encoder dimensions, press force, detents and assembly constraints.
6. Mechanical exploded view from same final physical assembly; product CAD not current placeholder geometry.

## Manufacturing release gate
**Not authorized** until M3 CAD dimensions and tolerances, selected exact manufacturer parts, 3D mechanical clearance, schematic/ERC/DRC, thermal/power analysis, and real assembly test reports are available. Exports and visuals may be produced earlier as engineering drafts only. No SIM or cellular slot is included.
