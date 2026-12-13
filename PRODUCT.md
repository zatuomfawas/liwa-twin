# Liwa Twin: product

## What it is
A 3D twin of the Liwa oasis in Al Dhafra. Every date palm is found in Meta and WRI's 1 m canopy height map and stood on the real dunes. Each farm shows the water it loses to the air in a year beyond what its palms need, as a depth over the farm.

## Who it is for
- Farm owners and workers in Liwa: "how does my farm compare, and how much does a palm need this week?"
- People who manage water and agriculture in Abu Dhabi (EAD, ADAFSA): where the water goes, farm by farm.
- Tatweer Hackathon judges, and visitors at the demo day in Liwa on 27 December 2026, on a laptop or a projector.

## What it must do
1. Show every palm, counted from space, and say how many.
2. Show which farms lose the most water beyond need, and let anyone read one farm's numbers in plain words.
3. Make the depth tangible: close up, the water rises to that depth around the palms and a person 1.75 m tall standing at the farm's edge, to scale, with the depth marked beside them.
4. Work in Arabic and English, on a phone, and with a keyboard.

## Surface mode
Experience: the visitor is inside the scene and the scene leads. The sheet and the farm label are Read moments: plain sentences, units always shown.

## Constraints
- No build step: one HTML page, one script, deck.gl from a CDN. Runs from `python -m http.server`.
- Public, keyless data only. Credits stay on screen (EOX and Meta/WRI licences require it); EOX imagery is free for non-commercial use only.
- Every number comes from the data. Test data says so on screen. Farms are numbered, never named.
- Every word on screen exists in Arabic and English (`TX` in `site/app.js`).
