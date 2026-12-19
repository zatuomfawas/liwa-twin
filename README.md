# Liwa Twin

**Which date farms should a field team visit, and where should the grower check first?** Liwa Twin uses satellite data to guide irrigation checks in Al Dhafra. Its Arabic and English map runs on a phone. A supervisor sets a budget, a grower inspects the plot and a well meter can show whether daily pumping changed after a repair.

[**Open Liwa Twin**](https://zatuomfawas.github.io/liwa-twin/#lang=en) · [**Watch the 53-second field demo**](https://zatuomfawas.github.io/liwa-twin/field-demo.mp4) · [**Check the 2026 imagery**](https://zatuomfawas.github.io/liwa-twin/about.html#recheck&lang=en&farm=53) · [**Read the submission**](docs/submission.md) · [**See the two user tests**](docs/feedback.md) · [**Run locally**](#run-the-site)

[![Liwa Twin compares possible palms and estimated annual water loss on the example site, Farm 53](site/og.png)](https://zatuomfawas.github.io/liwa-twin/#lang=en)

**Why Liwa?** Environment Agency – Abu Dhabi recorded well irrigation and high water use per hectare in [Liwa North, Table 15](https://www.ead.gov.ae/-/media/Project/EAD/EAD/Documents/Resources/Soil-Salinity-Management-Plan.pdf#page=50). Excess pumping can increase [groundwater salinity](https://www.ead.gov.ae/-/media/Project/EAD/EAD/Biodiversity/ADSOE-2024.pdf#page=48). The map points to places worth checking. Field outcomes and reductions in pumping remain unverified.

## When should a grower question the map?

[Try the Farm 53 example](https://zatuomfawas.github.io/liwa-twin/about.html#recheck&lang=en&farm=53), then choose **See a miss · Farm 259**. We checked every section flagged by the 2025 model against four later Landsat images. A cool surface can indicate evaporation. Shade and vegetation can also explain it.

At **36 of 48 assessable sites** the flagged section was coolest on at least three dates in 2026. Picking the largest section gave 20 matches and picking the densest palms gave 17. Require a 0.5 °C lead and the counts fall to **22, 7 and 12**. The field guide recommends a whole-site check at the 12 inconsistent sites and the one with incomplete readings.

[Inspect all 49 suggestions](https://zatuomfawas.github.io/liwa-twin/about.html#recheck&lang=en&farm=53) · [Read the methods and eight scene IDs](docs/recheck.md) · [Check the farm where the signal failed](https://zatuomfawas.github.io/liwa-twin/field.html#lang=en&farm=259)

## What we learned from two users

Both testers tried locating farms. An Al Dhafra date farm manager used satellite imagery to compare his farm with another and wanted a first action. We added [side-by-side maps](https://zatuomfawas.github.io/liwa-twin/pair.html#lang=en&farm=53&with=83&example=1) with a shared scale. The example sites both have about 55 possible palms per hectare, yet estimated water loss per hectare differs by a factor of 2.2.

An agricultural reviewer questioned whether evaporation meant waste. Users can [change the palm-use assumption](https://zatuomfawas.github.io/liwa-twin/about.html#calculation&lang=en) and compare actual daily pumping if they supply readings. The two sessions established interest. We have no timed search results or retest of the new comparison. [See the feedback and dated changes](docs/feedback.md).

## Try one decision in a minute

**Ten visits for 303 sites. Would you choose the biggest farms?** You would miss Farm 53. [Try the field check](https://zatuomfawas.github.io/liwa-twin/field.html#lang=en&farm=53&example=1) or open the one-page worksheet in [English](docs/farm-53-en.pdf) or [العربية](docs/farm-53-ar.pdf).

1. **Find a place to check.** Drag the divider on the [opening map](https://zatuomfawas.github.io/liwa-twin/#lang=en) to compare 765 possible palms with 2025 water loss on Farm 53. The northeast was 19% above the farm average. [Open the farm](https://zatuomfawas.github.io/liwa-twin/#lang=en&farm=53&grower=1&shape=1) to see the area and record a visit.
2. **Choose ten visits.** [Compare inspection lists](https://zatuomfawas.github.io/liwa-twin/about.html#planner&lang=en&visits=10). Farm 53 ranks 17th by size and sixth by modeled gap. Choosing by gap covers 38.9% of the total estimated gap in ten visits. Choosing by size covers 33%.
3. **Challenge the assumption.** [Change water use per palm](https://zatuomfawas.github.io/liwa-twin/about.html#calculation&lang=en). The example reranks the sites while your visit plan stays fixed.
4. **Check the outcome.** [Print a field comparison](https://zatuomfawas.github.io/liwa-twin/about.html#field&lang=en&visits=10). All three rankings together cover 15 distinct sites. Ask growers to confirm any problems. Well readings before and after a repair can establish whether pumping fell.

[Follow the guided 3D tour](https://zatuomfawas.github.io/liwa-twin/#demo=1&lang=en) · [افتح الخريطة بالعربية](https://zatuomfawas.github.io/liwa-twin/#lang=ar)

## What does counting palms change?

Satellite water mapping, imagery-guided irrigation work and farm meters already exist. Our contribution is a **visit plan a Liwa team can challenge**. Compare the choices, print a single unranked checklist for all three rankings, and count the issues growers actually confirm. [Existing alternatives and the proposed pilot](docs/pilot.md)

| Ten visits chosen by | Share of modeled gap covered | Sites in common with Liwa Twin |
| --- | ---: | ---: |
| Largest mapped area | 33.0% | 5 |
| Highest estimated water loss to air | 37.6% | 8 |
| Highest gap after subtracting assumed palm use | 38.9% | 10 |

All three use the same 303 sites with complete 2025 coverage. Ranking by the gap maximizes this measure by design. The open question is whether the two changed visits uncover more irrigation problems. [Inspect those two changes](https://zatuomfawas.github.io/liwa-twin/about.html#benchmark&lang=en).

[![Example Farm 53 ranks sixth by modeled gap and seventeenth by size. Two choices change when we account for palm use.](docs/decision.jpg)](https://zatuomfawas.github.io/liwa-twin/about.html#proof&lang=en)

**Operating the pilot.** A supervisor secures permission. Inspectors check 15 sites once each. These cover all three rankings at ten visits. A coordinator records the findings on one device. A maintainer renews the survey and checks outlines. At an illustrative AED 250 setup and AED 125 per visit, that test costs AED 2,125 before repairs or follow-up. [Change the costs and budget](https://zatuomfawas.github.io/liwa-twin/about.html#cost&lang=en&visits=10). Local prices and grower participation remain to be confirmed.

[Download the blank 15-site checklist in English](docs/checklist-en.pdf) · [استمارة الفحص بالعربية](docs/checklist-ar.pdf)

## Changes Since Milestone 3

We use the [last commit on 15 December](https://github.com/zatuomfawas/liwa-twin/tree/cac76c00199aa09e02e4d1c952d0dbc1e3bc2f00) as a reproducible baseline. The dashboard submission may have been earlier. [Compare that snapshot with the 18 December demo](https://github.com/zatuomfawas/liwa-twin/compare/cac76c0...d4ff4c4).

| Repository date | What changed | What a judge can check |
| --- | --- | --- |
| [16 Dec](https://github.com/zatuomfawas/liwa-twin/commit/fc957e7eb2b4b2f2fa58d11d1b01083bae723de9) | Widened the scan and refined the outlines. Possible palms rose from 82,006 to 97,181 and inferred sites from 239 to 397. | [Select a light outside the mapped sites](https://zatuomfawas.github.io/liwa-twin/#lang=en&palm=31569). Missing coverage stays outside the rankings. |
| [16–17 Dec](https://github.com/zatuomfawas/liwa-twin/commit/886329d4b031523a74f82fe8f2aa875d495b87a5) | Added the adjustable calculation, inspection areas and meter comparisons after a recorded action. | [Inspect the 49 qualifying sites](https://zatuomfawas.github.io/liwa-twin/about.html#impact&lang=en) and [change the assumption](https://zatuomfawas.github.io/liwa-twin/about.html#calculation&lang=en). |
| [18 Dec](https://github.com/zatuomfawas/liwa-twin/commit/83f0475f125bcad6c95b49e476957dbbd4cf93c7) | Added the phone field view, location uncertainty and printable maps. | [Try the field view](https://zatuomfawas.github.io/liwa-twin/field.html#lang=en&farm=53&example=1) without a 3D connection. |
| [18 Dec](https://github.com/zatuomfawas/liwa-twin/commit/d4ff4c429448fcff5292027ea41a516d15f4ff87) | Added matching by palm density, cost planning and the recorded field demo. | [See how a smaller budget changes the plan](https://zatuomfawas.github.io/liwa-twin/field-demo.mp4). |
| Final review | Added the comparison with total satellite loss. Separated paper-based comparisons from map-guided records. | [Review the benchmark](https://zatuomfawas.github.io/liwa-twin/about.html#benchmark&lang=en) and [open the unranked field test](https://zatuomfawas.github.io/liwa-twin/about.html#field&lang=en&visits=10). |
| Final review | Checked 49 original inspection prompts against later imagery. The phone guide now widens the inspection when the signal fails to repeat or readings are incomplete. | [Compare three section choices](https://zatuomfawas.github.io/liwa-twin/about.html#recheck&lang=en&farm=53) and [reproduce the results](docs/recheck.md). |

## Evidence and limits

The [Tatweer Environment brief](https://tatweerhackathon.com/hackathon) asks teams to identify a
resource at risk, explain the threat and provide evidence of reduced harm.

- **What we protect.** Liwa's groundwater. Across Abu Dhabi emirate, date palms account for
  60% of agricultural groundwater use. See [Environment Agency – Abu Dhabi, Annual Report 2025,
  pp. 100–101](https://www.ead.gov.ae/-/media/Project/EAD/EAD/English-EAD-Annual-Report-2025.pdf#page=51).
- **Threat.** Excess pumping can make groundwater saltier. The Liwa Crescent holds fresh groundwater,
  and wildlife in remote parts of the emirate also relies on groundwater. See the
  [Abu Dhabi State of Environment Report 2024, pp. 94–95](https://www.ead.gov.ae/-/media/Project/EAD/EAD/Biodiversity/ADSOE-2024.pdf#page=48).
- **Coverage.** Site visits take time.
  We detected 97,181 possible palms across roughly 100 km² in Liwa using 2016–2019 canopy imagery.
  Of these, 86,428 belong to 397 inferred sites. The 2025 water map fully covers 303 of them.
  The remaining 94 have visible boundaries and field records. We exclude them from ranking and withhold water comparisons when either site lacks coverage.
- **Inspection decision.** We rank sites by estimated 2025 water loss to air above a benchmark
  of 50 m³ per detected palm per year. We sum only positive differences, totaling 8,204,311 m³.
  Soil evaporation and other plants contribute. Low counts can inflate the difference.
  A zero does not establish efficient irrigation.
- **Where to start.** On Farm 53 the northeast signal gives the grower a first check of
  3.78 ha within 13.91 ha. [Explore all 49 suggested areas](https://zatuomfawas.github.io/liwa-twin/about.html#impact&lang=en).
  They cover 184.7 of the 659.9 mapped hectares on these sites (28%). The remainder may still
  need inspection. We have no measured time savings or verified reductions in pumping.
- **Comparison.** Ten visits cover 3,192,731 m³ of this modeled difference (38.9%).
  The ten largest sites cover 2,709,566 m³ (33.0%). A random ten average 3.3%.
  Starting with the largest sites takes 16 visits to reach the volume in our first ten.
  Five sites appear in both top tens. Farm 53 moves from 17th by area to sixth by the model.
  Ranking by this measure maximizes it by construction. The field test is whether those
  visits uncover more actionable problems than visits selected by area.
- **Evidence.** Eight hand counts using earlier outlines differ from the detections by 31% on
  average. Three sites were counted twice. We compare the original model counts with the original hand
  counts because some sites have since split or grown. In 2025 the satellite estimates were 2,456 mm here and 1,454 mm
  in FAO WaPOR on the same 300 m comparison cells (correlation 0.77). Both use WaPOR inputs.
  Neither comparison verifies the rankings or savings on individual farms.
- **Sensitivity.** Scaling all counts by the pooled hand-to-detection ratio (about 1.36)
  and water estimates by 1,454/2,456 together retains all ten sites and drops the
  total to about 2.95 million m³. These are illustrative scenarios. The Proof section
  calculates them from the shipped data.
- **Boundary sensitivity.** Keeping narrow links intact gives 286 sites and a modeled
  difference of 7,434,550 m³. With the same scan and ten visits, 8,945 of the 10,265 detections
  on the refined list also make the connected list (87.1%). This is a sensitivity test.
  Verify actual plot boundaries with growers. Reproduce with
  `python tools/check_clusters.py work/liwa_eta_2025.tif`.
- **User feedback.** A date-palm farm manager in Al Dhafra asked for practical actions and
  easier search. Each label opens with a suggested check. Look up sites by map ID, place
  or device location. An agricultural reviewer asked us to distinguish evaporation from waste.
  A farm manager described the potential to speed up routine checks. [Read their words](docs/feedback.md).
  No grower has acted on a recommendation yet.

## Try the farmer workflow

Open **Find my farm** or go directly to `index.html#farm=53&grower=1&lang=en`. The modeled gap
per hectare at Farm 53 is above all 40 sites closest in detected palms per hectare. In 2025, the
northeast section had an estimated loss to air 19% above the site mean. **Show the area on the
boundary map** highlights that section. Check crops, ground conditions and irrigation on site.
Ask whether extra water is being used to [flush salts out of the root zone](https://www.fao.org/4/T0667E/t0667e0b.htm).
The map cannot measure salinity or prescribe a safe change to irrigation.

The direction comes from the highest mean annual evapotranspiration among eligible quarters of the
north-up bounding box. Only cells centred inside the site count. The site must have a positive
gap, complete coverage, at least 5 ha and 50 cells. At least two quarters must each contain 12
cells and 10% of the site's cells. The highest mean must be unique and at least 10% above the
whole-site mean. These are screening rules. With roughly 100 m thermal observations, the 30 m
grid cannot locate an individual leak. The 2025 map flags sections at 49 sites. The [2026 comparison](docs/recheck.md) retains a first area for 36 and recommends a wider check at 13.
For each site, we intersect the chosen quarter with the outline, compute its share of the
polygon area and multiply by the site's published hectares. We divide the sum of these areas
by the total area of the 49 eligible sites. Run `node tests/test_farm.cjs` and `node tests/test_field.cjs` to check the figures.

**Track meter readings** takes readings from one cumulative meter. Two dated readings give
volume and average daily use. Add an earlier reading to compare daily rates before and after
the visit, even when the periods differ in length. A single record per site stays in the browser.
Only wells marked as serving one plot count in the field summary of groundwater pumping.
Shared wells, other supplies and records without a source still contribute to the general meter
comparison. Weather, crop mix, area irrigated and salinity can all affect the result.

Record whether the visit came from the map, a routine check or the unranked paper checklist. For a confirmed
boundary and issue, record an equipment repair or schedule correction on the
visit date. When conditions were comparable and all three readings came from a well serving
only that plot, the report compares the actual follow-up volume with the earlier daily rate
multiplied by the number of follow-up days. The difference can go either way. It cannot establish
causation. The private meter summary counts each qualifying site once.

## Try the inspection workflow

Open **Plan inspections** and adjust the number of visits. Compare the shortlist with area and random
selection, then open the shortlist on the map. Press **]** to open Farm 26, or select
any site from the list. **Fly down to the palms** shows the model difference to scale.
The water is an annual equivalent depth, never a flood prediction.

Open **Check the boundary** on Farm 26 or follow `index.html#farm=26&shape=1`.
The north-up sketch shows its 1,500 detections in gold. Pick the adjacent Farm 287 to see
its 1,073 detections. Mark any mismatch under **Record a boundary check**. The report includes
the observation, and visits with disputed outlines stay out of the field outcome comparison.
The public model and ranking stay fixed.

**Download boundary (GeoJSON)** exports the selected site. **Download priority sites (GeoJSON)**
in the planner exports the model shortlist at the chosen budget. Both include coordinates, the
inferred outline, possible palm count, modeled water values where available, first check and
attribution. Field notes and meter readings stay out of these files.

Choose **Try a field check** on the opening screen to compare the four sections of the example.
**Check my position** uses a single optional device location and its reported accuracy.
When a position is too close to a boundary to classify, check the outline with the grower.
The field view uses only files served with the site. A printed map includes the public site
centre and blank writing space. It excludes your position, meter readings and notes.

Expand **Inspection record** in the farm label. Confirm parcel boundaries and crops with
the grower before interpreting the map. Record an outcome, action, dates and cumulative
readings from the same meter. Download the printable HTML report in English or Arabic.
One draft per site stays in browser storage on this device. A downloaded report contains
your notes and identifies the mapped site. Shared map links omit the notes. If you find an
issue, say whether it was inside the suggested area or elsewhere. The results view counts
these reports separately for map-guided visits with confirmed boundaries.

Use **Print field sheet** for a blank checklist with coordinates. **Copy plan link** preserves
the number of visits and language. Under **Test the shortlist in the field**, select
**Print one unranked checklist**. It includes the 15 distinct sites for the default budget, ordered by ID with
the same questions and no ranking. Give inspectors only that sheet. A coordinator can use
**Enter results from the printed sheet** and select **Paper checklist** on each record afterward.
A date, confirmed boundary and an issue or all-clear are required. Results by strategy
appear when every site on the checklist is complete. The total-loss comparison appears
only when the list is distinct and fully covered by the same sheet. Each site counts in
every list that includes it and once in the meter summary. Routine visits and map-guided checks stay out of
the paper test. The source is self-reported. Use a clean browser profile for a new trial.

## Run the site

The published data, typefaces and videos are in `site/`. From the repository root, use Python 3 to serve the same directory as GitHub Pages. No build, login or API key is required.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory site
```

Open [the map](http://127.0.0.1:8000/#lang=en) or [the phone field view](http://127.0.0.1:8000/field.html#lang=en&farm=53&example=1). The 3D map needs WebGL 2 and external services. The planner, comparisons, field view and videos use local assets. Run `python3 tools/preflight.py` to check network services before a demo.

## Make the data

Only needed for a fresh survey. The working CSV files and raster exports are outside Git. The commands below regenerate published files, so use a separate checkout. The imagery download needs network access. Export the 2025 water raster with an Earth Engine account before running the farm step.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
# Reproduce the original scan first to keep the published light IDs.
python pipeline/palms.py --box 53.74 23.09 53.84 23.16
python pipeline/palms.py --box 53.735 23.085 53.845 23.165 --extend work/palms_raw.csv --out work/palms_wide.csv
# Use the original 2025 water export from earth_engine/eta_year.js.
python pipeline/farms.py --palms work/palms_wide.csv --eta work/liwa_eta_2025.tif --eta-year 2025 --check-boundaries
python pipeline/cells.py --eta work/liwa_eta_2025.tif        # each farm's 30 m squares -> site/data/cells.json
```

The extension adds approximately 510 m east and west and 550 m north and south.
It appends 15,175 new detections and retains all 82,006 original positions and light IDs.
If an old site splits, the piece with the most original detections keeps its farm number.
Drafts use both site ID and coordinates, so earlier local records for changed sites stay
under their old keys. Check the newly drawn outline before recording a visit.

The supplied raster ends at the original study area. For a future wider water analysis,
set `WIDE` in the Earth Engine script, export both rasters and repeat the WaPOR checks
before updating the published results. Do not reuse the comparison figures on a new area.

## Check

Use a current Node.js release for the six JavaScript tests. The Python checks use the dependencies above. These tests run against synthetic cases and the shipped exports without an Earth Engine account.

```sh
python tests/test_pipeline.py
python tests/test_exports.py
node tests/test_compare.cjs
node tests/test_plan.cjs
node tests/test_pair.cjs
node tests/test_farm.cjs
node tests/test_field.cjs
node tests/test_recheck.cjs
node tests/test_selection.cjs
```

## Layout

```
site/index.html, site/app.js   the twin (deck.gl from a CDN, no build step)
site/compare.js, compare.css    draggable Farm 53 comparison, independent of WebGL
site/demo.mp4                  42-second English 3D walkthrough, captioned with no audio
site/field-demo.mp4            53-second screen recording of the comparison, field check and budgeting workflow
docs/submission.md             English project description and working links
docs/feedback.md               reviewer comments, changes and test links
site/selection.js              map selection, small groups and nearest boundary distances
tools/preflight.py             checks every outside service the twin needs
site/step1.html                Step 1 on its own: fly over the real dunes
site/fonts/                    Falaj (our own typeface) and IBM Plex Sans Arabic, kept with the site
tools/type/                    Falaj's source: every letter drawn in Python (see "Rebuild the typeface")
site/pair.html                 compare any two farm sites on a common scale, using pair.js and pair.css
site/field.html                phone field check and printable worksheet, using field.js and field.css
site/visits.js                 shared visit records, meter comparison and private report
site/data/recheck.json         2026 readings, per-section sample counts and scene IDs
tools/recheck.py               extract the later imagery over the original 49 sites
site/data/                     pipeline exports including palms.bin, palm-context.json, farms.json and meta.json
pipeline/palms.py              CHMv2 canopy height map -> possible palms (work/palms_raw.csv)
pipeline/farms.py              palms -> farms, + Earth Engine water -> site/data
pipeline/blocks.py             planting interiors, shared borders and shape fitting
pipeline/cells.py              each farm's 30 m water squares -> site/data/cells.json (inside the farm)
earth_engine/eta_year.js       a year of water lost to the air, from Landsat heat (hot and cold pixels)
tests/test_pipeline.py         offline checks with made-up maps
docs/pitch.md                  live demo script and questions to expect
docs/pilot.md                  alternatives, responsibilities, example costs and field protocol
```

## Models, data and assumptions

What the twin shows, how each number is made, and what it assumes. The site says the same in its credits.

| What you see | How it is made | Assumes |
| --- | --- | --- |
| Possible palms | Peaks in Meta and WRI's CHMv2 1 m canopy height map, made from satellite pictures taken 2016 to 2019 over this box (years in `work/palms_raw_info.json`): a palm is a point at least 3 m tall with nothing taller within 3 m (`pipeline/palms.py`) | The palms as they stood in those pictures. Farms planted since then and young palms under 3 m are not counted, so some dark farm squares in the 2024 picture have no lights; crowns touching within 3 m are merged. Check against hand counts (guide, Step 6) |
| Farms | Nearby crowns form candidates on a 4 m grid. We grow separate planting interiors back into each connected area and retain sites with at least 30 detections. See `pipeline/blocks.py`. | A tree row may connect different plots. Inferred outlines can cross real property lines. Small groups stay selectable outside the farm totals. |
| Water lost to the air | Landsat 8/9 surface temperature, scaled in each picture between the greenest 2% of the box (full reference rate) and dry sand (nothing): the hot-and-cold-pixel idea of SEBAL and METRIC, in SSEBop's linear form. Times FAO WaPOR v3 reference evaporation, month by month, in 30 m squares, summed over each farm (`earth_engine/eta_year.js`) | The heat band is 100 m, so small farms blur with the sand around them and read low. The greenest farms are assumed to lose water at the full reference rate. Bare ground (NDVI 0 to 0.15) counts as 0. A month without a clear picture takes the year's median. Checked against FAO WaPOR on the same 300 m farm squares |
| What the palms need | 50 m³ a palm a year: our assumption, not a measurement and not taken from one study | Every palm needs the same: a young offshoot and a 25-year-old palm count the same. The About page shows the totals and the top 10 at 35, 65, 100 and 140 m³ too (what-if; also in `meta.json` as `need_range`) |
| Above need | Water lost to the air minus what the palms need, shown as a depth over the farm (m³ ÷ area) and in Olympic pools (2,500 m³) | The outline may contain paths, windbreaks and other crops. The model cannot measure leaks or salt flushing. We don't know each well's salinity |
| Inside a farm | Each 30 m square of the water map inside the outline, against the farm's own average, in five steps (`pipeline/cells.py`, `RULES.inside`) | The heat is read in 100 m squares, so this is a rough guide, not block by block |
| Reference evaporation | FAO WaPOR v3: the FAO Penman–Monteith equation on daily solar radiation and weather data (temperature, humidity, wind), on a grid about 30 km across ([FAO catalogue](https://data.apps.fao.org/catalog/iso/6f487301-9731-4317-b620-faeccc976443)) | One value covers a wide area, so it cannot tell nearby farms apart |
| Find my farm | Map ID, decimal latitude and longitude, or a one-time location fix matched locally. Place names use OpenStreetMap Nominatim | A place search sends the typed words to OpenStreetMap |
| Weekly model example | An estimate: litres a day = 50 m³ × 1,000 × this week's reference evaporation (mm a day, Open-Meteo forecast) ÷ the year's total (mm, Open-Meteo, the water map's year, 2,540 mm in 2025), both for Liwa's middle only (never the visitor's place); one line for the study area on the map's sheet, with the sum | Spreads our assumption over the year; it is not a measured need, and every farm gets the same figure. Hidden when Open-Meteo cannot be reached |
| The land | AWS Terrain Tiles, drawn 1.5 times taller; Sentinel-2 cloudless 2024 picture by EOX | Heights exaggerated so the dunes read from above |

### How a shape is chosen

The model looks for interiors at least 12 m inside a planting with at least 1,200 m² of
connected interior. If a narrow row links two broad interiors, each grows back through the
planting until it meets the other. Small fragments are reassigned. When there is no strong
split, the candidate stays whole. A five-metre margin around the oriented rectangle of
outer crowns is accepted only if at least 80% is supported by the footprint, the area grows
by at most 18% and it stays within 18 m of the footprint. Otherwise a contour follows the
rows with small gaps smoothed and a two-metre allowance where feasible. Every exported
site is checked against all float32 palm positions and neighboring sites. These choices
are heuristics. The field check records where they fail.

### If palms need more

Need is our assumption, so `pipeline/farms.py` works the study area total and the top 10 out again at other
needs, the same way (each farm's water lost minus palms × need, never below 0), and writes them into
`site/data/meta.json` as `need_range`. The About page shows the same rows (Proof). From the 2025 map:

| Need, m³ a palm a year | Above need, study area | Of our top 10 at 50 m³, still in the top 10 |
| --- | --- | --- |
| 35 | 9,064,024 m³ | 10 |
| **50 (ours)** | **8,204,311 m³** | **10** |
| 65 | 7,367,891 m³ | 10 |
| 100 | 5,602,389 m³ | 10 |
| 140 | 4,096,736 m³ | 10 |

Estimated total loss to air across the 303 fully covered sites is 11,185,409 m³. The positive
difference at 140 m³ per palm is less than half the difference at 50.

Map coverage is a descriptive rule. High requires 5 ha and 50 valid 30 m cells,
medium requires 2 ha and 20 cells. Smaller or incomplete samples are low. The original
heat measurements have 100 m resolution. Coverage cannot quantify accuracy.

Test data (`"sample": true` in `site/data/meta.json`) is always labelled on screen.

## Proof on screen

[The published checks](site/data/checks.json) include eight hand counts on 2024 imagery and the 2025 regional WaPOR comparison. [Open the proof section](https://zatuomfawas.github.io/liwa-twin/about.html#proof&lang=en) to inspect each recorded count. For example, the two counts on the earlier Farm 92 outline were 87 and 91, averaging 89. Compare counts only on the corresponding historical outlines.

For a fresh survey, `tools/make_checks.py` reads the two count columns and picture date from `work/hand_counts.csv`. Retain the original outlines and observations. The regional comparison uses the same 300 m cells for both estimates. It reports 2,456 mm for Liwa Twin, 1,454 mm for WaPOR and a correlation of 0.77. Both estimates use WaPOR inputs. Recheck these values for each new export.

## Show it

Choose **3D tour**, press **P** or open `index.html#demo=1&lang=en` for the guided tour.
The opening compares the number of visits it takes to cover the same modeled volume. The tour
then shows a farm the size-based list misses, illustrates the annual gap as depth and offers
a first field check. Use **Pause**, **Next** or **Stop** to control it. P pauses or resumes,
the right arrow advances, and Escape returns control to the map. The tour keeps the selected
language and visit budget. It never adds observations to the field records.

To inspect a farm, click its outline, any light inside it or a 3D palm. For example,
`index.html#lang=ar&mode=water&farm=53` opens Farm 53 in the Arabic water view. Search by
number to open any mapped farm, including those with a zero gap. The planner also supports
selecting any outline or choosing its ID from the list.

Search for **P31569** or open `index.html#palm=31569` to see a smaller group. Of the 97,181
possible palms, 10,753 are in 3,117 groups below the 30-detection threshold. These lights show
canopy height, coordinates, group size and annual water loss to air for the surrounding map cell where available.
The 30 m grid uses thermal observations at 100 m resolution. A cell may include other crops
and bare soil. A modeled zero cannot establish that a palm used no water. The nearest mapped
site is a separate record, with distance measured to the closest point on its boundary.

Light IDs count from 1 in the current `palms.bin` export. Regenerate `palm-context.json` with
the same run of `pipeline/farms.py`. It contains groups of pairs of zero-based palm indices
and cell values in millimetres, with null for unavailable estimates. These cells never enter
the farm rankings. If the context file is missing, the map still shows the light's height,
position and nearest site.

## Rebuild the typeface

Falaj is drawn in code, so a letter can be changed and the fonts made again:

```
pip install -r requirements.txt
python tools/type/falaj.py          # writes site/fonts/falaj-light, -regular and -bold .woff2
python tools/type/icons.py          # the favicon, and (with Playwright) the app icon and link picture
```

## Data and credits

- Palms: CHMv2, 1 m canopy height map by Meta and the World Resources Institute (CC BY 4.0), made
  from pictures taken 2016 to 2019 over this box. Newer farms and young palms under 3 m are not counted.
- The opening comparison and link preview use the same palm detections and water cells as the map.
  The crowns are illustrative. Column heights are proportional to estimated annual loss to air, scaled
  to make differences visible. The surrounding relief comes from a local copy of an
  [AWS Terrarium elevation tile](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/5320/3554.png).
  The video uses captures from the working English site. It contains no user records.
- Terrain: AWS Terrain Tiles (Terrarium). Imagery: Sentinel-2 cloudless 2024 by EOX IT Services,
  free for non-commercial use with credit. A commercial version would need EOX's commercial licence.
- The [2026 check](docs/recheck.md) uses USGS Landsat surface temperature and Sentinel-2B vegetation indices. Contains modified Copernicus Sentinel data 2026.
- Water: Landsat 8/9 surface temperature and reflectance (USGS), FAO WaPOR v3 reference and actual evaporation.
- Palm water need: 50 m³ a palm a year, our assumption, not a measurement and not taken from one study.
  The About page shows the totals and the top 10 at 35, 65, 100 and 140 m³ too.
- Reference evaporation for "Weekly model example" (asked for Liwa's location only): Open-Meteo forecast and historical weather APIs (CC BY 4.0).
- Groundwater and salinity in the Liwa Crescent are covered in the [Abu Dhabi State of Environment Report 2024, pp. 94–95](https://www.ead.gov.ae/-/media/Project/EAD/EAD/Biodiversity/ADSOE-2024.pdf#page=48).
- About page cover (site/depth.jpg): a screenshot of the twin's depth view, drawn on Sentinel-2
  cloudless 2024 by EOX IT Services (contains modified Copernicus Sentinel data); credited beside it.
- Type: Falaj, drawn for Liwa Twin, and IBM Plex Sans Arabic, both under the SIL Open Font License
  (licences in site/fonts).
