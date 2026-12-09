# Mechanical baseline and assembly specification (pre-CAD)

## Reference priority
1. Original Figma board: https://www.figma.com/design/wk9kOcwTPmuqGD1WT8W6J5/-1-Project?node-id=0-1
2. User-approved exterior revision, including shell proportions, pearl-white finish, orange **thin** edge wheel, raised plus and circular buttons.
3. Existing `assets/models/atlas.blend` and `assets/models/atlas.glb` geometry and animation.

**Dimension status: UNSET.** Do not infer millimetres from arbitrary GLB units and do not generate purported manufacturing STEP before scale is verified.

## Shared coordinate scheme (to be applied after measuring)
- Origin: centroid of the exterior enclosure's axis-aligned bounding box in the **assembled** state.
- +X: device right in front view; +Y: device top; +Z: toward user / front display.
- Dimensions in mm; transformations in degrees for documentation and radians for code.
- Datum A = exterior back face; Datum B = vertical center plane; Datum C = lower enclosure edge.
- Record per component: `part_id, parent_id, qty, material, width_mm, height_mm, depth_mm, origin_mm, orientation, fastener, fit_tolerance, supplier_ref, status`.

## Physical assembly hierarchy
```text
ATLAS-ASM
├─ exterior_front_shell
├─ interior_midframe
│  ├─ lcd_window + gasket + display_backer
│  ├─ directional_pad + actuator + switches
│  ├─ shutter_button + actuator + switch
│  ├─ terra_button + actuator + switch
│  ├─ wheel_tire + shaft + bearing/encoder + axial retainer + press-switch
│  ├─ main_pcb + insulating pads + screws
│  ├─ battery_pack + cushion/retainer + NTC lead
│  ├─ speaker + acoustic gasket + grille
│  ├─ usb_c_port + bracket
│  └─ camera_hinge_bracket
│     ├─ pivot_pin + retainers + mechanical stops
│     ├─ camera_carrier + lens + camera_module
│     └─ moving_fpc --> fixed_fpc_retainer --> PCB camera connector
├─ exterior_back_shell
├─ perimeter_seal (only if sealing is pursued)
└─ enclosure_fasteners
```

## Camera pivot proof required
- Measure actual hinge axis location and stop angles at 0° and 180°.
- Sweep rigid camera housing and lens across every angle (prefer continuous conservative bounds or <= 2° sample plus robust worst-case envelope).
- Record minimum measured clearance to front shell, back shell, wheel, display and structural posts.
- Test FPC routing with actual supplier minimum dynamic bend radius and fatigue data; rigid sweep **cannot** establish FPC safety.
- Provide sectional drawings and show retainer, cable routing, service and assembly direction.
- Specify mechanical stops so camera position is not limited by the flex cable.

## Thin scroll wheel proof required
- Keep visual strip thin relative to device body and avoid oversized iPod click-wheel reinterpretation.
- Design thumb contact ring, axle, encoder, click actuator, retainer and replaceable tire as separate parts.
- Verify wheel pinch clearance, underside engagement, shaft support, switch overtravel and thumb reach.
- Bench prototype detent and force before committing to an exact geometry.

## Review exports
- Orthographic front, back, left, right and side-by-side Figma comparisons.
- Hero view and sectioned assembly with exact shared part names.
- Exploded animation produced by translating the **same components** as the assembled model; not a standalone alternate GLB.
- STEP for structural parts, STL for printing, PDF dimensioned drawings and optionally GLB for viewer, all linked to one CAD revision.

## Open decisions (no guessed dimensions)
Envelope W/H/T, display mechanical size, wheel exposure/depth, button travel, camera barrel size, PCB max outline, battery thickness, port ingress, screw boss wall, hinge bearing fit, materials, tolerances and selected manufacturer components.
