import { atlasParts } from './r5-parts.js';

// Placement coordinates in mm from the carrier centre. +Y points toward the lens hinge.
export const carrier = {
  size: [52, 62, 1.2],
  at: [1, 12, atlasParts.carrierZ],
  holes: [[-23, -25], [-23, 28], [23, 28], [23, -25]],
  places: [
    { ref:'U1', label:'Media SoC reference', x:-4, y:5, w:13, h:13, depth:1.6, color:0x24282b },
    { ref:'U2', label:'LPDDR', x:-15, y:6, w:7, h:10, depth:1, color:0x22292a },
    { ref:'U3', label:'eMMC', x:6, y:10, w:6, h:8, depth:.95, color:0x353b39 },
    { ref:'U4', label:'SoC rail sequencing PMIC', x:7, y:-5, w:5, h:5, depth:1, color:0x353939 },
    { ref:'J1', label:'DSI display flex', x:19, y:12, w:4, h:20, depth:1.2, color:0xb3986a },
    { ref:'J2', label:'CSI camera flex', x:-16, y:23, w:11, h:4, depth:1.2, color:0xb3986a },
    { ref:'J3', label:'USB daughterboard interconnect', x:0, y:-27, w:12, h:3, depth:1.1, color:0xb3986a },
    { ref:'J4', label:'Keys and encoder', x:-20, y:-9, w:4, h:12, depth:1.2, color:0xb3986a },
    { ref:'J5', label:'Cell and NTC harness', x:-14, y:-22, w:6, h:5, depth:1.6, color:0xcdc4a9 },
    { ref:'U5', label:'Charger and power-path region', x:-6, y:-17, w:6, h:6, depth:1.2, color:0x302f2b },
    { ref:'U6', label:'Audio output amp', x:16, y:-10, w:5, h:5, depth:1, color:0x303531 },
    { ref:'J6', label:'Speaker and microphone', x:17, y:-20, w:7, h:4, depth:1.15, color:0xcdc4a9 },
    { ref:'U7', label:'Low-profile Wi-Fi region', x:8, y:24, w:12, h:7, depth:1.5, color:0x82888b },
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
  (gr_text "ATLAS / CUSTOM LOGIC PLACEMENT" (at 100 133) (layer "Dwgs.User") (effects (font (size 1 1) (thickness 0.15))))
  ${footprints.join('\n  ')}
)\n`;
}
