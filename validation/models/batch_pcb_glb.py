"""Batch KiCad's static PCB meshes by material for the web viewer."""
import argparse
from array import array
import gzip
import json
from pathlib import Path
import struct


def batch(source):
    magic, version, total, size, kind = struct.unpack_from("<4s4I", source)
    assert (magic, version, total, kind) == (b"glTF", 2, len(source), 0x4E4F534A)
    model = json.loads(source[20:20 + size])
    payload = memoryview(source)[28 + size:]
    assert len(model["buffers"]) == 1 and not model.get("extensionsRequired")
    assert not any(model.get(key) for key in ("textures", "animations", "skins"))

    def read(index, code, width):
        acc = model["accessors"][index]
        view = model["bufferViews"][acc["bufferView"]]
        layout = struct.Struct("<" + code * width)
        assert not acc.get("sparse") and view.get("byteStride", layout.size) == layout.size
        start = view.get("byteOffset", 0) + acc.get("byteOffset", 0)
        return layout.iter_unpack(payload[start:start + acc["count"] * layout.size])

    # Keep POSITION and NORMAL together when welding vertices so the edge
    # between coplanar and curved faces keeps its original shading.
    buckets = {}
    minimum = [float("inf")] * 3
    maximum = [-float("inf")] * 3
    original_draws = 0
    triangles = 0

    def visit(node_id, origin, axes):
        nonlocal original_draws, triangles
        node = model["nodes"][node_id]
        assert not any(key in node for key in ("matrix", "scale", "weights", "skin"))

        def orient(vector):
            return tuple(sum(component * basis[i] for component, basis in zip(vector, axes))
                         for i in range(3))

        offset = orient(node.get("translation", (0, 0, 0)))
        origin = tuple(a + b for a, b in zip(origin, offset))
        x, y, z, w = node.get("rotation", (0, 0, 0, 1))
        rotated = (
            (1 - 2*(y*y + z*z), 2*(x*y + z*w), 2*(x*z - y*w)),
            (2*(x*y - z*w), 1 - 2*(x*x + z*z), 2*(y*z + x*w)),
            (2*(x*z + y*w), 2*(y*z - x*w), 1 - 2*(x*x + y*y)),
        )
        axes = tuple(orient(v) for v in rotated)
        if "mesh" in node:
            for primitive in model["meshes"][node["mesh"]]["primitives"]:
                original_draws += 1
                assert primitive.get("mode", 4) == 4 and not primitive.get("targets")
                attrs = primitive["attributes"]
                assert set(attrs) == {"POSITION", "NORMAL"}
                assert all(model["accessors"][v]["componentType"] == 5126 for v in attrs.values())
                lookup, positions, normals, indices = buckets.setdefault(
                    primitive["material"], ({}, [], [], array("I")))
                mapping = []
                for position, normal in zip(read(attrs["POSITION"], "f", 3),
                                            read(attrs["NORMAL"], "f", 3), strict=True):
                    pos = tuple(round(a + b, 9) for a, b in zip(origin, orient(position)))
                    norm = tuple(round(n, 6) for n in orient(normal))
                    vertex = pos + norm
                    if vertex not in lookup:
                        lookup[vertex] = len(positions)
                        positions.append(pos)
                        normals.append(norm)
                        for axis, coord in enumerate(pos):
                            minimum[axis] = min(minimum[axis], coord)
                            maximum[axis] = max(maximum[axis], coord)
                    mapping.append(lookup[vertex])
                accessor = model["accessors"][primitive["indices"]]
                code = {5121: "B", 5123: "H", 5125: "I"}[accessor["componentType"]]
                indices.extend(mapping[i] for (i,) in read(primitive["indices"], code, 1))
                assert accessor["count"] % 3 == 0
                triangles += accessor["count"] // 3
        for child in node.get("children", []):
            visit(child, origin, axes)

    for node_id in model["scenes"][model.get("scene", 0)]["nodes"]:
        visit(node_id, (0, 0, 0), ((1, 0, 0), (0, 1, 0), (0, 0, 1)))

    data = bytearray()
    output = {key: [] for key in ("bufferViews", "accessors")}
    primitives = []

    def accessor(values, code, count, dimensions, component, bounds=None):
        start = len(data)
        data.extend(struct.pack(f"<{len(values)}{code}", *values))
        output["bufferViews"].append(dict(buffer=0, byteOffset=start, byteLength=len(data)-start,
                                          target=34963 if dimensions == 1 else 34962))
        data.extend(b"\0" * (-len(data) % 4))
        entry = dict(bufferView=len(output["bufferViews"])-1, componentType=component,
                     count=count, type="SCALAR" if dimensions == 1 else "VEC3")
        if bounds:
            entry["min"], entry["max"] = bounds
        output["accessors"].append(entry)
        return len(output["accessors"]) - 1

    for material, (_, positions, normals, indices) in buckets.items():
        coordinates = list(zip(*positions))
        pos = accessor([v for row in positions for v in row], "f", len(positions), 3, 5126,
                       ([min(c) for c in coordinates], [max(c) for c in coordinates]))
        normal = accessor([v for row in normals for v in row], "f", len(normals), 3, 5126)
        code, component = ("H", 5123) if len(positions) <= 65535 else ("I", 5125)
        idx = accessor(indices, code, len(indices), 1, component)
        primitives.append(dict(attributes={"POSITION": pos, "NORMAL": normal}, indices=idx,
                               material=material, mode=4))
    stats = dict(source_draws=original_draws, batched_draws=len(primitives), triangles=triangles,
                 bounds_m=[minimum, maximum], source_bytes=len(source))
    output.update(asset=dict(version="2.0", generator="Atlas PCB web batch", extras=stats),
                  scene=0, scenes=[{"nodes": [0]}], nodes=[{"mesh": 0, "name": "Compact PCB"}],
                  meshes=[{"primitives": primitives}], materials=model["materials"],
                  buffers=[{"byteLength": len(data)}])
    assert sum(output["accessors"][p["indices"]]["count"] for p in primitives) == triangles * 3
    header = json.dumps(output, separators=(",", ":")).encode()
    header += b" " * (-len(header) % 4)
    return (struct.pack("<4s4I", b"glTF", 2, 28 + len(header) + len(data), len(header), 0x4E4F534A)
            + header + struct.pack("<2I", len(data), 0x004E4942) + data), stats


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    optimized, stats = batch(args.source.read_bytes())
    args.output.write_bytes(optimized)
    compressed = gzip.compress(optimized, compresslevel=9, mtime=0)
    args.output.with_suffix(".glb.gz").write_bytes(compressed)
    print(json.dumps(dict(stats, batched_bytes=len(optimized), gzip_bytes=len(compressed))))
