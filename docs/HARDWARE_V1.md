# Atlas Terra — physical prototype V1 requirements

**Goal:** a buildable, pocket-size offline-first camera/music handheld with Wi-Fi, a thin side encoder, an animated UI faithful to Figma, a 180-degree flip camera and basic Terra voice commands. Do not include SIM card, cellular modem, LTE antenna or cellular subscription.

## Functional priority
**Must**: power on/off, USB-C charging, battery, LCD/Home and radial menu, wheel rotate/press, raised D-pad, shutter, local photo save and Album, local MP3 playback, speaker / headphone strategy, microphone, push-to-talk and basic commands. **Should**: Wi-Fi synchronization or network music, Bluetooth LE accessory functions. **Later / deferred**: video streaming, cloud voice recognition, advanced games, cellular connectivity (excluded from V1, not a reserved design slot).

## Software / controls
- Home screen = white when idle; scroll wheel press opens/closes radial menu.
- Wheel rotation advances Terra → Camera → Music → Album, with wraparound.
- Shutter = capture; double-press to Home (debounce and double-click window must be defined).
- Lower front round button = Terra push-to-talk; D-pad = navigation; power key = sleep/wake/power.
- Keep screen orientation and visual composition tied to the original Figma artwork. Browser viewer is **not** device firmware.
- Local files stored on microSD or selected onboard storage; actual performance is pending selection.

## Initial system candidates — not approved BOM
| Block | First evaluation | What must be measured |
| --- | --- | --- |
| MCU / Wi-Fi | ESP32-S3 module with PSRAM | Simultaneous LCD, camera, MP3 decode, I2S, SD and Wi-Fi bandwidth, free pins, RAM |
| UI | LVGL on selected LCD | Physical interface, display power, frame latency and readability |
| Camera | Small supported sensor/module TBD | FPC route through hinge, optics clearance, frame rate, capture/write speed |
| Wheel | Ultra-thin shaft encoder + press mechanism TBD | Axial space, click travel, detents and press force |
| Music | microSD + digital audio output, amp and speaker TBD | Supported codecs, fidelity, battery draw and packaging |
| Terra | Microphone + on-device basic command matching TBD | Noise, latency, recognition accuracy; network option separate |
| Battery | Approved protected 1-cell pack TBD | Actual enclosure fit, NTC, peak current, runtime, thermal |
| Charging | USB-C 5 V + charger with power path (BQ24074 candidate) | Source current limit, USB-C CC resistors, ESD, heat and safe battery operation |
| USB-C data/audio | Decide only after codec/interface study | Do not claim analogue USB-C audio or PD without verified design |

### Candidate references
- Espressif ESP32-S3 datasheet: https://www.espressif.com/sites/default/files/documentation/esp32-s3_datasheet_en.pdf
- Espressif WROOM module information: https://www.espressif.com/en/products/modules
- TI BQ24074 datasheet and product details: https://www.ti.com/product/BQ24074

**Important:** This is a system architecture, **not** a connected schematic. Never place footprints or issue Gerbers from this page alone.

## Power and signal tree (design intent only)
```text
USB-C 5 V --> ESD / CC / input protection --> charger + power-path
                                               |--> protected 1S cell + NTC
                                               '--> SYS --> power switches / regulators
                                                          |--> 3V3 digital + radio
                                                          |--> LCD/backlight
                                                          |--> camera rail(s)
                                                          '--> audio amplifier
All rails --> common ground return subject to PCB layout / EMC review

MCU <--encoder click/phase, D-pad, shutter, Terra, power status
MCU --> LCD interface and backlight control
MCU <--> camera interface via moving hinge FPC
MCU <--> microSD storage
MCU <--> I2S / audio codec and speaker
MCU <-- microphone
MCU <--> integrated 2.4 GHz Wi-Fi radio and reserved antenna keep-out
```

## Prototyping gates
- G0: accepted physical silhouette and dimensions from Figma.
- G1: verified mechanical stack-up and envelope fit for REAL supplier modules.
- G2: breadboard / dev-kit proof: display + encoder + camera + audio + storage.
- G3: electrical schematic pin mapping, calculated power budget and safety review.
- G4: custom PCB ERC / DRC + board-to-case collision checks.
- G5: fabricated board, bench power-up, battery and thermals, repeated hinge cycle tests.

## Non-goals / no false completion claims
A visual PCB, named block, or component-colored cuboid is NOT a circuit. A passing DRC is NOT electrical functional validation. A CAD clearance pass is NOT flex fatigue validation.
