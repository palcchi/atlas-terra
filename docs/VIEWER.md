# Atlas assets and viewer

## Asset inventory

| File or folder | What it contains |
| --- | --- |
| [assets/models/atlas.glb](../assets/models/atlas.glb) | The canonical GLB from the portfolio, with geometry, embedded textures, and the camera flip animation. |
| [assets/models/atlas.blend](../assets/models/atlas.blend) | An editable Blender 4.3 scene imported from the GLB, with packed image data. Edit this when developing the enclosure further. |
| [assets/reference](../assets/reference/) | Original design-board and orthographic image exports, a prototype reference, and a showcase render. |
| [assets/viewer/atlas-cutout.webp](../assets/viewer/atlas-cutout.webp) | The cutout shown when the interactive viewer is unavailable. |
| [archive/atlas-first-model.glb](../archive/atlas-first-model.glb) | An earlier GLB iteration kept as a reference. |
| [archive/atlas-360-offline.html](../archive/atlas-360-offline.html) | A previous self-contained viewer with model and assets embedded. |
| [viewer.js](../viewer.js) | Current browser behavior, including orbit controls, animated display, camera flip, and hardware callouts. |
| [hardware.js](../hardware.js) | Millimetre geometry for the eleven packaging volumes and exploded view. |
| [simulator.js](../simulator.js) | Device state and the accessible Atlas OS companion panel. |
| [vendor](../vendor/) | The bundled Three.js runtime and its license. |

The Blender scene preserves the exported mesh geometry and animation. The original modifier stack, construction history, and manufacturing dimensions are model-development work. The [original outlined logo export](../assets/reference/atlas-logo.svg) serves the portfolio heading and simulated Home screen.

## Material study

The current model separates the pearl-white mid-frame and satin casing from the joint, anodized trim, and black polymer parts. The orange controls, recessed port surfaces, flash diffuser, camera housing, and lens have their own material assignments. These are appearance labels in the 3D model for editing and rendering.

## Keep these links intact when exporting

The viewer locates pieces by their GLB names. Keep the names below or update the references in `viewer.js` alongside the export.

| GLB name | Used for |
| --- | --- |
| `Figma display` | Display surface. The embedded texture is used when the menu is centered on Camera. The viewer draws the branded Home screen, app states, and animated menu onto the display at runtime. |
| `Scroll wheel rotor` | Rotating wheel assembly. The viewer checks for hits on its direct child meshes and then maps pointer motion to menu steps. |
| `Camera hinge` | Pivot for the moving camera and its callout. |
| `Camera flip` | Animation clip for the hinged camera, played in both directions. |
| `hotspot_screen`, `hotspot_navigation`, `hotspot_shutter`, `hotspot_terra` | Front callout anchors. |
| `hotspot_wheel`, `hotspot_keyring`, `hotspot_power`, `hotspot_camera`, `hotspot_speaker`, `hotspot_usb` | Side, top, rear, and bottom callout anchors. |

Three.js normalizes the three hardware names with spaces to `Figma_display`, `Scroll_wheel_rotor`, and `Camera_hinge` during loading. The model files already contain the meshes, transforms, and original anchor hierarchy. If you rebuild a control, check its pivot location and keep each hotspot close to the visible surface.

## Check an export

- Export glTF Binary with animations and textures included. Keep the existing orientation and scale so the viewer's orbit framing and callouts stay aligned.
- Serve the repository over HTTP and open the root viewer. Check the branded Home screen, launcher detents, front and rear lens positions, callout alignment, and the attachment loop. Open Exploded view to check isolation and layer spacing.
- Check reduced-motion behavior, where the viewer waits for input before rotating. Check the poster and GLB download on a browser without WebGL.
- Open the Blender file on its own and check that its materials and camera animation load without external files.

The bundled model was reopened in Blender 4.3.2 and exported again as GLB. That export retained the camera clip, all ten hotspot names, and seven embedded images.
