"""Extract and verify each named F.Cu route directly from the compact board."""
from pathlib import Path
import json
import pcbnew as k
from control_routes import ROUTES

here = Path(__file__).resolve().parent
board = k.LoadBoard(str(here / "atlas-compact.kicad_pcb"))
parts = {part.GetReference(): part for part in board.GetFootprints()}


def point(vector):
    return tuple(round(k.ToMM(v), 6) for v in vector)


def edge(net, start, end):
    return net, tuple(sorted((start, end)))


copper = {}
for track in board.GetTracks():
    if type(track) == k.PCB_TRACK and track.GetLayer() == k.F_Cu:
        copper[edge(track.GetNetname(), point(track.GetStart()), point(track.GetEnd()))] = k.ToMM(track.GetWidth())

rows = []
for net, source, destination, bends in ROUTES:
    terminals = []
    for endpoint in (source, destination):
        ref, number = endpoint.split(".")
        pad = parts[ref].FindPadByNumber(number)
        if pad.GetNetname() != "/" + net:
            raise ValueError(f"Net changed on {endpoint}")
        terminals.append(point(pad.GetPosition()))
    points = [terminals[0], *bends, terminals[1]]
    widths = [copper[edge("/" + net, a, b)] for a, b in zip(points, points[1:])]
    rows.append(dict(net=net, source=source, destination=destination, points=points, widths_mm=widths))

# Show the actual land boundaries near the selected signals. KiCad can
# approximate rounded corners with more than one polygon per pad.
windows = []
for row in rows:
    xs, ys = zip(*row["points"])
    span = max(max(xs)-min(xs), max(ys)-min(ys), 4)
    x, y = (max(xs)+min(xs))/2, (max(ys)+min(ys))/2
    windows.append((x-span, y-span*.7, x+span, y+span*.7))
lands = []
for ref, part in sorted(parts.items()):
    for pad in part.Pads():
        if not pad.IsOnLayer(k.F_Cu) or pad.GetAttribute() == k.PAD_ATTRIB_NPTH:
            continue
        box = pad.GetBoundingBox()
        x, y = point(box.GetOrigin())
        w, h = point(box.GetSize())
        if not any(x <= r and x+w >= l and y <= b and y+h >= t for l,t,r,b in windows):
            continue
        polygon = pad.GetEffectivePolygon(k.F_Cu)
        contours = []
        for i in range(polygon.OutlineCount()):
            line = polygon.Outline(i)
            vertices = [point(line.CPoint(j)) for j in range(line.PointCount())]
            contours.append("M"+" ".join(f"{px:.3f},{py:.3f}" for px,py in vertices)+"Z")
        lands.append([ref+"."+pad.GetNumber(), "".join(contours)])
lands.sort()
outline = board.GetBoardEdgesBoundingBox()
report = dict(layer="F.Cu", units="mm", outline=[*point(outline.GetOrigin()), *point(outline.GetSize())],
              copper=[[a, b, width] for (_, (a, b)), width in sorted(copper.items())],
              routes=rows, lands=lands)
out = here.parents[2] / "assets/engineering/m23/control-routing.json"
out.write_text(json.dumps(report, separators=(",", ":"))+"\n")
