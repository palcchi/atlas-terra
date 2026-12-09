# Atlas R2 viewer and assets

| Source | Purpose |
| --- | --- |
| [exterior.js](../exterior.js) | Editable millimetre geometry derived from Figma frame 25:21 and the orthographic board 32:356. Keeps named wheel, button, camera and annotation anchors. |
| [hardware.js](../hardware.js) | Millimetre packaging volumes, model details and OBJ export for individual assemblies. |
| [pcb.js](../pcb.js) | Shared carrier outline, holes and placement blocks for the simulator and KiCad export. |
| [atlas-r2-placement.kicad_pcb](../hardware/atlas-r2-placement.kicad_pcb) | Editable KiCad placement study. The boxes represent future footprints. |
| [launcher.js](../launcher.js) | Order and direction shared by the launcher, wheel and companion OS. Also maps voice transcripts to local media actions. |
| [viewer.js](../viewer.js) and [simulator.js](../simulator.js) | Model controls, LCD texture generation and Atlas OS interactions. |
| [assets/models](../assets/models/) | Earlier Blender and GLB iteration. The browser uses the procedural R2 geometry. |
| [assets/reference](../assets/reference/) | Original Figma dimensions and logo reference. |

Use **Front**, **Rear**, **Left**, or **Bottom** to inspect the corresponding views. **Exterior OBJ** exports the current exterior pose as named geometry without materials or textures. **Exploded view** moves the assembly volumes along the front/rear axis. Its OBJ export gives simplified component bounds in assembled locations. Use import scale 0.001 in metre-based apps.

After changing the board data, regenerate the KiCad placement file.

```sh
node --input-type=module -e "import { kicadPlacement } from './pcb.js'; import { writeFileSync } from 'node:fs'; writeFileSync('hardware/atlas-r2-placement.kicad_pcb', kicadPlacement());"
```

Test reduced-motion mode and the poster fallback in addition to a WebGL browser. On the 3D LCD, verify a downwards wheel drag advances the detent with the same movement of the visible reel, and verify Camera uses the same live renderer as every other detent.
