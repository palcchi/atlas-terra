# Atlas camera and display fit

The accepted Blender exterior supplies the device datum. The camera pivot moves up 1.0 mm at 104 mm case height. The camera children keep their closed-position world transforms. The web export includes the original 180° animation with the revised pivot.

The Blender sweep samples 181 positions at one degree intervals. The original move intersected the rear shell from 63° and the midframe from 122°. The revised model has no sampled camera intersections with either shell or the midframe. The moving housing still intersects the hinge cap at 0–56°. A bushing, end stops, flex routing and fatigue checks require engineering geometry for the hinge. The preview exposes the sample report and allows direct angle inspection.

The KiCad populated STEP uses the same origin as the substrate-only export. In that datum the 3 mm provisional display volume contacts the populated mainboard. Two unnamed features in the KiCad GLB have overlapping bounds with the display volume. Their front extents are 4.49 mm and 3.29 mm, measured along Z. This evidence cannot assign component designators to those features. The original 39 × 31.5 mm envelope is undersized. The Figma screen mesh measures 66.769 × 50.769 mm. The STEP study tests that full width and height at a thickness of 1.1 mm, with the volume front at Z +6 mm. It has no selected panel or validated FPC and mounting stack.

The preview publishes the CAD and the clearance findings together. An LCD contact keeps the design blocked for fabrication. The compact PCB still has 18 local copper tracks and 219 open connections. Power integration, signal routing, complete component geometry and prototype measurements remain open.
