# Liwa Twin: product

## What it is
A 3D twin of the Liwa oasis in Al Dhafra. The map places possible palms detected in Meta and WRI’s canopy height data on the dunes. It compares estimated annual loss to air with assumed palm use where water coverage is complete. Growers can compare sections on a phone and check for a change in pumping after a repair.

## Who it is for
- Farm owners and workers in Liwa: "how does my farm compare, and how much does a palm need this week?"
- People who manage water and agriculture in Abu Dhabi (EAD, ADAFSA): where the water goes, farm by farm.
- Tatweer Hackathon judges, and visitors at the demo day in Liwa on 27 December 2026, on a laptop or a projector.

## What it must do
1. Show detected palms and explain the uncertainty in the count.
2. Rank sites by the modeled gap, and let anyone read one farm's numbers in plain words.
3. Make the depth tangible: close up, the water rises to that depth around the palms and a person 1.75 m tall standing at the farm's edge, to scale, with the depth marked beside them.
4. Work in Arabic and English, on a phone, and with a keyboard.
5. Help a grower compare two farms per hectare on a shared scale. Show the closest palm-density match and the limitations of comparing different growing conditions.
6. Turn an illustrative AED budget into a visit list, including a separate cost for testing both selection methods.

## Surface mode
Experience: the visitor is inside the scene and the scene leads. The sheet and the farm label are Read moments: plain sentences, units always shown.

## Constraints
- Static HTML, CSS and JavaScript. Only the 3D map requires deck.gl from a CDN. Runs from `python -m http.server`.
- Public, keyless data only. Credits stay on screen (EOX and Meta/WRI licences require it); EOX imagery is free for non-commercial use only.
- Every number comes from the data. Test data says so on screen. Farms are numbered, never named.
- Every word on screen exists in Arabic and English (`TX` in `site/shared.js`).
