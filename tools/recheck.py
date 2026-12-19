"""Rebuild the 2026 check of Liwa Twin's frozen 2025 inspection directions.

Run from the repository root with Node.js, Python and requirements.txt installed.
Only small local windows of the public COGs are needed. Never save access URLs.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import subprocess
from urllib.parse import urlencode

import numpy as np
import rasterio
from rasterio import warp, windows
from shapely import Polygon, contains_xy

DATA = Path(__file__).resolve().parents[1] / "site/data"
CACHE = DATA.parents[1] / "work/recheck"
SIDES = ("nw", "ne", "sw", "se")
# Closest to the 15th with <= 5% scene cloud in February, May, August and November.
# Locked before comparing zones. Pin the scene IDs so catalogue revisions do not change the test.
SCENES = {
    "heat": ("https://planetarycomputer.microsoft.com/api/stac/v1/collections/landsat-c2-l2/items/",
             ["LC08_L2SP_161044_20260219_02_T1", "LC09_L2SP_161044_20260518_02_T1",
              "LC09_L2SP_161044_20260822_02_T1", "LC09_L2SP_161044_20261110_02_T1"]),
    "green": ("https://earth-search.aws.element84.com/v1/collections/sentinel-2-c1-l2a/items/",
              ["S2B_T39QYF_20260214T070608_L2A", "S2B_T39QYF_20260515T070818_L2A",
               "S2B_T39QYF_20260813T070722_L2A", "S2B_T39QYF_20261121T070914_L2A"])
}


def frozen_sites():
    # Invoke the shipped rule before reading any newer scene. No 2026 input can change a pick.
    code = """
    const fs=require('node:fs'), vm=require('node:vm');
    const {checkSection,sectionReadings}=vm.runInNewContext(
      fs.readFileSync('../shared.js','utf8')+'\\n({checkSection,sectionReadings})');
    const cells=require('./cells.json');
    const sites=require('./farms.json').flatMap(f=>{
      const section=checkSection(f,cells);
      if (!section) return [];
      return [{id:f.id, side:section.side, count:sectionReadings(f,cells).map(q=>q.mean==null?0:q.count)}];
    });
    process.stdout.write(JSON.stringify(sites));
    """
    sites = json.loads(subprocess.check_output(["node", "-e", code], cwd=DATA))
    meta = json.loads((DATA / "meta.json").read_text())
    if meta.get("sample") or meta["eta_year"] != 2025 or len(sites) != 49:
        raise ValueError("This check is tied to the 49 published 2025 prompts.")
    # Map each existing palm detection to one quarter, using double precision at midlines.
    farms = json.loads((DATA / "farms.json").read_text())
    points = np.fromfile(DATA / "palms.bin", dtype="<f4").reshape(-1, 4).astype(float)
    indices = {f["id"]: i for i, f in enumerate(farms)}
    for site in sites:
        i = indices[site["id"]]
        w, s, e, n = farms[i]["bbox"]
        x, y = points[points[:, 3] == i, :2].T
        q = (x >= (w + e)/2).astype(int) + 2*(y < (s + n)/2).astype(int)
        site["palms"] = np.bincount(q, minlength=4).tolist()
        if len(x) != farms[i]["palms"]:
            raise ValueError("Palm data and farm outlines do not match.")
    return sites


def get_json(url):
    return json.loads(subprocess.check_output(
        ["curl", "-q", "-fsSL", "--retry", "3", "--max-time", "45", url]))


def read_band(scene, name):
    dest = CACHE / (scene["id"] + "_" + name + ".tif")
    asset = scene["assets"][name]
    if not dest.exists():
        url = asset["href"]
        if name in ("lwir11", "qa_pixel"):
            # Anonymous, short-lived read access from the public Planetary Computer catalogue.
            url = get_json("https://planetarycomputer.microsoft.com/api/sas/v1/sign?" +
                           urlencode({"href": url}))["href"]
        try:
            with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", CPL_VSIL_CURL_USE_HEAD="NO",
                              GDAL_HTTP_MAX_RETRY="3", GDAL_HTTP_TIMEOUT="120",
                              GDAL_HTTP_RETRY_DELAY="2", GDAL_HTTP_MULTIRANGE="SERIAL"):
                with rasterio.open(url) as src:
                    bounds = warp.transform_bounds("EPSG:4326", src.crs, 53.731, 23.081, 53.849, 23.169)
                    win = windows.from_bounds(*bounds, transform=src.transform).round_offsets().round_lengths()
                    data = src.read(1, window=win)
                    tmp = dest.with_suffix(".part")
                    with rasterio.open(tmp, "w", driver="GTiff", width=win.width, height=win.height,
                                       count=1, dtype=data.dtype, crs=src.crs,
                                       transform=src.window_transform(win), compress="deflate") as out:
                        out.write(data, 1)
                    tmp.replace(dest)
        except rasterio.errors.RasterioError:
            raise RuntimeError(f"Could not read {scene['id']} {name}. Retry to resume.") from None
    with rasterio.open(dest) as ds:
        return ds.read(1), ds.transform, ds.crs


def measurement(scene, kind):
    if kind == "heat":
        raw, grid, crs = read_band(scene, "lwir11")
        qa, qgrid, qcrs = read_band(scene, "qa_pixel")
        if (grid, crs, raw.shape) != (qgrid, qcrs, qa.shape):
            raise ValueError("Quality mask and land temperature differ in extent.")
        # USGS Collection 2. Reject fill, dilated cloud, cirrus, cloud, shadow and snow.
        valid = (raw > 0) & ((qa & 63) == 0)
        values = raw.astype(float) * 0.00341802 + 149 - 273.15
    else:
        raw, grid, crs = read_band(scene, "red")
        nir, ngrid, ncrs = read_band(scene, "nir")
        if (grid, crs, raw.shape) != (ngrid, ncrs, nir.shape):
            raise ValueError("Sentinel-2 red and NIR grids differ.")
        scl, mask_grid, mask_crs = read_band(scene, "scl")
        # The scene classification is on a different (20 m) grid.
        mask = warp.reproject(scl, np.zeros_like(raw), src_transform=mask_grid, src_crs=mask_crs,
                              dst_transform=grid, dst_crs=crs, resampling=warp.Resampling.nearest)[0]
        def reflectance(dn, name):
            spec = scene["assets"][name]["raster:bands"][0]
            return dn.astype(float) * spec["scale"] + spec["offset"]
        red, infrared = reflectance(raw, "red"), reflectance(nir, "nir")
        valid = np.isin(mask, (4, 5)) & (red > 0) & (infrared > 0)
        values = np.divide(infrared - red, infrared + red, out=np.zeros_like(red), where=valid)
    return np.where(valid, values, np.nan), grid, crs


def quarters(f, grid, crs, shape):
    """Map each native pixel centre to a north-up quarter of the actual outline."""
    w, s, e, n = f["bbox"]
    bounds = warp.transform_bounds("EPSG:4326", crs, w, s, e, n)
    win = windows.from_bounds(*bounds, transform=grid)
    r, c = win.toslices()
    if min(r.start, c.start) < 1 or r.stop >= shape[0] or c.stop >= shape[1]:
        raise ValueError(f"Incomplete raster window for {f['id']}")
    y, x = np.mgrid[r, c]
    xx, yy = grid * (x.ravel() + 0.5, y.ravel() + 0.5)
    lon, lat = map(np.asarray, warp.transform(crs, "EPSG:4326", xx, yy))
    inside = contains_xy(Polygon(f["outline"]), lon, lat)
    index = (lon >= (w + e) / 2).astype(int) + 2 * (lat < (s + n) / 2).astype(int)
    return [(y.ravel()[inside & (index == k)], x.ravel()[inside & (index == k)]) for k in range(4)]


def extract(kind, scene, sites, farms):
    ar, grid, crs = measurement(scene, kind)
    minimum, digits = (9, 1) if kind == "heat" else (80, 2)
    for site in sites:
        q = quarters(farms[site["id"]], grid, crs, ar.shape)
        row = []
        for size, pixels in zip(site["count"], q):
            if not size:
                row.append(None)
                continue
            v = ar[pixels]
            ok = v[np.isfinite(v)]
            mean = round(float(ok.mean()), digits) if len(ok) >= max(minimum, len(v)*0.8) else None
            row.append([mean, len(ok), len(v)])
        site.setdefault(kind, []).append(row)


def load_scene(item):
    kind, scene_id = item
    dest = CACHE / (scene_id + ".json")
    if not dest.exists():
        scene = get_json(SCENES[kind][0] + scene_id)
        dest.write_text(json.dumps(scene))
    scene = json.loads(dest.read_text())
    if scene["id"] != scene_id or scene["properties"]["eo:cloud_cover"] > 5:
        raise ValueError("Unexpected scene or cloud cover")
    return kind, scene


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--output", type=Path, default=DATA / "recheck.json")
    args = ap.parse_args()
    CACHE.mkdir(parents=True, exist_ok=True)
    sites = frozen_sites()
    farms = {f["id"]: f for f in json.loads((DATA / "farms.json").read_text())}
    doc = {"year": 2025, "order": SIDES, "sites": sites,
           "inputs": {f: hashlib.sha256((DATA / f).read_bytes()).hexdigest()
                      for f in ("farms.json", "cells.json", "palms.bin")}}
    with ThreadPoolExecutor(max_workers=3) as pool:
        items = [(k, i) for k, (_, ids) in SCENES.items() for i in ids]
        for kind, scene in pool.map(load_scene, items):
            doc.setdefault(kind, []).append({"id": scene["id"], "date": scene["properties"]["datetime"][:10]})
            extract(kind, scene, sites, farms)
    args.output.write_text(json.dumps(doc, separators=(",", ":"), allow_nan=False) + "\n")
    print(f"Wrote {len(sites)} site checks to {args.output}")


if __name__ == "__main__":
    main()
