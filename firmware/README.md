# Atlas Terra V0 - executable input firmware

## Verified locally
Portable C input state-machine compiled and passed tests with GCC and -Wall -Wextra -Werror -pedantic on 2026-12-09.

- `core/atlas_input.h` and `.c`: wheel detents / wraparound, menu toggle, app select, shutter double-press Home, Terra push-to-talk events.
- `tests/test_input.c`: automated host tests; GitHub Actions workflow `firmware-core.yml`.
- `esp32s3/`: ESP-IDF ESP32-S3-DevKitC-1 USB-powered GPIO input probe that prints events through ESP_LOGI. **Not compiled/flashed on real hardware yet**.

Test from repo root:
```sh
cc -std=c11 -Wall -Wextra -Werror -pedantic -Ifirmware/core firmware/core/atlas_input.c firmware/tests/test_input.c -o /tmp/atlas_test
/tmp/atlas_test
```

With supported ESP-IDF installed:
```sh
cd firmware/esp32s3
idf.py set-target esp32s3
idf.py build
idf.py -p YOUR_SERIAL_PORT flash monitor
```

### Safe USB-powered breadboard pinout (DevKitC-1 only)
Mechanical encoder contacts A=GPIO4, B=GPIO5, common=GND; push=GPIO6 to GND, select=GPIO7 to GND, shutter=GPIO15 to GND, Terra=GPIO16 to GND. All inputs use internal pull-ups. Verify your exact board's revision and pins before wiring. No 5V to GPIO, no external battery, and no external power rails connected concurrently.

**Limits:** hardware debounce, detent direction, LCD, camera, audio, microSD, Terra recognition and custom PCB are NOT tested or implemented. The fixed GPIO map is for a bench probe only, not a full SoC pinout. See [electronics gate](../docs/PROTOTYPE_ELECTRONICS.md).
