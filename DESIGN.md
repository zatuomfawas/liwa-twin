# Liwa Twin: design system

A survey sheet laid over a living scene. Panels are what you read (night ink on the map, paper on the about page); marks on the scene are geometry. The tokens live at the top of `site/index.html`; this file says what they are for.

## Colour
| Token | Value | Use |
| --- | --- | --- |
| `--night`, `--ink` | #12202a | the sky overhead, and the ink every label is printed in |
| `--paper` | #f4f5f2 | the about page, the opening's Enter button, and the type on night-ink panels |
| `--ink-2` | #55636e | secondary text on paper (5.6:1 on paper) |
| `--rule` | ink at 18% | hairlines that separate parts of a label |
| `--on-map`, `--on-map-2` | #f3f5f4, #a9b4bb | type and marks set straight on the scene, with a dark halo |
| `--palm` | #f5cf5f | a palm, and nothing else (also focus rings and text selection) |
| `--water-ink` | #0b6b7d | water lost, printed on paper |
| `--water-on-night` | #92e6f2 | water lost on night-ink panels (the fourth tint; 11.7:1 on night) |
| `.dark` panels | night, on-map, on-map-2 | the sheet, the label, the side panel and the sources on the map: `--ink` and `--paper` swap inside them, `--ink-2` becomes #a9b4bb (7.8:1), `--rule` paper at 16% |
| `TINTS` (app.js) | five cyan steps | water lost on the map: 0–30, 30–60, 60–90, 90–120, 120+ cm, brighter and more opaque as it deepens |

No cream, no rust, no decorative gradients. The gradients are the sky behind the scene and the shade under type set on the scene (`#veil`): along the top row, along the footer, and deep behind the opening title. They are there for contrast (every text on the scene measures 4.5:1 or more against the brightest sand behind it, halo not counted), not for looks.

Palm yellow is also the one accent on the panels: the chosen view, the slider, focus rings. The ground picture is toned as each tile arrives (`grade()`, `CONFIG.grade`: colour ×0.8, brightness ×0.9, blue in the shadows) so the lights and the water lead.

## Type
- **Falaj** (ours, `tools/type`, SIL OFL): a monoline Latin and a geometric Kufi on one grid (units 1000, x-height 520, caps 700, tooth 380). Strokes end in level or upright cuts; dots are square. Light 300, Regular 400, Bold 700. Figures are proportional in text; `tnum` gives tabular figures (`.num`) for counts and columns.
- **Falaj Text**: the same files limited to Latin. Text styles use it, so Arabic below 20 px falls through to **IBM Plex Sans Arabic**, which is drawn for reading at that size.
- Sizes: micro 12/16 (sources, scale), label 13/18 (controls, notes), body 15/22 (sentences); on screens wider than 1100 px label is 15/22 and micro 13/18, and on phones nothing is under 15 and all of it is set 15/22; name 24, head 28 (Light), Arabic title 60, count 56 (Light), depth 76 (Light). On the opening the claim takes the count size, in the language you are reading, with one line under it at name size. One hero figure at a time: the count, until a label opens; then the depth, and the count steps down to head size. Arabic lines get more leading (26/21/19).
- Sentence case everywhere. No italics, no all-caps, no eyebrow labels.

## Space and shape
4 px grid (`--s1`…`--s6`), 24 px from every edge on screens over 760 px wide and 12 px on phones (`--frame`, kept clear of notches by `--edge-*`), 24 px inside paper. Square corners. One elevation for paper: a contact shadow and a soft drop. Touch targets at least 44 px.

## Parts
- **Opening**: no panel. The claim ("See where Liwa's water goes, farm by farm") and one line on what it does for people ("Find the farms to visit first, and what each palm needs this week") set large on the scene with the halo, Enter Liwa as a paper bar (the one obvious action), the story link under it.
- **Footer** (bottom, along the edge): the opening paragraph (before you go in only), then every source in one line and "All sources", which opens the full credits above it.
- **Sheet** (bottom corner, start side, 360 px): during the flight the altitude, then the legend: the count, one sentence, Palms / Water / Depth, the key (in Depth, "Heights not to scale"), "More about these numbers" (what the depth means, the need, the checks), the hint, "Show the farm that loses the most". A strip on top when the data is test data.
- **Farm label** (top corner, end side; bottom on phones; 360 px): name, palms and area, confidence; the depth; where to look first; one action (Fly down / Back up). Behind "Show how it is worked out": the rule behind the prompt, the hand count, the sum (lost − need = beyond), the notes, this week's litres, the coordinates. It fits at 1400 × 794 without scrolling.
- **Depth view** (key 3): each farm a column as tall as its water beyond need (1 cm = `depthScale` m, said on the key), in the five tints, part see-through so the palms show; the view flies to a 50° tilt. Picking, the label, its leader (ending on the column's top) and the ranked list work as in Water.
- **Side panel** (top corner, end side, screens over 1100 px): in the water view, the farms that lose the most (three, then "Show more") and the what-if, folded behind its link. The farm label takes its place while a farm is open; on smaller screens both stay in the sheet.
- **Label, first block** ("Your farm in 20 seconds"): four answers, each a small label and a value at name size: where the farm stands among the 40 farms closest to it in palms a hectare (a rule), litres a palm a day beyond need (estimated, with the confidence mark), what a palm needs this week, and the one "where to look first" line. Then "Show the sum" and "Share this farm" (copies the #farm link; a toast says so). Close up the block gives way to the depth, set large beside the rising water.
- **Sheet, under the lead**: one computed line, how many farms hold what share of the estimated water beyond need (RULES.top), with a link to how it is worked out.
- **Label foot**: the label's body scrolls inside, its one action stays pinned at the foot, and the working folds behind its link on every screen.
- **Top row**: the name, the menu (Map, How it works, Proof, Act; on phones one link, About), the compass and the language. Type on the scene keeps a dark halo so it reads on bright sand.
- **About page** (about.html): a field report. A full-screen cover: the depth picture with the claim set large in the middle ("See where Liwa's water goes, farm by farm"), a button into the map, and four figures along the foot read live from site/data. Then paper the full width of the window, text on a 1120 px column: first the case in three columns (what we protect, what threatens it, how the twin cuts the harm, as the Track 1 brief asks), then each part under a rule in ink, its heading large in a margin column that stays in view; text lines stay under 80 characters (33em in Falaj). Each method step has its own heading, and its result as a figure on the right, marked palm yellow or water. What it rests on: the three data sources and who publishes them, and our own two choices (the heat-to-water scale, inspired by SSEBop and SEBAL/METRIC, and the 50 m³ a palm assumption), each marked as ours. The proof opens with three figures (farms counted, counted twice, agreement with WaPOR), then a night panel with one row a farm, the twin's count as a yellow dot and the hand count as a white ring on one scale from 0 (mirrored in Arabic), the table folded under it. Who it could help (what each group could do with it; no endorsement claimed), then Act: each "where to look first" line shows how many farms it goes to, with a bar for that share. The top row is fixed: clear over the cover, a night bar once the cover has gone by (on a phone it steps away while you read down). The menu marks the part you are reading in palm yellow.
- **Marks** (SVG over the scene): the Liwa reticle with its name in both languages, the leader line and ring from the label to its farm, the scale bar and the position of the view.
- **Buttons**: one bar for the one primary action, in the panel's text colour (paper on night-ink panels, night on paper); underlined text buttons for the rest.

## Motion
One authored moment: the flight from orbit into Liwa, then the palms coming on as a wave from the middle of the oasis, the count climbing with the lights. Up close, the water rises to its depth in 3 s, the sounding beside the person counting with it. Everything else answers a person: arrivals use `--ease-out` (cubic-bezier(.23,1,.32,1)) under 300 ms, exits are faster (label in 280 ms, out 180 ms), a press scales to 0.97. With reduced motion the camera jumps and only fades remain.

On the about page, motion follows the reader: the cover's claim and figures arrive once and the figures count up (1.4 s), each block rises 16 px into place as it scrolls into view (700 ms, staggered 80 ms), the proof's dots slide out along the scale from 0 and the bars grow to their share. Menu links glide to their part. Nothing loops; with reduced motion everything is shown at once and links jump.

## Checks before shipping a UI change
`npx impeccable detect site/index.html`, then look at 390 px, 1280 × 720, 1400 × 794, 1440 × 900 and Arabic (and about.html), and press through with the keyboard (Enter, 1, 2, 3, ], [, Esc).
