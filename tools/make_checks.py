"""Turn the hand counts into site/data/checks.json, the proof lines on the sheet and the farm labels.

    python tools/make_checks.py [--ours-mm 2456 --wapor-mm 1454 --r 0.77 --year 2025]

Reads work/hand_counts.csv (columns: farm, count_1, count_2, picture), filled in by the people who
counted the palms on a Google Earth picture of each farm outline in work/farm_outlines.kml.
- A row with at least one count becomes {"farm", "by_hand", "counts", "picture"}: by_hand is the average of
  the counts given, rounded to a whole palm, and counts lists each count as typed (two counts: counted twice).
  A row with no count is left out.
- Stops with a message if a farm number is not in site/data/farms.json, a count is not a whole number,
  or a counted row's picture is not written YYYY-MM (the date Google Earth shows for the picture), or
  YYYY alone when only the year is known.
The water line is the two numbers on line 9 of the Earth Engine Console: ours and FAO WaPOR's, in mm a
year, on WaPOR's 300 m squares that are at least half green, and line 10: how closely the two maps rise and fall
together over those squares (the correlation, r). Every number here comes from people or
from Earth Engine; this script makes none up."""
import argparse
import csv
import json
import math
import os
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
PICTURE = re.compile(r"^\d{4}(-(0[1-9]|1[0-2]))?$")             # YYYY-MM, or YYYY when the month is not known


def farm_ids(farms_path):
    farms = json.load(open(farms_path, encoding="utf-8"))
    farms = farms["farms"] if isinstance(farms, dict) else farms
    return {f["id"] for f in farms}


def read_counts(csv_path, ids):
    """The palms part of checks.json, from the filled-in sheet. Raises ValueError with a plain message."""
    out = []
    with open(csv_path, newline="", encoding="utf-8-sig") as fh:
        rows = list(csv.DictReader(fh))
    for line, row in enumerate(rows, start=2):                       # line 1 is the header
        where = f"{os.path.basename(csv_path)} line {line}"
        farm = (row.get("farm") or "").strip()
        if not farm.isdigit() or int(farm) not in ids:
            raise ValueError(f"{where}: there is no farm {farm or '(empty)'} in farms.json; check the farm number")
        counts = []
        for col in ("count_1", "count_2"):
            v = (row.get(col) or "").strip()
            if not v:
                continue
            if not v.isdigit():
                raise ValueError(f"{where}: {col} is '{v}', it must be a whole number of palms")
            counts.append(int(v))
        if not counts:
            continue                                                 # not counted yet: left out
        picture = (row.get("picture") or "").strip()
        if not PICTURE.match(picture):
            raise ValueError(f"{where}: picture is '{picture}', write it as YYYY-MM (for example 2024-03), "
                             "the date Google Earth shows for the picture you counted on, or YYYY if only the year is known")
        out.append({"farm": int(farm), "by_hand": math.floor(sum(counts) / len(counts) + 0.5), "counts": counts, "picture": picture})
    return out


def build(csv_path, farms_path, ours_mm, wapor_mm, year, r=None):
    palms = read_counts(csv_path, farm_ids(farms_path))
    checks = {"palms": palms} if palms else {}
    checks["water"] = {"ours_mm": ours_mm, "wapor_mm": wapor_mm, "year": year}
    if r is not None:
        checks["water"]["r"] = r
    return checks


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    p.add_argument("--ours-mm", type=int, default=2456, help="ours, line 9 of the Earth Engine Console (mm a year)")
    p.add_argument("--wapor-mm", type=int, default=1454, help="FAO WaPOR's, line 9 of the Earth Engine Console (mm a year)")
    p.add_argument("--r", type=float, default=0.77, help="correlation of ours and FAO WaPOR's on the 300 m farm squares, line 10 of the Earth Engine Console")
    p.add_argument("--year", type=int, default=2025, help="the year the water numbers are for")
    p.add_argument("--csv", default=os.path.join(ROOT, "work", "hand_counts.csv"))
    p.add_argument("--farms", default=os.path.join(ROOT, "site", "data", "farms.json"))
    p.add_argument("--out", default=os.path.join(ROOT, "site", "data", "checks.json"))
    a = p.parse_args(argv)
    try:
        checks = build(a.csv, a.farms, a.ours_mm, a.wapor_mm, a.year, a.r)
    except (OSError, ValueError) as e:
        sys.exit(f"Stopped, nothing written: {e}")
    print(f"water ({a.year}): ours {a.ours_mm} mm a year, FAO WaPOR {a.wapor_mm} mm a year, correlation r = {a.r}")
    if "palms" in checks:
        for c in checks["palms"]:
            print(f"farm {c['farm']}: {c['by_hand']} palms by hand, picture {c['picture']}")
    else:
        print("No farm has a count yet, so only the water part is written.")
    with open(a.out, "w", encoding="utf-8") as fh:
        json.dump(checks, fh, indent=2, ensure_ascii=False)
        fh.write("\n")
    print(f"wrote {os.path.relpath(a.out)}")
    return checks


if __name__ == "__main__":
    main()
