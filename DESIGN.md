# Liwa Twin: design system

A survey sheet laid over a living scene. Paper is what you read; marks on the scene are geometry. The tokens live at the top of `site/index.html`; this file says what they are for.

## Colour
| Token | Value | Use |
| --- | --- | --- |
| `--night`, `--ink` | #12202a | the sky overhead, and the ink every label is printed in |
| `--paper` | #f4f5f2 | the sheet and the farm label |
| `--ink-2` | #55636e | secondary text on paper (5.6:1 on paper) |
| `--rule` | ink at 18% | hairlines that separate parts of a label |
| `--on-map`, `--on-map-2` | #f3f5f4, #a9b4bb | type and marks set straight on the scene, with a dark halo |
| `--palm` | #f5cf5f | a palm, and nothing else (also focus rings and text selection) |
| `--water-ink` | #0b6b7d | water lost, printed on paper |
| `TINTS` (app.js) | five cyan steps | water lost on the map: 0–30, 30–60, 60–90, 90–120, 120+ cm, brighter and more opaque as it deepens |

No cream, no rust, no decorative gradients. The only gradient is the sky behind the scene.

## Type
- **Falaj** (ours, `tools/type`, SIL OFL): a monoline Latin and a geometric Kufi on one grid (units 1000, x-height 520, caps 700, tooth 380). Strokes end in level or upright cuts; dots are square. Light 300, Regular 400, Bold 700. Figures are proportional in text; `tnum` gives tabular figures (`.num`) for counts and columns.
- **Falaj Text**: the same files limited to Latin. Text styles use it, so Arabic below 20 px falls through to **IBM Plex Sans Arabic**, which is drawn for reading at that size.
- Sizes: micro 12/16 (sources, scale), label 13/18 (controls, notes), body 15/22 (sentences); on screens wider than 1100 px label is 15/22 and micro 13/18, and on phones nothing is under 15; name 24, head 28 (Light), Arabic title 60, count 56 (Light), depth 76 (Light). Arabic lines get more leading (26/21/19).
- Sentence case everywhere. No italics, no all-caps, no eyebrow labels.

## Space and shape
4 px grid (`--s1`…`--s6`), 24 px from every edge on screens over 760 px wide and 12 px on phones (`--frame`, kept clear of notches by `--edge-*`), 24 px inside paper. Square corners. One elevation for paper: a contact shadow and a soft drop. Touch targets at least 44 px.

## Parts
- **Sheet** (bottom corner, start side): first the title (Arabic title, English line, one paragraph, Enter Liwa), then during the flight the altitude, then the legend: the count, one sentence, Palms / Water, the key, the hint, "Show the farm that loses the most". Sources always at its foot; a night-ink strip on top when the data is test data.
- **Farm label** (top corner, end side; bottom on phones): name, palms and area, coordinates; the depth; the sum (lost − need = beyond); this week's litres; one action (Fly down / Back up). On phones and short windows the sum folds behind "Show the sum".
- **Side panel** (top corner, end side, screens over 1100 px): in the water view, the farms that lose the most (three, then "Show more") and the what-if, folded behind its link. The farm label takes its place while a farm is open; on smaller screens both stay in the sheet.
- **Label foot**: the label's body scrolls inside, its one action stays pinned at the foot, and the sum folds behind "Show the sum" on every screen.
- **Top row**: the name, the menu (Map, How it works, Proof, Act; on phones one link, About), the compass and the language. Type on the scene keeps a dark halo so it reads on bright sand.
- **About page** (about.html): one sheet of paper on the night, read top to bottom, with the same top row; every number read live from site/data.
- **Marks** (SVG over the scene): the Liwa reticle with its name in both languages, the leader line and ring from the label to its farm, the scale bar and the position of the view.
- **Buttons**: night-ink bar with paper text for the one primary action; underlined text buttons for the rest.

## Motion
One authored moment: the flight from orbit into Liwa, then the palms coming on as a wave from the middle of the oasis, the count climbing with the lights. Up close, the water rises to its depth in 3 s, the sounding beside the person counting with it. Everything else answers a person: arrivals use `--ease-out` (cubic-bezier(.23,1,.32,1)) under 300 ms, exits are faster (label in 280 ms, out 180 ms), a press scales to 0.97. With reduced motion the camera jumps and only fades remain.

## Checks before shipping a UI change
`npx impeccable detect site/index.html`, then look at 390 px, 1280 × 720, 1400 × 794, 1440 × 900 and Arabic (and about.html), and press through with the keyboard (Enter, 1, 2, ], [, Esc).
