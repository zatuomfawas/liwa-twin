# Liwa Twin

Liwa Twin uses satellite data to help irrigation teams choose which farms to visit and what to
check on arrival. The ten sites it flags account for 49.4% of the modeled gap between annual water
loss to air and assumed palm use. Visiting the largest sites first takes fifteen visits to reach
the same volume. The model cannot establish groundwater abstraction, waste or achievable savings.

**Try the demo.** Choose **Watch demo** on the map. Farm 82 ranks 17th by area and fourth by
modeled gap under all five assumptions tested. The tour ends with a printable field plan or a
blank visit record if the browser has no previous entry for that site.

Tatweer Hackathon Edition 2, Track 1: Environment. The step-by-step build guide is the team doc
"Liwa Twin: build guide"; this repo is the code it walks you through.

## For the judges

Track 1 asks: what are you protecting, what threatens it, and what is the evidence that your
solution reduces the harm.

- **What we protect.** Liwa's groundwater. Across Abu Dhabi emirate, date palms account for
  60% of agricultural groundwater use. See [Environment Agency – Abu Dhabi, Annual Report 2025,
  pp. 100–101](https://www.ead.gov.ae/-/media/Project/EAD/EAD/English-EAD-Annual-Report-2025.pdf#page=51).
- **Threat.** Irrigation demand puts pressure on groundwater. Site visits take time.
  We detected 82,006 possible palms in a study area in Liwa using 2016–2019 canopy imagery.
  Of these, 72,703 belong to 239 inferred farm clusters. IDs are local to the map.
- **Inspection decision.** We rank sites by estimated 2025 water loss to air above a benchmark
  of 50 m³ per detected palm per year. We sum only positive differences, totaling 8,469,796 m³.
  Soil evaporation and other plants contribute. Low counts can inflate the difference.
  A zero does not establish efficient irrigation.
- **Comparison.** Ten visits cover 4,185,792 m³ of this modeled difference (49.4%).
  The ten largest sites cover 3,450,055 m³ (40.7%). A random ten average 4.2%.
  Starting with the largest sites takes 15 visits to reach the volume in our first ten.
  Six sites appear in both top tens. Farm 82 moves from 17th by area to fourth by the model.
  Ranking by this measure maximizes it by construction. The field test is whether those
  visits uncover more actionable problems than visits selected by area.
- **Evidence.** Eight hand counts using earlier outlines differ from the detections by 31% on
  average. Three sites were counted twice. Palm assignments are unchanged, but the outlines
  have since been corrected. In 2025 the satellite estimates were 2,456 mm here and 1,454 mm
  in FAO WaPOR on the same 300 m comparison cells (correlation 0.77). Both use WaPOR inputs.
  Neither comparison verifies the rankings or savings on individual farms.
- **Sensitivity.** Scaling all counts by the pooled hand-to-detection ratio (about 1.36)
  and water estimates by 1,454/2,456 together retains eight of the ten sites and drops the
  total to about 2.8 million m³. These are illustrative scenarios. The Proof section
  calculates them from the shipped data.
- **Boundary sensitivity.** Grouping only edge-connected grid cells instead of allowing
  corner contact gives 250 clusters and 8,435,852 m³. The two shortlists share 18,170 of
  the original 20,077 detections (90.5%). We compare detections because cluster IDs change.
  Reproduce with `python tools/check_clusters.py work/liwa_eta_2025.tif`.
- **User feedback.** A date-palm farm manager in Al Dhafra asked for practical actions and
  easier search. Each label opens with a suggested check. Look up sites by map ID, place
  or device location. The About page records feedback from an agricultural reviewer too.

## Try the inspection workflow

Open **Compare visit plans** or **Plan visits** and adjust the number of visits. Compare the shortlist with area and random
selection, then open the shortlist on the map. Press **]** to open Farm 26, or select
any site from the list. **Fly down to the palms** shows the model difference to scale.
The water is an annual equivalent depth, never a flood prediction.

Expand **Inspection record** in the farm label. Confirm parcel boundaries and crops with
the grower before interpreting the map. Record an outcome, action, dates and cumulative
readings from the same meter. Download the printable HTML report in English or Arabic.
One draft per site stays in browser storage on this device. A downloaded report contains
your notes and location. Shared map links omit the notes.

Use **Print field sheet** for a blank checklist with coordinates. **Copy plan link** preserves
the number of visits and language. **Test the shortlist in the field** shows additional sites
from the size comparison and tallies dated outcomes in this browser. An overlapping site
contributes to each list. Pending and follow-up cases do not count as completed reviews. For any intervention, compare metered
use over comparable periods with crop, weather and salinity context. A meter difference
alone shows consumption. No reduction has been verified yet.

## First: check your network (1 minute)

```
python tools/preflight.py
```

Every needed line should say OK. Run it again on the demo-day laptop and Wi-Fi.

## Run the site

```
python -m http.server 8000 --directory site
```

Then open http://localhost:8000 (the full twin) or http://localhost:8000/step1.html (Step 1).
It must run through a web server; double-clicking index.html will not load the data.

## Make the data

```
pip install -r requirements.txt
python pipeline/palms.py --box 53.74 23.09 53.84 23.16       # Step 2: possible palms in the box
python pipeline/farms.py                                     # palms -> farms -> site/data
# Step 4: run earth_engine/eta_year.js in Earth Engine, download liwa_eta_2025.tif (and
# liwa_wapor_aeti_2025.tif, FAO WaPOR's own figure, for comparison) into work/, then
python pipeline/farms.py --eta work/liwa_eta_2025.tif --eta-year 2025
python pipeline/cells.py --eta work/liwa_eta_2025.tif        # each farm's 30 m squares -> site/data/cells.json
```

## Check

```
python tests/test_pipeline.py
python tests/test_exports.py
node tests/test_plan.cjs
node tests/test_selection.cjs
```

## Layout

```
site/index.html, site/app.js   the twin (deck.gl from a CDN, no build step)
site/selection.js              map selection, small groups and nearest boundary distances
tools/preflight.py             checks every outside service the twin needs
site/step1.html                Step 1 on its own: fly over the real dunes
site/fonts/                    Falaj (our own typeface) and IBM Plex Sans Arabic, kept with the site
tools/type/                    Falaj's source: every letter drawn in Python (see "Rebuild the typeface")
site/data/                     pipeline exports including palms.bin, palm-context.json, farms.json and meta.json
pipeline/palms.py              CHMv2 canopy height map -> possible palms (work/palms_raw.csv)
pipeline/farms.py              palms -> farms, + Earth Engine water -> site/data
pipeline/cells.py              each farm's 30 m water squares -> site/data/cells.json (inside the farm)
earth_engine/eta_year.js       a year of water lost to the air, from Landsat heat (hot and cold pixels)
tests/test_pipeline.py         offline checks with made-up maps
docs/pitch.md                  the demo-day script, questions to expect, and the deadline checklist
```

## Models, data and assumptions

What the twin shows, how each number is made, and what it assumes. The site says the same in its credits.

| What you see | How it is made | Assumes |
| --- | --- | --- |
| Possible palms | Peaks in Meta and WRI's CHMv2 1 m canopy height map, made from satellite pictures taken 2016 to 2019 over this box (years in `work/palms_raw_info.json`): a palm is a point at least 3 m tall with nothing taller within 3 m (`pipeline/palms.py`) | The palms as they stood in those pictures. Farms planted since then and young palms under 3 m are not counted, so some dark farm squares in the 2024 picture have no lights; crowns touching within 3 m are merged. Check against hand counts (guide, Step 6) |
| Farms | Palms standing within about 15 m of each other form a block; a block of 30 palms or more is a farm (`pipeline/farms.py`) | Smaller groups stay on the map without entering farm totals. Site outlines are inferred from detections and do not establish ownership. Eight-connected components retain diagonal links through one-metre bridges. Outlines are simplified within 2.75 m and checked against exported float32 detections |
| Water lost to the air | Landsat 8/9 surface temperature, scaled in each picture between the greenest 2% of the box (full reference rate) and dry sand (nothing): the hot-and-cold-pixel idea of SEBAL and METRIC, in SSEBop's linear form. Times FAO WaPOR v3 reference evaporation, month by month, in 30 m squares, summed over each farm (`earth_engine/eta_year.js`) | The heat band is 100 m, so small farms blur with the sand around them and read low. The greenest farms are assumed to lose water at the full reference rate. Bare ground (NDVI 0 to 0.15) counts as 0. A month without a clear picture takes the year's median. Checked against FAO WaPOR on the same 300 m farm squares |
| What the palms need | 50 m³ a palm a year: our assumption, not a measurement and not taken from one study | Every palm needs the same: a young offshoot and a 25-year-old palm count the same. The About page shows the totals and the top 10 at 35, 65, 100 and 140 m³ too (what-if; also in `meta.json` as `need_range`) |
| Above need | Water lost to the air minus what the palms need, shown as a depth over the farm (m³ ÷ area) and in Olympic pools (2,500 m³) | The outline may contain paths, windbreaks and other crops. The model cannot measure leaks or salt flushing. We don't know each well's salinity |
| Inside a farm | Each 30 m square of the water map inside the outline, against the farm's own average, in five steps (`pipeline/cells.py`, `RULES.inside`) | The heat is read in 100 m squares, so this is a rough guide, not block by block |
| Reference evaporation | FAO WaPOR v3: the FAO Penman–Monteith equation on daily solar radiation and weather data (temperature, humidity, wind), on a grid about 30 km across ([FAO catalogue](https://data.apps.fao.org/catalog/iso/6f487301-9731-4317-b620-faeccc976443)) | One value covers a wide area, so it cannot tell nearby farms apart |
| Find my farm | The device's location, used once in the browser and never sent; or a map ID; or a place name through OpenStreetMap Nominatim (said under the search box and credited in the sources) | A place search sends the typed words to OpenStreetMap |
| Weekly model example | An estimate: litres a day = 50 m³ × 1,000 × this week's reference evaporation (mm a day, Open-Meteo forecast) ÷ the year's total (mm, Open-Meteo, the water map's year, 2,540 mm in 2025), both for Liwa's middle only (never the visitor's place); one line for the study area on the map's sheet, with the sum | Spreads our assumption over the year; it is not a measured need, and every farm gets the same figure. Hidden when Open-Meteo cannot be reached |
| The land | AWS Terrain Tiles, drawn 1.5 times taller; Sentinel-2 cloudless 2024 picture by EOX | Heights exaggerated so the dunes read from above |

### If palms need more

Need is our assumption, so `pipeline/farms.py` works the study area total and the top 10 out again at other
needs, the same way (each farm's water lost minus palms × need, never below 0), and writes them into
`site/data/meta.json` as `need_range`. The About page shows the same rows (Proof). From the 2025 map:

| Need, m³ a palm a year | Above need, study area | Of our top 10 at 50 m³, still in the top 10 |
| --- | --- | --- |
| 35 | 9,455,471 m³ | 10 |
| **50 (ours)** | **8,469,796 m³** | **10** |
| 65 | 7,504,877 m³ | 10 |
| 100 | 5,487,305 m³ | 8 |
| 140 | 3,824,241 m³ | 8 |

Estimated total loss to air across the mapped sites is 11,870,654 m³. The positive
difference at 140 m³ per palm is less than half the difference at 50.

Map coverage is a descriptive rule. High requires 5 ha and 50 valid 30 m cells,
medium requires 2 ha and 20 cells. Smaller or incomplete samples are low. The original
heat measurements have 100 m resolution. Coverage cannot quantify accuracy.

Test data (`"sample": true` in `site/data/meta.json`) is always labelled on screen.

## Proof on screen

When the team has checked the twin by hand, put the results in `site/data/checks.json` and the site
shows them: a line under each map on the sheet, and a line on a farm's label when that farm was counted.
With no file, nothing is shown. Leave a part out until it is real. This is the shape of the file; every
number in it must be your own:

```json
{
  "palms": [
    {"farm": 12, "by_hand": 419, "counts": [415, 422], "picture": "2024-03"}
  ],
  "water": {"ours_mm": 1180, "wapor_mm": 1050, "year": 2025}
}
```

- `palms`: farms whose palms you counted by hand. `farm` is the number on the farm's label, `by_hand`
  your count (the average, when two people counted), `counts` each count as typed (two counts: the farm
  was counted twice, and the about page says so), `picture` the year and month of the picture you counted
  on (or the year alone, `"2024"`, when the month is not known). The sheet shows how far the twin's counts
  are from yours, on average. `tools/make_checks.py` writes this part from `work/hand_counts.csv`.
- `water`: the water lost to the air in a year, in mm, the twin's and FAO WaPOR's: the two numbers on
  line 9 of the Earth Engine Console (ours averaged over WaPOR's own 300 m squares that are at least
  half green, and WaPOR's figure for the same squares), and the year they are for.

## Show it

Choose **Watch demo**, press **P** or open `index.html#demo=1&lang=en` for the guided tour.
The opening compares the number of visits it takes to cover the same modeled volume. The tour
then shows a farm the size-based list misses, illustrates the annual gap as depth and offers
a first field check. Use **Pause**, **Next** or **Stop** to control it. P pauses or resumes,
the right arrow advances, and Escape returns control to the map. The tour keeps the selected
language and visit budget. It never adds observations to the field records.

To inspect a farm, click its outline, any light inside it or a 3D palm. For example,
`index.html#lang=ar&mode=water&farm=12` opens Farm 12 in the Arabic water view. Search by
number to open any mapped farm, including those with a zero gap. The planner also supports
selecting any outline or choosing its ID from the list.

Search for **P31569** or open `index.html#palm=31569` to see a smaller group. Of the 82,006
possible palms, 9,303 are in 2,665 groups below the 30-detection threshold. These lights show
canopy height, coordinates, group size and annual water loss to air for the surrounding map cell.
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
- Terrain: AWS Terrain Tiles (Terrarium). Imagery: Sentinel-2 cloudless 2024 by EOX IT Services,
  free for non-commercial use with credit. A commercial version would need EOX's commercial licence.
- Water: Landsat 8/9 surface temperature and reflectance (USGS), FAO WaPOR v3 reference and actual evaporation.
- Palm water need: 50 m³ a palm a year, our assumption, not a measurement and not taken from one study.
  The About page shows the totals and the top 10 at 35, 65, 100 and 140 m³ too.
- Reference evaporation for "Weekly model example" (asked for Liwa's location only): Open-Meteo forecast and historical weather APIs (CC BY 4.0).
- Groundwater share: Environment Agency – Abu Dhabi, quoted by Gulf News, 5 June 2021 (91% of agricultural and forestry water, whole emirate).
- About page cover (site/depth.jpg): a screenshot of the twin's depth view, drawn on Sentinel-2
  cloudless 2024 by EOX IT Services (contains modified Copernicus Sentinel data); credited beside it.
- Type: Falaj, drawn for Liwa Twin, and IBM Plex Sans Arabic, both under the SIL Open Font License
  (licences in site/fonts).
