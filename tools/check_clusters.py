"""Test how much the shortlist depends on grouping diagonal neighbors, without writing site data.

    python tools/check_clusters.py work/liwa_eta_2025.tif

Compare detections, not map IDs, because splitting a cluster renumbers subsequent sites.
"""
import argparse
from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pipeline"))
from farms import find_farms, farm_water, load_palms, NEED, TOP  # noqa: E402


def shortlist(lon, lat, eta, diagonal):
    groups, outlines = find_farms(lon, lat, diagonal=diagonal)
    counts = np.bincount(groups[groups >= 0])
    water = farm_water(eta, outlines)
    scores = [max(0, round(rate * area) - n * NEED) if rate is not None else 0
              for (_, rate), (_, area), n in zip(water, outlines, counts)]
    order = sorted(range(len(scores)), key=lambda i: -scores[i])
    chosen = [i for i in order if scores[i] > 0][:TOP]
    print(f"Diagonal links {diagonal}: {len(scores)} clusters, {sum(scores):,.0f} m³ modeled difference")
    return np.isin(groups, chosen)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("eta")
    parser.add_argument("--palms", default="work/palms_raw.csv")
    args = parser.parse_args()
    lon, lat, _ = load_palms(args.palms)
    base = shortlist(lon, lat, args.eta, True)
    split = shortlist(lon, lat, args.eta, False)
    print(f"Shared detections in the two top-{TOP} lists: {(base & split).sum():,} of {base.sum():,} in the original list")
