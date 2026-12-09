"""Calculate explicit package envelope conflicts for the provisional M20 board pose."""
import json
from pathlib import Path
import sys

geom = json.loads(Path(sys.argv[1]).read_text())
width, height = geom["board_outline_mm"]
datum = (0, -11, -1.5)
# Body origin at enclosure centre. X width, Y height and +Z toward LCD.
target = (62, 104, 15.5)
wall = 2.0  # provisional M1 mechanical wall
depth = 1.6  # nominal candidate substrate
inside = tuple(dimension / 2 - wall for dimension in target)
board_size = (width, height, depth)
board = tuple((centre - size / 2, centre + size / 2) for centre, size in zip(datum, board_size))
clearance = [round(min(lo + limit, limit - hi), 3) for (lo, hi), limit in zip(board, inside)]
battery = ((-21.5,21.5),(-25,13),(-6,-1))
overlap = [max(0, min(a[1],b[1]) - max(a[0],b[0])) for a,b in zip(board,battery)]
print(json.dumps({
    "status": "draft_packaging",
    "target_mm": target,
    "minimum_board_to_inner_rectangular_envelope_mm": clearance,
    "battery_reserve_to_substrate_overlap_mm": overlap if all(overlap) else None,
    "fabrication_allowed": False,
    "scope": "Substrate only. Corner radii, bosses, routing and component height excluded. Battery is an unselected reserve."
}, indent=2))
