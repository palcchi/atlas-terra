# Atlas engineering draft after M20

The existing public M20 asset is a KiCad placement export. Its exterior and board overlay use independent provisional placements. A body height normalized to 104 mm does not establish fit or imply the exterior is 62 mm wide. The 62 × 104 × 15.5 mm frame is the current mechanical target.

## Electrical work

The combined native schematic and its registered local symbol library were updated together. The DM3AT and USB4105 shields use the current KiCad SH pad identifiers. Older stock footprint shield identifiers are mapped explicitly by the placement generator. The TPS259530 uses the stock KiCad TI DSG0008A land pattern vendored for reproducibility under the [KiCad library license](https://github.com/KiCad/kicad-footprints/blob/master/LICENSE.md). The TPS63070 uses a custom RNM0015A land pattern with distinct copper and mask-defined power pads and split paste apertures based on TI 4222000/B, pages 39–41 of the [datasheet](https://www.ti.com/lit/ds/symlink/tps63070.pdf). The custom stencil shapes still need a fabrication-house overlay review. There is no qualified regulator STEP model.

All seven links remain DNP in the actual KiCad schematic. Each net pair was reviewed as an independent boundary:

| Link | Boundary | Outstanding integration evidence |
| --- | --- | --- |
| R52 | USB protection to charger VBUS | Qualified advertised-current policy, input transient review and reverse-current behavior |
| R53 | Charger SYS to regulator VIN | Worst-case battery/system voltage and inrush, EN behavior, fault isolation |
| R54 | 3.3 V regulator to processor rail | Remove competing bench feed, startup order, load transients and brownout recovery |
| R55 | Host SCL to charger SCL | Confirm which pull-ups remain active with charger or host unpowered |
| R56 | Host SDA to charger SDA | Measure and review off-state leakage; verify charger reset defaults and safe inhibit |
| R57 | Host SCL to gauge SCL | Confirm always-powered gauge and host-off I/O tolerance or use isolation |
| R58 | Host SDA to gauge SDA | Verify shared-bus addressing, stuck-low recovery and backfeeding in both power states |

Local KiCad 10 measured 145 schematic entries, 432 connected nodes across 88 nets, seven isolated links, and ERC 0 errors and 0 warnings with registered libraries. The generated PCB has 145 footprints, four layers, zero tracks, 159 DRC violations and 352 unconnected pads under local KiCad 10. Those counts describe the new packaging study only. The old report came from a different KiCad run, so the totals should not be interpreted as a directly comparable DRC trend.

## Mechanical check

The nominal 52 × 64 × 1.6 mm substrate fits the inner rectangular envelope by 3.0 mm in X, 7.0 mm in Y, and 3.45 mm in Z at the provisional board datum. The 43 × 38 mm battery reserve intersects the substrate by 1.30 mm in depth. A selected cell, swelling clearance, screw boss and component-height model are needed before moving to a body layout that satisfies both. The native board and substrate STEP are draft outputs. Complete populated STEP, actual camera module, full manufacturing CAD and final tolerance checks remain open.

## Firmware and release

The P4 development-board SD probe now opens a PCM16 WAV sample read-only, verifies container sizes and format, and reports channels, frame count and sample rate. The host test exercises an odd-length metadata chunk and truncated data. Speaker playback requires a selected and verified audio chain. The native display, power and storage code remain development-board diagnostics. A physical prototype is required to measure display FPS, runtime, audio quality, protection response, thermal behavior, hinge fatigue and assembly tolerances. Complete peripheral design and routing, protected cell selection, and mechanical integration are outstanding digital work.

Run `validation/check_release.py <erc.rpt> <drc.rpt> <placement.json> <package-dir>` for the electrical and output gate. It currently rejects the draft. A complete release also requires all verified hardware selections, fit evidence, firmware integration and physical qualification.
