# Does the suggested area still stand out a year later?

[Run the comparison in English](https://zatuomfawas.github.io/liwa-twin/about.html#recheck&lang=en&farm=53) · [قارن النتائج بالعربية](https://zatuomfawas.github.io/liwa-twin/about.html#recheck&lang=ar&farm=53) · [Inspect the readings](../site/data/recheck.json) · [Rebuild them](../tools/recheck.py)

**A grower has time to check one part of a farm first.** More evaporation can cool the land surface. We asked whether a section flagged for high estimated water loss to air in 2025 was still cooler than the other eligible sections on at least three of four Landsat dates in 2026.

We kept all 49 eligible directions from the 2025 data, including the misses. The 2026 images already existed when we ran this retrospective check. The dates came from a calendar and cloud rule. No later image changes the original directions, the 2025 estimates or the visit ranking.

| How we picked one section on each site | Coolest on 3 or 4 dates | At least 0.5 °C cooler on 3 or 4 dates |
| --- | ---: | ---: |
| Highest 2025 estimated water loss to air per unit area | 36/48 | 22/48 |
| Largest mapped area | 20/48 | 7/48 |
| Most detected palms per hectare | 17/48 | 12/48 |

One site lacked sufficient coverage. The comparisons use identical eligible sections, dates, thresholds and denominators. We also tried counting 2025 grid cells as a proxy for area, which gave 18/48. We report the stronger baseline using the actual clipped outlines. The margin and alternative rules are exploratory sensitivity checks. The 0.5 °C margin is illustrative and carries no guarantee of accuracy.

**How this changes a visit.** For 36 sites, start with the flagged area and compare ground cover and irrigation lines. At 14 of those sites the result falls below the stricter threshold. For 12 inconsistent sites and one incomplete site, the field guide recommends checking across the site before choosing a section. The comparison switch changes the displayed test. The field guide always gives the same advice and shows both counts.

## Try to disprove it

- [Example Farm 53](https://zatuomfawas.github.io/liwa-twin/about.html#recheck&lang=en&farm=53) had the coolest northeast section on four dates. Its leads were just 0.3, 0.2, 0.3 and 0.6 °C. Only one clears the stricter margin. The southwest was greenest on all four Sentinel-2 dates.
- [Farm 259](https://zatuomfawas.github.io/liwa-twin/about.html#recheck&lang=en&farm=259) had a northwest suggestion. The northeast was cooler on all four dates. [Open the field guide](https://zatuomfawas.github.io/liwa-twin/field.html#lang=en&farm=259) to see why the grower should widen the inspection.
- [Farm 122](https://zatuomfawas.github.io/liwa-twin/about.html#recheck&lang=en&farm=122) had the coolest and greenest northwest section on all four dates for each sensor. Healthy vegetation could explain a strong cooling pattern.
- [Farm 180](https://zatuomfawas.github.io/liwa-twin/about.html#recheck&lang=en&farm=180) lacked complete coverage on both tests. [Farm 96](https://zatuomfawas.github.io/liwa-twin/about.html#recheck&lang=en&farm=96) lacked sufficient greenness coverage. Both remain selectable.

Of 48 assessable sites, 31 matched on all four dates, five matched on three dates, three matched twice, four matched once and five never matched. On four separate Sentinel-2 dates the suggested area was greenest at least three times at **26 of 47 sites**. Of those 47 sites, 22 met both tests. Crops, shade, soil and irrigation timing can all affect the pattern.

**What this establishes.** The locations of some satellite patterns persist into a later year. The original model also uses Landsat temperature. Nearby observations share thermal information, and the inferred boundaries can include neighbouring land. This comparison cannot distinguish a leak from useful irrigation, confirm pumping, verify which farms deserve a visit or demonstrate harm reduction. The [field trial](pilot.md) tests confirmed problems per visit. Only a grower with comparable well readings can test the pumping outcome.

## Reproduce the calculation

For a quick check with Node.js, run `node tests/test_recheck.cjs` from the repository root. It checks input file hashes, counts the detections in each section again, and verifies the three comparisons, exclusions and field guidance.

To rebuild from the public imagery, use Node.js, Python, curl and the [project dependencies](../requirements.txt). The first run needs network access. We used Node 26.8.1, Python 3.15.2, NumPy 2.5.5, Rasterio 1.5.2 and Shapely 2.2.0.

```sh
python -m pip install -r requirements.txt
mkdir -p work
python tools/recheck.py --output work/rebuilt.json
cmp work/rebuilt.json site/data/recheck.json
python tools/verify_recheck.py
node tests/test_recheck.cjs
```

The [second calculation](../tools/verify_recheck.py) projects clipped quarters onto the cached rasters. The first projects the pixel centres onto the farm map. All 1,344 section observations matched, including sample counts and exclusions. Both use the same imagery. This cross-check tests the code.

The script reads small image windows. It caches public metadata and cropped bands under `work/recheck/`. A temporary anonymous Planetary Computer access URL is used in memory only. The app reads the derived JSON locally. The data files contain no grower records.

1. **Freeze the 2025 inputs.** Use [the app’s section rule](../site/shared.js). A site needs full coverage, a positive modeled gap, at least 5 ha and 50 cells. Split its bounding box at its midpoints. Each eligible quarter needs at least 12 cells and 10% of the total. At least two must qualify. The unique highest mean estimated loss must exceed the site mean by at least 10%.
2. **Pick alternatives.** Clip each eligible quarter to the inferred outline. Calculate area and count assigned possible palms from the original canopy survey. Divide counts by area to compare density. Equal baseline scores resolve in northwest, northeast, southwest, southeast order. Both comparisons use the same original sites.
3. **Select scenes.** Search the 2026 catalogues over 53.735–53.845° E, 23.085–23.165° N. For each sensor group in February, May, August and November, retain scenes with at most 5% scene cloud. Take the date closest to day 15, breaking ties by ascending scene ID. The script pins the eight items below.
4. **Measure temperature.** Use the USGS [Collection 2 surface temperature product](https://www.usgs.gov/landsat-missions/landsat-collection-2-surface-temperature). Compute °C as `DN × 0.00341802 + 149 − 273.15`. Exclude zero DN and pixels with any of [QA_PIXEL bits 0–5](https://www.usgs.gov/landsat-missions/landsat-collection-2-quality-assessment-bands) set. Landsat resamples thermal data from roughly 100 m to a 30 m grid. Adjacent grid cells are correlated.
5. **Measure vegetation.** Use the 10 m Sentinel-2 red and near-infrared bands. Apply the catalogue reflectance scale and offset to both (`DN × 0.0001 − 0.1`). Require positive reflectance and [scene classes 4 or 5](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/S2L2A.html) from the nearest 20 m pixel. Calculate [NDVI](https://custom-scripts.sentinel-hub.com/sentinel-2/ndvi/) as `(B08 − B04) / (B08 + B04)`. The satellite dates differ. Greenness provides context for possible vegetation effects.
6. **Check coverage and score.** Use pixel centres inside each outline and eligible quarter. Require 80% valid centres and at least 9 temperature or 80 vegetation samples per quarter per date. Exclude a site from that sensor’s total if any required mean is missing. Compare section means rounded to 0.1 °C or 0.01 NDVI. Only a unique minimum temperature or maximum NDVI counts. The stricter test requires at least 0.5 °C separation from the runner-up on each qualifying date.

The JSON stores each site’s ID, selected direction, qualifying 2025 cell counts and possible palm counts. Arrays follow the listed date order and northwest, northeast, southwest, southeast order. A reading is `[mean, valid centres, total centres]`. A null mean indicates insufficient coverage. A null section was ineligible in 2025.

## Scene catalogue

| USGS Landsat Collection 2, surface temperature | Sentinel-2B Collection 1 Level-2A, greenness |
| --- | --- |
| [2026-02-19 · LC08_L2SP_161044_20260219_02_T1](https://planetarycomputer.microsoft.com/api/stac/v1/collections/landsat-c2-l2/items/LC08_L2SP_161044_20260219_02_T1) | [2026-02-14 · S2B_T39QYF_20260214T070608_L2A](https://earth-search.aws.element84.com/v1/collections/sentinel-2-c1-l2a/items/S2B_T39QYF_20260214T070608_L2A) |
| [2026-05-18 · LC09_L2SP_161044_20260518_02_T1](https://planetarycomputer.microsoft.com/api/stac/v1/collections/landsat-c2-l2/items/LC09_L2SP_161044_20260518_02_T1) | [2026-05-15 · S2B_T39QYF_20260515T070818_L2A](https://earth-search.aws.element84.com/v1/collections/sentinel-2-c1-l2a/items/S2B_T39QYF_20260515T070818_L2A) |
| [2026-08-22 · LC09_L2SP_161044_20260822_02_T1](https://planetarycomputer.microsoft.com/api/stac/v1/collections/landsat-c2-l2/items/LC09_L2SP_161044_20260822_02_T1) | [2026-08-13 · S2B_T39QYF_20260813T070722_L2A](https://earth-search.aws.element84.com/v1/collections/sentinel-2-c1-l2a/items/S2B_T39QYF_20260813T070722_L2A) |
| [2026-11-10 · LC09_L2SP_161044_20261110_02_T1](https://planetarycomputer.microsoft.com/api/stac/v1/collections/landsat-c2-l2/items/LC09_L2SP_161044_20261110_02_T1) | [2026-11-21 · S2B_T39QYF_20261121T070914_L2A](https://earth-search.aws.element84.com/v1/collections/sentinel-2-c1-l2a/items/S2B_T39QYF_20261121T070914_L2A) |

Landsat data courtesy of the U.S. Geological Survey. [Contains modified Copernicus Sentinel data 2026](https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice).
