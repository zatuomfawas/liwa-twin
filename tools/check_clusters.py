"""Compare the shortlist with and without separating narrow connections on the same scan.

    python tools/check_clusters.py work/liwa_eta_2025.tif --palms work/palms_wide.csv

Compare detections because a wide site can turn into several blocks.
"""
import argparse
import json
from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pipeline"))
from farms import boundary_check, find_farms, farm_water, load_palms, need_what_if, NEED  # noqa: E402


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("eta")
    parser.add_argument("--palms", default="work/palms_wide.csv", type=Path)
    args = parser.parse_args()
    lon, lat, _ = load_palms(args.palms)
    info = args.palms.with_name(args.palms.stem + "_info.json")
    base = json.loads(info.read_text()).get("base_count") if info.exists() else None
    groups, outlines = find_farms(lon, lat, base_count=base)
    counts = np.bincount(groups[groups >= 0])
    water = farm_water(args.eta, outlines)
    sites = [{"id": i+1, "palms": int(counts[i]), "eta_m3": round(rate * area)}
             for i, ((_, rate), (_, area)) in enumerate(zip(water, outlines)) if rate is not None]
    ranking = need_what_if(sites, NEED)
    check = boundary_check(lon, lat, args.eta, base, groups, ranking["top_ids"])
    print(f"Separate blocks: {len(outlines)} sites, {ranking['beyond_m3_total']:,} m³ modeled difference")
    print(f"Connected blocks: {check['joined_sites']} sites, {check['joined_total_m3']:,} m³ modeled difference")
    print(f"Shared detections: {check['shared_palms']:,} of {check['selected_palms']:,} in the refined list")
