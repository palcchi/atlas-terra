"""Build the fixture-pad variant from the edited M22 board; KiCad 10."""
from pathlib import Path
import json
import re
import shutil
import pcbnew as k

HERE = Path(__file__).resolve().parent
BASE = HERE.parent / "m22"
board = k.LoadBoard(str(BASE / "atlas-mainboard.kicad_pcb"))
manifest = json.loads((BASE / "layout.json").read_text())
entries = {p["ref"]: p for p in manifest["footprints"]}
source = HERE.parent / "m20"
schematic = (source / "atlas_m20_power_integration.kicad_sch").read_text()
library = HERE / "AtlasFixture.pretty"
library.mkdir(exist_ok=True)
fixture = {}
for old in list(board.GetFootprints()):
    ref = old.GetReference()
    entry = entries[ref]
    if not entry["footprint"].startswith("Connector_PinHeader_2.54mm:"):
        continue
    pins = {p.GetNumber(): p.GetNetname() for p in old.Pads()}
    count = len(pins)
    name = f"Fixture_1x{count:02}_P2.54"
    pads = "\n".join(f'(pad "{i+1}" smd circle (at 0 {2.54*i:.2f}) (size 1 1) (layers "F.Cu" "F.Mask"))'
                     for i in range(count))
    (library / (name + ".kicad_mod")).write_text(
        f'(footprint "{name}" (version 20241229) (generator pcbnew) (layer "F.Cu")\n'
        '(attr smd exclude_from_pos_files exclude_from_bom)\n'
        '(property "Reference" "REF**" (at 0 -2) (layer "F.SilkS") (effects (font (size .85 .85)(thickness .15))))\n'
        f'(fp_rect (start -.75 -.75) (end .75 {(count-1)*2.54+.75:.2f}) (stroke (width .05)(type default))(fill none)(layer "F.CrtYd"))\n'
        + pads + ')\n')
    fp = k.FootprintLoad(str(library), name)
    fp.SetFPID(k.LIB_ID("AtlasFixture", name))
    fp.SetReference(ref)
    fp.SetValue(old.GetValue())
    fp.SetOrientation(old.GetOrientation())
    fp.SetPosition(old.GetPosition())
    fp.Reference().SetPosition(old.Reference().GetPosition())
    board.Add(fp)
    for pad in fp.Pads():
        pin = pad.GetNumber()
        orig = old.FindPadByNumber(pin)
        assert pad.GetPosition() == orig.GetPosition(), (ref, pin)
        pad.SetNet(orig.GetNet())
    board.Delete(old)
    schematic = schematic.replace(entry["footprint"], "AtlasFixture:" + name)
    entry.update(footprint="AtlasFixture:" + name, model_paths=[], fixture_lands=True)
    x, y = entry["x_mm"], entry["y_mm"]
    entry["courtyard_mm"] = [x-.775,y-.775,x+.775,y+(count-1)*2.54+.775]
    fixture[ref] = pins
assert len(fixture)==13
manifest.update(revision="M23-FIXTURE-PAD-DRAFT", fixture=fixture)
manifest["warnings"] = [w for w in manifest["warnings"] if "bench headers retained" not in w]
manifest["warnings"].append("Bare fixture lands require a mating jig. J8 enable and J15 key require external contacts. Fixture current capacity remains unqualified.")
(HERE/"layout.json").write_text(json.dumps(manifest,indent=2)+"\n")
(HERE/"atlas-compact.kicad_sch").write_text(schematic.replace('(project "atlas_m20_power_integration"', '(project "atlas-compact"'))
shutil.copyfile(BASE/"atlas-mainboard.kicad_pro", HERE/"atlas-compact.kicad_pro")
(HERE/"fp-lib-table").write_text((BASE/"fp-lib-table").read_text().rstrip()[:-1] +
    '  (lib (name "AtlasFixture")(type "KiCad")(uri "${KIPRJMOD}/AtlasFixture.pretty")(options "")(descr "Bare probe pads")))\n')
(HERE/"sym-lib-table").write_text((source/"sym-lib-table").read_text().replace('/Atlas.kicad_sym','/../m20/Atlas.kicad_sym'))
k.SaveBoard(str(HERE/"atlas-compact.kicad_pcb"),board)
# KiCad CLI refills the saved board using the matching project's design rules.
import subprocess
subprocess.run(["kicad-cli", "pcb", "drc", "--refill-zones", "--save-board", "-o",
                str(HERE.parents[2]/"assets/engineering/m22/compact-drc.rpt"),
                str(HERE/"atlas-compact.kicad_pcb")],check=True)
