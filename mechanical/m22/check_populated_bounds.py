"""Inspect the published KiCad and Blender meshes in the viewer's mm datum.

Flags axis-aligned envelope intersections. Does not resolve mesh contact,
missing package models, compliant parts or the actual enclosure cavity.
"""
import argparse
import itertools
import json
import re
import struct
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
ENGINEERING = ROOT / "assets/engineering"


def mesh_boxes(path):
    raw = path.read_bytes()
    magic, version, size, json_size, kind = struct.unpack_from("<4sIIII", raw)
    if (magic, version, size, kind) != (b"glTF", 2, len(raw), 0x4e4f534a):
        raise ValueError(f"Invalid GLB: {path}")
    doc = json.loads(raw[20:20 + json_size])
    start = 28 + json_size
    boxes = {}

    def visit(index, parent):
        node = doc["nodes"][index]
        x, y, z, w = node.get("rotation", [0, 0, 0, 1])
        local = np.eye(4)
        local[:3, :3] = np.array([
            [1-2*y*y-2*z*z, 2*x*y-2*z*w, 2*x*z+2*y*w],
            [2*x*y+2*z*w, 1-2*x*x-2*z*z, 2*y*z-2*x*w],
            [2*x*z-2*y*w, 2*y*z+2*x*w, 1-2*x*x-2*y*y],
        ]) @ np.diag(node.get("scale", [1, 1, 1]))
        local[:3, 3] = node.get("translation", [0, 0, 0])
        if "matrix" in node:
            local = np.array(node["matrix"]).reshape(4, 4).T
        world = parent @ local
        if "mesh" in node:
            points = []
            for prim in doc["meshes"][node["mesh"]]["primitives"]:
                acc = doc["accessors"][prim["attributes"]["POSITION"]]
                assert acc["type"] == "VEC3" and acc["componentType"] == 5126
                view = doc["bufferViews"][acc["bufferView"]]
                offset = start + view.get("byteOffset", 0) + acc.get("byteOffset", 0)
                xyz = np.ndarray((acc["count"], 3), dtype="<f4", buffer=raw,
                                 offset=offset, strides=(view.get("byteStride", 12), 4))
                points.append(xyz @ world[:3, :3].T + world[:3, 3])
            pts = np.vstack(points)
            boxes[node.get("name", str(index))] = np.array([pts.min(0), pts.max(0)])
        for child in node.get("children", []):
            visit(child, world)

    for node in doc["scenes"][doc.get("scene", 0)]["nodes"]:
        visit(node, np.eye(4))
    return boxes


def check(exterior, board):
    spec = json.loads((ENGINEERING / "m22/assembly.json").read_text())
    body = mesh_boxes(exterior)
    scale = 104 / np.ptp(body["Mid-frame"], axis=0)[1]
    shell = np.vstack([body[n] for n in ("Front shell", "Mid-frame", "Rear shell")])
    shell_size = (np.ptp(shell, axis=0) * scale).round(3).tolist()
    battery = np.array(spec["battery"]["at"]) + np.array([-.5, .5])[:, None] * spec["battery"]["reserve"]
    cavity = np.array([-.5, .5])[:, None] * spec["inner"]
    display = np.array(spec["display"]["at"]) + np.array([-.5,.5])[:,None] * spec["display"]["size"]
    outside, overlaps, display_hits = {}, [], {}
    for ref, bounds in mesh_boxes(board).items():
        corners = np.array(list(itertools.product(*bounds.T)))
        # KiCad GLB X right, Y normal, Z toward board bottom.
        atlas = corners[:, [0, 2, 1]] * [1000, -1000, 1000] + np.array(spec["pcb"]["at"]) - [0, 0, .755]
        lo, hi = atlas.min(0), atlas.max(0)
        extent = np.minimum(hi,display[1]) - np.maximum(lo,display[0])
        if np.all(extent>.001):
            display_hits[ref] = {"aabb_overlap_mm": extent.round(3).tolist(),
                                 "front_extent_mm": round(float(hi[2]),3)}
        if not re.fullmatch(r"[A-Z]+\d+", ref):
            continue
        over = max(np.max(cavity[0]-lo), np.max(hi-cavity[1]))
        if over > .001:
            outside[ref] = round(float(over), 3)
        if np.all(np.minimum(hi,battery[1]) > np.maximum(lo,battery[0])):
            overlaps.append(ref)
    return {"units": "mm", "source_case_including_front_and_rear_shell": shell_size,
            "component_bounds_outside_candidate_cavity_mm": dict(sorted(outside.items())),
            "component_bounds_intersecting_battery_reserve": sorted(overlaps),
            "mesh_bounds_intersecting_provisional_display": display_hits,
            "scope": "Published package meshes only. Empty entries do not clear missing components, leads, curved cavity walls, tolerance or swelling."}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--board", type=Path, default=ENGINEERING / "m20/atlas-m20.glb")
    parser.add_argument("--out", required=True, type=Path)
    args = parser.parse_args()
    args.out.write_text(json.dumps(check(ROOT / "assets/models/atlas.glb", args.board), indent=2) + "\n")
