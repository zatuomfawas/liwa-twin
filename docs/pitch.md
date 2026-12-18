# Liwa Twin: pitch and demo day

For the team presenting on 27 December in Mezaira'a. Read it once together and say the script out
loud at least twice before the day.

## What the judges are looking for

The submission rubric allocates 30 points to the working MVP, 20 to problem and fit, 20 to evidence from real users, 15 to novelty and 15 to feasibility and impact. The separate partnership bonus requires repository proof. We claim individual user feedback only.

The [field demo](https://zatuomfawas.github.io/liwa-twin/field-demo.mp4) follows the same path as the site. For a fast check, open [the manager-inspired comparison](https://zatuomfawas.github.io/liwa-twin/pair.html#lang=en&farm=53&with=83&example=1), [the two testers’ feedback](https://zatuomfawas.github.io/liwa-twin/about.html#feedback&lang=en) and [the cost planner](https://zatuomfawas.github.io/liwa-twin/about.html#cost&lang=en&visits=10). Keep the [operating plan and related tools](pilot.md) available for questions.

- The [Environment brief](https://tatweerhackathon.com/hackathon) asks teams to show what is at risk,
  why it matters and evidence of reduced harm. Show one local problem through both users.
  Open **Impact** for the [local groundwater evidence](https://www.ead.gov.ae/-/media/Project/EAD/EAD/Biodiversity/ADSOE-2024.pdf#page=48)
  and switch between **For growers** and **For field teams** in **What it is**. Show why the northeast of
  Farm 53 stands out and why a team choosing the ten largest farms would miss it.
  Explain how a grower might distinguish a leak from
  [irrigation to flush salts](https://www.fao.org/4/T0667E/t0667e0b.htm). Keep the modeled comparison
  separate from the field test.
- The [schedule](https://tatweerhackathon.com/schedule) makes the 15 December milestone and
  19 December submission pass or fail. The first requires a working core tested with at least
  two real people. The final submission requires a working MVP and all proof by 23:59 UAE time.
  Keep the original tester evidence, dates and observed results with the team. Automated checks
  establish that the software runs. They cannot replace user testing or meter observations.
- **Only the top 10 teams present in person.** Judging is 21 to 23 Dec and the top 10 are named on 23 Dec,
  so the judges first meet us through the submission: the README's "For the judges" section, the site
  and the commit history. Submissions are in English.
- **The track's sponsor is Ma Hawa, which gives the Ma Hawa Environment Award.** Be ready to say who in
  Al Dhafra could use the twin (farm owners, and agencies such as EAD or ADAFSA) and what they could do
  with it. Never say or imply that any agency uses, supports or endorses it.

## The first 20 seconds

Start with the [working map](https://zatuomfawas.github.io/liwa-twin/#lang=en) and move the divider across the example site, Farm 53.

> If you had ten visits for 303 farm sites, would you pick the ten largest? You’d miss this farm. Liwa Twin shows a grower where to check the irrigation lines and helps a team decide which farms to visit. Only the well meter can tell us whether pumping fell.

The [English submission](submission.md) and [reviewer feedback](feedback.md) cover the written entry.

## The 3-minute script

The twin does the showing. Talk over it and keep your hands off the keyboard except where it says.
The words are a guide: say them in your own way.

| Time | On screen | Say |
| --- | --- | --- |
| 0:00 | Opening | “Groundwater sustains Liwa’s date farms and wildlife in remote parts of Abu Dhabi. Overpumping can make it saltier. Liwa Twin helps growers find where a repair could keep more water underground.” |
| 0:15 | Select **Compare farms**, then **Check Farm 53** | “Two people tried finding farms. A manager used satellite imagery to compare his farm with another. We added a common scale. These example farms have about 55 possible palms per hectare, yet Farm 53 shows 2.2 times the estimated water loss per hectare.” |
| 0:35 | Compare southwest with northeast on the field map | “In 2025 the southwest was 20% below the farm average. The northeast was 19% above it. That gives the grower 3.78 hectares to check first on a 13.91 hectare farm. Wet soil or other crops could explain it.” |
| 1:00 | Choose **Record this visit** and show the blank record | “Extra irrigation can flush salts away from roots. We ask the grower before making changes. If they fix a leak, three readings on a well meter serving just this plot can show whether daily pumping fell. Weather and crops matter too. We have yet to verify savings.” |
| 1:25 | Plan inspections across Liwa → By farm size → By water gap | “We subtract an assumed 50 cubic metres per palm each year from the satellite estimate. With ten visits, choosing by size covers 33% of the modeled gap. Liwa Twin covers 38.9%. Farm 53 moves from seventeenth by size to sixth by gap. Farm 146 is nearly four times larger but has a smaller gap.” |
| 1:55 | Proof | “Of 397 mapped sites, 303 have full water coverage. Our detections differ from eight earlier hand counts by 31% on average. Our regional water estimates are 69% higher than WaPOR’s. We show these uncertainties because the satellite can only suggest where to investigate.” |
| 2:25 | Plan visits → Estimate time and cost | “A manager can budget visits without buying sensors. With these example costs, ten visits would cost AED 1,500. Because five farms appear on both lists, a team can test both strategies in 15 visits for AED 2,125. Print the same checklist without the rankings and compare confirmed issues per visit.” |
| 2:50 | Switch to Arabic | “Growers can do this in Arabic or English on a phone. Our test of success is whether a confirmed repair leads to less pumping under comparable conditions.” |

For a short slot, [play the field demo](https://zatuomfawas.github.io/liwa-twin/field-demo.mp4) or [play the 42-second 3D video](https://zatuomfawas.github.io/liwa-twin/demo.mp4), choose **3D tour** or open `index.html#demo=1&lang=en`. Pause on Farm 53, then show the team how to print a field sheet. The model ranks sites by its own metric. The field test is whether the new list finds more actionable issues per visit.

## Questions to expect, and honest answers

Invite the judges to test a claim on screen.

- **“Does your ranking depend on one assumption?”** Open **How it works** and change 50 to
  140 m³ per palm per year. Farm 53 moves from sixth to fifth. Show how all five assumptions
  affect the shortlist. The exact ranks change, but the same ten sites stay on the list.
- **“Does this already exist?”** Satellite water maps, crop stress imagery and smart meters exist. Our contribution is a way to allocate visits across Liwa and test that decision against a size-based list. We can compare similar palm densities, show a first inspection area and track actual well readings after repairs. See the [comparison and pilot](pilot.md).
- **“Has anyone reduced pumping?”** No grower has acted on a recommendation yet.
  Open [Impact](https://zatuomfawas.github.io/liwa-twin/about.html#impact&lang=en) and show the manager’s comment
  about faster routine checks. The suggested areas span 28% of the mapped land on the 49 qualifying
  sites. We still need to time the checks and compare well readings after a confirmed repair.
- **“Have you saved six visits?”** The model takes ten visits to cover 38.9% of the gap.
  Starting with the largest farms takes sixteen to reach that share. To learn whether this
  leads to more confirmed issues per visit, print the combined field checklist and test both
  lists. Compare well readings before and after confirmed repairs to check for reduced pumping.
- **"Isn't evapotranspiration just the palms drinking?"** Partly. What the palms need (50 m³ a palm a year,
  our assumption, not a measurement and not taken from one study) is taken away first. Some of the rest is soil, weeds and other
  crops, not waste, and the labels say so.
- **"Why is your palm count lower than the hand count?"** The tree map is made from pictures taken 2016
  to 2019. Palms planted since then, and palms under 3 m, are missing. Touching crowns can merge into
  one. It is shown on screen.
- **"Your water is higher than WaPOR's."** Yes, 2,456 mm against 1,454 mm in 2025, but the two maps agree on
  which areas are wetter (correlation 0.77). The regional correlation cannot verify farm rankings.
- **"How would a farm owner use this?"** They can open `#farm=53&grower=1`, compare with similar
  sites, check the highlighted part of their farm and record meter readings before and after a visit.
- **"What would you do next?"** Run the 15-site comparison using the unranked checklist. Record all-clear visits too. Follow confirmed repairs with well readings under similar conditions.
- **"Did you build this during the hackathon?"** Yes. Show the commit history.

## On the day

- Run `python tools/preflight.py` on the demo laptop and the hall's Wi-Fi. Every needed line must say OK.
- Open the [Farm 53 example](https://zatuomfawas.github.io/liwa-twin/field.html#lang=en&farm=53&example=1) in a second tab. The field check uses local site files, independent of the 3D map and satellite tile servers. Save the [English](farm-53-en.pdf) and [Arabic](farm-53-ar.pdf) worksheets and the video before travelling.
- On stage, select the four sections. Save **Check my position** for a visit to the actual site. Leave the visit record blank unless a grower has provided real observations.
- Open the site before you go on stage and press *Explore in 3D* once, so the tiles are in the browser's
  cache. Then reload, so the flight plays fresh.
- On a projector, use full screen (F11). Turn the laptop's sleep off.

## Before the deadlines

- **15 Dec (Milestone 3):** the working core and at least 2 real testers. The About page's "What testers
  told us" holds their words. Keep each tester's name and the date with the team.
- **19 Dec (final submission):** the working site, this README and all the proof. Check `site/data/checks.json`
  holds only real counts. Ask a teammate who reads Arabic to check the new Arabic first (see below).

## New Arabic to check

Try the farmer path in Arabic using `مزرعة ٥٣`. Check that the northeast remains on the upper
right of the north-up sketch. Read the comparison, field questions and daily rates aloud.
Use a clean browser profile for practice readings. Keep practice records out of submission proof.

In `site/shared.js`, the `ar` block, from the About rebuild: `abLead`, `strip*`, `q*` (the four questions), `navLimits`, `methodsH`, `methods`,
`palmsH`, `proofWhy`, `waterH`, `needIf*`, `need*` (new: `needMostly`; `needIfLead` and `methods` reworded), `heard*`, `changedL`, `roles`, `start*`, `abWhatIf*`, `limitList`; on the map `week` (now one line on the sheet),
`lead`, `moreBelow`, and the first sentence of `about` (the map's opening). Also the keys from earlier passes: `howRes`,
`chartCap`, `chartUnit`, `tableShow`.

From the About layout pass (about-pass2), new or changed, please read each in place on the page as well:
- `tags` (معدود، مقدّر، مفترض: the three words for where a figure comes from, also on the map's label) and `tagKeys`.
- `howLead`, `flowL` (the three line headings of each step), `flowAlt`, and `flow`: the five steps, each with what we do, why
  you can trust it and what it lets you do. `heatFig`, `needFig`.
- The picture captions and descriptions: `capHow`, `capProof`, `capAct`, `picHowAlt`, `picProofAlt`, `picActAlt`.
- The takeaways: `proofLead`, `palmsTake`, `waterTake`, `needTake`; `moreDetail`; `waterOurs`, `waterTheirs`, `waterUnit`.
- Act and limits: `actLead`, `gridCap`, `shareOf`, `shareCap`, `limitsLead`.
- Reworded: `waterH` (تقديرنا مقابل FAO WaPOR), `needKept` (يبقى {k} من أعلى {n}), `needTotal` (… سنوياً فوق الحاجة),
  `lookAbout` (the count now stands beside each line, not in brackets).

From the phone panels pass (phone-panels), new, please read each on a phone as well:
- `showDetails` (اعرض التفاصيل) and `hideDetails` (أخفِ التفاصيل): the names a screen reader gives the chevrons that
  open and fold the sheet and the farm label.
- `sourcesBtn` (المصادر): the one button the credits fold to on a phone, which opens them all.
