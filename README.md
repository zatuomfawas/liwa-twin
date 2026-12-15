# Liwa Twin

Every palm in Liwa, counted from space, standing in 3D on the real dunes, coloured by how much
water its farm loses to the air above what the palms need.

Tatweer Hackathon Edition 2, Track 1: Environment. The step-by-step build guide is the team doc
"Liwa Twin: build guide"; this repo is the code it walks you through.

## For the judges

Track 1 asks: what are you protecting, what threatens it, and what is the evidence that your
solution reduces the harm.

- **What we protect:** Liwa's groundwater. In Abu Dhabi emirate, groundwater supplies 91% of the water
  used for agriculture and forestry ([Environment Agency – Abu Dhabi, quoted by Gulf News, 5 June 2021](https://gulfnews.com/uae/environment/abu-dhabi-building-two-massive-new-pipelines-to-enable-use-of-treated-wastewater-in-4100-farms-1.79569243));
  the figure is for the whole emirate, not Liwa alone. The UAE has a hyper-arid climate.
- **What threatens it:** water use in a hyper-arid climate. The twin finds 82,006 date palms on
  239 farms. Above the palms' need of 50 m³ each a year, those farms lose an estimated 7.9 million
  m³ a year to the air, about 3,100 Olympic pools. That includes soil, other plants, windbreaks and
  irrigation losses, and some is deliberate: growers add extra water to flush salts. 10 farms
  (4% of all) hold about 48% of it.
- **How the twin reduces the harm:** it ranks the farms by water lost above need. It also says
  on each farm's label what to check first: the irrigation schedule and leaks where palms are
  dense, and soil evaporation and weeds where they are sparse. A farm with low confidence is
  marked "check on site first". What-if: if the farms cut the water above need by 10%, about
  787,000 m³ a year less would be lost. The About page also works the totals out again at 35
  and 65 m³ a palm: the same top 10 at 65, one farm different at 35.
- **Evidence:**
  - Palms were counted by hand on 8 farms, three of them twice and blind. The twin counts fewer
    palms on every one, 31% off on average.
  - The water figure was compared with FAO WaPOR on the same farmland in 2025: 2,456 mm a year
    in the twin, 1,454 mm in WaPOR. The two maps agree on which areas are wetter (correlation 0.77). We treat our figure as the
    upper end of the range.
  - We tested the twin with real people and changed it after what they told us. A date-palm farm
    manager in Al Dhafra asked for "something I can actually act on" and to "search my farm number
    or drop a pin": each label now opens on the first thing to check, and *Find my farm* finds a
    farm by number, place or the phone's location.
  - All of this is on the site's About page, under Proof.

**See it in two minutes:** open the site and press *Enter Liwa*, or press P for the 40-second
tour. The sheet opens on the finding; press *Show the 10 farms* for the depth view framed on them.
Press ] to open the farm that loses the most. Its label opens on the first thing to check, then its
water lost a hectare above need (estimated) against the 40 most similar farms, what a palm needs
this week, and which parts of the farm lose more than the rest of it. Press *Fly down to the
palms* to stand at its edge as the water rises to its depth. The About page (top menu) sets out
the method, the proof and where to start. Everything works in Arabic (عربي, top right), on a phone,
and with a keyboard.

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
python pipeline/palms.py --box 53.74 23.09 53.84 23.16       # Step 2: every palm in the box
python pipeline/farms.py                                     # palms -> farms -> site/data
# Step 4: run earth_engine/eta_year.js in Earth Engine, download liwa_eta_2025.tif (and
# liwa_wapor_aeti_2025.tif, FAO WaPOR's own figure, for comparison) into work/, then
python pipeline/farms.py --eta work/liwa_eta_2025.tif --eta-year 2025
python pipeline/cells.py --eta work/liwa_eta_2025.tif        # each farm's 30 m squares -> site/data/cells.json
```

## Check

```
python tests/test_pipeline.py
```

## Layout

```
site/index.html, site/app.js   the twin (deck.gl from a CDN, no build step)
tools/preflight.py             checks every outside service the twin needs
site/step1.html                Step 1 on its own: fly over the real dunes
site/fonts/                    Falaj (our own typeface) and IBM Plex Sans Arabic, kept with the site
tools/type/                    Falaj's source: every letter drawn in Python (see "Rebuild the typeface")
site/data/                     made by the pipeline: palms.bin, farms.json, meta.json
pipeline/palms.py              CHMv2 canopy height map -> every palm (work/palms_raw.csv)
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
| Every palm | Peaks in Meta and WRI's CHMv2 1 m canopy height map, made from satellite pictures taken 2016 to 2019 over this box (years in `work/palms_raw_info.json`): a palm is a point at least 3 m tall with nothing taller within 3 m (`pipeline/palms.py`) | The palms as they stood in those pictures. Farms planted since then and young palms under 3 m are not counted, so some dark farm squares in the 2024 picture have no lights; crowns touching within 3 m are merged. Check against hand counts (guide, Step 6) |
| Farms | Palms standing within about 15 m of each other form a block; a block of 30 palms or more is a farm (`pipeline/farms.py`) | Smaller groups are gardens, roadside rows or stray trees |
| Water lost to the air | Landsat 8/9 surface temperature, scaled in each picture between the greenest 2% of the box (full reference rate) and dry sand (nothing): the hot-and-cold-pixel idea of SEBAL and METRIC, in SSEBop's linear form. Times FAO WaPOR v3 reference evaporation, month by month, in 30 m squares, summed over each farm (`earth_engine/eta_year.js`) | The heat band is 100 m, so small farms blur with the sand around them and read low. The greenest farms are assumed to lose water at the full reference rate. Bare ground (NDVI 0 to 0.15) counts as 0. A month without a clear picture takes the year's median. Checked against FAO WaPOR on the same 300 m farm squares |
| What the palms need | 50 m³ a palm a year: our assumption, not a measurement and not taken from one study | Every palm needs the same: a young offshoot and a 25-year-old palm count the same. The About page shows the totals and the top 10 at 35 and 65 m³ too (what-if) |
| Above need | Water lost to the air minus what the palms need, shown as a depth over the farm (m³ ÷ area) and in Olympic pools (2,500 m³) | Not palm water and not all waste: the farm outline holds soil, paths, windbreaks and other crops, irrigation losses count, and some is deliberate, to flush salts. We don't know each well's salinity |
| Inside a farm | Each 30 m square of the water map inside the outline, against the farm's own average, in five steps (`pipeline/cells.py`, `RULES.inside`) | The heat is read in 100 m squares, so this is a rough guide, not block by block |
| Reference evaporation | FAO WaPOR v3: the FAO Penman–Monteith equation on daily solar radiation and weather data (temperature, humidity, wind), on a grid about 30 km across ([FAO catalogue](https://data.apps.fao.org/catalog/iso/6f487301-9731-4317-b620-faeccc976443)) | One value covers a wide area, so it cannot tell nearby farms apart |
| Find my farm | The device's location, used once in the browser and never sent; or a farm number; or a place name through OpenStreetMap Nominatim (said under the search box and credited in the sources) | A place search sends the typed words to OpenStreetMap |
| This week, a palm needs | An estimate: litres a day = 50 m³ × 1,000 × this week's reference evaporation (mm a day, Open-Meteo forecast) ÷ the year's total (mm, Open-Meteo, the water map's year, 2,540 mm in 2025), both for Liwa; the label shows the sum | Spreads our assumption over the year; it is not a measured need, and every farm gets the same figure. Hidden when Open-Meteo cannot be reached |
| The land | AWS Terrain Tiles, drawn 1.5 times taller; Sentinel-2 cloudless 2024 picture by EOX | Heights exaggerated so the dunes read from above |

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

Press P (or "Watch it play by itself" on the opening sheet) and the twin plays its own 40-second tour:
the lights spread out from the middle of the oasis, the water appears, the farm that loses the most is
opened, the camera goes down to a person standing at its edge and the water rises around them to its
depth, the label switches language and back, and the camera rises again. Any key, tap or click stops it.
Use it for the screen recording.

Links open the twin in a given state, for testers and slides: `#farm=12` opens farm 12's label,
`#mode=water` the water map, `#lang=ar` Arabic (for example `index.html#lang=ar&mode=water&farm=12`).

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
  The About page shows the totals and the top 10 at 35 and 65 m³ too.
- Reference evaporation for "A palm needs this week": Open-Meteo forecast and historical weather APIs (CC BY 4.0).
- Groundwater share: Environment Agency – Abu Dhabi, quoted by Gulf News, 5 June 2021 (91% of agricultural and forestry water, whole emirate).
- About page cover (site/depth.jpg): a screenshot of the twin's depth view, drawn on Sentinel-2
  cloudless 2024 by EOX IT Services (contains modified Copernicus Sentinel data); credited beside it.
- Type: Falaj, drawn for Liwa Twin, and IBM Plex Sans Arabic, both under the SIL Open Font License
  (licences in site/fonts).
