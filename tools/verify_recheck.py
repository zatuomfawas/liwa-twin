"""Audit the 2026 readings against cached bands after running tools/recheck.py.

This second implementation projects each clipped quarter onto the source raster.
The extraction script instead sends pixel centres back to geographic coordinates.
Both use the same images. Agreement checks the computation, not the model's accuracy.
"""
from contextlib import ExitStack
import json
from pathlib import Path

import numpy as np
import rasterio
from rasterio import features, warp
from shapely import Polygon, box, segmentize
from shapely.geometry import mapping


ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "work/recheck"
DATA = ROOT / "site/data"


def values_for_scene(open_band, source, kind):
    a = source.read(1).astype(float)
    if kind == "heat":
        qa = open_band("qa_pixel").read(1)
        return np.where((qa % 64 == 0) & (a > 0), .00341802*a - 124.15, np.nan)

    b = open_band("nir").read(1).astype(float)
    # All four pinned scenes have 0.0001 scale and -0.1 offset on both bands.
    # Work directly in raw units, applying a 1000-count offset per band.
    scl = open_band("scl")
    classes = scl.read(1)
    y, x = np.indices(a.shape)
    col, row = (~scl.transform) * (source.transform * (x + .5, y + .5))
    col, row = np.floor(col).astype(int), np.floor(row).astype(int)
    valid = (row >= 0) & (row < scl.height) & (col >= 0) & (col < scl.width)
    labels = np.zeros_like(a)
    labels[valid] = classes[row[valid], col[valid]]
    keep = (a > 1000) & (b > 1000) & ((labels == 4) | (labels == 5))
    return np.divide(b-a, b+a-2000, out=np.full_like(a, np.nan), where=keep)


def measure(source, values, shape, kind):
    # A clip can also return a line along the split. Keep only area for rasterization.
    outline = segmentize(shape.buffer(0), .00005)
    polygon = warp.transform_geom("EPSG:4326", source.crs, mapping(outline))
    window = features.geometry_window(source, [polygon])
    sample = values[window.toslices()]
    include = features.geometry_mask([polygon], out_shape=sample.shape, invert=True,
                                     transform=source.window_transform(window))
    pixels = sample[include]
    valid = pixels[np.isfinite(pixels)]
    minimum, precision = (9, 1) if kind == "heat" else (80, 2)
    mean = None
    if len(valid) >= minimum and 5*len(valid) >= 4*len(pixels):
        mean = round(float(valid.mean()), precision)
    return [mean, len(valid), len(pixels)]


def audit_scene(scene, kind, date_index, sites, farms):
    checked = 0
    with ExitStack() as files:
        def band(key):
            path = CACHE / f"{scene['id']}_{key}.tif"
            if not path.is_file():
                raise FileNotFoundError(f"Run tools/recheck.py first. Missing {path.name}")
            return files.enter_context(rasterio.open(path))

        source = band("red" if kind == "green" else "lwir11")
        values = values_for_scene(band, source, kind)
        for site in sites:
            farm = farms[site["id"]]
            w, s, e, n = farm["bbox"]
            x, y = (w+e)/2, (s+n)/2
            boxes = [(w,y,x,n), (x,y,e,n), (w,s,x,y), (x,s,e,y)]
            for i, bounds in enumerate(boxes):
                expected = site[kind][date_index][i]
                if expected is None:
                    if site["count"][i]:
                        raise ValueError("An eligible section is missing")
                    continue
                section = Polygon(farm["outline"]).intersection(box(*bounds))
                actual = measure(source, values, section, kind)
                if expected != actual:
                    raise ValueError(f"{scene['id']} farm {site['id']} quarter {i}: {actual} vs {expected}")
                checked += 1
    return checked


if __name__ == "__main__":
    data = json.loads((DATA / "recheck.json").read_text())
    farms = {f["id"]: f for f in json.loads((DATA / "farms.json").read_text())}
    total = sum(audit_scene(scene, kind, j, data["sites"], farms)
                for kind in ("heat", "green") for j, scene in enumerate(data[kind]))
    if total != 1344:
        raise ValueError(f"Expected 1,344 eligible section observations, found {total}")
    print(f"Matched all {total:,} eligible section means, exclusions and pixel counts.")
