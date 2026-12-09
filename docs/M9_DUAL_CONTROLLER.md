# Atlas Terra M9 — Dual-controller electrical architecture (2026-12-09)

**Status:** a checked logical design and executable *transport protocol*, not fabricated hardware, approved electrical schematic, or bench proof.

## Root problem and architectural decision
M8 assigned all 27 conservatively available ESP32-S3 GPIO with octal PSRAM, yet omitted an I2S microphone data input and PMIC status line. Putting a mechanical wheel and every button directly on the ESP32-S3 is inefficient for a camera/music handheld.

M9 proposes a **small companion MCU on I2C** to decode the encoder and scan wheel press, D-pad, shutter, Terra, and select keys. The main ESP32-S3 retains camera DVP, 280x240 LCD SPI, microSD SPI, I2S audio, Wi-Fi and USB.
Microchip [ATtiny1616](https://www.microchip.com/en-us/product/ATtiny1616) is an **in-production** 20-pin family candidate; choose exact package, 3.3 V operating point and design a TWI **slave** plus UPDI manufacturing/programming header before approval. **No ATtiny firmware or physical connector is implemented yet.**

## GPIO allocation change (M8 -> M9)
| Main ESP32-S3 pin | M8 | M9 |
| --- | --- | --- |
| GPIO4 | Wheel quadrature A | Audio standard I2S DIN (digital microphone) |
| GPIO5 | Wheel quadrature B | PMIC / charger status input (optional during running) |
| GPIO6 | Shared SCCB and button expander SDA | SCCB + companion TWI SDA (conditional) |
| GPIO7 | Shared SCCB and button expander SCL | SCCB + companion TWI SCL (conditional) |
| GPIO42 | I2S BCLK | I2S BCLK |
| GPIO47 | I2S WS | I2S WS |
| GPIO48 | I2S DOUT | I2S DOUT |

All main-SoC GPIO are still assigned; there is **no spare** conservative GPIO. But the microphone-input signal and power-status signal now each have an allocation. **Having a GPIO assignment does not prove electrical compatibility or functioning firmware.**

Pin inventory and logic check:
- [M9 complete candidate net assignments](../electronics/m9_pinplan.json)
- [M9 automated pin validator](../electronics/validate_m9.py)
- [M9 regression tests](../electronics/tests/test_m9.py)

## Main control board vs custom companion board
**Main board:** ESP32-S3-WROOM with PSRAM, LCD connector/carrier, USB-C input protection, dedicated charger and regulators, camera connector with distinct sensor voltage rails, microSD, audio amp, microphone interface, I2C companion connector, antenna keepout and accessible programming ports.

**Companion board:** one small ATtiny1616 (conditional) + wheel encoder A/B/press, D-pad and front buttons + I2C pull-ups/address provisioning + ESD/debounce + UPDI programming and power/ground. Could be integrated on main PCB if stacked height and antenna allow. Actual mechanical wheel actuation still requires a real encoder SKU and measured geometry.

**Packet contract (real portable C implementation):** [atlas_control_protocol.c](../firmware/companion/atlas_control_protocol.c). 8 bytes:
- Byte 0 = 0xA7 magic
- Byte 1 = protocol version 1
- Byte 2 = rolling sequence number
- Byte 3 = signed int8 wheel delta
- Bytes 4-5 = little-endian button bits
- Byte 6 = status flags
- Byte 7 = CRC-8 polynomial 0x07 over bytes 0-6

Host tests verify encode/decode, version and checksum corruption detection. **No I2C driver, recovery handling, packet queue or actual ATtiny firmware exists yet.** Polling interval, saturation, button debounce, timeouts and updates while sleeping are unresolved. A power-key event bit is *informational only* and cannot independently latch the device on from fully off.

## Crucial independent power design
BQ24074 remains only a **candidate charger and PowerPath IC** ([TI](https://www.ti.com/product/BQ24074)). Its pin/function selection is **not interchangeable** with BQ24075/79, which have a dedicated SYSOFF feature. Do not call an ESP32 GPIO + BQ24074 an implemented hard power switch.

Required future power schematic sections:
1. USB-C 5 V sink CC1/CC2 resistor selection, ESD and input current limit.
2. Proper one-cell protected pouch + NTC + supplier charge voltage, TS thermistor and thermal design.
3. Charger output to system rail, a separately rated latching load switch or approved PMIC enable that can be pressed when ESP32 is unpowered.
4. Controlled enable/disable with brownout and safe data shutdown. Ensure power switch and charger do not back-power GPIO.
5. Correct rail regulators, camera DVDD/AVDD/DOVDD, full power/current/thermal budget and actual voltage measurements.
6. Verify charging with system running, USB detach, zero battery, brownout, shutdown and fault conditions.

Manufacturer sources:
- [ESP-IDF I2S full-duplex](https://docs.espressif.com/projects/esp-idf/en/stable/esp32s3/api-reference/peripherals/i2s.html): standard full duplex shares BCLK and WS between TX/RX.
- [Microchip ATtiny1616](https://www.microchip.com/en-us/product/ATtiny1616): candidate controller.
- [TI BQ24074](https://www.ti.com/product/BQ24074): charger power path + NTC, NOT complete product battery design.

## Proof and fabrication release blockers
- [x] M9 candidate GPIO plan includes I2S DIN and PMIC status.
- [x] Logical pin-sharing/unsafe GPIO unit tests.
- [x] Transport-neutral CRC-protected 8-byte input protocol with C tests.
- [ ] Selected exact companion MCU SKU/package and its GPIO/wheel/button pin matrix.
- [ ] Actual I2C/TWI slave firmware (with encoder and debounced keys) + ESP32 I2C master driver; combined-camera SCCB interoperability testing.
- [ ] Named microphones, speaker amplifier and codec interfaces, electrical supply and I2S loopback bench.
- [ ] Independent physical power-on latch/load switch, charger/rail schematic + measured current.
- [ ] Camera sensor supply and exact FPC part, hinge dynamic bend/retention and collision tests.
- [ ] Complete KiCad project with ERC, 3D PCB-to-casing clearance, DRC, Gerber, BOM and manufacturing test pads.
- [ ] USB-powered board integration with LCD + camera + microSD + audio/encoder simultaneous workload.

**This phase cannot be called production or physical prototype complete.** The source and plan are preserved for the next engineering review; no one should fabricate a PCB based solely on the M9 JSON signal map.
