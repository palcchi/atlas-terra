# Atlas

Atlas is a pocket media-player design study. A thumb wheel opens a music and video library, a 180° camera can face forward or back, and the raised front controls provide navigation, a shutter and a Terra shortcut. **Atlas** is the device. **Terra** is its proposed assistant.

- [Current Figma design](https://www.figma.com/design/BXWO8O79f3Dveksw6SJCbC/-1-Project--Copy-?node-id=32-356)
- [Portfolio case study](https://www.valliant.works/studycase/atlas)
- [Engineering study and product trade-offs](docs/ENGINEERING.md)
- [Product and input behaviour](docs/PRODUCT.md)
- [Model assets and viewer maintenance](docs/VIEWER.md)
- [Prototype roadmap](docs/ROADMAP.md)

## Run the simulation

```sh
python3 -m http.server 8000
```

Open http://localhost:8000/ in a browser. Drag the product to orbit it. Scroll or drag the orange wheel on the model to browse, then press it to select. Open **Exploded view** to change layer spacing and isolate one of the eleven hardware volumes. **Export OBJ** downloads the selected volume or the whole packaging layout in its assembled position. Coordinates are in millimetres. Use an import scale of 0.001 in a metre-based scene. **Flip camera** animates the two positions.

The Atlas OS panel supports local MP3 and compatible MP4 files, a generated test melody, a simulated camera and album, and the Signal Catch minigame. The Wi-Fi screen demonstrates connection states. Terra is a concept screen. Files selected for playback stay in the browser. If WebGL fails, the app controls remain available next to the exterior poster.

## Work on the 3D assets

Open [atlas.blend](assets/models/atlas.blend) in Blender 4.3 or later. It contains editable meshes, materials, packed textures, anchors and camera animation. [atlas.glb](assets/models/atlas.glb) is the original portfolio export. The browser scales the body to 104 × 62 × 14 mm, and [hardware.js](hardware.js) defines the internal volumes in mm. See the engineering study for the physical assumptions and the difference between the Blender source and the calibrated viewer.

[Archived offline viewer](archive/atlas-360-offline.html)
