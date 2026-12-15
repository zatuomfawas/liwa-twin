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
| 0:00 | The opening: "See where Liwa's water goes, farm by farm." | "In Abu Dhabi, groundwater supplies 91% of the water used on farms and forests, says the Environment Agency, and the UAE is hyper-arid. We wanted to see where Liwa's share goes." |
| 0:15 | Press *Enter Liwa*. The flight, then the lights spread out. | "Every light is one real palm, found from space. 82,006 of them, on 239 farms." (Let the count finish. This is the first wow: don't talk over it.) |
| 0:40 | Press *Show the 10 farms*. | "Ten farms, 4% of all, hold about half of the water lost to the air above what their palms need: at 50 cubic metres a palm, an estimated 7.9 million cubic metres a year in all. Not all of that is waste: it includes soil, windbreaks and other plants, and some is deliberate, to flush salts. But it tells an inspector where to start." |
| 1:10 | Press ] (the farm that loses the most), then *Fly down to the palms*. | "This is Farm 4. Down here a person 1.75 metres tall stands at its edge, and the water rises to what the farm loses above need in a year." (Second wow: wait for the water to stop.) |
| 1:40 | Back up; the label's first block. | "A farm manager told us: give me something I can act on. So the label opens on it: check the irrigation schedule and leaks. Then this farm's water lost a hectare above need, more than 95% of the 40 farms most like it; comparing farms is the reliable part. And what a palm needs this week. These lighter squares are the parts of the farm that lose more than the rest of it: a rough guide, as the heat is read at 100 metres." (Read the numbers off the screen: the weekly figure follows the forecast.) |
| 2:00 | The About page, Proof. | "Can you trust it? We counted palms by hand on 8 farms, three of them twice and blind. The twin counts fewer on every one, about 31% off on average, so its numbers err on the low side for palms. Our water figure is above FAO WaPOR's, so we treat it as the upper end." |
| 2:30 | The About page, Act: move the what-if to 10%. | "What-if: if these farms cut the water above need by just 10%, about 787,000 cubic metres a year would stay in the ground. Trials in Oman saved up to 40% by switching to subsurface drip." |
| 2:50 | Press عربي. | "It works in Arabic and English, on a phone, and it is open source." End on the map. |

If the time is shorter, press P and talk over the 40-second tour instead.

## Questions to expect, and honest answers

Judges reward a team that knows its limits. Say the limit before they find it.

- **"Isn't evapotranspiration just the palms drinking?"** Partly. What the palms need (50 m³ a palm a year,
  our assumption, not a measurement and not taken from one study) is taken away first. Some of the rest is soil, weeds and other
  crops, not waste, and the labels say so.
- **"Why is your palm count lower than the hand count?"** The tree map is made from pictures taken 2016
  to 2019. Palms planted since then, and palms under 3 m, are missing. Touching crowns can merge into
  one. It is shown on screen.
- **"Your water is higher than WaPOR's."** Yes, 2,456 mm against 1,454 mm in 2025, but the two maps agree on
  which areas are wetter (correlation 0.77). Our scale gives the greenest farms the full
  reference rate, so read our figure as the upper end.
- **"How would a farm owner use this?"** They open their farm (a link like `#farm=4` opens it straight),
  see how it compares, and read what to check first.
- **"What would you do next?"** Bring in the newest tree map when it comes out, check water at a farm
  with a meter, and add a weekly "how much does a palm need this week" message.
- **"Did you build this during the hackathon?"** Yes. Show the commit history.

## On the day

- Run `python tools/preflight.py` on the demo laptop and the hall's Wi-Fi. Every needed line must say OK.
- The twin needs the internet for the map and the land. Bring a phone hotspot, and record the P tour
  as a screen video in case the network fails.
- Open the site before you go on stage and press *Enter Liwa* once, so the tiles are in the browser's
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
