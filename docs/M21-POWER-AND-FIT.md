# Atlas M21 power and packaging draft

## Native power-latch test board

The routed 20 × 17 mm KiCad board uses Analog Devices LTC2954ITS8-1. SYS_AON is a separate, already-valid source. A momentary active-low button drives PB. The active-high EN output is open-drain and uses a pull-up to SYS_AON. The board exports an open-drain interrupt intended to be pulled up by the switched controller rail. KILL senses switched 3.3 V through R2 and can be pulled low by a separate open-drain shutdown output. Firmware must flush media before that output is asserted. The 1 µF PDT capacitor is a nominal long-hold forced-off timing choice. The controller blanks KILL for 512 ms during startup and requires a valid sensed level afterward. As-built timing, rail ramp, leakage and shutdown behavior require bench tests with a current-limited battery emulator.

The native board uses the ADI TS8 pad pattern from LTC drawing 05-08-1637 Rev A. Its outline/3D-link basis is the KiCad TSOT-23-8 library footprint under the [KiCad library license](https://github.com/KiCad/kicad-footprints/blob/master/LICENSE.md). See the [LTC2954 data sheet](https://www.analog.com/media/en/technical-documentation/data-sheets/2954fb.pdf). This board is isolated. It does not join protected VBUS, charger SYS, regulator VIN and mainboard 3.3 V. The seven M20 links are still DNP. BQ25895 CE hardware default-off still requires an independent verified supply and a selected pack with a usable temperature-sense provision. The latch cannot validate the charger.

## Mainboard copper

C48 is rotated to put its VAUX terminal next to U6. The front-layer connection from U6 pin 3 to C48 pad 1 is routed with 0.20 mm copper in the normal KiCad board generator. The GND return and the switching, feedback and power planes remain part of the full-layout task. Local KiCad 10 holds at 159 DRC violations and decreases unconnected pads from 352 to 351. Passing the isolated latch DRC does not imply the mainboard is ready.

## Mechanical fit and power gate

The body envelope remains 62 × 104 × 15.5 mm. The STEP uses the unscaled 52 × 64 × 1.51 mm KiCad substrate and a Y datum of −15 mm. The candidate pack fits above the board. The protected LiPol LP503035, drawing FD_3855_10, gives 37 × 30.5 × 5.3 mm maximum. The proposed keep-out adds 1 mm across width and height and 0.8 mm in depth for mock-up. Its case-to-harness clearance is 0.6 mm. The battery reserve has 1.25 mm substrate clearance and 1.45 mm clearance to the display reserve in rigid CAD. Future swelling allowance must be qualified with the selected supplier. The harness volume is reserved, and connector mating plus actual cable routing remain open.

The LP503035 is qualified here for mechanical comparison only. The [pack drawing and electrical specifications](https://e2e.ti.com/cfs-file/__key/communityserver-discussions-components-files/196/LP503035-500mAh-with-JST-PHR_2D00_2.pdf) state 0.5 A maximum discharge and no NTC. The existing estimated worst case is 1.94 A. This pack cannot be released as the Atlas system supply. Fit of the complete population, bench headers, rotating camera, actual display, fastening, and final casing remain open. The preview preserves the original exterior reference separately from the dimensional study.
