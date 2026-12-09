# Atlas mechanical and electrical study

Atlas is a dedicated MP3/MP4 player with a physical wheel, pocket camera and small games. This simulation tests how those functions fit into an iPod-sized body, how a user moves between them, and which ideas cost the most space.

## Enclosure and scale

| Item | Target or reference | Design consequence |
| --- | --- | --- |
| Atlas body, height × width × depth | 104 × 62 × 14 mm | This is the housing envelope. The camera, raised keys, and strap loop sit outside it. |
| 120 GB iPod classic | 103.5 × 61.8 × 10.5 mm | Atlas adds 0.5 mm height, 0.2 mm width, and 3.5 mm depth to this particular reference. |
| Display active area | Target 2.5-inch diagonal, 4:3, about 50.8 × 38.1 mm | Compare native panel options around 480 × 360. Allow room for a bezel, display flex, carrier and connector. |
| Display assembly | 54 × 43 × 2.5 mm | Allocation in the packaging viewer. The exterior keeps the original Figma-inspired display proportions. Match the real panel and cover opening in the next CAD pass. |
| Front plate and rear cover | Start with 1.2 mm nominal walls and validate locally | Model bosses, inserts, grille openings, tolerances and ribs after part selection. |
| External controls | Check 1–2 mm key protrusion and shallow wheel exposure as ergonomic study targets | Use a reach model to check wheel placement, pocket activation, d-pad travel and the position of both front buttons. |

The viewer measures the imported housing meshes and scales their three axes independently at runtime. The underlying Blender and GLB remain the editable industrial design source. [hardware.js](../hardware.js) holds the millimetre dimensions for the separate packaging volumes. The model tests gross placement with simplified geometry. Cable bends, screw bosses, mechanical stops and connectors require a tolerance stack and a dedicated CAD pass.

## Components and materials

| Component | Proposed material or part type | Advantage | Main trade-off |
| --- | --- | --- | --- |
| Front and rear enclosure | MJF/SLS PA12 for a physical shape study. Pearl-white PC/ABS if a moulded enclosure is developed. | Keeps the white Figma finish and leaves options for a radio-transparent cover. | PA12 texture differs from moulded plastic. Validate panel flex, bosses and enclosure split. |
| Mid-frame and accent trim | PA12 or PC/ABS frame for early mock-ups. Consider a local anodised aluminium trim. | A local trim can support the premium look and leave an RF window. | Metal near either antenna needs clearance. An all-metal shell complicates RF and increases mass. |
| Cover lens | Hard-coated clear polycarbonate first. Consider strengthened glass later. | Polycarbonate is light and impact-tolerant. | Scratch visibility and optical flatness need review. |
| Wheel and buttons | Textured orange PC/ABS wheel and d-pad, black PC/ABS round buttons, silicone returns and tactile switches. | Distinct shapes support navigation by feel. A magnetic encoder or a mechanical wheel encoder can be evaluated side by side. | A shaft or opening introduces dirt and water paths. Validate the detent and press action while wearing gloves and carrying the device. |
| Camera and hinge | Compact camera assembly, matte-black polymer housing, a steel hinge pin, end stops and flexible interconnect. | One camera can face front or rear through a 180° sweep. | The flex path, connector access, impact exposure, and repeated bending drive the risk. A fixed rear lens is the mechanical fallback. |
| Speaker | Small chamber with silicone gasket and a duct to the rear grille. | One compact driver supports preview and game audio. | The geometric reservation still needs an acoustic path. USB-C audio can be evaluated for private listening. |
| Storage and USB-C | Local flash or eMMC, plus a USB-C daughterboard for charging and media transfer. | A removable port board simplifies service. Internal flash avoids another side opening. | USB audio interoperability and the media-transfer mode need validation. |
| Battery | Reserve a 34 × 26 × 4.5 mm cell envelope and allowances for retention, expansion and connector routing. | The separate volume makes the depth and centre of mass visible early. | Select a protected cell only after measuring load and checking an actual supplier drawing. Runtime and battery capacity remain open. |
| Strap loop | Keep the small loop as an exterior detail. Use a captured or reinforced mount if implemented. | Provides a convenient carry point distinct from the orange wheel. | Adds pocket snag potential and needs a pull test. |

## Custom PCB and operating system

**Bench prototype.** Evaluate a compute module, a vendor carrier, an LCD, a camera module and a simple encoder on a bench. Raspberry Pi CM4 is a candidate for Linux, MIPI CSI/DSI and hardware video decode. Its actual 40 × 55 mm outline is represented rotated in the simulation. A 5.078 mm or 6.578 mm attached stack from the CM4 datasheet exceeds the viewer’s 2 mm compute allocation. A stack over the shown carrier would start around Z = −0.2 mm and reach Z ≈ +4.88 mm even with the shorter connection. The display begins around Z = +3.25 mm in that overlapping footprint. The nominal short stack would interfere by about 1.6 mm before clearances. Keep the CM4 for bench bring-up. For a 14 mm product, offset the compute board from the LCD build-up, select a thinner compute platform, or revise the body depth.

**Carrier architecture.** Use a custom carrier after proving display, codecs, camera and inputs. Partition USB-C input and the charging/rail circuitry, the host and storage, display/camera connectors, an I²S audio path with speaker amplification, and keys/encoder. Route antenna connections toward a suitable RF window and allocate access to service connectors. A hardware candidate needs schematic and layout review against connector data, supplier drawings, antenna restrictions and thermal requirements before fabrication. The green volumes in the simulator are mechanical placeholders.

**Atlas OS.** Start with embedded Linux and one full-screen launcher. Decode local MP3 and H.264/AAC-in-MP4, enumerate media from local storage, and maintain a small file index and playback state. Map the wheel, d-pad and buttons to input events. Test quick resume, screen-off audio, interrupted media, low battery and a safe shutdown before adding a background streaming service. The browser demo exercises the user flow using browser decoders and a generated test melody. Camera scenes, Wi-Fi and Terra are simulated. Album captures last for the page session.

## Product scope

| Decision | Benefit | Cost or gate |
| --- | --- | --- |
| Keep local MP3/MP4, physical wheel, camera and one minigame | Gives Atlas a standalone function and distinctive controls. | Verify codec performance, battery life and one-handed access. |
| Keep the 180° hinge in the portfolio concept | Shows a concrete design investigation and makes one lens do two jobs. | Validate cable routing and the full motion sweep. If clearance or fatigue fails, use a fixed rear lens. |
| Keep Wi-Fi as the first online path | Lets the prototype test buffering, reconnection and browser/service constraints ahead of cellular. | A real service needs its own authentication, access rights and playback integration. |
| Defer LTE, SIM tray and eSIM | Protects enclosure space and time for the media and control experience. | Standalone mobile data requires a modem, antenna design, power budget, carrier approval where applicable, and a plan for provisioning. |
| Defer microphone and Terra voice integration | Keeps experimentation with the dedicated hardware shortcut. | Voice capture, wake behaviour, privacy, networking and battery cost can be reconsidered after the offline core works. |
| Drop a mandatory touchscreen and remove unassigned side controls from the hardware brief | Preserves clear physical navigation and saves parts. | The legacy exterior still shows the lower side detail. Test wheel/d-pad reach before committing to tooling. |

## Verification priorities

1. Measure thumb reach with scaled front and side prints. Compare the wheel at its Figma position with one alternative using a foam mock-up.
2. Close a detailed enclosure around actual panel, battery, audio and connector CAD. Add hinge travel, circuit-board mating connectors, RF keep-outs and assembly tools.
3. Measure average and transient power for audio, video, camera and Wi-Fi. Choose the cell and thermal approach from the results.
4. Compare navigation steps and capture timing from Home. Test both hinge positions and whether the shutter double-press conflicts with quick capture.
5. Test a locally hosted media catalog over Wi-Fi before evaluating specialised streaming services or cellular.

## References

- [Apple iPod classic (120 GB) technical specifications](https://support.apple.com/en-gb/112321)
- [Raspberry Pi Compute Module 4 product brief](https://pip-assets.raspberrypi.com/categories/634-raspberry-pi-compute-module-4/documents/RP-008169-DS-4-cm4-product-brief.pdf)
- [Raspberry Pi Compute Module 4 datasheet, mechanical dimensions](https://pip-assets.raspberrypi.com/categories/634-raspberry-pi-compute-module-4/documents/RP-008168-DS-4-cm4-datasheet.pdf#page=14)
- [Atlas Figma industrial design and annotation board](https://www.figma.com/design/BXWO8O79f3Dveksw6SJCbC/-1-Project--Copy-?node-id=32-356)
