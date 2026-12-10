"""Check nominal casing parts against the published KiCad packaging assembly."""
import gzip
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import cadquery as cq

root=Path(__file__).resolve().parents[2]
assets=root/'assets/engineering'
with TemporaryDirectory() as folder:
    def unpack(source):
        dest=Path(folder)/source.stem
        dest.write_bytes(gzip.decompress(source.read_bytes()))
        return cq.Assembly.importStep(str(dest))
    case=unpack(assets/'case/case.step.gz')
    packaging=unpack(assets/'m23/atlas-populated-assembly.step.gz')

def solids(node):
    return node.toCompound().Solids()

def close(a,b):
    return all(getattr(a,d+'min')<getattr(b,d+'max') and getattr(b,d+'min')<getattr(a,d+'max') for d in 'xyz')

pairs=[]
for subsystem in ('KiCad_populated_mainboard','LP475085_clearance_reserve','LCD_provisional_stack_envelope','Battery_lead_side_channel'):
    obstacles=[(s,s.BoundingBox()) for s in solids(packaging.objects[subsystem])]
    for child in case.children:
        volume=0
        for part in solids(child):
            bounds=part.BoundingBox()
            volume+=sum(part.intersect(s).Volume() for s,b in obstacles if close(bounds,b))
        if volume>.001:
            pairs.append([child.name,subsystem,round(volume,4)])
report=dict(threshold_mm3=.001,overlap_pairs=pairs,case_parts=len(case.children),
            scope="Closed nominal case versus package solids present in published STEP, battery reserve, provisional LCD and lead channel. Volumes sum per solid.")
(assets/'case/packaging-fit.json').write_text(json.dumps(report,indent=2)+'\n')
print(report)
if pairs:
    raise SystemExit("Assembly interference found; inspect report")
