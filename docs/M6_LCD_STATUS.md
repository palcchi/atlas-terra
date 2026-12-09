# M6 LCD hardware bring-up status

As of 2026-12-09:
- **Complete:** portable 240 × 280 RGB565 Home/menu renderer in `firmware/display` with unit tests. White Home, orange current selection, menu wrap integration, buffer guard assertions.
- **Complete as source:** ESP-IDF application targeting ESP32-S3 DevKit + 1.69-inch ST7789 SPI LCD, with display output and physical encoder/button input.
- **NOT verified:** on-device ESP-IDF build, flashed hardware, actual LCD image, encoder signals, SPI/PSRAM behavior, LCD colors/rotation, or Figma pixel fidelity.
- **Not started:** camera capture/storage, audio output, microphone recognition, battery/protection, manufacturable PCB or realistic lens/FPC hinge.

## Required reproducible evidence
A bench photo with LCD Home and menu states; UART logs of wheel/open/select/double shutter; ESP-IDF build logs at known IDF version and board; current and memory measurements. Only these will unlock M6 proof-of-hardware status.

## Preserve continuity
Maintain `assets/models/atlas.blend` and `atlas.glb` as accepted exterior references. Do NOT substitute a rendered board or generic screen screenshot for an assembled working physical device.

See [M6 bench application](../firmware/esp32s3_lcd/README.md) and [M5 integration blockers](INTEGRATION_M5.md).
