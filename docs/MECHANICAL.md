# Atlas R3 mechanical assembly

The current part selection, measured hinge sweep and R4 boards are in the [R4 report](R4.md).

The exploded view shows part separation along the actual enclosure split and fastener axes. The case geometry is authored as millimetre solids in [atlas_mechanics.py](../hardware/atlas_mechanics.py). The web viewer uses the tessellation of those same solids for the two shells, glass, keycaps, gasket sections, inserts and screws. The electronics are detailed placement models based on the R2 board envelope.

## Assembly order

1. **Front module.** Bond the cover lens into its recessed seat with a supplier-specified adhesive. Insert the three keycaps from inside so their shoulders sit behind the panel openings. Locate the LCD, button PCB and flex. The bracket, tape, silicone return stack and repair procedure still need part selection.
2. **Rear module.** Seat the carrier on its four aligned standoffs. Mount the USB-C board behind the bottom cutout. Put the protected cell in the guide pocket with an insulating liner and a removable pull tab. Locate the speaker, the isolated bottom microphone and the camera mechanism. The exploded view shows their reference envelopes. Cable slack, connector access and the acoustic duct need detailed CAD.
3. **Join.** Install the brass inserts into the front towers, connect the flexes and harnesses, then seat the gasket segments in the split groove. The four external screws enter from the rear. The gasket is interrupted at the wheel, power key and USB-C. Those openings need their own sealing strategy if ingress resistance is a requirement.
4. **Inspect.** Check that the cover sits flush, the d-pad and keys return freely, the camera clears the housing throughout travel, the charge cable mates without side load, and the PCB and cell stay isolated from the screws and ribs.

| CAD feature | Nominal concept dimension or relationship |
| --- | --- |
| Body | 104 × 74.5 × 14 mm (H × W × D), excluding exterior protrusions |
| Shell walls | 1.5 mm side walls, 1.35 mm front and rear face |
| Bezel | Recessed 67 × 51 mm glass seat, 54.4 × 41.1 mm display aperture |
| Closure axes | Four at X ±32.5 mm, Y ±43 mm. Rear screws enter through stepped bores into front insert towers |
| PCB standoffs | Four axes matched to the existing carrier hole centres. The front faces of the standoffs meet the nominal rear face of the PCB |
| Battery space | Nominal guide-to-cell clearances followed by supplier pack, retention and swelling checks |
| Gasket | Nominal split-line segments, with a groove on each half and breaks at the side controls and USB-C |

## From visual prototype to production

| Release gate | Evidence needed |
| --- | --- |
| **Mechanical prototype** | Vendor drawings for the panel, cell, camera flex, wheel and inserts. Replace reference bodies with supplier STEP files. Solve the antenna, microphone port, speaker duct, adhesive, PCB service access and the entire camera sweep in CAD. Build a PA12 fit sample and evaluate assembly, ergonomics and repair access. |
| **Engineering validation** | Real schematic, routed PCB, electrical design checks and power measurements. Check charging and battery protection, thermal margins, flex life, mechanical retention and port durability on representative units. Document rated conditions before assigning any durability or ingress claim. |
| **Design validation** | Stack-up and critical-dimension drawings, supplier DFM review, tool draft and mould parting decisions, material and finish samples, drop/temperature and regulatory validation as applicable. |
| **Production validation** | Controlled BOM with approved sources, assembly instructions with torque and adhesive specs, line fixtures, inspection plan and a pilot run with yield evidence. |

These phases are follow-on work. The package is a mechanical study, with enclosure solids and aligned mounting features. The published KiCad file is a placement board. Fastener threads, draft angles, optical fit, seal compression, loaded flex geometry and production tolerances need separate validation.

Regenerate editable CAD output and browser assets with CadQuery:

```sh
python hardware/atlas_mechanics.py --step Atlas-R3-Mechanical-Study.step --web hardware/meshes
```

- [KiCad PCB editor 3D and STEP export](https://docs.kicad.org/9.0/en/pcbnew/pcbnew.html)
- [Xometry injection moulding design guide](https://xometry.pro/wp-content/uploads/2025/03/EN-EU-eBook_-Injection-Moulding-Design-Guide.pdf)
