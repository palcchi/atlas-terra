# Atlas Terra M7 — Native radial LCD + quadrature wheel

Date: 2026-12-09. Milestone: executable embedded LCD interface and robust input logic.
**Not a powered physical Atlas**; ESP32-S3 DevKit + LCD need a real bench test.

## Reference and scope
- [Original Figma](https://www.figma.com/design/wk9kOcwTPmuqGD1WT8W6J5/-1-Project?node-id=0-1).
- Checked-in visual references: [front](../assets/reference/atlas-front.png), [design board](../assets/reference/atlas-design-board.png).
- Existing Three.js LCD wheel/menu behavior: [viewer.js](../viewer.js).
- Figma screenshot request was rate-limited, so the checked-in reference image and current viewer were used; original file was not changed.

## Actual code implemented
- Native physical display framebuffer now **280 x 240 logical landscape** for a 240 x 280 ST7789 glass, via Espressif panel swap_xy.
- White Home; when the wheel opens the menu, gray display area with thick left black strokes, black angled application capsules and orange active capsule.
- Terra, Camera, Music, Album order with wraparound, via the common portable C input state machine.
- Placeholder destination screens are *not* camera, music or assistant functions.
- RGB565 rendering without floating point or heap allocation; static 5x7 uppercase glyphs.
- Two-channel Gray-code encoder logic: four electrical transitions per detent, illegal jump rejection, clockwise/counterclockwise and reverse option.
- Portable C display and encoder unit tests; separately-built ESP-IDF application and CI.
- Host renderer exports **actual framebuffer pixels** as PNG previews through GitHub Actions, so screen states can be reviewed without hardware.

## Physical constraints and mismatch
Original reference LCD is approx **217 x 165 px**, aspect 1.315. Rotated Waveshare 240 x 280 LCD is **280 x 240**, aspect 1.167. This is an interpreted composition, **not pixel-identical Figma**. Actual LCD panel remains unapproved for the final enclosure.
- For final fit, validate a bare panel active area, outside outline, flex exit, thickness and a correctly sized mask.
- Verify LCD RGB/BGR, orientation, mirror, panel memory offsets, LED drive polarity and speed on the selected exact board.
- Wheel detent ratio varies by encoder: some offer two and some four electrical edges per mechanical click. Select an actual encoder SKU; calibrate direction, polling and noise.
- SPI display and input pinout are bench-only; not a full GPIO map with camera, storage and I2S.

## Proof gates
1. Host tests: blank Home, menu rendering, bounds, selection, bounce and direction. The CI run also publishes Home, Camera-menu, Music-menu and app-placeholder PNGs as build artifacts.
2. ESP-IDF CI build and firmware artifact (compiler pass only).
3. Unmet: real USB-powered board + LCD photograph, wheel scope traces, latency, power and memory measurements.
4. Unmet: camera, Album storage, Music, Terra speech, safe charger circuit and custom PCB.

## Next milestone
Pin and bus allocation for chosen camera and microSD alongside display/audio/wheel, followed by a camera capture dev-kit experiment and KiCad schematic; do not order a populated PCB without footprint/electrical checks.
