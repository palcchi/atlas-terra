# Atlas

Atlas is a pocket media-player design study. A thumb wheel opens a music and video library, a 180° camera can face forward or back, and the raised front controls provide navigation, a shutter and a Terra shortcut. **Atlas** is the device. **Terra** is its proposed assistant.

- [Current Figma design](https://www.figma.com/design/BXWO8O79f3Dveksw6SJCbC/-1-Project--Copy-?node-id=32-356)
- [Portfolio case study](https://www.valliant.works/studycase/atlas)
- [R3 mechanical assembly and production gates](docs/MECHANICAL.md)
- [Atlas design study and electrical paths](docs/DESIGN-STUDY.md)
- [Archived R4 vendor fit and boards](docs/R4.md)
- [Earlier engineering study and trade-offs](docs/ENGINEERING.md)
- [Product and input behaviour](docs/PRODUCT.md)
- [Model assets and viewer maintenance](docs/VIEWER.md)
- [Prototype roadmap](docs/ROADMAP.md)

## Run the simulation

```sh
python3 -m http.server 8000
```

Open http://localhost:8000/ in a browser. Drag the product to orbit it. Scroll or drag the orange wheel on the model to browse, then press it to select. Open **Exploded view** to inspect the R3 shell, gasket, keys, PCB, standoffs and fastener axes. **Export OBJ** downloads the selected model parts or the full assembly at their installed coordinates. Coordinates are in millimetres. Use an import scale of 0.001 in a metre-based scene. **Flip camera** animates the two positions. **Check hinge** exposes the sampled separation at each angle.

The Atlas OS panel supports local MP3 and compatible MP4 files, a generated test melody, a simulated camera and album, and the Signal Catch minigame. The Wi-Fi screen demonstrates connection states. Press Terra to try short music commands by typing or using your browser’s speech recognition. Files selected for playback stay in the browser. If WebGL fails, the app controls remain available next to the exterior poster.

## Work on the 3D assets

R2 uses editable geometry in [exterior.js](exterior.js). The browser’s **Exterior OBJ** button exports the current 3D pose. [atlas.blend](assets/models/atlas.blend) and [atlas.glb](assets/models/atlas.glb) are the earlier portfolio model. The R2 body is 104 × 74.5 × 14 mm. [hardware.js](hardware.js) defines the internal volumes in millimetres, and the [KiCad placement board](hardware/atlas-r2-placement.kicad_pcb) can be opened directly in KiCad.

[Open the GitHub Pages preview](https://palcchi.github.io/atlas-terra/).

[Archived offline viewer](archive/atlas-360-offline.html)
