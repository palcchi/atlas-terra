# M19 — BQ25895 charger engineering draft (no cell)

M19 adds an actual KiCad 24-pin BQ25895 plus exposed pad schematic, reference-based buck power stage, temperature network, and portable diagnostic driver. **No fabrication or energizing approval.** No real battery connector, charging control release, or USB host connection.

## Design evidence
- [TI BQ25895 SLUSC88C](https://www.ti.com/lit/ds/symlink/bq25895.pdf), Figure 6-1 / Table 6-1 (pages 4–5), Table 8-4, section 8.2.12, Figure 9-1 (page 49).
- 22 physical components. VBUS is isolated bench input, SYS isolated monitor output, BAT only local bypass with no connector; CE ties to a separate external logic rail (must be present before input power), OTG tied low, D+/D- not connected. **This is not an independently fail-safe CE circuit.**
- 2.2uH inductor, bootstrap capacitor, REGN bypass, input/PMID/SYS/BAT bypass and TS divider derived from reference circuit; capacitor effective capacitance and saturation/current/thermal ratings require selection and verification. 698-ohm ILIM candidate is not a guarantee of 500 mA USB compliance (KILIM tolerance and test conditions differ). No actual USB source detect or data arbitration.
- The default charge current (2.048 A) and voltage (4.208 V) are not necessarily appropriate for a selected pouch cell. Do not connect a battery. A cell-compatible hardware inhibit, independent pack protection, qualified NTC and source negotiation, startup/watchdog handling and physical tests are required.
- Generic RTW-like 4x4 QFN candidate footprint requires exact TI land-pattern review, paste aperture and thermal vias. Pad-number checks alone do not validate assembly.
- BQ25895 QON supports BATFET ship-mode exit and reset; not equivalent to the final user power button. M18 TPS63070 enable latch and regulator footprint remain unresolved.

## Code and verification
- `atlas_m19_charger.kicad_sch`, `charger_design.json`, `validate_charger.py`.
- `firmware/power/atlas_charger.c` and `firmware/tests/test_charger.c`: injected I2C read function, verifies product identification, reads status/config and both latched/current fault bytes. Reading REG0C consumes the latched state; it is not a power policy, not a hardware driver, and performs no writes.
- [M19 CI](https://github.com/palcchi/atlas-terra/actions/runs/48299190096) checks actual exported graph, candidate footprint numbers, ERC and unit tests.
- [M18 follow-up CI](https://github.com/palcchi/atlas-terra/actions/runs/48298652649) passed both jobs including budget calculation.

## Release gate
Before integrated mainboard power-on: qualified pack with dimensions and manufacturer current/voltage/temperature limits; protection circuit; safe hardware defaults; PMIC boot and fault policy; physically verified USB and thermal design; regulator transient and current proof; actual PCB routing and complete ERC/DRC. M17 and M18 remain separate until these are resolved. No SIM; microSD and canonical exterior unchanged.
