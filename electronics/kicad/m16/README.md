# M16 — ESP32-P4X core and removable microSD engineering draft

**Not fabrication-ready.** M15 firmware and M16 storage firmware compile; the P4X core schematic is real KiCad EDA, not a complete Atlas mainboard.

## Evidence
- [M15 P4 firmware build](https://github.com/palcchi/atlas-terra/actions/runs/48292932813): success.
- [M16 SDMMC revised CI](https://github.com/palcchi/atlas-terra/actions/runs/48294469222): actual netlist 51 connected nodes, 16 nets, 17 footprints; ERC 0 errors / 17 warnings; placement DRC 3 silkscreen warnings, 38 unconnected pads. Reference-board SDMMC probe compiled. No physical card test.
- [M16 revised core CI](https://github.com/palcchi/atlas-terra/actions/runs/48295546235): actual netlist 105-pad P4X, 205 connected physical nodes, 46 nets, 70 components; no unassigned footprints; all footprint pin-number sets matched. ERC 0 errors / 76 library registration warnings (not waived or considered clean).
- [M16 core placement CI](https://github.com/palcchi/atlas-terra/actions/runs/48295937810): successfully generated actual 46 × 40 mm, 4-layer PCB with 70 footprints and zero tracks; DRC reports 110 violations and 170 unconnected items. Default 0.20 mm clearance conflicts with fine-pitch pads (0.15 mm actual in examples); do not waive clearance without fabricator capability and full rule review. [Artifact bundle](https://github.com/palcchi/atlas-terra/actions/runs/48295937810/artifacts/16280271635). CI success means the report was generated, not that DRC passed.

## Open the engineering files
- `atlas_m16_p4x_core.kicad_sch`: integrated processor, flash, clock, core rail converter, reset/boot/debug, decoupling, removable SDMMC socket.
- `p4x_core_design.json`, `p4x_vendor_pinmap.json`: connectivity and source pin map.
- `AtlasVendor.pretty/`: Espressif official footprint, copied from KiCad library v3.2.0 with attribution and license.
- `atlas_m16_sdmmc.kicad_sch`, `sdmmc_design.json`: independent storage breakout.
- `place_p4x_core.py`, `place_sdmmc.py`: KiCad pcbnew footprint placement generators. Download actual board/SVG/reports from CI artifacts when generation succeeds.
- `firmware/esp32p4_sd_probe` (repository-root firmware directory): reference EV board 4-bit mount/list/unmount probe; does not format the card.

## Decisions and limitations
Core uses ESP32-P4NRW32X, 32 MB PSRAM candidate, 32 MB Winbond W25Q256JVFIQ flash, 40 MHz Epson FA-128, TLV62569DBVR core buck circuit following the Espressif rev3+ recommendation, and Hirose DM3AT-SF-PEJM5 removable microSD. The core buck is **not** the battery/system regulator. Bench 3.3 V input is a design assumption, not a validated supply. GPIO35/36 straps and load capacitors require board bring-up. The Hirose socket requires a real ejection clearance, insertion tolerance and ESD/power-sequencing design.

Remaining release blockers: complete regulated power/USB/battery/NTC/protection, wireless and antenna, LCD and camera module interfaces, audio, physical inputs, integrated device firmware, signal-integrity and thermal design, actual routing and clearance verification, mechanical fit, complete library registration, sourcing/tolerances and physical tests. No fabrication release, Gerber or STEP completeness claim. No SIM card. Canonical exterior unchanged.

Official core references: [Espressif hardware guidelines](https://docs.espressif.com/projects/esp-hardware-design-guidelines/en/latest/esp32p4/), [official footprint and symbol library](https://github.com/espressif/kicad-libraries/tree/3.2.0).
