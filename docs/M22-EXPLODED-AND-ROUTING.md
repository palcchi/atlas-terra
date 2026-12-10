# M22 exterior, exploded assembly, and copper status

This is a digital engineering draft. The interactive page uses the original Blender exterior GLB and moves groups from their assembled positions. The generated movement list reports part count and signed translation in millimetres. Three.js GLB names are used so object selection matches the exported meshes.

## Exterior dimensions

- Source exterior after uniform scaling to 104 mm case height: 74.46 × 104 × 13.54 mm.
- Rigid packaging target used by the fit envelope: 74.46 × 104 × 15.75 mm.
- The target adds 2.21 mm in depth. The exterior shell has not yet been revised to that depth; it remains a packaging tradeoff to resolve before claiming fit.
- The side wheel tread is 1.5 mm thick at the 104 mm case scale.
- Original front-face proportions and Blender geometry are preserved. The GLB export now explicitly selects all source objects, including the camera mechanism and wheel tread.

## Exploded directions

The datum is at the device centre: X right, Y up, Z out from the screen. Offsets are translations from each group's assembled home position.

| Group | Parts | Translation (mm) |
|---|---:|---:|
| Front shell | 2 | 0, 0, +18 |
| Display stack | 3 | 0, 0, +25 |
| D-pad and front buttons | 6 | 0, 0, +30 |
| Thin scroll wheel | 2 | −18, 0, 0 |
| Camera housing and hinge | 2 | 0, +22, −18 |
| Strap ring | 3 | +18, +18, 0 |
| Speaker grille and USB-C details | 29 | 0, −22, −12 |
| Rear shell | 2 | 0, 0, −20 |
| Side power and controls | 2 | +18, 0, 0 |
| Main PCB (KiCad M20 placement) | 1 group | +32, 0, −8 |
| LP475085 battery envelope | 1 | −24, 0, −2 |
| Battery keep-out envelope | 1 | −24, 0, −2 |
| Display envelope | 1 | 0, 0, +22 |
| Battery lead channel | 1 | +30, 0, −5 |

Rigid group animation does not demonstrate hinge sweep, flex-cable routing, fatigue, or assembly tolerance.

## Copper currently routed

The M20 preview board generator places 145 footprints on a 52 × 64 mm four-layer candidate. Eighteen short F.Cu tracks connect local regulator bypasses, supply drops, and decouplers:

1. `REG_VAUX`: C48.1 → U6.3.
2. `REG_VIN_TEST`: C42.1 → C43.1 → U6.13, and C41.1 → U6.12.
3. ESP32-P4 supply drops: SD_IO_VDD (U1.85 → C27.1), SYS_3V3 (U1.62 → C12.1 and U1.75 → C13.1), USB_PHY_3V3 (U1.51 → C35.1 and C37.1 → C35.1), VDD_FLASH (U1.71 → C21.1), VDD_HP1 (U1.54 → C4.1), and VDD_PSRAM (C23.1 → U1.67).
4. Local supply groups: VDD_HP (C6.1 → C1.1), SYS_3V3 (C17.1 → R31.1, C11.1 → C2.1, C17.1 → C10.1, U2.4 → C15.1), and REG_3V3_TEST (U6.7 → C47.1).

The board also contains one F.Cu `GND` pour. This is not complete routing: the latest local KiCad report has 219 unconnected items and zero additional geometric violations after relocating reference text, reserving the U1 pin-one marker and bonding the four USB ground pads. Main system power paths, the seven inter-board DNP links, high-speed signals, return-plane stack-up, and latch integration remain open. Do not fabricate or power this candidate.

## Fit limits

The Cellevia LP475085 pack envelope is compared against the KiCad board substrate STEP, not populated component solids. Current rigid distances are 0.395 mm to the substrate, 3.25 mm to the provisional display envelope, and 1.25 mm to the cable channel. The STEP assembly uses simplified envelope shells and is not the original manufacturable enclosure. Populated component height, the extra package depth, cell swelling, thermistor attachment, connector exit, flex routing, and tolerances remain unverified.
