"""Check the shipped data, including float32 positions and the polygons users actually see."""
import json
from pathlib import Path

import numpy as np
from shapely import Polygon, contains_xy, union_all

data = Path(__file__).resolve().parents[1] / "site" / "data"
farms = json.loads((data / "farms.json").read_text())
meta = json.loads((data / "meta.json").read_text())
cells = json.loads((data / "cells.json").read_text())["farms"]
palms = np.fromfile(data / "palms.bin", dtype="<f4").reshape(-1, 4)
assert len(palms) == meta["palms"]
assert len(farms) == meta["farms"]
assert np.isin(palms[:, 3], np.arange(-1, len(farms))).all()
assert sum(f["palms"] for f in farms) == meta["palms_in_farms"]
context = json.loads((data / "palm-context.json").read_text())
assert context["palms"] == len(palms) and context["year"] == meta["eta_year"]
assert all(1 <= len(group) < context["minimum"] for group in context["groups"])
outside = [(i, mm) for group in context["groups"] for i, mm in group]
assert sorted(i for i, _ in outside) == list(np.flatnonzero(palms[:, 3] < 0))
assert all(mm is None or (isinstance(mm, int) and 0 <= mm <= 5000) for _, mm in outside)
shapes = []
for i, f in enumerate(farms):
    assert f["id"] == i + 1
    polygon = Polygon(f["outline"])
    assert contains_xy(polygon, *f["center"]), f["id"]
    assert contains_xy(polygon, *(round(v, 5) for v in f["center"])), f["id"]
    shapes.append(polygon)
    assigned = palms[palms[:, 3] == i]
    assert polygon.is_valid and len(assigned) == f["palms"], f["id"]
    assert np.array_equal(contains_xy(polygon, palms[:, 0], palms[:, 1]), palms[:, 3] == i), f["id"]
    assert len(assigned) >= context["minimum"]
    assert f["shape"] in ("contour", "rectangle")
    if f.get("parent"):
        assert farms[f["parent"]-1]["parent"] == f["parent"]
    if meta["eta_year"]:
        assert len(cells[str(f["id"])]) == f["valid_pixels"] <= f["pixels"]
        if f["eta_m3"] is not None:
            x0, y0, x1, y1 = meta["water_box"]
            west, south, east, north = f["bbox"]
            assert x0 <= west <= east <= x1 and y0 <= south <= north <= y1
            assert f["pixels"] == f["valid_pixels"] > 0
            assert f["beyond_m3"] == max(0, f["eta_m3"] - f["need_m3"])
assert abs(sum(p.area for p in shapes) - union_all(shapes).area) < 1e-12
if meta["eta_year"]:
    assert sum(f["eta_m3"] is not None for f in farms) == meta["measured_farms"]
    assert all(f["beyond_m3"] is None and f["beyond_mm"] is None and f["eta_mm"] is None
               for f in farms if f["eta_m3"] is None)
    assert sum(f["beyond_m3"] or 0 for f in farms) == meta["beyond_m3_total"]
    base = next(r for r in meta["need_range"] if r["need"] == meta["need_m3_per_palm"])
    assert base["beyond_m3_total"] == meta["beyond_m3_total"]
    if "boundary_test" in meta:
        check = meta["boundary_test"]
        assert 0 < check["shared_palms"] <= check["selected_palms"]
        assert check["visits"] == check["joined_visits"] == len(base["top_ids"])
        assert check["selected_palms"] == sum(f["palms"] for f in farms if f["id"] in base["top_ids"])
    assert base["top_ids"] == [f["id"] for f in sorted(farms, key=lambda f: -(f["beyond_m3"] or 0))
                               if (f["beyond_m3"] or 0) > 0][:10]
print(f"Verified {len(farms)} nonoverlapping outlines, {meta['palms_in_farms']:,} assignments, {len(outside):,} unassigned detections and water exports")
