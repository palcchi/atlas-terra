#!/usr/bin/env python3
"""Minimal PPM P6 -> RGB PNG converter using only Python standard library."""
from pathlib import Path
import struct
import sys
import zlib

def chunk(tag: bytes, data: bytes) -> bytes:
    payload = tag + data
    return struct.pack(">I",len(data))+payload+struct.pack(">I",zlib.crc32(payload)&0xffffffff)

def convert(filename: str) -> Path:
    p=Path(filename)
    with p.open("rb") as src:
        if src.readline().strip()!=b"P6":
            raise ValueError("expected PPM P6")
        width,height=map(int,src.readline().split())
        if src.readline().strip()!=b"255":
            raise ValueError("expected 8-bit PPM")
        payload=src.read()
    if width<1 or height<1 or len(payload)!=width*height*3:
        raise ValueError("invalid PPM dimensions/pixels")
    scanlines=b"".join(b"\x00"+payload[y*width*3:(y+1)*width*3] for y in range(height))
    png=(b"\x89PNG\r\n\x1a\n"
         +chunk(b"IHDR",struct.pack(">2I5B",width,height,8,2,0,0,0))
         +chunk(b"IDAT",zlib.compress(scanlines,9))
         +chunk(b"IEND",b""))
    out=p.with_suffix(".png")
    out.write_bytes(png)
    print(out)
    return out

if __name__=="__main__":
    if len(sys.argv)<2:raise SystemExit("usage: ppm_to_png.py file.ppm [file.ppm ...]")
    for filename in sys.argv[1:]:convert(filename)
