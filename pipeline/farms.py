"""Steps 2 and 4: turn the palms into farms, add the water, and write the files the website reads.

    python pipeline/farms.py                          (palms and farms only, after Step 2)
    python pipeline/farms.py --eta work/liwa_eta_2025.tif   (with water, after Step 4)

Farms come from the palms themselves: palms that stand within about 15 m of each other
form a candidate block. Separate broad interiors linked by thin strips, then fit
a rectangle or contour to each planting of at least MIN_PALMS detections.

Water: the Earth Engine export from Step 4 gives the water lost to the air in a year
(mm) for every 30 m pixel. A farm's water = the sum over its outline. What the palms need
= palms x 50 m³ (our assumption, not a measurement and not taken from one study).

Writes palms.bin, farms.json, palm-context.json and meta.json in site/data.
"""
import argparse
import csv
import json
import math
import os
import sys

import numpy as np
import rasterio
from rasterio import features
from rasterio.transform import Affine
from rasterio.warp import transform, transform_geom, transform_bounds
from scipy import ndimage
from shapely import contains_xy
from shapely.geometry import Polygon

if __package__:
    from .blocks import fitted_outlines, grow, partition, trace
else:
    from blocks import fitted_outlines, grow, partition, trace

CELL = 4.0          # metres: palms are placed on a grid this fine to find the blocks
JOIN = 7.5          # metres: palms closer than about twice this belong to the same block
MIN_PALMS = 30      # keep smaller groups visible without inferring farm boundaries for them
NEED = 50.0         # m³ a palm a year
NEED_RANGE = [35, 50, 65, 100, 140]   # what-if: the need worked out again (RULES.needWhatIf in site/shared.js)
TOP = 10            # the farms that lose the most above need (RULES.top)


def load_palms(path):
    with open(path) as fh:
        rows = list(csv.DictReader(fh))
    if not rows:
        sys.exit(f"{path} has no palms. Run Step 2 first, or try a box with farms in it.")
    lon = np.array([float(r["lon"]) for r in rows])
    lat = np.array([float(r["lat"]) for r in rows])
    h = np.array([float(r["height_m"]) for r in rows])
    return lon, lat, h


def find_farms(lon, lat, *, diagonal=True, small_groups=None, base_count=None, details=None, refine=True):
    """The original scan anchors the grid and IDs. Additional rows extend the same grid."""
    size = len(lon) if base_count is None else base_count
    if not 0 < size <= len(lon):
        raise ValueError("Invalid original scan size")
    lat0, lon0 = lat[:size].mean(), lon[:size].mean()
    kx, ky = 111320 * math.cos(math.radians(lat0)), 110574.0
    x, y = (lon - lon0) * kx, (lat - lat0) * ky
    xmin, ymax = x[:size].min() - 50, y[:size].max() + 50
    cols = np.floor((x - xmin) / CELL).astype(int)
    rows = np.floor((ymax - y) / CELL).astype(int)
    left, top = cols.min() - 14, rows.min() - 14
    cols -= left
    rows -= top
    tr = Affine(CELL, 0, xmin + left * CELL, 0, -CELL, ymax - top * CELL)
    r = int(math.ceil(JOIN / CELL))
    yy, xx = np.mgrid[-r:r + 1, -r:r + 1]

    def label(count):
        grid = np.zeros((rows.max()+14, cols.max()+14), bool)
        grid[rows[:count], cols[:count]] = True
        canopy = ndimage.binary_dilation(grid, structure=(xx**2 + yy**2) <= r*r)
        return ndimage.label(ndimage.binary_fill_holes(canopy),
                             ndimage.generate_binary_structure(2, 2 if diagonal else 1))[0]

    labels = label(len(lon))
    old = label(size) if size < len(lon) else labels
    baseline = old[rows[:size], cols[:size]]
    legacy = np.flatnonzero(np.bincount(baseline) >= MIN_PALMS)
    prior = np.zeros(old.max()+1, int)
    prior[legacy] = np.arange(1, len(legacy)+1)
    bounds = ndimage.find_objects(labels)
    palm_label = labels[rows, cols]
    counts = np.bincount(palm_label)
    if small_groups is not None:
        groups = {}
        for i in np.flatnonzero(counts[palm_label] < MIN_PALMS):
            groups.setdefault(palm_label[i], []).append(int(i))
        small_groups.extend(groups.values())

    anchors, extra = {}, []
    for lab in np.flatnonzero(counts >= MIN_PALMS):
        a, b = bounds[lab-1]
        mask = labels[a, b] == lab
        idx = np.flatnonzero(palm_label == lab)
        rr, cc = rows[idx]-a.start, cols[idx]-b.start
        local = tr * Affine.translation(b.start, a.start)
        # An extension can connect sites around the edge of the original scan.
        # Keep both original anchors and grow each into the new area.
        seeds = np.where(mask, prior[old[a, b]], 0)
        ids = np.unique(seeds[seeds > 0])
        if len(ids) > 1:
            seeds = grow(mask, seeds)
        else:
            seeds[mask] = ids[0] if len(ids) else 0
        for parent in ids if len(ids) else [0]:
            region = mask & (seeds == parent)
            subset = np.flatnonzero(region[rr, cc])
            part = idx[subset]
            if refine:
                which, split = partition(region, rr[subset], cc[subset], CELL, MIN_PALMS)
            else:
                which, split = np.ones(len(part), int), region.astype(int)
            items = []
            for sub in np.unique(which):
                members = part[which == sub]
                items.append((members, trace(split == sub, local), int(parent)))
            if parent:
                # Preserve each old link on the piece containing most of its original lights.
                def overlap(item):
                    m = item[0]
                    return int((prior[baseline[m[m < size]]] == parent).sum())
                items.sort(key=overlap, reverse=True)
                anchors[parent] = items.pop(0)
            extra.extend(items)

    result = [anchors[i] for i in range(1, len(legacy)+1)] + extra
    farm = np.full(len(lon), -1, int)
    for i, (members, _, _) in enumerate(result):
        farm[members] = i
    outlines, styles = fitted_outlines([o for _, o, _ in result], farm, lon, lat, kx, ky, lon0, lat0)
    if details is not None:
        for i, (members, _, parent) in enumerate(result):
            info = {'shape': styles[i]}
            if parent:
                info['parent'] = parent
                info['original_palms'] = int((baseline == legacy[parent-1]).sum())
            details.append(info)
    return farm, outlines


def palm_context(lon, lat, groups, eta_path=None, year=None):
    """Each pair is [zero-based palm index, annual water loss to air in its map cell].

    Use the exact coordinates sent to the browser. A pixel describes surrounding
    land, never one tree's use. Do not add these cells to farm volumes.
    """
    ids = [i for group in groups for i in group]
    values = {}
    if ids and eta_path:
        with rasterio.open(eta_path) as ds:
            x, y = transform("EPSG:4326", ds.crs, lon[ids].astype("f4"), lat[ids].astype("f4"))
            rows, cols = rasterio.transform.rowcol(ds.transform, x, y)
            eta = ds.read(1, masked=True).astype(np.float64).filled(np.nan)
            for i, r, c in zip(ids, rows, cols):
                if 0 <= r < ds.height and 0 <= c < ds.width and 0 <= eta[r, c] <= 5000:
                    values[i] = round(float(eta[r, c]))
    return {"palms": len(lon), "minimum": MIN_PALMS, "year": year if eta_path else None,
            "groups": [[[i, values.get(i)] for i in group] for group in groups]}


def farm_water(eta_path, outlines, *, coverage=None):
    """Water lost to the air in a year (m³) inside each farm outline, from the Earth Engine export."""
    out = []
    with rasterio.open(eta_path) as ds:
        eta = ds.read(1, masked=True).astype(np.float64).filled(np.nan)
        eta[(eta < 0) | (eta > 5000)] = np.nan            # -9999 = no data
        geographic = ds.crs.is_geographic
        for ring, _ in outlines:
            geom = transform_geom("EPSG:4326", ds.crs, {"type": "Polygon", "coordinates": [ring]})
            mask = features.geometry_mask([geom], out_shape=eta.shape, transform=ds.transform, invert=True, all_touched=False)
            pixels = int(mask.sum())
            rows, cols = np.nonzero(mask)
            vals = eta[rows, cols]
            if geographic:                                  # pixel area in m² depends on latitude
                lats = ds.transform.f + (rows + 0.5) * ds.transform.e
                area = abs(ds.transform.a * ds.transform.e) * (111320 * np.cos(np.radians(lats))) * 110574
            else:
                area = np.full(len(vals), abs(ds.transform.a * ds.transform.e))
            ok = np.isfinite(vals)
            if coverage is not None:
                coverage.append((pixels, int(ok.sum()) if pixels else 0))
            # Never extend a few cells over an unobserved part of the site.
            if not pixels or not ok.all() or not all(
                    ds.bounds.left <= x <= ds.bounds.right and ds.bounds.bottom <= y <= ds.bounds.top
                    for x, y in geom["coordinates"][0]):
                out.append((None, None)); continue
            mean_mm = float(np.average(vals[ok], weights=area[ok]))
            out.append((mean_mm, mean_mm / 1000.0))         # mm, and m³ per m²
    return out


def cap_check(eta_path):
    """How much of the water map sits flat at its top value, or on one single value.

    Step 4 caps every pixel at 1.2 x WaPOR reference evaporation, so up to a few percent of
    the map at the top value is expected: the densest farms, colder than the greenest 2%,
    sit at that ceiling. Much more than that, or many pixels on one value below the top,
    means bad heat readings are being counted as full evaporation. Returns (share of mapped
    pixels within 0.2% of the top, the most common value in mm, its share of wet pixels)."""
    with rasterio.open(eta_path) as ds:
        eta = ds.read(1, masked=True).astype(np.float64).filled(np.nan)
    ok = np.isfinite(eta) & (eta >= 0) & (eta <= 5000)
    wet = eta[ok & (eta > 0)]
    if wet.size == 0:
        return 0.0, None, 0.0
    at_cap = float((eta[ok] >= 0.998 * wet.max()).mean())
    values, counts = np.unique(np.round(wet), return_counts=True)
    return at_cap, float(values[counts.argmax()]), float(counts.max() / wet.size)


def boundary_check(lon, lat, eta, base_count, assignment, top_ids):
    """Hold coverage rules, imagery and budget fixed. Compare by light, as IDs change."""
    joined, outlines = find_farms(lon, lat, base_count=base_count, refine=False)
    water = farm_water(eta, outlines)
    counts = np.bincount(joined[joined >= 0])
    comparison = [{"id": i + 1, "palms": int(counts[i]), "eta_m3": round(rate * area)}
                  for i, ((_, rate), (_, area)) in enumerate(zip(water, outlines)) if rate is not None]
    trial = need_what_if(comparison, NEED)
    selected = np.isin(assignment + 1, top_ids)
    retained = selected & np.isin(joined + 1, trial["top_ids"])
    return {"joined_sites": len(outlines), "joined_total_m3": trial["beyond_m3_total"],
            "visits": len(top_ids), "joined_visits": len(trial["top_ids"]),
            "selected_palms": int(selected.sum()), "shared_palms": int(retained.sum())}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--palms", default="work/palms_raw.csv")
    ap.add_argument("--eta", help="the Earth Engine export from Step 4 (yearly water lost to the air, mm)")
    ap.add_argument("--eta-year", type=int, default=None, help="the year of that export, shown on the site")
    ap.add_argument("--check-boundaries", action="store_true", help="compare the shortlist with thin links retained")
    ap.add_argument("--name", default="Liwa")
    ap.add_argument("--out", default="site/data")
    a = ap.parse_args()

    lon, lat, h = load_palms(a.palms)
    info_path = os.path.splitext(a.palms)[0] + "_info.json"
    info = json.load(open(info_path)) if os.path.exists(info_path) else {}
    small_groups, details = [], []
    farm, outlines = find_farms(lon, lat, small_groups=small_groups, details=details, base_count=info.get("base_count"))
    print(f"{len(lon):,} palms, {len(outlines)} farms, {np.mean(farm >= 0) * 100:.0f}% of palms are inside a farm")
    coverage = []
    water = farm_water(a.eta, outlines, coverage=coverage) if a.eta else [(None, None)] * len(outlines)

    farms = []
    for i, ((ring, area_m2), (mm, m3_per_m2)) in enumerate(zip(outlines, water)):
        n = int((farm == i).sum())
        xs, ys = [p[0] for p in ring], [p[1] for p in ring]
        f = {"id": i + 1, "palms": n, "area_ha": round(area_m2 / 1e4, 2),
             "center": [round(float(lon[farm == i].mean()), 6), round(float(lat[farm == i].mean()), 6)],
             "bbox": [min(xs), min(ys), max(xs), max(ys)], "outline": [[x, y] for x, y in ring],
             "need_m3": round(n * NEED), "eta_mm": None, "eta_m3": None, "beyond_m3": None, "beyond_mm": None, "beyond_per_palm": None}
        # A mean can fall in the empty part of a curved cluster. When it does,
        # place the marker on the nearest assigned palm, keeping the mean as the
        # stable browser draft key. Check the precision used by printed field sheets.
        x, y = f["center"]
        boundary = Polygon(ring)
        if not (contains_xy(boundary, x, y) and contains_xy(boundary, round(x, 5), round(y, 5))):
            f["palm_mean"] = f["center"]
            members = np.flatnonzero(farm == i)
            distance = np.hypot((lon[members] - x) * math.cos(math.radians(y)), lat[members] - y)
            for j in members[np.argsort(distance)]:
                point = [round(float(lon[j]), 5), round(float(lat[j]), 5)]
                if contains_xy(boundary, *point):
                    f["center"] = point
                    break
            else:
                raise ValueError(f"No interior marker for site {i + 1}")
        if coverage:
            f["pixels"], f["valid_pixels"] = coverage[i]
        if mm is not None:
            eta_m3 = round(m3_per_m2 * area_m2)
            beyond = max(0.0, eta_m3 - n * NEED)
            f.update(eta_mm=round(mm), eta_m3=round(eta_m3), beyond_m3=round(beyond),
                     beyond_mm=round(beyond / area_m2 * 1000), beyond_per_palm=round(beyond / n, 1))   # depth over the farm
        f.update(details[i])
        farms.append(f)

    box = info.get("box") or [float(lon.min()), float(lat.min()), float(lon.max()), float(lat.max())]
    measured = [f for f in farms if f["eta_m3"] is not None]
    need_range = [need_what_if(measured, need) for need in NEED_RANGE] if measured else []
    base_top = next((r["top_ids"] for r in need_range if r["need"] == NEED), [])
    for r in need_range:
        r["top_kept"] = len(set(r["top_ids"]) & set(base_top))
    meta = {"name": a.name, "sample": False, "box": box, "center": [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2],
            "palms": int(len(lon)), "palms_in_farms": int((farm >= 0).sum()), "farms": len(farms),
            "chm_version": info.get("chm_version"), "image_years": info.get("image_years", []),
            "eta_year": a.eta_year, "need_m3_per_palm": NEED,
            "beyond_m3_total": round(sum(f["beyond_m3"] for f in measured)) if measured else None,
            "need_range": need_range}
    meta["measured_farms"] = len(measured)
    if a.eta:
        with rasterio.open(a.eta) as ds:
            meta["water_box"] = list(transform_bounds(ds.crs, "EPSG:4326", *ds.bounds))
    if a.check_boundaries and base_top:
        meta["boundary_test"] = boundary_check(lon, lat, a.eta, info.get("base_count"), farm, base_top)

    os.makedirs(a.out, exist_ok=True)
    np.column_stack([lon, lat, h, farm]).astype(np.float32).tofile(os.path.join(a.out, "palms.bin"))
    with open(os.path.join(a.out, "palm-context.json"), "w") as fh:
        json.dump(palm_context(lon, lat, small_groups, a.eta, a.eta_year), fh, separators=(",", ":"))
    with open(os.path.join(a.out, "farms.json"), "w") as fh:
        json.dump(farms, fh, separators=(",", ":"))
    with open(os.path.join(a.out, "meta.json"), "w") as fh:
        json.dump(meta, fh, indent=1)

    print(f"Wrote {a.out}/palms.bin, farms.json, palm-context.json and meta.json")
    if measured:
        mms = np.array([f["eta_mm"] for f in measured])
        print(f"Water lost to the air on farms: median {np.median(mms):.0f} mm a year (most well-watered farms land between 800 and 2,000)")
        print(f"Beyond palm need, all farms: {meta['beyond_m3_total']:,} m³ a year = {meta['beyond_m3_total'] / 2500:,.0f} Olympic pools")
        for r in need_range:
            print(f"  if a palm needs {r['need']:>3} m³: {r['beyond_m3_total']:>12,} m³ above need, {r['top_kept']} of the top {TOP} at {NEED:.0f} stay in the top {TOP}")
        if not 300 < np.median(mms) < 3000:
            print("Warning: that median looks wrong. Check that the --eta file is the Step 4 export for this same box.")
        at_cap, flat_mm, flat_share = cap_check(a.eta)
        if at_cap > 0.03 or flat_share > 0.05:
            print(f"Warning: {at_cap * 100:.1f}% of the water map sits at its top value and {flat_share * 100:.0f}% of the wet part "
                  f"on one value ({flat_mm:.0f} mm). Up to a few percent at the top value is expected: those are the densest "
                  "farms at the ceiling of 1.2 x reference evaporation. More than that, or many pixels on one value, means "
                  "bad heat readings may be counted as full evaporation. Look at the Step 4 Console checks before using these numbers.")


def need_what_if(measured, need):
    """The oasis total above need and the top farms if a palm needed `need` m³ a year. Same rule as
    needWhatIf in site/shared.js: from each farm's rounded eta_m3 in farms.json, highest first."""
    above = [(f["id"], max(0, f["eta_m3"] - f["palms"] * need)) for f in measured]
    top = sorted([a for a in above if a[1] > 0], key=lambda a: -a[1])[:TOP]
    return {"need": need, "beyond_m3_total": round(sum(v for _, v in above)), "top_ids": [i for i, _ in top]}


if __name__ == "__main__":
    main()
