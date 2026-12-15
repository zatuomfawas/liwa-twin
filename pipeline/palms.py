"""Step 2: count every palm in a box, from the CHMv2 1 m canopy height map (Meta and WRI).

    python pipeline/palms.py --box 53.74 23.09 53.84 23.16

It reads only the part of the map inside your box, straight from Meta's public storage
(no account, no big download), finds every palm crown and writes work/palms_raw.csv:
one row per palm with its longitude, latitude and height in metres.

How a palm is found: a palm crown is a peak on the height map. A pixel counts as a crown
when it is at least MIN_HEIGHT tall and nothing within MIN_GAP metres is taller.
"""
import argparse
import csv
import json
import math
import os
import sys
import time
import urllib.request

import numpy as np
import rasterio
from rasterio.merge import merge
from rasterio.warp import transform, transform_bounds
from scipy import ndimage
from scipy.spatial import cKDTree

V2 = "https://dataforgood-fb-data.s3.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3"
V1 = "https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float"
MIN_HEIGHT = 3.0   # metres: lower than this is a shrub, a young palm or noise
MIN_GAP = 3.0      # metres: two crowns closer than this are one palm
CHUNK = 2048       # pixels per side of each piece we process, so memory stays small
HALO = 16          # extra pixels read around each piece so palms on the edges are not missed

GDAL_ENV = dict(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif",
                GDAL_HTTP_MULTIRANGE="YES", GDAL_HTTP_MERGE_CONSECUTIVE_RANGES="YES", VSI_CACHE="TRUE",
                GDAL_HTTP_MAX_RETRY="4", GDAL_HTTP_RETRY_DELAY="1")


def quadkey(lon, lat, zoom):
    """The Web Mercator tile (as a quadkey string) that holds this point."""
    lat = max(min(lat, 85.05112878), -85.05112878)
    n = 2 ** zoom
    x = int((lon + 180) / 360 * n)
    y = int((1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n)
    key = ""
    for z in range(zoom, 0, -1):
        digit, mask = 0, 1 << (z - 1)
        if x & mask:
            digit += 1
        if y & mask:
            digit += 2
        key += str(digit)
    return key


def tiles_for(box, zoom):
    lon0, lat0, lon1, lat1 = box
    keys = set()
    for lon in np.linspace(lon0, lon1, 12):
        for lat in np.linspace(lat0, lat1, 12):
            keys.add(quadkey(lon, lat, zoom))
    return sorted(keys)


def open_tiles(box, base_v2, base_v1):
    """Open the CHMv2 tiles over the box; if a tile is missing, fall back to CHMv1."""
    sources, version = [], "v2"
    for key in tiles_for(box, 10):
        url = f"{base_v2}/chm/{key}.tif"
        try:
            sources.append(rasterio.open(url))
            print(f"  CHMv2 tile {key}: opened")
        except rasterio.errors.RasterioIOError:
            print(f"  CHMv2 tile {key}: not found")
    if sources and len(sources) != len(tiles_for(box, 10)):
        sys.exit("Incomplete CHMv2 coverage. Retry before exporting this box.")
    if not sources:
        version = "v1"
        for key in tiles_for(box, 9):
            url = f"{base_v1}/chm/{key}.tif"
            try:
                sources.append(rasterio.open(url))
                print(f"  CHMv1 tile {key}: opened")
            except rasterio.errors.RasterioIOError:
                print(f"  CHMv1 tile {key}: not found")
    if not sources:
        sys.exit("No canopy height tiles found for this box. Check the box (longitude first) and your internet.")
    return sources, version


def image_dates(box, base_v2):
    """Years of the satellite pictures under the map, from the per-tile metadata, if it can be read."""
    years = set()
    for key in tiles_for(box, 10):
        try:
            with urllib.request.urlopen(f"{base_v2}/metadata/{key}.geojson", timeout=20) as r:
                data = json.load(r)
        except Exception:
            continue
        for feat in data.get("features", []):
            for k, v in (feat.get("properties") or {}).items():
                if "date" in k.lower() or "year" in k.lower():
                    text = str(v)
                    for y in range(2005, 2031):
                        if str(y) in text:
                            years.add(y)
    return sorted(years)


def find_peaks(chm, px_m):
    """Return row, column and height of every crown in one piece of the map."""
    h = np.nan_to_num(chm.astype(np.float32), nan=0.0)
    h[h > 60] = 0                                  # no-data values and errors
    smooth = ndimage.gaussian_filter(h, sigma=max(0.6, 0.8 / px_m))
    r = max(1, int(round(MIN_GAP / px_m)))
    yy, xx = np.mgrid[-r:r + 1, -r:r + 1]
    disk = (xx ** 2 + yy ** 2) <= r * r
    tallest = ndimage.maximum_filter(smooth, footprint=disk, mode="nearest")
    peaks = (smooth >= tallest - 1e-6) & (smooth >= MIN_HEIGHT)
    labels, n = ndimage.label(peaks)               # flat tops give a few touching pixels: keep one point each
    if n == 0:
        return np.empty(0), np.empty(0), np.empty(0)
    idx = np.arange(1, n + 1)
    centres = np.array(ndimage.center_of_mass(peaks, labels, idx))
    top = ndimage.maximum_filter(h, size=3)
    rows, cols = centres[:, 0], centres[:, 1]
    heights = top[np.clip(np.round(rows).astype(int), 0, h.shape[0] - 1), np.clip(np.round(cols).astype(int), 0, h.shape[1] - 1)]
    return rows, cols, heights


def extend_scan(path, box, version, lons, lats, hs, years):
    """Keep the first export in its original order, adding only new coverage."""
    with open(os.path.splitext(path)[0] + "_info.json") as src:
        info = json.load(src)
    w, s, e, n = info['box']
    if not (box[0] <= w < e <= box[2] and box[1] <= s < n <= box[3]):
        raise ValueError("The expanded box must include the original box")
    if (version, MIN_HEIGHT, MIN_GAP) != (info['chm_version'], info['min_height_m'], info['min_gap_m']):
        raise ValueError("Canopy source or detection settings differ from the original scan")
    with open(path) as src:
        original = np.array([(float(r['lon']), float(r['lat']), float(r['height_m']))
                             for r in csv.DictReader(src)])
    if len(original) != info['palms'] or not len(original):
        raise ValueError("Inconsistent base scan")
    outside = (lons < w) | (lons > e) | (lats < s) | (lats > n)
    extra = np.column_stack((lons[outside], lats[outside], hs[outside]))
    # The grid origin can move by a fraction of a pixel. Do not duplicate a
    # detection along the old edge when the new pixel centre lands outside.
    scale = [111320 * math.cos(math.radians((s+n)/2)), 110574]
    distance, _ = cKDTree(original[:, :2] * scale).query(extra[:, :2] * scale)
    merged = np.vstack([original, extra[distance >= MIN_GAP]])
    if tiles_for(box, 10) == tiles_for(info['box'], 10):
        years = sorted(set(years) | set(info.get("image_years", [])))
    return (*merged.T, years, info.get("base_count", len(original)))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--box", nargs=4, type=float, metavar=("WEST", "SOUTH", "EAST", "NORTH"), required=True,
                    help="longitude and latitude of the box edges, for example 53.74 23.09 53.84 23.16")
    ap.add_argument("--extend", help="existing palms CSV whose IDs and sampling grid should be retained")
    ap.add_argument("--out", default="work/palms_raw.csv")
    ap.add_argument("--v2", default=V2, help=argparse.SUPPRESS)
    ap.add_argument("--v1", default=V1, help=argparse.SUPPRESS)
    a = ap.parse_args()
    box = a.box
    if not (box[0] < box[2] and box[1] < box[3]):
        sys.exit("The box must be WEST SOUTH EAST NORTH, with west < east and south < north.")
    km_x = (box[2] - box[0]) * 111.32 * math.cos(math.radians((box[1] + box[3]) / 2))
    km_y = (box[3] - box[1]) * 110.57
    print(f"Box: {km_x:.1f} km x {km_y:.1f} km = {km_x * km_y:.0f} km²")
    if km_x * km_y > 400:
        print("That is a big box. Start with about 10 x 10 km; it takes a few minutes. Continuing anyway.")

    t0 = time.time()
    with rasterio.Env(**GDAL_ENV):
        sources, version = open_tiles(box, a.v2, a.v1)
        crs, res = sources[0].crs, sources[0].res[0]
        x0, y0, x1, y1 = transform_bounds("EPSG:4326", crs, *box, densify_pts=21)
        lat_mid = (box[1] + box[3]) / 2
        px_m = res * (math.cos(math.radians(lat_mid)) if crs.to_epsg() == 3857 else 1.0)
        print(f"Map: canopy height {version}, {res:.2f} map units a pixel = {px_m:.2f} m on the ground")
        step = CHUNK * res
        lons, lats, hs = [], [], []
        pieces = [(cx, cy) for cy in np.arange(y0, y1, step) for cx in np.arange(x0, x1, step)]
        for n, (cx, cy) in enumerate(pieces, 1):
            core = (cx, cy, min(cx + step, x1), min(cy + step, y1))
            read = (core[0] - HALO * res, core[1] - HALO * res, core[2] + HALO * res, core[3] + HALO * res)
            mosaic, tr = merge(sources, bounds=read, res=res, nodata=0)
            rows, cols, heights = find_peaks(mosaic[0], px_m)
            if len(rows):
                xs = tr.c + (cols + 0.5) * tr.a
                ys = tr.f + (rows + 0.5) * tr.e
                keep = (xs >= core[0]) & (xs < core[2]) & (ys >= core[1]) & (ys < core[3])
                lo, la = transform(crs, "EPSG:4326", xs[keep].tolist(), ys[keep].tolist())
                lons += lo; lats += la; hs += heights[keep].tolist()
            print(f"  piece {n} of {len(pieces)}: {len(lons):,} palms so far")
        for s in sources:
            s.close()

    lons, lats, hs = np.array(lons), np.array(lats), np.array(hs)
    inside = (lons >= box[0]) & (lons <= box[2]) & (lats >= box[1]) & (lats <= box[3])
    lons, lats, hs = lons[inside], lats[inside], hs[inside]
    years = image_dates(box, a.v2) if version == "v2" else []
    base_count = None
    if a.extend:
        if os.path.realpath(a.extend) == os.path.realpath(a.out):
            sys.exit("Choose a separate --out path to preserve the original scan.")
        lons, lats, hs, years, base_count = extend_scan(a.extend, box, version, lons, lats, hs, years)
    os.makedirs(os.path.dirname(a.out) or ".", exist_ok=True)
    with open(a.out, "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["lon", "lat", "height_m"])
        for lo, la, h in zip(lons, lats, hs):
            w.writerow([f"{lo:.7f}", f"{la:.7f}", f"{h:.1f}"])
    info = {"box": box, "chm_version": version, "palms": int(len(lons)), "image_years": years,
            "min_height_m": MIN_HEIGHT, "min_gap_m": MIN_GAP, "seconds": round(time.time() - t0)}
    if base_count:
        info["base_count"] = base_count
    with open(os.path.splitext(a.out)[0] + "_info.json", "w") as fh:
        json.dump(info, fh, indent=1)
    print(f"\nFound {len(lons):,} palms in {time.time() - t0:.0f} s. Saved {a.out}")
    if len(lons):
        print(f"Heights: median {np.median(hs):.1f} m, 90% are under {np.percentile(hs, 90):.1f} m")
    if years:
        print(f"The satellite pictures under the map are from {years[0]} to {years[-1]}.")


if __name__ == "__main__":
    main()
