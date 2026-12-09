# Atlas Terra M8 — Camera / microSD integration and GPIO feasibility

Date: 2026-12-09. Engineering status: **software proof-of-concept**, **not a physical device or fabricated PCB**.
Preserve the accepted Atlas exterior and iPod-size **62 × 104 × 15.5 mm provisional** target. No SIM or LTE.

## Verified GitHub CI evidence
- [M8 run #1](https://github.com/palcchi/atlas-terra/actions/runs/48281381976): **SUCCESS**, both independent jobs.
- Host unit tests: Python GPIO collision/missing-feature cases, generated conservative blocker report, and pure-C JPEG file persistence tests **passed**.
- ESP-IDF 5.4 build of the OV2640 JPEG → microSD source with pinned `espressif/esp32-camera` dependency **passed**; binary archive `atlas-m8-camera-sd-esp32s3` uploaded.
- GPIO report archive `atlas-m8-gpio-blocker-report` uploaded. **Passing CI does not mean camera connected/captured photos.**
- [M9 follow-up issue](https://github.com/palcchi/atlas-terra/issues/4) tracks missing microphone/power GPIO and full physical hardware validation.

## Delivered source
1. [Candidate GPIO wiring table](../electronics/m8_pinplan.json) for an ESP32-S3 with octal PSRAM.
2. [Collision/reserved-pin checker](../electronics/validate_m8.py) and [regression tests](../electronics/tests/test_m8.py). Report displays logical allocation and explicit fabrication blockers.
3. [JPEG save routine](../firmware/storage/atlas_photo.c) with [host tests](../firmware/tests/test_photo.c): rejects missing SOI/EOI marker, writes sequential 8.3-compatible JPG filenames, uses temporary file + rename, and prevents accidental overwrites. **This does not validate full JPEG decoding or survive arbitrary power loss.**
4. [ESP-IDF camera + microSD test app](../firmware/esp32s3_camera_sd/main/main.c): mount card in SPI mode, initialize ESP32 camera driver, obtain one JPEG framebuffer, write file into /sdcard/ATLAS and return frame buffer. USB-powered engineering bench source only.
5. [M8 CI](../.github/workflows/m8-integration.yml): Python pin-audit tests + host C JPEG writer tests + separate ESP-IDF camera build; binary and reports published as GitHub Actions artifacts **only if the jobs succeed**.

## Key findings: 27 GPIO exactly, and STILL not a complete product
Design assumes ESP32-S3 module with octal PSRAM. Espressif warns GPIO26–32 are usually used by flash/PSRAM; on octal PSRAM variants GPIO33–37 are also occupied. GPIO0/3/45/46 are boot strap pins and GPIO19/20 are kept for native USB Serial/JTAG.

The provisional allocation uses **27 distinct GPIO**:
- LCD SPI + control: GPIO8–13.
- Physical wheel quadrature inputs: GPIO4–5.
- Camera eight parallel data lines: GPIO1,2,14–18,21; timing signals VSYNC/HREF/PCLK/XCLK: GPIO38–41.
- SCCB for camera: GPIO6/7, provisionally shared with an **external** I2C button expander.
- microSD SPI: shares LCD MOSI GPIO11 and SCLK GPIO12, with SD MISO GPIO43 and chip-select GPIO44.
- Audio I2S output: GPIO42/47/48.

**The plan has ZERO unused safe GPIO**, so the microphone data input and electronic power-button status/wake cannot be assigned without redesign. It also assumes the camera's SCCB driver can coexist on the I2C bus with an expander (not proven), and that the SD SPI controller can share timing/CS safely with the LCD (supported in principle by ESP-IDF, but Atlas-specific timings need proof).

### Board-specific conflicts and corrective actions
- **GPIO43/44** are default UART0 pins on many DevKitC boards. Reassigning them to microSD disables that UART0 connection: use native USB Serial/JTAG or move the SD pins before bench wiring.
- **GPIO48** often has an onboard RGB LED on DevKit variants. Do not attach audio lines until the exact board and LED circuit have been inspected.
- **GPIO42** might be used by external JTAG; USB JTAG should be the debugging method where possible.
- **Physical shutter, select, wheel press, Terra key and D-pad** move to an I2C GPIO expander *in this plan*. Existing M7 firmware reads some of these from direct GPIO: it is **NOT directly compatible** with the provisional M8 wiring.
- A power key controlling off-state must be handled by an appropriate power-management/latching circuit, independent of a sleeping I2C expander; wake and hard-off requirements remain unassigned.

### Options to resolve the microphone + power bottleneck
1. **Preferred investigation:** choose a small peripheral microcontroller or dedicated I2C rotary input controller to handle wheel + key scanning, which could free GPIO4/5 for I2S microphone and PMIC status. This is not an approved BOM or guaranteed fit.
2. Evaluate a compact SPI / FIFO camera subsystem instead of direct 8-bit DVP, **provided** a genuine small moving camera head and optical/mechanical data are available. SPI camera PCB and flex dimensions may be worse.
3. Consider a processor/multi-board architecture with enough safe IO and memory if integrated real workload performance remains poor. Do not silently steal strapping/PSRAM pins.

## ESP32-S3 USB-only camera + storage bench procedure
Source project: firmware/esp32s3_camera_sd
- Proposed target: ESP32-S3-WROOM-1-N8R8 with octal PSRAM. Check supplier module *variant*, header breakout and 3.3 V compatibility.
- **Camera has NO approved module part number or FPC pinout. Do not wire an unknown camera to the tentative DVP GPIO list.**
- microSD: SPI2 MOSI=GPIO11, SCLK=GPIO12, MISO=GPIO43, CS=GPIO44. LCD is *not connected or driven by the camera test app*. Verify UART0 contention and external 3.3 V SD pullups/level compatibility.
- No USB-powered Li-ion/charger hookup. Use USB development-board power only.
- Compile with ESP-IDF v5.4+, dependency esp32-camera pinned to version 2.1.6 in idf_component.yml:
  cd firmware/esp32s3_camera_sd && idf.py set-target esp32s3 && idf.py build
- Flash only to verified compatible board; confirm the SD mount, camera detection, captured frame, file integrity and storage before moving camera through a hinge.
- Inspect microSD with a host computer, decode every JPEG and compare file count. Repeat multiple captures and test missing card, low supply, write errors and hot unplug scenarios.


## Small camera-head mechanical lead — NOT an approved BOM line
A Heltec-hosted OV2640 24-pin FPC drawing (https://resource.heltec.cn/download/HT-HC32/Datasheet/OV2640%28CAMERA%29.pdf) documents a **9 mm square lens housing**, **6 mm narrow FPC stem**, **40 mm total flex length**, **12.5 mm connector-end width** and **12.8 mm lens/body axial projection**. It also lists distinct **DVDD 1.2 V, AVDD 2.8 V and DOVDD 3.3 V** power domains.

Implications:
- The rotating head might physically accommodate a ~9 mm lens within the 12 mm placeholder carrier *width*, but its **12.8 mm optical projection**, connector-end width and swept volume are NOT checked.
- The drawing's statement that the flex may bend through 180 degrees is **not** a rated repetitive bend-life specification. A validated moving cable route, bend-radius and cycle-life evidence remain mandatory.
- The prototype camera should use a supplier **breakout/adapter with regulated sensor rails**; do not connect a bare 24-pin OV2640 flex directly to 3.3 V GPIO or power.
- The document is a **mechanical investigation reference**, not an exact purchasable SKU / connector matching approval. Dimension drawing visual inspection was unavailable during this audit and supplier clarification is required.

## Hardware and manufacturing readiness
- [x] Named provisional GPIO allocation, including intentionally blocked features.
- [x] Automated fail-closed logical conflict checks.
- [x] JPEG-to-file algorithm with host regression tests.
- [x] Camera + SD ESP-IDF *source*.
- [ ] Specific camera module and moving-FPC datasheets plus optical package dimensions.
- [ ] Full camera+microSD demo on physical ESP32-S3.
- [ ] Physical LCD+SD shared-SPI and combined camera workload.
- [ ] Camera sensor power rails, I2S full-duplex audio and dedicated power control.
- [ ] Corrected pinplan with no missing microphone/wake pathways.
- [ ] Schematic/ERC and PCB/DRC, mechanical 3D assembly + thermal review.

### Manufacturer and framework references
- [ESP-IDF ESP32-S3 GPIO restrictions](https://docs.espressif.com/projects/esp-idf/en/v5.5/esp32s3/api-reference/peripherals/gpio.html)
- [ESP-IDF shared SPI with SD](https://docs.espressif.com/projects/esp-idf/en/stable/esp32s3/api-reference/peripherals/sdspi_share.html)
- [Official Espressif camera driver](https://github.com/espressif/esp32-camera)
- [SD SPI Host Driver](https://docs.espressif.com/projects/esp-idf/en/v5.4/esp32/api-reference/peripherals/sdspi_host.html)

### Distinction of readiness
A green CI build verifies source compilation and host code behavior only. **It does not prove a GPIO can be accessed on the exact board, the lens fits the hinge, the camera captures photos, or that the card writes safely during power failures.** This release is not a production, Gerber or KiCad layout gate.
