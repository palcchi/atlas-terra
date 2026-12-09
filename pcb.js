import { atlasParts } from './r4-parts.js';

// Placement coordinates in mm from the carrier centre. +Y points toward the lens hinge.
export const carrier = {
  size: [52, 62, 1.2],
  at: [1, 12, atlasParts.carrierZ],
  holes: [[-23, -28], [-23, 28], [23, 28], [23, -28]],
  places: [
    { ref: 'U1', label: 'LCD logic and backlight stage', x: 4, y: 7, w: 12, h: 13, depth: 1.4, color: 0x24332e },
    { ref: 'J1', label: 'LCD FPC 40-pin reserve', x: 21, y: 10, w: 4, h: 23, depth: 1.2, color: 0xccad77 },
    { ref: 'J2', label: 'CSI camera FPC', x: -16, y: 25, w: 9, h: 4, depth: 1.2, color: 0xccad77 },
    { ref: 'J3', label: 'USB-C daughterboard', x: -2, y: -27, w: 11, h: 4, depth: 1.25, color: 0xcbad6c },
    { ref: 'J4', label: 'Wheel and buttons FPC', x: -21, y: 7, w: 4, h: 11, depth: 1.1, color: 0xccad77 },
    { ref: 'J5', label: 'Battery and NTC', x: -18, y: -18, w: 6, h: 5, depth: 1.8, color: 0xc9c9bd },
    { ref: 'U2', label: 'BQ24074 charger zone', x: -13, y: -24, w: 6, h: 5, depth: 1, color: 0x2d3437 },
    { ref: 'U3', label: 'I²S class-D audio zone', x: 19, y: -13, w: 6, h: 7, depth: 1, color: 0x27342d },
    { ref: 'U4', label: 'Power regulator zone', x: 13, y: -24, w: 11, h: 7, depth: 1.8, color: 0x3c3b33 },
    { ref: 'J6', label: 'Speaker and mic harness', x: 21, y: -8, w: 4, h: 8, depth: 1.15, color: 0xd6c4a0 },
  ],
};

export function kicadPlacement() {
  const [w, h, d] = carrier.size;
  const cx = 100, cy = 100;
  const outline = `(gr_rect (start ${cx - w / 2} ${cy - h / 2}) (end ${cx + w / 2} ${cy + h / 2})
    (stroke (width 0.05) (type default)) (fill none) (layer "Edge.Cuts"))`;
  const footprints = carrier.places.map(({ref, label, x, y, w, h}) => {
    const x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2;
    return `(footprint "Atlas:Placement_${ref}" (layer "F.Cu") (at ${cx + x} ${cy - y})
      (attr exclude_from_pos_files exclude_from_bom)
      (fp_text reference "${ref}" (at 0 0) (layer "F.SilkS") (effects (font (size 0.8 0.8) (thickness 0.13))))
      (fp_text value "${label.replace('²', '2')}" (at 0 0) (layer "F.Fab") (effects (font (size 0.65 0.65) (thickness 0.12))))
      (fp_rect (start ${x0} ${y0}) (end ${x1} ${y1}) (stroke (width 0.05) (type default)) (fill none) (layer "F.CrtYd")))`;
  });
  for (const [i, [x,y]] of carrier.holes.entries()) {
    footprints.push(`(footprint "Atlas:Mechanical_M2" (layer "F.Cu") (at ${cx + x} ${cy - y})
      (attr board_only exclude_from_pos_files exclude_from_bom)
      (fp_text reference "H${i+1}" (at 0 -2) (layer "F.SilkS") (effects (font (size 0.7 0.7) (thickness 0.12))))
      (pad "" np_thru_hole circle (at 0 0) (size 2.2 2.2) (drill 2.2) (layers "*.Cu" "*.Mask")))`);
  }
  return `(kicad_pcb (version 20240108) (generator "atlas_placement")
  (general (thickness ${d}))
  (paper "A4")
  (layers (0 "F.Cu" signal) (1 "In1.Cu" power) (2 "In2.Cu" signal) (31 "B.Cu" signal)
    (32 "B.Adhes" user "B.Adhesive") (33 "F.Adhes" user "F.Adhesive")
    (34 "B.Paste" user) (35 "F.Paste" user) (36 "B.SilkS" user "B.Silkscreen")
    (37 "F.SilkS" user "F.Silkscreen") (38 "B.Mask" user) (39 "F.Mask" user)
    (40 "Dwgs.User" user "User.Drawings") (41 "Cmts.User" user "User.Comments")
    (42 "Eco1.User" user "User.Eco1") (43 "Eco2.User" user "User.Eco2")
    (44 "Edge.Cuts" user) (45 "Margin" user) (46 "B.CrtYd" user "B.Courtyard")
    (47 "F.CrtYd" user "F.Courtyard") (48 "B.Fab" user) (49 "F.Fab" user))
  (setup (pad_to_mask_clearance 0))
  ${outline}
  (gr_text "ATLAS R4 / CM4 CARRIER PLACEMENT" (at 100 133) (layer "Dwgs.User") (effects (font (size 1 1) (thickness 0.15))))
  ${footprints.join('\n  ')}
)\n`;
}
