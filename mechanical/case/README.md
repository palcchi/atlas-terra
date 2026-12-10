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
    python mechanical/case/check_packaging.py

The first command regenerates the case assets, checks closed pairs and samples the moving hinge leaf from 0 to 180 degrees. The second checks the case against the packaging STEP published in this repository. Both stop on reported overlaps above 0.001 mm³. Touching faces and subthreshold volumes do not fail these checks. The linear separation slider illustrates disassembly. It does not establish insertion order or tool access.

The optical housing, sensor, flex, encoder, wheel click spring and tactile switches require a combined mechanism validation. The six missing PCB package models and unresolved PCB-to-LCD contact still limit the overall fit claim. Durability, battery swelling, thread performance, moulding and physical feel require further validation.
