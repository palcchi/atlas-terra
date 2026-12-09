# Atlas M4 — display and flip-camera integration decision (2026-12-09)

**Engineering status: mechanical procurement screen only, NOT approved installed assembly.** Canonical Atlas exterior in `assets/models/` remains unchanged.

## LCD reality check (manufacturer verified)
The Waveshare non-touch 1.69-inch LCD Module (240 × 280, ST7789V2, SPI) has:
- **Board-level module outline:** 31.5 × 39.0 mm.
- **Visible active area:** 27.972 × 32.634 mm.
- Supplier: https://www.waveshare.com/wiki/1.69inch_LCD_Module
- Dimensional drawing: https://files.waveshare.com/upload/4/41/1.69inch_LCD_Module_2Ddrawing.pdf

The **M1/M3 provisional front cutout is 42 × 34 mm**. This is physically **larger than the LCD's active width by 14.028 mm** and active height by 1.366 mm. It is unsuitable for that module without an opaque bezel/mask or a different approved window geometry. A board can still fit behind a window that exposes unsupported regions; therefore a simple 2D module-rectangle check MUST NOT be treated as a display-fit pass.

**Practical M4 route:** use the Waveshare breakout on a USB-powered dev-kit as a proof of display driver and radial UI. For the physical Atlas, choose a **bare LCD/panel with supplier FPC drawing** and custom carrier/interconnect PCB, or remake the viewing window with a 27.97 × 32.63 mm mask **only if Figma styling allows**. Buying an actual panel is realistic; fabricating custom LCD glass is not an appropriate V1 project.

### LCD interface feasibility
SPI signals from documented module: VCC, GND, DIN, CLK, CS, DC, RST, BL. Reserve GPIO/power plus verified backlight current and display-driver RAM/bandwidth. Avoid assuming the LCD board's 3.3/5 V input matches a bare panel's interface voltages. Display active area, FPC exit, glass thickness and connector envelope remain to be sourced.

## Camera reality check
Arducam offers OV2640 2 MP camera-family modules including flex and M12 variants: https://www.arducam.com/2mp-ov2640-camera-module.html

- A **large breakout board with headers** is not a viable default for the narrow rotating camera head. Instead select a **specific small FPC camera head** with verified photos, lens stack dimensions, connector pinout and manufacturer mechanical drawing.
- M3 hinge-carrier proxy is only 12 mm wide. There is **no verified supplier module** fitting this envelope yet. Do not pretend the 12 mm block is a camera.
- Architecture candidates: (A) moving camera head + **rated dynamic flex** routed around an engineered hinge; (B) stationary camera plus rotating mirror/prism, only if optical testing establishes feasibility; (C) larger head if original silhouette can accommodate it. A is preferred design intent, **not yet validated**.
- Need hard stops at 0 and 180 degrees, pin retention and bearing fits, free cable motion without twisting beyond datasheet specs, and long-cycle hinge testing.

## Concrete manufacturing split
**Custom:** shell/midframe, camera bracket and shaft/retainer, wheel tire and mount, button plungers, main PCB, display interface board; contract-fabricated flex after bend spec chosen.
**Supplier:** LCD glass/panel, image sensor and lens module, ESP32-S3 RF module, encoder/switches, passives/charger, power connector, microphone/speaker and protected pouch cell.
**Not an option for M4:** homemade lithium cell, sensor die or lens glass.

## Integration gates to unlock PCB routing
1. Figma dimensioned front view with calibrated mm scale; confirm whether the **opening** can change.
2. Exact display supplier part number and FPC/outline drawing; actual *display stack height*, bezel and mount/adhesive.
3. Exact camera head SKU and dynamic FPC rated for bending, with lens z-height and position.
4. M4 CAD hinge pivot and 0–180 sweep including rotating camera optics, front shell, wheel and cable route.
5. Pick actual available battery and inspect its protected physical pack dimensions/NTC/thermal range.
6. ESP32-S3 validated pin matrix and peak draw; KiCad schematic + ERC and PCB DRC, with component 3D envelopes.
7. Breadboard demo of LCD menu + physical encoder, OV2640 still capture, microSD and speaker, then combined workload.

No claim of fitting camera/LCD at 15.5 mm until dimensional section and physical proof are completed.
