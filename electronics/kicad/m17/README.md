# Atlas M17 — Integrated USB 2.0 HS / input protection draft

**Engineering draft. Not approved for fabrication, USB host attachment, or charging.**

M17 preserves the M16 core and microSD circuitry, adds GCT USB4105-GF-A, independent CC pull-downs, both orientations of USB data, TI TPD2EUSB30ADRTR low-capacitance TVS, the dedicated ESP32-P4 high-speed USB pad connection (49 DM, 50 DP), and the USB PHY supply on pad 51 with 0-ohm feed plus 10 nF, 100 nF and 4.7 uF bypass. The 1 MΩ DP pull-down is DNP for the P4X rev3+ target. See [Espressif guidance](https://docs.espressif.com/projects/esp-hardware-design-guidelines/en/latest/esp32p4/schematic-checklist-esp32p4.html).

## Input protection (isolated test-output study)
TPS259530DSGR is selected as a 5.7 V nominal-clamp, latch-off variant. Pin map follows [TI SLVSE57C](https://www.ti.com/lit/ds/symlink/tps2595.pdf), section 6. 4.42 kΩ ILM has a characterized 0.46–0.52 A range, so **it is not proof of a compliant 500 mA USB sink**. 100k/39k UVLO divider gives approximately 4.28 V nominal rising threshold (tolerances, actual input droop and behavior not yet measured). 3.3 nF dVdt capacitor and nominal input/output bypass are initial draft values. OUT only reaches J5, output bypass and DNP status pullup. Neither raw nor protected VBUS directly powers SYS_3V3 or any cell. External regulated 3.3 V remains the separate M16 test supply.

Do not connect a real host or battery: source current advertisement/detection, VBUS voltage monitor and power-off isolation, VBUS transient clamp, overvoltage/thermal behavior, reverse blocking, charger and final downstream regulator remain unresolved. FLT pullup intentionally DNP; not an operational status circuit. The data TVS protects DP/DM only, not CC or VBUS. USB 90-ohm differential impedance, return paths, layout, EMI and ESD compliance must be engineered and physically tested.

## Files
- `atlas_m17_core_usb.kicad_sch` (integrated actual native schematic)
- `core_usb_design.json` (88 physical component entries and exact net intent)
- `validate_usb.py` (checks actual exported netlist against M16 vendor pad map, USB orientation and supply isolation)
- [CI run](https://github.com/palcchi/atlas-terra/actions/runs/48297527378) (review conclusion and reports, including candidate footprint pin sets). The KiCad GCT library footprint represents merged solder lands by pin aliases, which must be compared to GCT drawing before routing.
- [GCT manufacturer drawing](https://www.mouser.com/catalog/specsheets/Global_Connector_Technology_usb4105.pdf) rev B3, sheet 1; [TI data ESD datasheet](https://www.ti.com/lit/ds/symlink/tpd2eusb30.pdf), pin section.

**Still not complete:** battery/protected pack/NTC, charger, system regulator, USB current/attach policy, wireless, camera, display, audio, controls, final PCB routing, manufacturing package and STEP. Preserve accepted exterior. No SIM card; microSD remains included.

## Verified CI result
Run 48297527378 completed successfully. Native netlist: 266 connected physical nodes, 57 nets, 105 P4X pins, 88 physical component entries; no unassigned footprints. All library footprint pad-number sets matched. ERC: 0 errors, 96 warnings (recorded, not waived). This validates the draft graph and pad identity only, not layout or safe USB operation. [Native schematic SVG and reports](https://github.com/palcchi/atlas-terra/actions/runs/48297527378/artifacts/16280426988).
