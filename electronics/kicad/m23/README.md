# Atlas compact fixture-board candidate

Open atlas-compact.kicad_pro with KiCad 10. The board has 114 copper segments and nine vias. The seven isolation links remain DNP. The two added F.Cu connections join U6's enable pads and complete the R33–R34 link of the USB undervoltage divider.

The bench board's through-hole headers J1, J2 and J5–J15 extend 3.605 mm beyond the candidate cavity and their pins overlap the reserved battery volume. This variant brings the same 39 numbered contacts to the component face using 1 mm exposed copper lands on 2.54 mm pitch. USB-C and microSD retain their actual connectors. The fixture lands have no paste, drill or component body. J8 requires a fixture contact to enable the regulator. J15 exposes the power-key signal for fixture or control-board integration. Contact alignment and load current need a physical fixture test.

Regenerate from the committed M22 layout with system Python and the KiCad pcbnew bindings:

    /usr/bin/python3 electronics/kicad/m23/build_compact.py

The circuit's original Atlas symbol library and vendor footprints are resolved by the project tables. Keep the repository folder structure intact.

The envelope checker reads the vertices of published package meshes in the same datum as the viewer. It measures the midframe at 13.54 mm and the complete front-to-rear shell at 15.723 mm. Buttons, camera and strap ring extend outside this shell. Missing package models, moving mechanisms and cable paths still require clearance checks.

KiCad 10.0.8 recorded zero ERC errors and warnings, zero DRC violations, zero schematic parity issues and 192 unconnected items. Full routing and power integration remain prerequisites for fabrication.

U7 uses the project-local MAX17048G+T10 model in `models/`. Open the STEP to inspect its eight terminals, exposed pad and pin-one index. The editable CadQuery source records the dimensions from Analog Devices drawing 21-0168 Rev M, package T822+3. The assembly uses nominal dimensions and omits solder. Regenerate with `python models/build_max17048.py` from this directory using CadQuery 2.7.
