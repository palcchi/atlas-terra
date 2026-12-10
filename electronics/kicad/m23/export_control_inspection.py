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

outline = board.GetBoardEdgesBoundingBox()
report = dict(layer="F.Cu", units="mm", outline=[*point(outline.GetOrigin()), *point(outline.GetSize())],
              copper=[[a, b, width] for (_, (a, b)), width in sorted(copper.items())],
              routes=rows)
out = here.parents[2] / "assets/engineering/m23/control-routing.json"
out.write_text(json.dumps(report, separators=(",", ":"))+"\n")
