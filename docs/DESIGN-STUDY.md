# Atlas design study

## Research and decisions

| Reference | What it establishes | Atlas decision |
| --- | --- | --- |
| Apple iPod classic 120 GB specification | 103.5 mm height, 61.8 mm width and 10.5 mm body depth. It uses a 2.5-inch 320 × 240 display. | Keep the handheld height as context. The user's Figma front ratio drives the 74.5 mm width and broader 14 mm body. Atlas keeps its side wheel, raised plus and two separate keys. |
| iFixit classic teardown and click wheel repair | A thin display with its own backing plate, a separate input flex, a board secured to a metal frame and distinct enclosure halves. | Add a 0.5 mm LCD bridge, keyed side flexes, removable key board and explicit fastener axes. Use eMMC instead of allocating space for a moving drive. |
| Atlas Figma and R3 exterior | Pearl front, rounded dark blade, front display mask, black round keys and side orange wheel. | Restore the R3 front and rounded camera vocabulary. Keep a smaller custom optical head behind it. During Check hinge, show the carrier, lens stack, reinforced connector and flex path through a translucent blade. |
| NXP i.MX 8M Mini reference family | Hardware H.264 decoding, MIPI DSI, MIPI CSI and audio interfaces. | Use it as a capability benchmark for a single low-profile logic board, without the CM4 bench stack. Chip selection, memory and PMIC sequencing need architecture and bring-up validation. |
| TI BQ24074 reference and USB Type-C source/sink rules | A single-cell charger can share input and system power. Type-C current capability depends on the source and CC state. | Keep the USB-C connector on a daughterboard for service. Capture current capability and power-state logic in the schematic. Use distinct system, battery, backlight and audio paths. |
| Analog Devices class-D reference and Espressif offline command documentation | I²S class-D is viable for a mono speaker. ESP-SR MultiNet's documented models cover English and Chinese command recognition. | Separate speaker I²S and microphone PDM. Use Terra press-to-listen. Treat on-device Indonesian as a separate recognition task to benchmark. |

## Mechanical decomposition

| Assembly | Target or interface | Packaging decision |
| --- | --- | --- |
| Display stack | 60.7 × 45 × 2.2 mm target, 59 × 43 mm active area | Outer bezel follows Figma. Backing plate isolates the LCD from grip loads. Right-side flex relief goes toward J1. |
| Camera | 16 × 18 × 4.2 mm custom optical target | The exterior notch and the old rounded lower end remain. The module shows a low-profile carrier, optics and reinforced flex exit. Camera geometry is a target for sourcing or custom development. |
| Hinge | X −17, Y +52.1, Z −8.6 mm, X axis | The old external shape rotates outward. Use a cross-shaft and fixed clevises, end stops at 0°/180°, service loop and strain relief. |
| Logic | 52 × 62 mm placement | Four mechanical fixing holes, upper CSI and side DSI, physically separated power and amplifier areas, lower harnesses. LPDDR traces require stackup-specific routing. |
| Cell | Custom 1S 44 × 28 × 4.6 mm target | Set capacity and load rating by supplier sample. A 1050 mAh value is a design objective. Keep cell away from PCB fastener paths and give the harness and swelling clearance. |
| Front controls | Routed six-key board and a separate side-wheel assembly | GPIO keys are active-low. The wheel produces A/B quadrature and separate press. Protect the flex and add mechanical stops and retention tests for the d-pad. |

The rigid sweep samples 0–180° in 1° steps and uses a conservative rectangular shell obstacle. Nominal sampled minimum is **1.20 mm**. Bounded travel between adjacent samples leaves a continuous nominal lower bound of approximately **0.90 mm**. The intentional bearing interface, flex dynamics, stop deflection and manufacturing allowances still require tests.

## Electrical architecture and power

| Domain | Electrical route | Implementation review |
| --- | --- | --- |
| Input and charge | USB-C 5 V → CC detection + ESD/current limit → single-cell charger with power path → SYS or protected BAT + NTC | Respect advertised source current. Specify input/charging temperatures and approved pack protection from the actual cell datasheet. |
| System power | SYS → host PMIC → sequenced core, memory, storage and I/O rails; separately gated backlight and audio rails | Review brownout, standby, orderly shutdown and source transitions. Measure both peaks and average load. Use a suitable PMIC reference for the selected SoC. |
| Video and screen | eMMC → H.264 decode/compositor → MIPI DSI → J1 → LCD; PWM → backlight driver | MP4 is a container. Establish supported codecs and timing. Size the display link and regulator for the actual panel. |
| Camera | sensor, CSI-2 and clock/control/power → moving FPC → J2 → host → eMMC | Supplier-specific flex fatigue and impedance, stop travel, image quality and lens-window reflections remain open. |
| Audio | eMMC → SoC → I²S class-D → speaker; PDM mic → SoC | Keep the mic mechanically isolated from the speaker. Check feedback, peak amp current and multi-language command quality. |
| Input | side wheel A/B/click and key board → J4 → debounce → browse/select/capture/Terra | Preserve rotation sense between the device and both representations of the display. |

For discussion, a 1.05 Ah target at nominal 3.7 V contains 3.89 Wh. Applying an illustrative 80% usable fraction and 88% conversion gives about 2.74 Wh. If measured average loads were 0.65 W, 1.5 W or 2.0 W, the corresponding budgets would be about 4.2 h, 1.8 h or 1.4 h. Those are what-if calculations. Actual runtime and current capability require a validated pack and a measurement on hardware.

The [logic placement board](../hardware/atlas-custom-logic-placement.kicad_pcb) fixes envelopes and connector order. It awaits schematic, ERC, high-speed routing, board stackup, thermal review and DRC. The [routed passive key board](../hardware/atlas-r4-keys.kicad_pcb) is carried forward. Neither the placement study nor the power-path example is a fabrication release.

## Sources

- [Apple iPod classic 120 GB specifications](https://support.apple.com/en-gb/112321)
- [iFixit iPod Classic teardown](https://www.ifixit.com/Teardown/iPod+Classic+Teardown/595) and [click wheel replacement](https://www.ifixit.com/Guide/iPod+Classic+Click+Wheel+Replacement/571)
- [Atlas annotated Figma board](https://www.figma.com/design/BXWO8O79f3Dveksw6SJCbC/-1-Project--Copy-?node-id=32-356)
- [NXP i.MX 8M Mini specifications](https://www.nxp.com/products/i.MX8MMINI)
- [Texas Instruments BQ24074 power path](https://www.ti.com/product/BQ24074) and [USB-IF Type-C overview](https://www.usb.org/usb-type-cr-cable-and-connector-specification)
- [Analog Devices MAX98357A audio reference](https://www.analog.com/en/products/MAX98357A.html) and [ESP-SR command recognition](https://docs.espressif.com/projects/esp-sr/en/latest/esp32s3/speech_command_recognition/README.html)

## Detail revision

The side wheel now uses a 10.2 mm diameter rotor with a 3.0 mm tread width, down from 5.6 mm, and a nominal 1.2 mm exposed edge. The 3.6 mm wide slot gives the tread 0.30 mm axial clearance per side before tolerances. The mechanism shows the axle, bushings, support yoke, A/B encoder, press switch and output flex. Rigid CAD interference was checked at rest and at 0.15 and 0.30 mm inward movement. Assembly tolerances, press feel and contamination still need a physical test.

The component viewer now shows package markings, connector contacts, probe pads and representative passives on the mainboard. The screen, optics, USB-C, battery, speaker and microphone use separate physical features. These visual details do not change the KiCad placement or imply verified board routing. The launcher uses the first clean R2 reel design, with plain inactive labels along an arc and a single orange selection.

## Hinge and controls

The shaft follows the X axis at **X −17, Y +52.10, Z −8.60 mm** from body centre. The stainless pin target is **Ø3.50 × 36.60 mm**. Each stationary clevis is centred 17.25 mm from pivot centre and carries a **Ø3.60 mm** sleeve bore, giving **0.05 mm** nominal radial clearance before tolerances. Retaining washers hold the shaft axially and opposing lugs model the 0° and 180° stops. Hinge life, stop contact and retention need a mechanical sample.

The moving sensor connects through a **5.40 mm** design-width CSI-2 flex. A reinforced pod end feeds a dynamic loop, then a fixed strain relief and the mainboard J2. The cutaway updates the path through the sweep. **R4.00 mm** is a packaging reservation. The animation is an illustration whose bend radius, impedance, and fatigue require validation using a selected stackup and repeated cycles. The 1.20 mm nominal rigid sweep result covers the pod and case envelope.

The shutter and Terra caps use guided stems with retention shoulders. The shutter section models **0.10 mm** free play, **0.15 mm** nominal switch pretravel, **0.25 mm** cap travel for nominal actuation and a **0.35 mm** housing stop. The D-pad rocks onto four individual switches on the same key PCB. The side wheel carries A/B plus a press switch, and the power slider has a separate **0.30 mm** press-travel design target. Stop, force and switch overtravel tolerance require a bench assembly before release. References: [Omron B3U data sheet](https://components.omron.com/system/files/2023-01/datasheet_pdf/A162-E1.pdf) and [Minco guidance for flexible circuits](https://www.minco.com/wp-content/uploads/M10011-01-Designing-for-Flexibility-and-Reliability.pdf).

The normal and exploded presets use one scene assembly. Cases, the actual LCD and outer controls share coordinates at zero separation, and the same objects move with the layer-spacing control. The [Figma launcher](https://www.figma.com/design/BXWO8O79f3Dveksw6SJCbC/-1-Project--Copy-?node-id=25-23) supplies capsule widths, left-side position, tilt, palette and font for both the model LCD and its larger interactive panel.
