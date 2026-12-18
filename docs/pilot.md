# Can a field team find more irrigation issues with the same number of visits?

[Try the budget planner](https://zatuomfawas.github.io/liwa-twin/about.html#cost&lang=en&visits=10) · [Print the comparison](https://zatuomfawas.github.io/liwa-twin/about.html#field&lang=en&visits=10) · [Read the two testers’ feedback](feedback.md)

This is a proposed Al Dhafra pilot. No organization has agreed to run it. Two people tried the prototype. Field inspections, local costs and changes in pumping still need verification.

## What the team would do differently

A field supervisor has ten appointments. Ranking by farm area misses the example site, Farm 53. Ranking by the positive difference between estimated water loss to air and assumed palm use puts it sixth. A high gap warrants a conversation with the grower. Other crops, wet soil, inaccurate tree counts or irrigation to control salinity could explain it.

Several parts of this work already exist in agriculture.

| Existing capability | How Liwa Twin uses or complements it |
| --- | --- |
| [FAO WaPOR](https://www.fao.org/in-action/remote-sensing-for-water-productivity/wapor-data/en) monitors water productivity with satellite data. | We use WaPOR as a reference and turn canopy and water estimates into a shortlist for a specific visit budget in Liwa. |
| [Ceres Water Stress Index](https://ceres.ai/water-stress-index) uses imagery to identify crop stress and irrigation issues. | Our question is which sites to visit across a group of farms. Growers can match by palm density, compare annual loss per hectare and check one section first where the data supports it. |
| [ADAFSA’s smart meters](https://adafsa.gov.ae/en/mediahub/news/Pages/22032026.aspx) measure farm water consumption. | A team can screen sites before any new installation. A grower can enter existing single-plot well readings to see whether daily pumping changed. There is no connection to government systems. |

Our contribution is a testable decision for a local field team. Change the budget, compare two selection methods and check both with one unranked inspection sheet. No claim of first use or superior field performance is made.

## Who runs it and who benefits?

| Role | Responsibility | Benefit |
| --- | --- | --- |
| Farm manager or field supervisor | Set a budget, confirm permission to visit and agree on an inspection period with growers. | A list that fits available staff time and a test of whether priorities are useful. |
| Field inspector | Take the unranked sheet, check the same items with each grower and record an issue or an all-clear. | Coordinates and a consistent checklist, available on paper. |
| Grower | Confirm the plot, explain crops and salt management, decide whether a repair is needed and take readings. | A starting area for routine checks and a way to compare pumping after a repair. |
| Project maintainer | Refresh survey inputs when a new year is available, review boundaries and rerun the data tests before release. | A reproducible survey with known dates and limitations. |

## What would it cost?

The published prototype uses a browser and static files. The planner and field check require no per-user subscription, paid API key or new sensor. The 3D map uses third-party tiles. [EOX’s terms](https://cloudless.eox.at/documentation/license) cover non-commercial use with credit. Before commercial deployment, budget for appropriate imagery rights or change the basemap. The field comparison works without those tiles.

This **illustrative budget** uses editable assumptions. Obtain local quotes for an actual deployment. Assume AED 250 for one-time preparation, 60 minutes of team time per site including travel, AED 100 per team hour and AED 25 in transport expenses per site. Each additional visit costs AED 125 in this example.

| Option | Unique visits | Team hours on visits | Illustrative total |
| --- | ---: | ---: | ---: |
| Inspect the ten highest modeled gaps | 10 | 10 | AED 1,500 |
| Start with the largest farms until reaching the same modeled volume | 16 | 16 | AED 2,250 |
| Test both ten-site lists, counting shared sites once | 15 | 15 | AED 2,125 |

Setup is included once in each option. Change the budget to AED 1,000 and apply it to see a six-site plan. The calculation excludes repairs, new meters, repeat visits, production hosting and future data updates. Record actual time, transport and costs separately. No time or money saved has been demonstrated.

## A fair field test

1. Freeze the published data year, the ten-visit budget and both lists. Five sites overlap. Give the inspector the **15-site unranked printout**. Withhold predictions and membership in either list until the checks are complete.
2. Visit each distinct site once using the same checklist. Confirm boundaries and crops. Record which issue, if any, the grower confirmed, as well as time spent and travel costs. Log refused access, disputes and incomplete visits separately. A missing visit is never an all-clear.
3. Enter dated observations in one designated browser. An overlapping site counts once in each strategy. Compare the number of confirmed issues per completed visit after both lists are complete. Show the two counts, common sites and unresolved cases. Treat this small pilot as exploratory.
4. Separately, test the highlighted sections during routine map-guided visits. Record where an issue was found or that no issue was found. A guided visit cannot also serve as an unbiased test of that section.
5. For an actual repair, use a cumulative well meter serving the confirmed plot. Take dated readings before the action, on the day and afterward. Divide the volume change in each interval by elapsed days. Verify similar weather, crops, irrigated area and salt-management needs. Count each well once. A lower rate alone cannot prove that the map caused the change.
6. Continue only if the team finds useful issues within budget. If prioritization performs no better than size alone, investigate boundary and model errors before expanding.

Records stay in the browser. Clear practice entries before field use. Downloaded reports include notes. Share only approved, de-identified findings. A public link contains site IDs and the visit count where relevant. Prices, device position and inspection records stay out of the link.
