# Atlas case mechanism study

Open the [case inspector](https://palcchi.github.io/atlas-terra/engineering-m20.html#case) to separate the assembly and isolate a mechanism. The STEP and web mesh come from the same nominal CadQuery solids. X points right, Y up, and Z toward the display. Dimensions and offsets are in millimetres. The front shell of the approved exterior supplies the 104 mm scale datum. Cover profiles, fits, fasteners, holes and wall sections are provisional design dimensions.

| Interface | Nominal geometry |
| --- | --- |
| Rear closure | Four ribbed bosses, 1.90 mm pilot bores, recessed screw heads and a locating lip. Screw solids show the shank envelope. Threads and torque remain unqualified. |
| Camera hinge | 1.54 mm pin, 1.68 mm fixed-ear bores and 1.70 mm moving bore. A pin head and grooved clip provide axial retention. The moving leaf has two mounting holes. |
| Scroll wheel | 1.56 mm spindle, two flanged bushings with 1.70 mm bores, a fork and two mounting tabs. The original orange wheel is visible in isolation. |
| Front controls | The shutter and Terra plungers run in guide sleeves. A spherical seat supports the rocker and its four contact feet. The side power key uses a separate inner shoe. |
| Rear speaker | A perimeter gasket sits in a recessed channel inside the vented rear cover. |

Run these commands from the repository root with Python and CadQuery 2.7:

    python mechanical/case/check_hinge.py
    python mechanical/case/check_packaging.py --assembly-out /tmp/atlas-integration-review.step

The first command regenerates the case assets, checks closed pairs and samples the moving hinge leaf from 0 to 180 degrees. The second checks the case against the published populated PCB, battery reserve, lead channel and three display studies. It exports the case and board together in the same millimetre datum. Choose `--display legacy`, `--display thin` or `--display newhaven` to export a different display body. The fit report records all three scenarios. The command exits with an error if the selected assembly has solid interference or the display touches the PCB. The linear separation slider illustrates disassembly. It does not establish insertion order or tool access.

The [packaging report](../../assets/engineering/case/packaging-fit.json) records the measured PCB overlap and gap for each option. The thin model is an unsourced 1.1 mm volume. The Newhaven model uses the maximum flat body dimensions from the manufacturer drawing and omits its FPC, bezel and mounting. U1 is included as a conservative package envelope dimensioned from the Espressif QFN104 drawing. The remaining five unavailable component models still limit the fit result.

The optical housing, sensor, flex, encoder, wheel click spring and tactile switches require a combined mechanism validation. The six missing PCB package models and unresolved PCB-to-LCD contact still limit the overall fit claim. Durability, battery swelling, thread performance, moulding and physical feel require further validation.

## Wider case with the original display aperture

Run `python mechanical/case/build_display_case.py /tmp/atlas-wide-display` to build the **84 × 104 × 18 mm** case and populated review STEP. The 66.769 × 50.769 mm aperture keeps its size and moves 1.7 mm down. The upper shutter moves 6 mm down. The front plane moves forward 2.25 mm, and four ledges below the display reserve 0.20 mm for support pads. The design uses the maximum outline of the [Newhaven NHD-3.5-320240JF-ASXP](https://newhavendisplay.com/content/specs/NHD-3.5-320240JF-ASXP.pdf).

The [wide case fit report](../../assets/engineering/case/wide-display-fit.json) records 0.780 mm nominal clearance to the PCB, zero detected solid overlaps for the LCD body or the tested case packages, and zero hinge-leaf intersections across 181 positions. The camera housing and cables, display flex, support pads, active switch travel, manufacturing tolerances and physical tests remain open.

The display drawing calls for parallel RGB, a 54-contact FFC and a separate constant-current backlight driver. The M23 netlist has no display connector or backlight driver. Its native CSI and DSI pins are unconnected. The wide panel is a mechanical candidate while its display interface, backlight, flex path and connector position are designed.

## Shared exterior and exploded inspection

`case-geometry.js` loads `assets/engineering/case/case.glb` in the homepage and the engineering inspector. The earlier visual covers and decorative grille overlays are hidden. The camera, screen, wheel and control faces retain their original source geometry. No new enclosure dimensions are introduced by this revision.

`assembly-motion.js` defines millimetre offsets and eased movement windows from the assembled pose. The four phases release rear screws, separate covers and front controls, expose the internals, then separate mechanism hardware. The wheel spindle moves along Z before the flanged bushings separate in opposite Z directions. The hinge clip and pin move along X before the camera housing and moving barrel travel together. The perimeter frame stays at the datum.

These are explanatory exploded paths. They do not establish a physical service procedure, fastening of the original control faces, cable disconnect order, interference-free removal or flex fatigue. The geometry and existing fit limits above remain unchanged.

Select a group to inspect source part names and rendered bounds, focus, isolate or hide it. Reset and view changes restore the same objects to their original positions. The inspector suspends drawing when outside the viewport. The homepage draws on demand when rotation and UI animations are idle, and skips hidden old shells during ray picking.

Validation includes `node --test validation/models/assembly-motion.test.mjs`, staged browser tests before deployment, public asset hashes including the CAD case and motion module, and public desktop/mobile Chromium screenshots. Mobile viewport tests do not replace physical Safari testing.

The assembled screenshot exposes PCB colour around the D-pad through the current circular control opening. The retained visual D-pad/seat bounds extend from Z=7.538 to 12.092 mm and Z=7.646 to 8.354 mm respectively at the shared scale. The case front extends to Z=7.860 mm. This is an unresolved control-face/cover interface, excluded by the existing case-only fit report. The aperture, backing/retention and operating travel must be designed together before a combined assembly fit claim. No extra cosmetic cover was added to conceal this issue.
