# Physical electronics plan - Atlas V0

Status: **development-kit validation plan**, not a completed custom PCB.

## Manufacturer-supported component candidates
| Subsystem | Candidate | Vendor source | Verification needed |
| --- | --- | --- | --- |
| Core MCU/Wi-Fi | ESP32-S3-DevKitC-1 with ESP32-S3-WROOM module (exact PSRAM variant pending) | https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32s3/esp32-s3-devkitc-1/user_guide_v1.1.html | GPIO pinmux, module RAM, throughput, radio placement |
| One-cell charger/power path | TI BQ24074 | https://www.ti.com/product/BQ24074 | USB source limits, CC resistors, NTC, protected cell, thermal, charge current |
| Embedded GUI | LVGL / esp_lvgl_port | https://lvgl.io/docs/open/9.4/details/integration/chip_vendors/espressif/add_lvgl_to_esp32_idf_project.html | selected LCD, display interface/pins and frame rate |

No SIM, cellular modem or LTE antenna. Wi-Fi/network playback is a future feature after core offline music/photo works.

## First *real* laboratory milestone: input events
1. USB-power an ESP32-S3-DevKitC-1 through its standard port ONLY. Do not wire Li-ion battery to the GPIO or power pins.
2. Use encoder A=GPIO4, B=GPIO5, common to GND, encoder push=GPIO6 to GND; select=GPIO7, shutter=GPIO15 and Terra=GPIO16 buttons to GND. All are active-low with internal pullups. Check exact board revision and pinout beforehand.
3. Build `firmware/esp32s3/` using ESP-IDF and examine USB serial output when rotating the wheel and pressing the buttons.
4. Measure bounce and wheel direction with a real encoder; current 5 ms polling is not a production decoder.
5. Replace the lab pin map after selecting LCD, camera, microSD and I2S components. Keep USB, strapping and flash/PSRAM reservation in mind.

## Power tree and measurement requirements
```text
USB-C 5 V -> ESD/CC/input protection -> charger + power-path IC
                                              |-> protected 1S cell + NTC
                                              |-> regulators and switches
                                                      |-> 3V3 MCU/Wi-Fi
                                                      |-> LCD + backlight rail
                                                      |-> camera rail(s)
                                                      |-> audio amplifier rail
All loads must return to reviewed ground layout.
```
Required load measurements before battery sizing: MCU Wi-Fi TX peak, backlight full on, camera capture peak, speaker loud program peak, microSD write transient, standby power. All currents are TBD until selected component datasheets and bench measurements. Do not invent runtime or approve charger resistors yet.

## Current gate status
- [x] Host-built executable C menu/button input logic.
- [x] Host unit tests passed using strict compiler warnings.
- [x] ESP32-S3 GPIO input probe source authored.
- [ ] ESP-IDF target compiled.
- [ ] DevKit tested with real physical encoder/switches.
- [ ] Real LCD, camera, audio, storage, battery and connector part numbers.
- [ ] Schematic and KiCad PCB; ERC and DRC.
- [ ] Battery/charging electrical, thermal and mechanical safety review.
