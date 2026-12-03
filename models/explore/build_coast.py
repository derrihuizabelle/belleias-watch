"""Build the offshore coastal path the web map's seasonal line follows.

Downloads the Natural Earth 1:50m coastline (public domain), keeps the
Brazilian coast between Rio Grande do Sul and Rio Grande do Norte, moves it
~20 km out to sea so the line does not sit on the beach, smooths it, and
writes models/belleias/coast_path.json (south to north, [lon, lat] pairs).

Run once, or again to rebuild:  python3 models/explore/build_coast.py
Standard library only.
"""

import json
import math
import urllib.request
from pathlib import Path

URL = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_coastline.geojson"
OUT = Path(__file__).resolve().parents[1] / "belleias" / "coast_path.json"
SOUTH, NORTH = -30.5, -5.0   # latitude span of the line (RS to RN)
WEST, EAST = -54.0, -34.0     # the box: no Uruguay to the west, no oceanic islands to the east
OFFSET_DEG = 0.2             # ~20 km out to sea
SMOOTH = 3                   # moving-average half-window, in vertices


def brazil_run(geojson):
    """The longest contiguous stretch of coastline inside the box."""
    best = []
    for feature in geojson["features"]:
        geom = feature["geometry"]
        lines = [geom["coordinates"]] if geom["type"] == "LineString" else geom["coordinates"]
        for line in lines:
            run = []
            for lon, lat in line:
                if SOUTH <= lat <= NORTH and WEST <= lon <= EAST:
                    run.append((lon, lat))
                else:
                    if len(run) > len(best):
                        best = run
                    run = []
            if len(run) > len(best):
                best = run
    if best[0][1] > best[-1][1]:
        best.reverse()  # south to north
    return best


def offshore(points, dist):
    """Move each vertex along the local normal that points out to sea. Going
    south to north along Brazil's coast, the sea is on the right-hand side."""
    out = []
    for i, (lon, lat) in enumerate(points):
        a = points[max(0, i - 2)]
        b = points[min(len(points) - 1, i + 2)]
        k = math.cos(math.radians(lat))  # a degree of longitude is shorter away from the equator
        dx, dy = (b[0] - a[0]) * k, b[1] - a[1]
        norm = math.hypot(dx, dy) or 1.0
        nx, ny = dy / norm, -dx / norm  # right-hand normal
        out.append((lon + nx * dist / k, lat + ny * dist))
    return out


def smooth(points, half):
    out = []
    for i in range(len(points)):
        window = points[max(0, i - half): i + half + 1]
        out.append((sum(p[0] for p in window) / len(window), sum(p[1] for p in window) / len(window)))
    return out


def main():
    with urllib.request.urlopen(URL, timeout=60) as resp:
        geojson = json.load(resp)
    path = smooth(offshore(brazil_run(geojson), OFFSET_DEG), SMOOTH)
    OUT.write_text(json.dumps([[round(lon, 4), round(lat, 4)] for lon, lat in path]))
    print(f"wrote {OUT} ({len(path)} points)")


if __name__ == "__main__":
    main()
