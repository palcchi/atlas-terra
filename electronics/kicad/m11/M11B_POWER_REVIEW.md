# Atlas Terra M11b — TI charger pinout and power headroom

Date 2026-12-09. **Status: EDA symbol survey + numeric feasibility audit; NOT a battery charger circuit or physical prototype.**

## Actual deliverables
- [TI BQ24074 KiCad pin-survey schematic](atlas_m11b_bq24074_pin_survey.kicad_sch): 16 numbered contacts plus exposed thermal pad, deliberately **all marked no-connect**. This locks part identity and pin functions before attempting a potentially unsafe charge circuit.
- [Manufacturer pin map](bq24074_pinmap.json) is transcribed from the **BQ24074** variant (not BQ24075 SYSOFF variant). Pin 15 is ITERM; 13 is IN; 12 ILIM; 16 ISET; 1 TS; 2 and 3 BAT; 10 and 11 OUT; 17 exposed pad.
- [Pin validator](validate_bq24074.py) reads a KiCad-exported netlist and verifies the entire actual symbol mapping plus absence of any powered connections.
- [System load assumptions](../../m11b_load_budget.json), [calculator](../../validate_m11b_power.py), [tests](../../tests/test_m11b_power.py). Inputs are explicit **engineering assumptions**, not supplier measurements.

## Why a power budget is required before choosing a battery or regulator
The calculator adds provisional 3.3 V currents for ESP32-S3/radio, LCD/backlight, camera, audio, microSD and companion MCU to produce an **arithmetic simultaneous upper-bound scenario**. It then estimates source input using an explicitly assumed 85% conversion efficiency. It is not an oscilloscope trace and it does not establish any measured battery endurance, power-on peak, USB compliance or worst-case thermal behavior.

**A 500 mA USB 5 V source provides only a nominal 2.5 W input budget.** Full subsystem peak under the deliberately conservative assumptions exceeds that budget; battery supplementation / staged load management / correctly advertised higher-current source are design options, **not existing features**. Actual Type-C CC/current detection, source rating, cable loss, charge allocation and separate camera rail efficiency remain unresolved. BQ24074's OUT is approximately 4.4 V when on input power and needs real downstream regulators; do not feed it directly to a 3.3 V module.

**Charger risks:** TI BQ24074 is a 4.2 V one-cell linear PowerPath charger with TS temperature input and no SYSOFF. To make a real circuit we need actual CE, EN1/EN2, ILIM, ISET, ITERM and TMR connections, input/OUT/BAT decoupling, suitable thermistor, a **supplier-verified protected cell**, ESD, USB sink policy, hardware power gating and thermal copper. Pin-survey has **no capacitors or charger power nets**, intentionally.

## Remaining gates
1. Select a **verified** 3.3 V regulator capable of measured system transients (TPS63031 remains unapproved).
2. Pick a purchased protected battery and NTC; validate dimensions, voltage curve, charge current/thermal and peak discharge.
3. Resolve GCT USB4105 exact footprint and fully protected input stage, with shell and mechanical mating.
4. Implement and separately review full BQ24074 reference-based schematic; measured USB-powered subsystem before any battery.
5. Run complete KiCad ERC/DRC after all components and footprints are assigned, then physical build and power-on/thermal tests.

Official manufacturer references: [TI BQ24074 datasheet](https://www.ti.com/lit/ds/symlink/bq24074.pdf), [GCT USB4105 mechanical drawing](https://prod-parts-data.s3.amazonaws.com/USB4105-GF-A/datasheet/1_USB4105-GF-A-GCT-datasheet-166929323.pdf).
