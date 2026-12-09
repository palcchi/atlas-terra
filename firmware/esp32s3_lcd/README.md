# Atlas M7 — LCD + physical wheel bench application

**Hardware target:** ESP32-S3-DevKitC-1 (prefer PSRAM variant) + Waveshare **non-touch 1.69-inch ST7789V2 SPI LCD** + 3.3 V mechanical quadrature encoder with push + three dry-contact buttons.

**Status:** RGB565 renderer tested on host. ESP-IDF target application is source-only until built/flashed and observed on exact board. No photo capture, media playback, battery circuitry, or real Atlas enclosure in this application. Existing production-style 3D viewer **is not changed**.

## USB-only wiring table (PROVISIONAL, verify board/module silkscreen)
| LCD/module signal | DevKitC-1 |
| --- | --- |
| VCC (LCD) | regulated **3V3** from development board |
| GND | GND |
| DIN (LCD MOSI) | GPIO11 |
| CLK (LCD SCLK) | GPIO12 |
| CS | GPIO10 |
| DC | GPIO9 |
| RST | GPIO8 |
| BL | GPIO13 (logic output; validate module BL electrical characteristics) |
| Wheel A | GPIO4, switch to ground |
| Wheel B | GPIO5, switch to ground |
| Wheel common | GND |
| Wheel push | GPIO6, switch to ground |
| Select button | GPIO7, switch to ground |
| Shutter | GPIO15, switch to ground |
| Terra push-to-talk | GPIO16, switch to ground |

Internal pull-ups are enabled on controls. **Never connect 5 V to ESP32 GPIO.** Only power DevKit by USB for this bench test. No Li-ion battery, charger or custom board. Check actual LCD pin labels/voltage and the precise ESP32-S3 variant. This is NOT a complete production pin assignment.

## Build
Use a supported **ESP-IDF v5.3+** environment:
```sh
cd firmware/esp32s3_lcd
idf.py set-target esp32s3
idf.py build
idf.py -p YOUR_SERIAL_PORT flash monitor
```
Known risks needing bench confirmation: orientation (MADCTL/mirror), RGB/BGR ordering, backlight enable polarity, SPI timing/strapping, correct GPIO availability on the specific DevKit, memory allocation and physical wheel detent/debounce. A long unshielded LCD harness can cause SPI errors; begin with a short harness and lower clock if needed.

## How the demo behaves
- Home is white. Native LCD is logically **280 x 240 landscape** using swap_xy for the 240 x 280 glass; rotation/mirroring and active screen proportions still need hardware confirmation.
- Press wheel to open/close the **Figma-inspired left radial 4-item menu** (black rotated labels with orange active pill).
- Turn wheel to select Terra / Camera / Music / Album and press Select to launch an **app placeholder**.
- Shutter double-press returns Home; Terra press/release logs events.
- Real camera, MP3, microphone voice recognition, flash, Album and LVGL transition animations are NOT implemented.

**Visual limits:** The original screenshot has a different aspect ratio and exact font/logo artwork. This native radial approximation is not pixel-perfect; original assets, color matching and real LCD placement must still be validated. Desktop Three.js remains unchanged.

The wheel now uses a full quadrature Gray-code decoder. Its **four transitions per detent** assumption and direction require a specific physical encoder and real testing.

## Host validation
```sh
cc -std=c11 -Wall -Wextra -Werror -pedantic -Ifirmware/core -Ifirmware/display \
  firmware/core/atlas_input.c firmware/display/atlas_display.c \
  firmware/tests/test_display.c -o /tmp/atlas_lcd_test
/tmp/atlas_lcd_test
```

## Upgrade gate for physical M7 approval
1. ESP-IDF target build succeeds from a clean checkout.
2. Exact DevKit + LCD wired and screen verified (including background pure white, correct orange RGB, orientation and no tearing).
3. Physical wheel direction, press, shutter and Terra events measured and logged.
4. Display refresh latency/memory/brownout under continuous wheel operation measured.
5. Original Figma screen art exported and matched to device LCD before UI fidelity claim.

Supplier documents: [Waveshare LCD](https://www.waveshare.com/wiki/1.69inch_LCD_Module), [ESP-IDF esp_lcd](https://docs.espressif.com/projects/esp-idf/en/stable/esp32s3/api-reference/peripherals/lcd/index.html).
