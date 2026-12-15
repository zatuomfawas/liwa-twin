"""Offline checks for the pipeline. Run: python tests/test_pipeline.py
They use made-up maps, so they need no internet. If one fails after you change the
pipeline, your change broke palm finding, farm finding or the water sums."""
import math
import os
import sys
import tempfile

import numpy as np
import rasterio
from shapely import Polygon, contains_xy
from rasterio.transform import from_origin

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "pipeline"))
from palms import quadkey, find_peaks, extend_scan          # noqa: E402
from farms import find_farms, palm_context, farm_water, cap_check, need_what_if, NEED_RANGE   # noqa: E402
from cells import farm_cells                           # noqa: E402

failed = 0


def check(ok, msg):
    global failed
    print(("pass " if ok else "FAIL ") + msg)
    failed += not ok


# 1. tile names: a point in Liwa sits in the zoom-10 tile 1230233200 (checked against the mercantile library)
check(quadkey(53.71, 23.1275, 10) == "1230233200", "quadkey for Liwa at zoom 10")
check(quadkey(53.71, 23.1275, 9) == "123023320", "quadkey for Liwa at zoom 9")

# 2. palm finding on a made-up 1 m height map: rows of palms 8.5 m apart, 6-12 m tall, whole metres
rng = np.random.default_rng(1)
H = W = 400
chm = np.zeros((H, W), np.float32)
truth = []
for y in np.arange(20, 380, 8.5):
    for x in np.arange(20, 380, 8.5):
        if rng.random() < 0.05:
            continue
        ht, sg = rng.uniform(6, 12), rng.uniform(1.8, 2.3)
        yy, xx = np.mgrid[0:H, 0:W]
        r = int(3 * sg) + 1
        y0, y1, x0, x1 = int(y) - r, int(y) + r + 1, int(x) - r, int(x) + r + 1
        gy, gx = np.mgrid[y0:y1, x0:x1]
        dome = ht * np.exp(-(((gx + .5 - x) ** 2 + (gy + .5 - y) ** 2) / (2 * sg * sg)))
        chm[y0:y1, x0:x1] = np.maximum(chm[y0:y1, x0:x1], dome)
        truth.append((y, x))
chm = np.round(chm)
rows, cols, heights = find_peaks(chm, px_m=1.0)
found = np.column_stack([rows + .5, cols + .5])
t = np.array(truth)
d = np.sqrt(((found[:, None, :] - t[None, :, :]) ** 2).sum(-1))
matched = (d.min(axis=1) < 2.5).sum()
recall = len(set(d.argmin(axis=1)[d.min(axis=1) < 2.5])) / len(t)
check(recall > 0.97, f"palm finding: {recall * 100:.1f}% of {len(t)} palms found")
check(matched == len(found), f"palm finding: {len(found) - matched} false palms")
check(5.5 <= np.median(heights) <= 12, f"palm heights look right (median {np.median(heights):.0f} m)")

# 3. farm finding: three blocks of palms far apart, plus four stray trees
lat0, lon0 = 23.12, 53.75
kx, ky = 111320 * math.cos(math.radians(lat0)), 110574.0
pts = []
for bx, by in [(0, 0), (600, 0), (0, 500)]:
    for y in np.arange(0, 200, 8.5):
        for x in np.arange(0, 240, 8.5):
            pts.append((lon0 + (bx + x) / kx, lat0 + (by + y) / ky))
for sx, sy in [(400, 400), (430, 260), (900, 450), (300, 300)]:
    pts.append((lon0 + sx / kx, lat0 + sy / ky))
lon = np.array([p[0] for p in pts]); lat = np.array([p[1] for p in pts])
smaller = []
farm, outlines = find_farms(lon, lat, small_groups=smaller)
check(sorted(i for group in smaller for i in group) == list(np.flatnonzero(farm < 0)),
      "small groups preserve exactly the unmatched palm indices")
check(all(len(group) == 1 for group in smaller), "isolated palms stay separate")
check(len(outlines) == 3, f"farm finding: {len(outlines)} farms (expected 3)")
check((farm[-4:] == -1).all(), "farm finding: stray trees are not farms")
area_ha = sorted(round(a / 1e4, 1) for _, a in outlines)
check(all(4.5 < a < 7.5 for a in area_ha), f"farm areas about 5 ha each plus a margin: {area_ha}")

# 3b. Two rows of 30 each. Endpoints are five cells across and one down,
# so the dilated rows touch only at a corner. Losing either polygon drops half the detections.
x = np.r_[-8 * np.arange(30), 20 + 8 * np.arange(30)]
y = np.repeat([0, -4], 30)
lng, latitude = lon0 + x / kx, lat0 + y / ky
joined, rings = find_farms(lng, latitude)
split, pieces = find_farms(lng, latitude, diagonal=False)
check(len(rings) == 1 and (joined == 0).all() and
      contains_xy(Polygon(rings[0][0]), lng.astype("f4"), latitude.astype("f4")).all(),
      "diagonal contact retains every assigned detection in one valid outline")
check(len(pieces) == 2 and sorted(np.bincount(split)) == [30, 30],
      "edge-only sensitivity test separates the two rows")

# Two planted squares joined by a single row of trees are separate inspection targets.
groves = [(offset + i * 8, j * 8) for offset in (0, 160) for i in range(13) for j in range(13)]
bridge = [(i, 48) for i in range(104, 160, 8)]
xx, yy = np.array(groves + bridge).T
lng, latitude = lon0 + xx/kx, lat0 + yy/ky
separate, blocks = find_farms(lng, latitude)
_, connected = find_farms(lng, latitude, refine=False)
check(len(blocks) == 2 and len(connected) == 1 and (separate >= 0).all(),
      "a thin connecting row cannot merge two broad groves")
check(len(set(separate[:169])) == len(set(separate[169:338])) == 1 and separate[0] != separate[169],
      "each broad interior remains a single site")
anchored, _ = find_farms(lng, latitude, base_count=len(groves))
check(anchored[0] == 0 and anchored[169] == 1, "new detections preserve the two original site IDs")

# Keep light IDs on the base scan and drop a duplicate just beyond its eastern edge.
with tempfile.TemporaryDirectory() as tmp:
    import json
    from pathlib import Path
    path = Path(tmp) / "base.csv"
    path.write_text("lon,lat,height_m\n53.749999,23.12,7\n")
    (path.parent / "base_info.json").write_text(json.dumps(dict(
        box=[53.74, 23.1, 53.75, 23.13], palms=1, chm_version="v2", min_height_m=3, min_gap_m=3)))
    extended = extend_scan(str(path), [53.73, 23.1, 53.76, 23.13], "v2",
                           np.array([53.741, 53.750001, 53.751]), np.full(3, 23.12), np.full(3, 9), [])
    check(extended[0].tolist() == [53.749999, 53.751] and extended[-1] == 1,
          "extension carries old IDs across the edge without duplicate crowns")

# 4. water: a made-up yearly water map of 1,000 mm everywhere, with one no-data pixel
with tempfile.TemporaryDirectory() as tmp:
    path = os.path.join(tmp, "eta.tif")
    d = 0.00027
    west, north = lon0 - 0.003, lat0 + 0.008
    arr = np.full((60, 60), 1000.0, np.float32)
    arr[0, 0] = -9999
    with rasterio.open(path, "w", driver="GTiff", width=60, height=60, count=1, dtype="float32",
                       crs="EPSG:4326", transform=from_origin(west, north, d, d)) as ds:
        ds.write(arr[None])
    outside_x = np.array([west + d * .5, west + d * 1.5, west - d * 2])
    outside_y = np.full(3, north - .5 * d)
    context = palm_context(outside_x, outside_y, [[0, 1], [2]], path, 2025)
    check(context["groups"] == [[[0, None], [1, 1000]], [[2, None]]],
          "small group pixels preserve no-data and out-of-bounds points")
    check(palm_context(outside_x, outside_y, [[1]])["groups"] == [[[1, None]]],
          "small group details work without a water export")
    water = farm_water(path, outlines[:1])
    edge = [(west-d, north-d), (west+4*d, north-d), (west+4*d, north-4*d), (west-d, north-4*d)]
    check(farm_water(path, [(edge, 0)])[0] == (None, None),
          "never extrapolate a partial raster onto the rest of the farm")
    mm = water[0][0]
    check(mm is not None and abs(mm - 1000) < 1, f"water: farm average {mm:.0f} mm (expected 1,000)")

    # 4b. a farm's 30 m squares (cells.py): the same squares farms.py sums, each with its own value. On a map
    # of 500 mm west of the farm's middle and 1,500 east of it, both values show and their average is the farm's.
    mid = int((sum(p[0] for p in outlines[0][0]) / len(outlines[0][0]) - west) / d)
    half = arr.copy(); half[:, :mid] = 500; half[:, mid:] = 1500; half[0, 0] = -9999
    with rasterio.open(path, "w", driver="GTiff", width=60, height=60, count=1, dtype="float32",
                       crs="EPSG:4326", transform=from_origin(west, north, d, d)) as ds:
        ds.write(half[None])
    ring = [list(p) for p in outlines[0][0]]
    sq = farm_cells(path, [{"id": 1, "outline": ring}])["farms"]["1"]
    vals = sorted({v for _, _, v in sq})
    mean_sq = sum(v for _, _, v in sq) / max(1, len(sq))
    mm2 = farm_water(path, outlines[:1])[0][0]
    check(len(sq) > 4 and vals == [500, 1500], f"squares: {len(sq)} squares inside the farm, values {vals}")
    check(abs(mean_sq - mm2) < 2, f"squares: their average {mean_sq:.0f} mm matches the farm's {mm2:.0f} mm")

    # 5. the cap warning (limits as in farms.py: 3% at the top value, 5% of the wet part on one value).
    # A smooth map passes; so does one with 2% at the 1.2 x reference ceiling (the densest farms);
    # 5% at the ceiling, or a flat map like the first bad export, is caught.
    def write(a):
        with rasterio.open(path, "w", driver="GTiff", width=60, height=60, count=1, dtype="float32",
                           crs="EPSG:4326", transform=from_origin(west, north, d, d)) as ds:
            ds.write(a.astype(np.float32)[None])
    smooth = np.linspace(0, 1500, 3600).reshape(60, 60) + rng.uniform(0, 1, (60, 60))
    write(smooth)
    at_cap, _, flat = cap_check(path)
    check(at_cap <= 0.03 and flat <= 0.05, f"cap check: smooth map passes ({at_cap * 100:.1f}% at the top)")
    for share, caught in [(0.02, False), (0.05, True)]:
        capped = smooth.copy().ravel(); capped[:int(share * capped.size)] = 3090.0
        write(capped.reshape(60, 60))
        at_cap, _, flat = cap_check(path)
        check((at_cap > 0.03 or flat > 0.05) == caught,
              f"cap check: {at_cap * 100:.0f}% at the ceiling is {'caught' if caught else 'expected, passes'}")
    bad = np.zeros((60, 60)); bad[:20] = 972.5; bad[20:25] = 1458.9
    write(bad)
    at_cap, flat_mm, flat = cap_check(path)
    check(flat > 0.05, f"cap check: flat map caught ({at_cap * 100:.0f}% at the top, {flat * 100:.0f}% at {flat_mm:.0f} mm)")

# 6. the hand counts sheet into checks.json (tools/make_checks.py), on a made-up sheet and made-up farms
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "tools"))
import json                                        # noqa: E402
from make_checks import build, main as make_checks  # noqa: E402
with tempfile.TemporaryDirectory() as tmp:
    farms_path, sheet, out = (os.path.join(tmp, n) for n in ("farms.json", "hand_counts.csv", "checks.json"))
    json.dump([{"id": i} for i in (1, 2, 3)], open(farms_path, "w"))

    def sheet_with(*rows):
        with open(sheet, "w") as fh:
            fh.write("farm,count_1,count_2,picture\n" + "".join(r + "\n" for r in rows))

    sheet_with("1,10,11,2024-03", "2,20,,2023-11", "3,,,")
    c = build(sheet, farms_path, 2456, 1454, 2025)
    check(c.get("palms") == [{"farm": 1, "by_hand": 11, "counts": [10, 11], "picture": "2024-03"},
                             {"farm": 2, "by_hand": 20, "counts": [20], "picture": "2023-11"}],
          f"hand counts: averaged and rounded (10 and 11 give 11), one count kept, the empty row left out: {c.get('palms')}")
    check(c.get("water") == {"ours_mm": 2456, "wapor_mm": 1454, "year": 2025}, "hand counts: the water part as given")
    sheet_with("1,87,,2024", "2,20,,2023-11")
    c = build(sheet, farms_path, 2456, 1454, 2025)
    check(c.get("palms") == [{"farm": 1, "by_hand": 87, "counts": [87], "picture": "2024"},
                             {"farm": 2, "by_hand": 20, "counts": [20], "picture": "2023-11"}],
          f"hand counts: a picture may be YYYY-MM or a bare year YYYY: {c.get('palms')}")
    for rows, why in [(("1,10,11,2024-03", "99,40,41,2024-03"), "farm 99"), (("1,10,11,March 2024",), "YYYY-MM"),
                      (("1,10,11,2024-13",), "YYYY-MM"), (("1,10,11,24",), "YYYY-MM"), (("1,10,11,2024-3",), "YYYY-MM"),
                      (("1,10,11,",), "YYYY-MM"), (("1,ten,,2024-03",), "whole number")]:
        sheet_with(*rows)
        try:
            build(sheet, farms_path, 2456, 1454, 2025); msg = ""
        except ValueError as e:
            msg = str(e)
        check(why in msg, f"hand counts: stops on a bad row ({why}): {msg or 'did not stop'}")
    sheet_with("1,,,", "2,,,")
    make_checks(["--csv", sheet, "--farms", farms_path, "--out", out])
    check(json.load(open(out)) == {"water": {"ours_mm": 2456, "wapor_mm": 1454, "year": 2025, "r": 0.77}},
          "hand counts: with no count yet, only the water part is written")

# 7. "Where to look first" on the farm label (lookKey in site/shared.js), run in Node on made-up farms
import re          # noqa: E402
import shutil      # noqa: E402
import subprocess  # noqa: E402
src = open(os.path.join(os.path.dirname(__file__), "..", "site", "shared.js"), encoding="utf-8").read()
m = re.search(r"^function lookKey\(.*?^}", src, re.S | re.M)
check(m is not None, "where to look: lookKey found in site/shared.js")
if m and shutil.which("node"):
    cases = [  # (palms, ha, beyond_m3, depth mm, confidence) -> line; the median is 250 mm, dense from 60 a hectare
        ((100, 1, 5000, 500, 0), "lookUnsure"), ((300, 4, 40000, 1000, 1), "lookDense"),
        ((200, 5, 50000, 1000, 2), "lookSparse"), ((300, 4, 10000, 250, 1), "lookLess"),
        ((300, 4, 0, 0, 2), None), ((50, 1, -100, -10, 0), None), ((300, 4, None, None, 1), None)]
    js = m.group(0) + "\nconsole.log(JSON.stringify(" + json.dumps([c for c, _ in cases]) + \
        ".map(([palms, area_ha, beyond_m3, depth, c]) => lookKey({palms, area_ha, beyond_m3, depth}, c, 250, 60))));"
    got = json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)
    for (case, want), g in zip(cases, got):
        check(g == want, f"where to look: {case} gives {g}, expected {want}")
elif m:
    print("skip where to look: Node is not installed, so the rule in app.js was not run")

# 8. the need what-if and the steps inside a farm (needWhatIf, insideSteps in site/shared.js), in Node on made-up farms
fns = [re.search(rf"^function {name}\(.*?^}}", src, re.S | re.M) for name in ("needWhatIf", "insideSteps")]
check(all(fns), "what-if and inside steps: both found in site/shared.js")
if all(fns) and shutil.which("node"):
    farms_js = json.dumps([{"id": 1, "palms": 100, "eta_m3": 9000}, {"id": 2, "palms": 10, "eta_m3": 2000},
                           {"id": 3, "palms": 200, "eta_m3": 9000}, {"id": 4, "palms": 50, "eta_m3": None}])
    js = "const RULES = {top: 2, inside: [-50, -20, 20, 50]};\n" + fns[0].group(0) + "\n" + fns[1].group(0) + \
        f"\nconst F = {farms_js};\nconsole.log(JSON.stringify([needWhatIf(F, 50), needWhatIf(F, 35), insideSteps([0, 70, 100, 130, 200]), insideSteps([0, 0])]));"
    w50, w35, steps, dry = json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)
    # at 50 m³: farm 1 4,000 above need, farm 2 1,500, farm 3 none; at 35: 5,500, 1,650 and 2,000
    check(w50["total"] == 5500 and w50["top"] == [1, 2], f"what-if at 50 m³: {w50}")
    check(w35["total"] == 9150 and w35["top"] == [1, 3], f"what-if at 35 m³: {w35}")
    check(steps == [0, 1, 2, 3, 4], f"inside steps against the farm's average of 100 mm: {steps}")
    check(dry is None, "inside steps: a farm with all its squares dry gets none")

    # 9. farms.py writes the same what-if into meta.json (need_range) as the about page works out, at every need tried
    rules = re.search(r"needWhatIf: \[([\d, ]+)\]", src)
    check(rules and [int(v) for v in rules.group(1).split(",")] == NEED_RANGE,
          f"the needs tried are the same in farms.py ({NEED_RANGE}) and site/shared.js ({rules and rules.group(1)})")
    import farms as farms_mod
    farms_mod.TOP = 2
    F = json.loads(farms_js)
    js = "const RULES = {top: 2};\n" + fns[0].group(0) + f"\nconst F = {farms_js};\nconsole.log(JSON.stringify({NEED_RANGE}.map(v => needWhatIf(F, v))));"
    node = json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)
    py = [need_what_if([f for f in F if f["eta_m3"] is not None], v) for v in NEED_RANGE]
    check([(w["total"], w["top"]) for w in node] == [(p["beyond_m3_total"], p["top_ids"]) for p in py],
          f"need range: farms.py and site/shared.js agree ({[(p['need'], p['beyond_m3_total'], p['top_ids']) for p in py]})")

print("\nall checks passed" if not failed else f"\n{failed} check(s) failed")
sys.exit(1 if failed else 0)
