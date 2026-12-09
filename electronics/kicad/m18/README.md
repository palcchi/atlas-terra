# M18 — System rail and battery monitoring

Status: isolated regulator and fuel gauge engineering draft, NOT a complete battery charger, approved supply, or fabrication package.

## Implemented
- `atlas_m18_regulator_gauge.kicad_sch`: TPS63070RNMR adjustable 3.3 V buck-boost stage, MAX17048G+T10 battery gauge, external bench headers, regulator manual enable jumper with pull-down. Both subsystems share GND only and are not tied to M17 USB/P4 nets.
- `regulator_gauge.json`: 24 component entries with pin maps and candidate footprints; TI RNM 15-pin footprint deliberately unassigned until its unusual power-pad layout is validated. MAX17048 2x2 TDFN footprint candidate.
- `validate_power.py`: checks actual KiCad exported net graph and no connection to the M17 main supply or battery.
- `firmware/power/atlas_gauge.c`: portable read-only MAX17048 sample via injected I2C transfer; validates VERSION and voltage range, decodes 16-bit VCELL/SOC, invalidates samples on communication failure. No register writes or charging control. Test fixtures are synthetic and do not prove a physical I2C bus.

## System buck-boost
[TI TPS63070 SLVSC58B](https://www.ti.com/lit/ds/symlink/tps63070.pdf), page 3 pin map, page 16 Fig. 10 / Table 2 and p17 Table 4. 470k/150k nominal FB ratio gives 3.307 V. 1.5uH XFL4020; nominal input capacitance 30uF, output 76uF, auxiliary bypass 100nF. Capacitors based on reference BOM. Jumper J3 removed defaults EN and PS_SYNC low via 100k. This is **manual bench enable**, not a production momentary push-button latch. Check enable thresholds, feedback tolerance, DC bias, startup at minimum SYS voltage, peak current, noise, thermal margin, layout, reverse supply behavior, and rail off-state leakage before integrating. 2 A headline rating is conditional; not a verified Atlas output capability.

## Gauge
[Analog Devices MAX17048 rev7](https://www.analog.com/media/en/technical-documentation/data-sheets/max17048-max17049.pdf), p6 pinout, p10 register table. VCELL LSB 78.125uV, SOC LSB 1/256 percent. 100nF bypass; separate host rail pullups. Test with a current-limited cell emulator only; real cell model, temperature compensation, reset indicator handling, alert policy and off-state I2C isolation remain open.

## Charger selection gate
BQ24074 linear charger remains a prior candidate only. For P4X consider BQ25895 switch-mode power-path ([TI product](https://www.ti.com/product/BQ25895)); integrates input reverse-blocking FET, NTC temperature qualification, I2C and battery FET, but 4x4 mm package + inductor + routing + current control add space. Not chosen for release: USB default-current policy, protection compatibility, pack charge/discharge limits, hardware default-disable, NTC, thermal analysis, USB data arbitration, and system load are not verified. Do not configure boost/OTG or charge a cell from this study. No cell part number, pack certification, charge-current approval or runtime claim.

## CI
[M18 workflow](https://github.com/palcchi/atlas-terra/actions/workflows/m18-power.yml) checks portable firmware, actual schematic netlist and ERC. PCB and STEP not generated for M18. Prior M17 remains unchanged. No SIM; removable microSD retained. Canonical exterior preserved.

## P4X load worksheet
See [scenario inputs](../../m18_power_scenarios.json) and [calculator](../../validate_m18_budget.py). Provisional simultaneous load 1.5 A at 3.3 V is 4.95 W; assuming two 85% efficient conversion stages requires about 6.85 W / 1.37 A at 5 V. This exceeds the present M17 source path and is not a measured load. USB current negotiation, pack discharge and temperature limits and real transient measurements remain required. No runtime or battery capacity is claimed. 
