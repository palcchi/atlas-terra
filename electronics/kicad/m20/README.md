# M20 — combined power architecture, isolated engineering draft

**Not for fabrication, energizing or attaching a battery.** Native combined schematic incorporates M17 core/USB, M18 regulator/gauge and M19 charger as one flat A0 sheet. 145 physical component entries. All seven new cross-block 0-ohm links are marked DNP in the actual schematic, preserving separate rails and buses. They are not installation instructions; no approved functional power chain yet. Previous source revisions retained.

- `atlas_m20_power_integration.kicad_sch`: native KiCad source.
- `integrated_power.json`: mapped unique physical references, pin/net intent, seven DNP boundaries and provenance.
- `validate_integration.py`: compares actual KiCad exported graph and checks real DNP attributes, battery isolation, power key allocation.
- `firmware/power/atlas_power_key.c`: active-low input event policy (30ms debounce, short release, one-shot long shutdown request at 1500ms), test for startup held key and monotonic timer wrap. Input boolean means pressed; no real GPIO driver or rail switching yet. Shutdown event must not remove power before media/storage is quiesced.
- [M20 CI](https://github.com/palcchi/atlas-terra/actions/workflows/m20-power.yml).

## Electrical review
BQ25895 CE remains dependent on external pre-powered logic and is not hardware fail-safe; no battery connector. OTG low. All charger SYS, regulator VIN, system 3V3 and PMIC I2C bridges are unpopulated. No USB host connection or cell tests. Gauge has separate cell emulator input. P4 GPIO6/7 are candidate PMIC I2C, GPIO8 candidate power key, with local pullups; pin allocations are not frozen. Button header is not a mechanical switch choice or physical latch. A separate always-on latch and off-state leakage review remains required; firmware cannot turn a completely unpowered processor back on.

[TPS63070 datasheet](https://www.ti.com/lit/ds/symlink/tps63070.pdf), RNM0015A example board layout pages 39–41, shows nonstandard mask-defined power lands (7–13), shared VIN/VOUT copper and stencil requirements; footprint remains deliberately unassigned rather than substituting generic QFN. [BQ25895 datasheet](https://www.ti.com/lit/ds/symlink/bq25895.pdf), section 6 confirms CE active-low and ILIM minimum supported setting. No pack SKU approved: require exact supplier drawing, protection, discharge and charge limits, temperature curve, connector and measured load. M18 assumption-only peak implies ~1.94A at 3V battery-side under 85% regulator efficiency, before transient and other losses. Not a pack specification or measured current.

## Blockers
Power chain integration and independent fail-safe CE, battery pack and NTC, hardware power latch, source policy, regulator footprint, measured voltage/current/thermal tests, complete multimedia peripheral circuits, hierarchical sheets, full placement/routing/DRC, manufacturing artifacts and STEP. No SIM; microSD unchanged. Accepted exterior not modified.

## Verification evidence
Run [48299935680](https://github.com/palcchi/atlas-terra/actions/runs/48299935680): 145 component entries, 432 connected physical nodes, 88 nets, seven DNP boundaries and key test passed. ERC found two duplicate GND power flag errors and 158 library warnings. Commit `68fcdb8` removed the two duplicate virtual GND flags without changing physical circuitry. Reverification: [48300104976](https://github.com/palcchi/atlas-terra/actions/runs/48300104976). Do not treat a pending rerun as a clean ERC or fabrication release.
