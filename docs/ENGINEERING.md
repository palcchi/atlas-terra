# Atlas R2 engineering study

The current part selection, measured hinge sweep and R4 boards are in the [R4 report](R4.md).

Atlas is an offline-first pocket player. The revision follows the orthographic Figma board, reproduces the external geometry in the browser, and reserves space for a custom carrier, LCD, speaker, microphone, battery and reversible camera.

## Dimensions and materials

| Item | Target or measured simulator envelope | Design implication |
| --- | --- | --- |
| Bare enclosure (H × W × D) | 104 × 74.5 × 14 mm | Body width follows the Figma front frame's 242:338 ratio. The iPod classic 120 GB reference is 103.5 × 61.8 × 10.5 mm. |
| Overall parked (H × W × D) | Approx. 113.7 × 86.1 × 23.4 mm | The loop, wheel, front keys and rear lens project beyond the body. These numbers are bounds from the visual model. |
| Lens facing forward | Approx. 139.1 mm total height | The camera pod rises above the front edge, matching the Figma front-facing silhouette. |
| Camera halfway through pivot | Approx. 54.1 mm overall depth | Requires free space behind the player while flipping. The hinge rotates outward from the rear. |
| Cover and display | 66.7 × 50.7 mm cover; 54 × 43 × 2.5 mm allocated LCD package | The black surround follows Figma. A candidate panel's visible area will be smaller. Validate bezel masking and the flex route. |
| Main board | 52 × 62 × 1.2 mm | Four 2.2 mm non-plated mounting holes and ten placement regions. The highest allocated component sits 2.8 mm above the board face. |
| Battery | 38 × 25 × 4.5 mm placeholder | Recheck vendor drawing, tab protection, expansion space, thermistor, connector and retention under load. |

Start with a pearl-white PA12 mock-up, a clear hard-coated polycarbonate cover, orange and black PC/ABS keycaps, silicone returns, a matte-black polymer camera pod and a stainless-steel hinge pin. For moulded housing, evaluate PC/ABS and local metal inserts. A polymer RF window avoids placing a continuous metal shell around the antenna. The metal strap loop needs its own structural insert and RF check. No water-resistance rating is assumed.

[Apple size reference](https://support.apple.com/en-gb/112321) · [Figma exterior board](https://www.figma.com/design/BXWO8O79f3Dveksw6SJCbC/-1-Project--Copy-?node-id=32-356)

## Mechanical sequence

- **Wheel.** Orange rotor rotates on a captured axle. Quadrature A/B advances one launcher detent. A separate axial switch selects. Tie the software direction to the encoder pin assignment and detent threshold. A downwards drag moves the exposed left rim and the visible reel down together. Next advances the logical app order, bringing the item below upwards into focus.
- **Front keys.** Raised d-pad over four tact switches and two separate buttons over their switches. Use an anti-tilt guide and return membrane. Shutter opens Camera and captures in Camera. A double press goes to Home. Terra opens the voice-command screen.
- **Camera pod.** Hinge axis across the top-left rear edge, 0° parked rear-facing and 180° open front-facing. Add hard stops, a friction or sprung detent, and a dynamic-rated CSI flex in a protected service loop. Route the flex across the hinge through strain relief on both ends. Check supplier bend radius, electrical integrity through the sweep, cycle life, drop protection and body clearance. A fixed rear pod is the fallback.
- **Bottom edge.** USB-C centered. Perforations on either side preserve Figma's layout. A bottom-port MEMS mic needs its own gasket and acoustic path. The mono speaker uses a separate sealed volume and duct to the rear star grille.

## Display, camera and compute

| Subsystem | Candidate | Decision |
| --- | --- | --- |
| Bench compute | Raspberry Pi Zero 2 W, 65 × 30 mm | Its CSI-2 and H.264 capability make it useful for an externally wired prototype. The full dev board has connectors and a form factor distinct from the 30 × 31 mm R2 SoM allocation. |
| LCD | Waveshare 2.4-inch 320 × 240 ILI9341 SPI module | Use it externally for launcher, camera preview experiments and controls. The board is 70.5 × 43.3 mm. Target a bare 2.4–2.5-inch IPS assembly for the enclosure. Select a panel plus supported parallel RGB or DSI path if 30 fps video matters. |
| Camera | Raspberry Pi Camera Module 2 / Sony IMX219, 8 MP bench reference | The standard board is approx. 25 × 24 × 9 mm. Use it externally to validate libcamera, exposure and capture. The R2 pod uses a 16 × 16 × 7 mm camera-head allocation. A compact CSI module or an optical-board redesign needs a vendor drawing, supported drivers and lens-cover validation. |
| Camera upgrade | IMX708 Camera Module 3, autofocus | Explore externally if AF is important. The standard 25 × 24 × 11.5 mm assembly adds depth. It is outside the illustrated R2 camera-head allocation. |
| Speaker / mic | Gasketed mono chamber, I²S class-D amplifier, PDM or I²S MEMS microphone | Keep analog and switching noise out of the audio path. Validate voice while audio plays, including ducking and noise rejection. |

A full RGB565 frame at 320 × 240 and 30 fps alone needs 36.9 Mbit/s before bus commands, refresh, tearing control and overhead. Hardware decoding on the host and display refresh are separate bottlenecks.

[Raspberry Pi Zero 2 W brief](https://pip-assets.raspberrypi.com/categories/584-raspberry-pi-zero-2-w/documents/RP-008359-DS-1-raspberry-pi-zero-2-w-product-brief.pdf) · [Waveshare LCD](https://www.waveshare.com/product/displays/lcd-oled/2.4inch-lcd-module.htm) · [Raspberry Pi camera specifications](https://www.raspberrypi.com/documentation/accessories/camera.html)

## Custom carrier PCB

Open [atlas-r2-placement.kicad_pcb](../hardware/atlas-r2-placement.kicad_pcb) in KiCad. The outline, holes and ten movable placement regions use the same coordinates as the web board in [pcb.js](../pcb.js). These are keep-out and placement envelopes. The file has no electrical nets or routed copper. Select real part numbers, footprints and pinouts before drawing a schematic or preparing Gerbers.

| Ref | Block | Proposed signal path |
| --- | --- | --- |
| U1 | SoM landing zone | USB 2.0, camera CSI-2 plus I²C/reset, display interface, I²S/PDM, interrupts and GPIO. |
| J1 / J2 | LCD and CSI flex | J1 carries the selected display bus and separate LED/backlight enable. J2 carries CSI-2 plus the chosen camera power and control. |
| J3 / U2 | USB-C and charger | Connector daughterboard carries CC, ESD-protected data and power. BQ24074 is a candidate single-cell power-path charger. Match input and charging current, thermal budget and NTC to the selected source and cell. |
| J4 | Input flex | Wheel A/B/press, d-pad, shutter, Terra, power and shared ground via the front-control assembly. |
| J5 / U4 | Protected cell and rail conversion | Battery and NTC enter the power path. Select buck, boost or buck-boost topology and output rails once the SoM and display are selected. |
| U3 / J6 | Audio daughter harness | I²S amplifier to mono speaker and separate PDM or I²S microphone at the bottom port. |

Proposed stack is top components and critical signals, a continuous ground reference, power/slow signals, and bottom signals. Resolve CSI/DSI differential geometry and impedance with the board vendor. Validate thermals, charging safety, ESD, audio noise and RF after placement. Mount and keep-out rules depend on selected footprints and supplier drawings.

[TI BQ24074 product data](https://www.ti.com/product/BQ24074)

## Atlas OS and Terra

Embedded Linux with a single full-screen launcher is the proposed device architecture. Decode local media, hold playback state across screens, index the local library, and let wheel/buttons issue explicit navigation events. Atlas R2 demonstrates these flows in the browser, including MP3 and compatible MP4 playback, a photo album, a game and one-shot commands.

| Command examples | Behaviour in the browser |
| --- | --- |
| Play music / putar lagu / lanjutkan musik | Opens Music and resumes the currently loaded local track. Plays the test melody if no file is loaded. |
| Pause music / jeda musik | Pauses the local track or interrupts the melody. |
| Open music / buka musik | Opens the Music screen. |

The microphone runs only after **Use microphone** is pressed. The web demo uses the browser's speech service where available, which can involve server processing. Typed commands use the same parser. For physical hardware, benchmark a small local recognizer on the Linux host with noise and Indonesian speakers. ESP-SR MultiNet supports English and Chinese on ESP32-S3, so it is an option for an English-only low-power experiment. Indonesian support has to be validated with a different recognizer. No continuous wake word is needed for this interaction.

[Browser SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) · [ESP-SR MultiNet](https://docs.espressif.com/projects/esp-sr/en/latest/esp32s3/speech_command_recognition/README.html)

## What to defer

- **An always-listening Siri-style assistant and arbitrary song titles.** Start with known commands and a selected track. Arbitrary titles require metadata indexing, recognition quality across names and disambiguation. Always-on listening also affects battery life and privacy.
- **Compact autofocus and the exact flush camera silhouette.** The bench camera assemblies exceed the reserved pod volume. A smaller verified module and dynamic flex are prerequisites.
- **Streaming services and LTE.** Demo Wi-Fi states now. Implement a controlled network library first. Commercial media services need supported app/API access, playback rights and often DRM. LTE needs antenna/RF clearance, SIM provisioning and measured current peaks.
- **Production-ready thinness, runtime and sealing.** The viewer models fit by volume. A vendor-specific stack, camera-sweep CAD, hinge life, battery measurements and physical enclosure tests determine the workable final shape.
