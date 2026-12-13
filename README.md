# Liwa Twin

Every palm in Liwa, counted from space, standing in 3D on the real dunes, coloured by how much
water its farm loses to the air beyond what the palms need.

Tatweer Hackathon Edition 2, Track 1: Environment. The step-by-step build guide is the team doc
"Liwa Twin: build guide"; this repo is the code it walks you through.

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
# Step 4: run earth_engine/eta_year.js in Earth Engine, download liwa_eta_2025.tif into work/, then
python pipeline/farms.py --eta work/liwa_eta_2025.tif --eta-year 2025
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
earth_engine/eta_year.js       a year of water lost to the air, from Landsat heat (SSEBop)
tests/test_pipeline.py         offline checks with made-up maps
```

## Models, data and assumptions

What the twin shows, how each number is made, and what it assumes. The site says the same in its credits.

| What you see | How it is made | Assumes |
| --- | --- | --- |
| Every palm | Peaks in Meta and WRI's CHMv2 1 m canopy height map: a palm is a point at least 3 m tall with nothing taller within 3 m (`pipeline/palms.py`) | One crown, one peak. Palms under 3 m and crowns touching within 3 m are missed or merged; check against hand counts (guide, Step 6) |
| Farms | Palms standing within about 15 m of each other form a block; a block of 30 palms or more is a farm (`pipeline/farms.py`) | Smaller groups are gardens, roadside rows or stray trees |
| Water lost to the air | A year of Landsat 8 and 9 surface heat turned into evaporation with the SSEBop method (ERA5-Land air temperature), times FAO WaPOR reference evaporation, month by month, in 30 m squares, summed over each farm (`earth_engine/eta_year.js`) | Months without a clear picture take the year's average; squares at a farm's edge mix palms and sand. Checked against FAO WaPOR's own 300 m figure for the same box |
| What the palms need | 50 m³ a palm a year (Environment Agency – Abu Dhabi sap-flow studies: 43–57 m³) | Every palm needs the same, whatever its age |
| Beyond need | Water lost to the air minus what the palms need, shown as a depth over the farm (m³ ÷ area) and in Olympic pools (2,500 m³) | Not all of it is waste: soil, weeds and other crops also lose water |
| This week, a palm needs | 50 m³ spread over the year in proportion to this week's reference evaporation from the Open-Meteo forecast | A typical month's value when the forecast cannot be reached (the label says so) |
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
    {"farm": 12, "by_hand": 419, "picture": "2024-03"}
  ],
  "water": {"ours_mm": 1180, "wapor_mm": 1050, "year": 2025}
}
```

- `palms`: farms whose palms you counted by hand. `farm` is the number on the farm's label, `by_hand`
  your count, `picture` the year and month of the picture you counted on. The sheet shows how far the
  twin's counts are from yours, on average.
- `water`: the water lost to the air in a year over the same box, in mm, the twin's and FAO WaPOR's: the
  two box averages `earth_engine/eta_year.js` prints (guide, Step 6), and the year they are for.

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

- Palms: CHMv2, 1 m canopy height map by Meta and the World Resources Institute (CC BY 4.0).
- Terrain: AWS Terrain Tiles (Terrarium). Imagery: Sentinel-2 cloudless 2024 by EOX IT Services,
  free for non-commercial use with credit. A commercial version would need EOX's commercial licence.
- Water: Landsat 8/9 surface temperature (USGS), ERA5-Land weather (ECMWF), FAO WaPOR v3.
- Palm water need: 50 m³ a palm a year, from the Environment Agency – Abu Dhabi sap-flow studies (43–57).
- Type: Falaj, drawn for Liwa Twin, and IBM Plex Sans Arabic, both under the SIL Open Font License
  (licences in site/fonts).
