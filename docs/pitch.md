# Liwa Twin: pitch and demo day

For the team presenting on 27 December in Mezaira'a. Read it once together and say the script out
loud at least twice before the day.

## What the judges are looking for

The Tatweer site gives no scoring sheet yet ("final judging criteria will be announced closer to the
event"). It does give us four things to go on:

- **The Track 1 brief.** A strong entry shows "what you are protecting, what threatens it, and evidence
  that your solution reduces the harm". Answer those three, in that order, every time: in the pitch,
  on the About page (the cover paragraph and its two bars, then Proof and Limits) and in the README.
- **Milestone 3 (15 Dec) and the final submission (19 Dec) are pass or fail.** They need a working core,
  tested with at least 2 real people, and then the working MVP with all its proof. Miss either and we do
  not go on.
- **Only the top 10 teams present in person.** Judging is 21 to 23 Dec and the top 10 are named on 23 Dec,
  so the judges first meet us through the submission: the README's "For the judges" section, the site
  and the commit history. Submissions are in English.
- **The track's sponsor is Ma Hawa, which gives the Ma Hawa Environment Award.** Be ready to say who in
  Al Dhafra could use the twin (farm owners, and agencies such as EAD or ADAFSA) and what they could do
  with it. Never say or imply that any agency uses, supports or endorses it.

## The 3-minute script

The twin does the showing. Talk over it and keep your hands off the keyboard except where it says.
The words are a guide: say them in your own way.

| Time | On screen | Say |
| --- | --- | --- |
| 0:00 | Opening | “Imagine you have ten visits to check irrigation across 239 sites. Liwa Twin maps water loss from space and gives you a list of farms with a first check at each stop. Those ten sites account for nearly half of the water gap in our model.” |
| 0:15 | Explore the 3D map. Let the count finish. | “Each light marks a possible palm. We found 82,006 in this part of Liwa. About 73,000 form 239 farm clusters. Their boundaries come from canopy patterns.” |
| 0:40 | Compare visit plans. Toggle By farm size, then By water gap. | “We estimate how much water leaves plants and soil as vapour. For each farm we subtract an assumed 50 cubic metres per palm per year and rank positive differences. Our ten sites cover 49.4% of that modeled volume. The ten largest cover 40.7%. By size, it takes fifteen visits to reach our share. Watch Farm 82 move from seventeenth to fourth.” |
| 1:10 | Inspect Farm 82. Fly down. | “Farm 82 stays fourth under all five assumptions we tested for palm use. Spread its annual gap across the site and the water would be 2.21 metres deep. Other plants and soil contribute. We cannot tell how much was pumped or could safely be saved.” |
| 1:40 | Back up. Open Inspection record. | “An Al Dhafra farm manager asked for a practical first step. Here we’d look for wet bare soil, weeds and other crops that might explain the gap. Confirm the boundary, review salinity and log what the grower finds. The report keeps the findings separate from the estimate.” |
| 2:05 | About, Proof | “Our canopy pictures predate the water map. Our counts differ from eight historical hand counts by 31% on average. Our water estimate is 69% higher than WaPOR. When we increase counts and lower water estimates using both comparisons, eight of the ten sites stay on our list.” |
| 2:35 | Plan visits, Test the shortlist in the field | “We have yet to verify water savings. Our next test compares confirmed issues per visit with choosing sites by size. Then we would follow up with comparable meter readings.” |
| 2:50 | Switch to Arabic. | “A field team can use this on a phone in either language. Which ten sites would you visit?” |

For a short slot, choose **Watch demo** or open `index.html#demo=1&lang=en`. Pause on Farm 82, then show the team how to print a field sheet. The model ranks sites by its own metric. The field test is whether the new list finds more actionable issues per visit.

## Questions to expect, and honest answers

Judges reward a team that knows its limits. Say the limit before they find it.

- **"Isn't evapotranspiration just the palms drinking?"** Partly. What the palms need (50 m³ a palm a year,
  our assumption, not a measurement and not taken from one study) is taken away first. Some of the rest is soil, weeds and other
  crops, not waste, and the labels say so.
- **"Why is your palm count lower than the hand count?"** The tree map is made from pictures taken 2016
  to 2019. Palms planted since then, and palms under 3 m, are missing. Touching crowns can merge into
  one. It is shown on screen.
- **"Your water is higher than WaPOR's."** Yes, 2,456 mm against 1,454 mm in 2025, but the two maps agree on
  which areas are wetter (correlation 0.77). The regional correlation cannot verify farm rankings.
- **"How would a farm owner use this?"** They open their farm (a link like `#farm=26` opens it straight),
  see how it compares, and read what to check first.
- **"What would you do next?"** Bring in the newest tree map when it comes out, repeat counts on corrected outlines and compare visits against the area baseline.
- **"Did you build this during the hackathon?"** Yes. Show the commit history.

## On the day

- Run `python tools/preflight.py` on the demo laptop and the hall's Wi-Fi. Every needed line must say OK.
- The twin needs the internet for the map and the land. Bring a phone hotspot, and record the P tour
  as a screen video in case the network fails.
- Open the site before you go on stage and press *Explore the 3D map* once, so the tiles are in the browser's
  cache. Then reload, so the flight plays fresh.
- On a projector, use full screen (F11). Turn the laptop's sleep off.

## Before the deadlines

- **15 Dec (Milestone 3):** the working core and at least 2 real testers. The About page's "What testers
  told us" holds their words. Keep each tester's name and the date with the team.
- **19 Dec (final submission):** the working site, this README and all the proof. Check `site/data/checks.json`
  holds only real counts. Ask a teammate who reads Arabic to check the new Arabic first (see below).

## New Arabic to check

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
