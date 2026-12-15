"""Step 5: each farm's 30 m water squares, for the "inside the farm" view on its label.

    python pipeline/cells.py --eta work/liwa_eta_2025.tif     (after farms.py has written site/data/farms.json)

For every farm in site/data/farms.json, the squares of the Earth Engine water map whose middle lies inside
its outline (the same squares farms.py sums), each with its water lost to the air in a year (mm). The site
shows each square against the farm's own average, so a reader can see which part of a farm is wetter or
drier than the rest of it. The heat behind the map is read by Landsat in 100 m squares and delivered at
30 m, so this is a rough guide inside a farm, not a reading for each block.

Writes site/data/cells.json: {"dx", "dy" (the size of a square in degrees), "x0", "y0" (the map's top-left
corner), "farms": {farm id: [[column, row, mm], ...]}}. Nothing in farms.json or meta.json changes.
"""
import argparse
import json
import os

import numpy as np
import rasterio
from rasterio import features
from rasterio.warp import transform_geom


def farm_cells(eta_path, farms):
    """For each farm: [(column, row, mm)] for the squares inside its outline (the mask farms.py uses)."""
    out = {}
    with rasterio.open(eta_path) as ds:
        if not ds.crs.is_geographic:
            raise SystemExit("cells.py expects the water map in longitude and latitude (EPSG:4326), as Step 4 exports it.")
        eta = ds.read(1, masked=True).astype(np.float64).filled(np.nan)
        eta[(eta < 0) | (eta > 5000)] = np.nan                 # -9999 = no data
        for f in farms:
            geom = transform_geom("EPSG:4326", ds.crs, {"type": "Polygon", "coordinates": [f["outline"]]})
            mask = features.geometry_mask([geom], out_shape=eta.shape, transform=ds.transform, invert=True, all_touched=False)
            rows, cols = np.nonzero(mask)
            vals = eta[rows, cols]
            ok = np.isfinite(vals)
            out[str(f["id"])] = [[int(c), int(r), round(float(v))] for c, r, v in zip(cols[ok], rows[ok], vals[ok])]
        t = ds.transform
        return {"dx": t.a, "dy": t.e, "x0": t.c, "y0": t.f, "farms": out}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--eta", required=True, help="the Earth Engine export from Step 4 (yearly water lost to the air, mm)")
    ap.add_argument("--data", default="site/data")
    a = ap.parse_args()
    farms = json.load(open(os.path.join(a.data, "farms.json")))
    cells = farm_cells(a.eta, farms)
    with open(os.path.join(a.data, "cells.json"), "w") as fh:
        json.dump(cells, fh, separators=(",", ":"))
    n = sum(len(v) for v in cells["farms"].values())
    few = sum(1 for v in cells["farms"].values() if len(v) < 4)
    print(f"Wrote {a.data}/cells.json: {n:,} squares on {len(cells['farms'])} farms ({few} farms have fewer than 4 squares)")


if __name__ == "__main__":
    main()
