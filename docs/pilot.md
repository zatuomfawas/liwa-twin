# Can a field team find more irrigation issues with the same number of visits?

[Try the budget planner](https://zatuomfawas.github.io/liwa-twin/about.html#cost&lang=en&visits=10) · [Print the comparison](https://zatuomfawas.github.io/liwa-twin/about.html#field&lang=en&visits=10) · [Read the two testers’ feedback](feedback.md)

This is a proposed Al Dhafra pilot. No organization has agreed to run it. Two people tried the prototype. Field inspections, local costs and changes in pumping still need verification.

## What the team would do differently

A field supervisor has ten appointments. Ranking by farm area misses the example site, Farm 53. Ranking by the positive difference between estimated water loss to air and assumed palm use puts it sixth. A high gap warrants a conversation with the grower. Other crops, wet soil, inaccurate tree counts or irrigation to control salinity could explain it.

There are two decisions to test. **Which sites deserve a visit?** Compare confirmed issues per visit across the three rankings below. **Where on each site should a grower start?** [The 2026 check](recheck.md) found a recurring cool area at 36 of 48 assessable sites. That finding changes the field guide but leaves the visit lists unchanged. A failed match, such as [Farm 259](https://zatuomfawas.github.io/liwa-twin/about.html#recheck&lang=en&farm=259), is a reason to check more broadly.

Several parts of this work already exist in agriculture.

| Existing capability | How Liwa Twin uses or complements it |
| --- | --- |
| [FAO WaPOR](https://www.fao.org/in-action/remote-sensing-for-water-productivity/wapor-data/en) monitors water productivity with satellite data. | We use WaPOR as a reference and turn canopy and water estimates into a shortlist for a specific visit budget in Liwa. |
| [Environment Agency – Abu Dhabi’s Water Footprint Atlas, pp. 100–101](https://www.ead.gov.ae/-/media/Project/EAD/EAD/English-EAD-Annual-Report-2025.pdf#page=51) applied water accounting to date palms. | We ask a narrower question. With a fixed budget, which mapped plots should a Liwa supervisor inspect, and where should a grower start? |
| [Ceres has used imagery to prioritize irrigation investments and direct workers to problems](https://ceres.ai/customer-stories/prioritizing-investments-with-aerial-data). | Imagery-guided inspections already exist. Our field team can test a transparent palm adjustment against total satellite loss and farm size, then record which visits actually found issues. Our heat data cannot resolve individual irrigation lines. |
| [ADAFSA’s smart meters](https://adafsa.gov.ae/en/mediahub/news/Pages/22032026.aspx) measure farm water consumption. | A team can screen sites before any new installation. A grower can enter existing single-plot well readings to see whether daily pumping changed. There is no connection to government systems. |

## Does counting palms change the decision?

At ten visits the answer is **two sites**. [Reproduce the comparison](https://zatuomfawas.github.io/liwa-twin/about.html#benchmark&lang=en). We use the same 303 fully covered sites and the same visit count for every method. For each plot we subtract 50 m³ per detected palm from estimated 2025 loss to air and set negative differences to zero. This palm-use allowance is an assumption.

| Selection rule | Sites in the first ten, in order | Share of total modeled gap |
| --- | --- | ---: |
| Largest mapped area | 146, 123, 57, 26, 105, 59, 45, 287, 79, 82 | 33.0% |
| Highest estimated loss to air | 26, 57, 287, 82, 79, 53, 70, 259, **146, 59** | 37.6% |
| Highest gap after accounting for palms | 26, 57, 287, 82, 79, 53, 70, 259, **122, 293** | 38.9% |

[Farm 146](https://zatuomfawas.github.io/liwa-twin/pair.html#lang=en&farm=122&with=146&example=1) has more estimated loss than Farm 122, yet also has 2,756 possible palms against 552. Subtracting their allowances leaves 89,336 m³ against 171,762 m³. [Compare the second change](https://zatuomfawas.github.io/liwa-twin/pair.html#lang=en&farm=293&with=59&example=1). An undercount can inflate a site's gap.

The gap-based list scores highest on its own metric by construction. **The field question is whether 122 and 293 yield more confirmed problems than 146 and 59.** The other eight visits are identical for these two methods. All four sites are already among the 15 needed for the size comparison. This makes a third comparison possible at the same pilot cost. Such a small difference in membership also limits what we can conclude from one round.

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
| Test all three ten-site lists, counting shared sites once | 15 | 15 | AED 2,125 |

Setup is included once in each option. Change the budget to AED 1,000 and apply it to see a six-site plan. The calculation excludes repairs, new meters, repeat visits, production hosting and future data updates. Record actual time, transport and costs separately. No time or money saved has been demonstrated.

## A fair field test

Download the blank one-page A4 checklist in [English](checklist-en.pdf) or [العربية](checklist-ar.pdf). Both use the same 15 sites in map ID order. Print a new list from the planner if you change the visit budget.

1. Freeze the data version, ten-visit budget and lists above. Give inspectors the **15-site unranked printout**. Withhold the map, predictions and list membership until checks are complete. Agree in advance on a finding, such as a leaking irrigation line or an incorrect schedule confirmed by the grower. Salt flushing alone does not count.
2. Visit each distinct site once using the same checklist. Confirm boundaries and crops. Record which issue, if any, the grower confirmed, as well as time spent and travel costs. Log refused access, disputes and incomplete visits separately. A missing visit is never an all-clear.
3. A coordinator opens **Enter results from the printed sheet** on one device. Choose **Paper checklist** only when the inspector saw no ranking or advice. The app shows issues per ten visits after all 15 have a dated result and confirmed boundary. A site counts once in every list containing it. With a different budget the third result appears only if it is distinct and the sheet covers it fully. Source and findings are self-reported.
4. Separately, test the highlighted sections during routine map-guided visits. Record whether the 2026 check supported the direction, contradicted it or had incomplete readings. Compare what was found inside and outside the original area, including sites where the guide widened the check. Record where an issue was found or that no issue was found. A guided visit cannot also serve as an unbiased test of that section.
5. For an actual repair, use a cumulative well meter serving the confirmed plot. Take dated readings before the action, on the day and afterward. Divide the volume change in each interval by elapsed days. Verify similar weather, crops, irrigated area and salt-management needs. Count each well once. A lower rate alone cannot prove that the map caused the change.
6. Report the three issue counts, actual team hours and cost per confirmed issue. If no issues are found, report total cost and zero findings. If the palm adjustment performs no better than either simpler method, recheck the counts, boundaries and assumptions before expanding. Repeat on another set of plots before adopting a ranking.

One record per site stays in a single browser. Use a clean browser profile for each round, retain the original paper sheets and download reports before changing devices or clearing data. The app does not synchronize records or independently verify what the inspector saw. Downloaded reports include notes. Share only approved, de-identified findings. A public link contains site IDs and the visit count where relevant. Prices, device position and inspection records stay out of the link.
