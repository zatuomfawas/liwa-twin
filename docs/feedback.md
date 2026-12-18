# What reviewers told us

[Try the working map](https://zatuomfawas.github.io/liwa-twin/#lang=en) · [Read the feedback in the app](https://zatuomfawas.github.io/liwa-twin/about.html#feedback&lang=en)

Two people personally tried locating farms in Liwa Twin. These are the team’s accounts of the sessions. The dates linked below are commit dates. We recorded no measured task times, verified search success rates or matched well readings.

| Tester and task | What we learned | Change to try |
| --- | --- | --- |
| Al Dhafra farm manager, finding farms and comparing the satellite view | He compared his farm with another grower’s, said our water figure seemed close to his own and remarked that he had been unaware of the environmental risk. He wanted a concrete first step. | [Compare Farms 53 and 83](https://zatuomfawas.github.io/liwa-twin/pair.html#lang=en&farm=53&with=83&example=1) on a common scale. Choose a second site or match by palm density. Open the field check for a suggested first inspection. |
| Agricultural reviewer, finding farms and reading the explanation | He liked the interface and understood the purpose from the page. He challenged the interpretation of evaporation as waste and asked to see the assumptions. | [Change the palm-use assumption](https://zatuomfawas.github.io/liwa-twin/about.html#calculation&lang=en), then see [how a well comparison works](https://zatuomfawas.github.io/liwa-twin/about.html#impact&lang=en). |

The manager’s informal comparison is feedback about relevance. The measurement type, units and dates were not recorded, so there is no numerical accuracy result. The example farms above come from the model. They do not identify a tester’s land. The paired view and budget calculator were built after the feedback. Neither has been retested by these reviewers.

## Date farm manager in Al Dhafra

> Give me something I can actually act on.

Open [Farm 53](https://zatuomfawas.github.io/liwa-twin/#lang=en&farm=53&grower=1&shape=1). The farm label suggests a first check. In 2025 the northeast had 19% higher estimated loss to air than the farm average. Look for wet soil, other crops or irrigation problems. Of 397 mapped sites, 49 meet the criteria for a directional prompt. Where evidence is weak, the app suggests a general check.

> Let me search my farm number or drop a pin.

[Find my farm](https://zatuomfawas.github.io/liwa-twin/#find=1&lang=en) accepts a map ID, decimal coordinates or a place name. It also offers a one-time device location lookup. Try `Farm 53` or `مزرعة ٥٣`. IDs refer to inferred sites in the twin. Growers still need to confirm their actual boundaries.

[See the manager’s comments and search changes recorded on 15 December](https://github.com/zatuomfawas/liwa-twin/commit/80d8b66a9d2ccf85db1c00698782302e921ddaa0).

## Agricultural reviewer

> I’d be cautious about interpreting all evapotranspiration as wasted water.

The map separates estimated water released to air, assumed palm use and the remaining gap. Evaporation, other crops and intentional salt flushing can all matter. The [field checklist](https://zatuomfawas.github.io/liwa-twin/about.html#field&lang=en&visits=10) asks a grower to confirm the boundary and outcome. The inspection record can compare daily pumping from three dated readings.

> I think explaining the methodology and its limitations will be important if you want farmers or water-management professionals to take the results seriously.

[Try the calculation](https://zatuomfawas.github.io/liwa-twin/about.html#calculation&lang=en). Change annual water use from 50 to 140 m³ per palm. Farm 53 moves from sixth to fifth. Check the [hand counts and water comparison](https://zatuomfawas.github.io/liwa-twin/about.html#proof&lang=en) against [the source data](../site/data/checks.json).

[See the reviewer’s comments recorded on 14 December](https://github.com/zatuomfawas/liwa-twin/commit/64e0ae36f160ff08de54708ac9819f04b828627f).

## How a farm manager expects to use it

> this would help speed up routine checks and show where I actually am losing water

The [Impact section](https://zatuomfawas.github.io/liwa-twin/about.html#impact&lang=en) lets a grower select any of 49 qualifying sites and see where to begin. On Farm 53 that means starting with 3.78 of 13.91 hectares. Across all 49, the areas add up to 184.7 of 659.9 hectares (28%). We have yet to measure inspection time, confirm a leak or document reduced pumping.

The [phone field check](https://zatuomfawas.github.io/liwa-twin/field.html#lang=en&farm=53&example=1) adds a way to test that expectation. Compare the four sections, confirm the boundary and record where an issue was found, if any. The manager’s comment predates this workflow. It still needs field testing.

[![Liwa Twin’s Impact section shows 49 mapped sites with the suggested first checks in blue and Farm 53 selected.](impact.jpg)](https://zatuomfawas.github.io/liwa-twin/about.html#impact&lang=en)

## What remains to be measured

The [pilot plan](pilot.md) defines the next test and its costs. The feedback documents changes to the prototype. It does not establish an institutional partnership, a confirmed leak or a reduction in pumping. A field trial can compare the two ten-site lists by checking their 15 distinct sites once each, recording confirmed issues per visit, then comparing well readings after repairs under similar conditions.
