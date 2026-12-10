"""Measure moving-leaf interference with the case solids at one degree steps."""
import json
import runpy
from pathlib import Path
model=runpy.run_path(str(Path(__file__).with_name('build_case.py')))
axis=tuple(model[key] for key in ('hx','hy','hz'))
end=(axis[0]+1,axis[1],axis[2])
parts=model['parts']
leaf=next(shape.val() for _,shape,_,group in parts if group=='Hinge barrel')
hits={}
for angle in range(181):
    moving=leaf.rotate(axis,end,angle)
    bb=moving.BoundingBox()
    for name,shape,_,group in parts:
        if group=='Hinge barrel':
            continue
        other=shape.val().BoundingBox()
        if any(getattr(bb,a+'min')>=getattr(other,a+'max') or getattr(other,a+'min')>=getattr(bb,a+'max') for a in 'xyz'):
            continue
        if moving.intersect(shape.val()).Volume()>.001:
            hits.setdefault(name,[]).append(angle)
out=dict(axis_mm=axis,axis_direction=[1,0,0],angles_deg=[0,180],samples=181,
         threshold_mm3=.001,intersections=hits,
         scope="Moving barrel and leaf against the other 23 nominal case solids. Camera module, optical housing, flex and tolerances excluded.")
(model['OUT']/'hinge-sweep.json').write_text(json.dumps(out,indent=2)+'\n')
print(out)
if hits:
    raise SystemExit("Assembly interference found; inspect report")
