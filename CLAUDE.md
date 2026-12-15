# Liwa Twin: notes for Claude

Hackathon entry (Tatweer Hackathon Edition 2, Track 1: Environment, Al Dhafra). A 3D twin of the
Liwa oasis: every palm found in the CHMv2 1 m canopy height map, drawn on the real dunes, coloured
by the water its farm loses to the air above what its palms need. The team is young; explain
changes in plain words.

Dates (UAE time): Check-in 2 on 10 Dec 23:59, Milestone 3 on 15 Dec (working core tested with at
least 2 real people), final submission 19 Dec, judging 21–23 Dec, demo day 27 Dec in Mezaira'a.

## Commands
- Check the network first: `python tools/preflight.py` (every needed line should say OK)
- Site: `python -m http.server 8000 --directory site`, then http://localhost:8000
- Palms: `python pipeline/palms.py --box WEST SOUTH EAST NORTH` (writes work/palms_raw.csv)
- Farms and water: `python pipeline/farms.py [--eta work/liwa_eta_YEAR.tif --eta-year YEAR]` (writes site/data)
- Each farm's 30 m squares: `python pipeline/cells.py --eta work/liwa_eta_YEAR.tif` (writes site/data/cells.json; after farms.py)
- Checks: `python tests/test_pipeline.py` after any change in pipeline/. Must pass.
- About page pictures: with the site running, `node tools/about_pictures.mjs http://localhost:8000/` (writes site/pics/how.jpg, proof.jpg, act.jpg from the real map; needs Chrome, `CHROME=` if not found).

## How it fits
- site/app.js reads site/data/meta.json, farms.json and palms.bin (float32: lon, lat, height m, farm index).
- site/shared.js holds what the map and the about page share: TX (every word, en and ar), the Arabic nouns and
  the rules (`RULES`: 50 m³ a palm, the pool, confidence, where to look first, the what-if steps). site/base.css
  holds the fonts, tokens, paper and the top menu. site/about.html + about.js: How it works, Proof, Act, Limits as full-width bands (night and paper in turn), each opening on a picture of
  the twin from site/pics; How it works is a five-step transect with every figure tagged Counted, Estimated or Assumed (`tags` in TX, the same words on the
  map's label). Sources and methods folded under How it works (`#sources`), read live from site/data; links are `about.html#proof&lang=ar`. `index.html#show=top` opens the map on the 10 farms.
- pipeline/palms.py reads CHMv2 tiles from Meta's public bucket over HTTPS (zoom-10 quadkeys), falls
  back to CHMv1 (zoom 9). A palm = a peak >= 3 m with nothing taller within 3 m.
- pipeline/farms.py groups palms within ~15 m into farms (>= 30 palms), sums the Earth Engine
  water map over each farm outline, and sets need = palms x 50 m³. It also writes the what-if at other needs
  (`NEED_RANGE`, same as `RULES.needWhatIf` in shared.js; a test checks they agree) into meta.json as `need_range`.
- earth_engine/eta_year.js: Landsat 8/9 heat scaled per picture between the greenest farms and dry sand (hot/cold pixels) x WaPOR reference ET; WaPOR RET x 0.1, AETI as stored.
- The site has three views: palms (yellow lights, key 1), water (farms take one of five cyan tints by depth, key 2) and depth (each farm a column as tall as its water above need, `depthScale` m per cm, key 3; the three farms that lose the most named on their columns). Close up, a person 1.75 m tall stands just inside the farm's edge, 3D palms in natural colours around them, and the water rises to the farm's yearly loss beyond need (beyond_m3 / area): a surface, a waterline and the side of the water along the edge, all following the land.
- Everything near the ground (palms, person, water) stands on the land as drawn through deck.gl's TerrainExtension (`terrainDrawMode: 'offset'`); the water is cut into cells (`waterCells`) so it can follow the land. `landAt(lon, lat)` reads the drawn height off the terrain tile meshes; use it, not screen picking, which fails up close.
- Up close the camera circles the ground's real height (viewState `position`), so a chosen farm lands beside its label. `closeView()` picks the camera side (sun behind, no dune in the way) and the person's spot on the edge that faces it (`farmSpot`).
- deck.gl draws a layer at opacity 0, depth and all: hide layers with `visible: false`, or they cover what is under them.
- `Terrain` wraps deck.gl's TerrainLayer so its tiles learn the land's height range and `onViewportLoad` is called; without it the land near a close camera is not drawn.
- In the browser console, `twin` gives the map and state (`twin.S`, `twin.select(i)`, `twin.setMode('water')`).
- The address keeps the state: `#lang=ar`, `#mode=water`, `#farm=63` (a farm link skips the opening). Keys: 1 palms, 2 water, 3 depth, ] and [ step through farms by water lost, Esc closes the label, P plays the 40-second tour (`story()`; any input stops it).
- On phones (`SMALL` in app.js, either way up) the sheet starts folded to a bar and a farm's label as a peek; one open at a time (`PANELS`, `setPanel`, `renderPanels`). Larger screens start both open, with the same fold chevrons.
- Optional `site/data/checks.json` (hand counts and a WaPOR comparison, format in README) puts proof lines on the sheet and labels. Only real checks go in it.

## Design rules (so it never looks generated)
Full system in DESIGN.md; who it is for in PRODUCT.md (Impeccable's design skill reads both).
- Paper is what you read: the sheet (title, then legend and sources) and the farm label, tied to its
  farm by a leader line. Marks on the scene are geometry: the Liwa mark, the leader, scale, coordinates.
- Colour means one thing each: yellow = a palm, cyan = water lost, in five layer tints 30 cm apart
  (`TINTS`). Paper #f4f5f2 printed in night ink #12202a. No cream, no gradients for decoration.
- Type is our own: Falaj (tools/type, OFL) for names, titles, figures and all English. Arabic sentences
  under 20 px fall through to IBM Plex Sans Arabic ("Falaj Text" is Falaj limited to Latin). No italics.
  Tabular figures only where numbers line up or count (`.num`).
- Use the tokens at the top of index.html (type sizes, colours, 4 px spacing, 44 px touch targets,
  `--ease-out`). Never add a new size or colour.
- Motion: one entrance (the flight, then the lights spreading out from the middle of the oasis with the count), and the water rising up close. On the about page one reveal (band pictures may drift a few pixels as you scroll; none with reduced motion): the cover's water bar grows to its share (DESIGN.md, Motion). Otherwise only in answer to a person:
  arrivals ease out under 300 ms, exits faster, a press scales to 0.97; reduced motion keeps fades only.
- No emoji, neon, glows, glass, stock icons, eyebrow labels or all-caps.
- Show limits on screen (heights x1.5, picture years, 30 m water squares).
- Before committing UI changes: `npx impeccable detect site/index.html` and look at 390 px, 1440 px and Arabic.

## Rules
- Never show made-up numbers as real. Test data must set "sample": true in meta.json (the site then
  says so on screen).
- Every word on screen lives in TX in site/shared.js, in both `en` and `ar`. Add both or neither, and
  ask a teammate who reads Arabic to check new Arabic.
- Plain words on screen: "water lost to the air", not "ETa". Always show units.
- Keep the data credits on screen (EOX and Meta/WRI licences require it).
- Don't change 50 m³ a palm, the 3 m peak rules or the colour scale without saying why in the commit.
- No keys or secrets in the repo. Everything used is keyless.
- After layout changes, check a phone width (390 px) and Arabic (right to left).
