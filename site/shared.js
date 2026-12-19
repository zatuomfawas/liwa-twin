/* Liwa Twin: what the map (app.js) and the about page (about.js) share: the words on screen in English and
   Arabic, the Arabic nouns after a number, and the rules behind the figures. Loaded before either script. */
'use strict';

/* ---------- rules: each one is a choice we made, shown on screen as a rule, not a measurement ---------- */
const RULES = {
  needPerPalm: 50,                                      // m³ a palm a year: our assumption, not a measurement and not taken from one study (the about page tries the values in needWhatIf)
  pool: 2500,                                           // m³ in an Olympic pool
  top: 10,                                              // the sheet's first line and the about page: the farms that lose the most above need
  similar: 40,                                          // a farm is compared with the 40 farms closest to it in palms a hectare (a rule)
  // Spatial support for the estimate: Landsat reads heat in 100 m squares (1 ha each),
  // so a small farm is only a few squares, partly mixed with the sand around it. A rule, not a measurement.
  confidence: {high: {ha: 5, pixels: 50}, medium: {ha: 2, pixels: 20}},
  // Where to look first on a farm, by rule: 60 palms a hectare or more is dense, and its water above need (per
  // hectare) is set against the oasis median. A prompt for where to look, not a finding.
  denseFrom: 60,
  // Directional prompts use broad portions of a well-covered site, never individual emitters.
  section: {minCells: 12, minShare: 0.1, minExcess: 0.1},
  cuts: [0, 40, 10, 10],                                // the what-if slider: from 0% to 40% in steps of 10%, opening at 10%
  exaggeration: 1.5,                                    // dunes drawn 1.5 times taller; the credits say so
  depthScale: 2,                                        // the depth view: 1 cm of water stands as 2 m of column; the key says so
  labels: 3,                                            // the depth view: the tallest columns named on the scene
  // inside a farm: each 30 m square against the farm's own average, in five steps (% from the average); a rule
  inside: [-50, -20, 20, 50],
  // what-if, not a finding: the need a palm worked out again at these values (m³ a year), beside our 50
  needWhatIf: [35, 50, 65, 100, 140],
  // a need at which the water above need falls below this share of the total at our 50 means most of the loss we show would be needed water
  needMostly: 0.5,
};

/* ---------- words, English and Arabic ----------
   Numbers and units are joined by a no-break space so they never split across lines.
   Inside Arabic, Latin names sit in <bdi> so they keep their order; names with a hyphen never split. */
const NB = ' ';                                    // no-break space
// Both the 3D map and the introduction use these five colours for within-site differences.
// The numeric cutoffs apply only to the 3D depth view. Inside a farm, use insideSteps.
const TINTS = [[300, [38, 150, 178, 150]], [600, [52, 182, 206, 190]], [900, [86, 208, 228, 215]], [1200, [146, 230, 242, 235]], [Infinity, [214, 249, 255, 250]]];
const TX = {
  en: {
    issueZone: 'Where did you confirm the problem?', zoneUnknown: 'Location not recorded',
    zoneInside: 'In the area flagged for 2025', zoneElse: 'Elsewhere on this site',
    zoneResults: 'Map-guided checks with confirmed boundaries ({n}) · issue in flagged area {inside} · elsewhere {other} · location unrecorded {unknown} · no issue {clear}',
    fieldFilm: 'Field demo · 53s', filmLabel: 'Watch the 53-second field demo in English',
    shortMap: 'Explore in 3D', shortTour: '3D tour',
    pairTitle: "Compare farms",
    pairStory: "Compare the example farms",
    pairExample: "Example · Farms {a} and {b}",
    pairLead: "Compare water loss to air per hectare. A larger farm can lose more water in total simply because it covers more land.",
    pairA: "First farm",
    pairB: "Second farm",
    pairMatch: "Match by palm density",
    pairMatched: "Farm {b} is the closest match to Farm {a} by possible palms per hectare among sites with full water data.",
    pairScale: "Same map scale, north up. Lighter squares show higher estimated water loss to air in {year}.",
    pairOutline: "Same map scale, north up. Only the inferred outlines are available for this comparison.",
    pairWater: "Loss to air per hectare (m³/ha)",
    pairRatio: 'Per hectare, estimated water loss to air at Farm {high} was {ratio} times that of Farm {low} in {year}.',
    pairHigh: "In {year}, Farm {high} lost an estimated {diff} m³ more water to air per hectare than Farm {low}.",
    pairEqual: "The two farms have the same estimated loss per hectare at this precision.",
    pairNoData: "At least one farm lacks full water coverage. Compare the outlines and palm densities only.",
    pairTotal: "Total loss to air (m³)",
    pairArea: "Mapped area (ha)",
    pairDensity: "Possible palms per hectare",
    pairGap: "Modeled gap (m³)",
    pairPalms: "Possible palms",
    pairUse: "Assumed use at {need} m³ per palm (m³)",
    pairCheck: "Check Farm {id}",
    pairReason: "These are satellite estimates of evaporation and plant water use. They cannot measure pumping, groundwater levels or waste. Check crops, soil and salt flushing with the grower.",
    pairHow: "How to read this comparison",
    pairMethod: "We divide the estimated annual volume by mapped hectares. The gap subtracts an assumed {need} m³ per possible palm from the total. Similar palm density alone cannot establish similar growing conditions.",
    pairCopy: "Copy comparison link",
    pairCopied: "Link copied",
    pairSwitch: "Choose two different farms from the map.",
    pairInvalid: "This pair is unavailable. Choose two other farms.",
    pairWhy: "Why show two farms?",
    reviewH: "Two testers looked for farms in Liwa",
    managerH: "Farm manager in Al Dhafra",
    managerTest: "The manager used satellite imagery to compare his farm with another and learned about the risk to groundwater. That led us to add side-by-side maps with a common scale and a comparison per hectare.",
    reviewerH: "Agricultural reviewer",
    reviewerTest: "The second tester said the page explained the purpose clearly and found the interface easy to use. His concern about treating evaporation as waste led us to separate estimates from observations.",
    reviewNotes: "Tester feedback and version history",
    reviewQualifier: "The manager felt the water figure was close to his own. We have no matched meter readings to verify that impression.",
    operations: 'How a pilot would run',
    running: 'A supervisor arranges access and gives the same unranked checklist to every inspector. The grower confirms the plot, crops and any action. A coordinator enters results on one device. Compare confirmed issues per visit before reviewing meter changes.',
    upkeep: 'A maintainer updates the survey when new annual inputs are available. The 3D imagery has non-commercial terms. A commercial rollout would also need a hosting and imagery budget.',
    costGo: "Estimate time and cost",
    costH: "What can a field team afford?",
    costLead: "A farm manager chooses sites. A field team checks them with growers, who confirm any repair and read the well meter. The map runs on a phone without a subscription or new sensors.",
    costSample: "Example costs in AED. Replace them with your team’s figures. Include travel time in the minutes per visit.",
    costMin: "Minutes per site",
    costRate: "Team cost per hour",
    costFuel: "Travel per site",
    costBase: "One-time setup",
    costBudget: "Available budget (AED)",
    costPlan: "Visit plan",
    costN: "Sites",
    costTime: "Hours",
    costAED: "AED",
    costChosen: "Current shortlist",
    costSize: "Largest first, same coverage target",
    costTrial: "Test rankings, shared sites once",
    costFoot: "Setup counts once per plan. The target is the same share of the modeled gap. Estimates exclude repairs, new meters and follow-up visits.",
    costFit: "Plan {n} visits",
    costFits: "This budget covers {n} of {max} sites with a positive gap.",
    costLow: "The budget does not cover one visit and setup.",
    costError: "Use whole numbers from 0 to 1,000,000 and 1 to 1,440 minutes per site.",
    costReset: "Restore example costs",
    costPilot: "Print the unranked checklist",
    fieldTry: 'Try a field check', fieldHeading: 'Field check', fieldUnit: 'ha',
    selectField: 'Change farm',
    fieldMissing: 'We couldn’t load this farm. Check the map ID or try again when connected.',
    fieldRetry: 'Reload', fieldSelect: 'Select a farm to begin', fieldChoose: 'Open field check',
    fieldFirst: 'Check the {side} first', fieldGeneral: 'Check the whole site',
    fieldSignal: 'In {year}, estimated water loss to air in the {side} was {p}% above this farm’s average. Start with {ha} of {total} ha.',
    fieldOther: 'The map has no clear starting area for this farm. Confirm the outline, then check the irrigation system with the grower.',
    fieldSafety: 'Ask about salt flushing before changing irrigation. Satellite readings cannot confirm a leak.',
    fieldLegend: 'Lighter squares show higher estimated loss to air. The outline is approximate. North is up.',
    fieldPlain: 'Approximate farm outline. North is up. No section meets the inspection rule.',
    fieldCompare: 'Compare sections', fieldBase: 'Estimated loss to air vs. the farm average',
    fieldValue: 'In the {side}, {count} cells average {mm} mm a year. The whole farm averages {avg} mm.',
    fieldThin: 'Too few cells to compare this section reliably.', fieldMethod: 'How we chose where to start',
    fieldDensity: 'The 30 m grid uses heat measurements about 100 m across. Compare broad areas, then check the cause on site.',
    fieldMark: 'Check my position', fieldPrivateFix: 'One location check on this device. Your position stays out of the report.',
    fieldAccuracy: 'Reported accuracy ±{m} m.', fieldUncertain: 'The location reading overlaps an edge. Confirm your position on the ground.',
    fieldInside: 'Your position appears inside the suggested first area.',
    fieldElse: 'Your position appears inside this farm, outside the suggested first area.',
    fieldInPlot: 'Your position appears inside the mapped farm.', fieldOutside: 'Your position is outside this outline. Check the map ID.',
    fieldDenied: 'Position unavailable. You can still compare the map with the farm and record your visit.',
    fieldClear: 'Clear position', fieldJump: 'Record this visit', fieldPrintMap: 'Print or save map as PDF',
    fieldCentre: 'Mapped centre (latitude, longitude)',
    fieldBlank: 'Same well meter (m³) · Record the date and reading before the visit, on the day and afterward.',
    fieldFindings: 'Confirm the boundary. Record any issue, its location, the action taken and any changes in conditions.',
    fieldNoMatch: 'This map ID isn’t available. Choose a farm from the list.',
    fieldPoint: 'Read the same well meter before a repair, on the day and afterward. Record the fix and any change in conditions.',
    fieldStepOne: 'What to look for', fieldAttribution: 'Data and methods', fieldEstimate: 'Selected section in gold. Lighter squares indicate higher estimated loss. North is up.',
    invalidCoords: 'Use latitude, longitude in decimal degrees. For example, 23.125, 53.790.',
    fieldStepTwo: 'What to measure', fieldWait: 'Loading the farm map…',
    exportShape: 'Download boundary (GeoJSON)', exportPlan: 'Download priority sites (GeoJSON)',
    shapeQuestion: 'Does the boundary change which groves we visit?',
    shapeFinding: 'Of {selected} possible palms on the priority list, {shared} also appear when narrow rows connect neighboring groves.',
    shapeMethod: 'Using the same satellite data and {n} visits, we compared {separate} sites with {joined} larger groups. This tests how the shortlist changes. A grower still needs to confirm each boundary.',
    shapeLink: 'See the split at Farm {id}', siteMore: 'Site details', siteLess: 'Hide details',
    inspectShape: 'Check the boundary', shapeLabel: 'Farm {id} · north up',
    shapeNote: 'Gold dots mark this site’s possible palms. Select another outline to inspect it.',
    shapeSolo: 'Gold dots mark possible palms. Confirm the outline with the grower.',
    shapeSplit: 'The model separated {n} planting blocks here along narrow rows. Confirm the division with the grower.',
    shapeContour: 'The outline follows the planting. Confirm the property line on site.',
    shapeRectangle: 'The outer rows suggest a rectangular plot. Confirm the property line on site.',
    neighbors: 'Nearby sites', boundary: 'Does the outline match the irrigated plot?',
    unchecked: 'Not checked', matches: 'Matches the plot', merged: 'Includes other plots',
    split: 'Leaves part of this plot out', shifted: 'Boundary is misplaced',
    markShape: 'Record a boundary check', boundaryWarning: 'Check the boundary before using the water estimate. Add the correction to your notes.',
    flagged: 'Boundaries to review ({n}). The comparison excludes these visits.',
    coverageLine: 'The water map covers {n} of {all} sites in full. Only these sites enter the comparison.',
    unranked: 'Farm {id} lacks full water coverage and is excluded from both lists.',
    pointNoWater: 'The water map does not cover this location.',
    pointName: 'Possible palm P{id}', pointHeight: 'Canopy height {h} m · {years}',
    picked: 'P{id} · {h} m canopy', pointLocation: 'Share this light', pointZoom: 'Zoom to this light',
    pointBack: 'See the surrounding groves', pointNearest: 'Open Farm {id} · {d} to its boundary',
    pointSingle: 'One isolated detection', pointGroup: '{n} possible palms in this group',
    pointOutside: 'Outside the mapped farm sites',
    pointRule: 'We draw a farm boundary around groups of at least {minimum} possible palms. This group is smaller, so it has no farm water total or inspection rank.',
    pointNoGroup: 'There is no mapped boundary here. Confirm the planting and its extent on site before estimating farm water use.',
    pointCell: 'Estimated water loss to air in {year}', pointMm: '{mm} mm in the surrounding map cell',
    pointLimit: 'This estimate covers plants and soil in a 30 m cell. Satellite heat is measured at 100 m, so it cannot tell us what one palm used.',
    pointZero: 'A modeled zero can reflect bare soil in this cell. It cannot establish that a palm used no water.',
    pointCheck: 'Check whether these trees belong to a larger irrigated plot.',
    pointMissing: 'No light with that ID. Try P1 to P{max}.',
    pointHint: 'Select any light to inspect it. {n} detections are outside mapped farm boundaries.',
    annual: 'Estimated loss to air · {year}', annualGap: 'Modeled gap',
    zeroAction: 'Compare the meter with recent irrigation logs.',
    zeroReason: 'Estimated loss is within the palm benchmark. That alone cannot confirm efficient irrigation.',
    missingAction: 'Check the boundary and the meter on site.', missingReason: 'The water map does not cover this whole site. It has no water total or inspection rank.',
    whyLess: 'a smaller gap per hectare than on many nearby sites',
    previewOpen: 'Open Farm {id} in 3D', previewInfo: '{n} possible palms · {area} ha',
    previewGap: 'Modeled gap {v} m³', previewNone: 'No water estimate', previewLabel: 'Select a site on the map for its first check.',
    previewSearch: 'Choose a farm by map ID', previewReset: 'Return to the example',
    budget: 'How many sites can you visit?', fewer: 'One fewer visit', extra: 'One more visit',
    compare: 'With {n} visits, the shortlist covers <b>{share}%</b> of the modeled water gap.',
    compareOne: 'The first site accounts for <b>{share}%</b> of the modeled water gap.',
    equalVisits: 'Starting with the largest farms takes {count} visits to reach that share.',
    sameVisits: 'Both methods reach that share in the same number of visits.',
    modelScope: 'In {year}, these sites account for {volume} of {total} m³ in the model. Water savings remain unverified.',
    markedIn: 'Farm {id} is on this list.', markedOut: 'Farm {id} falls outside this list.',
    gapDefinition: 'The gap is the estimated water lost to air above an assumed {need} m³ per palm each year. We add only positive gaps.',
    compareNote: 'Ranking by this gap maximizes its coverage by design. A visit can reveal another crop, a counting error or a real irrigation issue. Only follow-up measurements can show water savings.',
    byModel: 'Liwa Twin', byArea: 'Largest farms first', byChance: 'Random selection, on average',
    shareLabel: 'Share of the total modeled water gap', switchMap: 'Compare inspection lists',
    planIntro: 'Excess pumping can make wells saltier. Liwa Twin uses satellite data to show where to check irrigation on Al Dhafra’s date farms. Plan visits across {all} sites and use well readings to see if pumping fell after a repair.',
    reach: 'Share of estimated water loss above palm needs covered in <b>{visits}</b>',
    planAction: 'Plan inspections', exploreMap: 'Explore the 3D map',
    findIntro: 'Enter a map ID, place or latitude and longitude. Compare similar farms, check your irrigation lines and record how much you pump.',
    findExample: 'Try the Farm {id} example', findBack: 'Back', locate: 'Use my location',
    findAgain: 'Find another farm', farmPlan: 'Plan inspections across Liwa',
    examplePair: 'Farm {first} covers {small} ha with a modeled gap of {high} m³. Farm {second} covers {large} ha with {low} m³. Only the second is on the size-based list.',
    areaLink: 'Compare Farm {id}',
    fieldPrint: 'Print one unranked checklist', fieldTitle: 'Liwa Twin · Field comparison',
    fieldCheck: 'Check boundaries, crops, irrigation and salt flushing. Mark an issue, all-clear or follow-up. For repairs, log the action and dated readings from one well meter before, on and after the visit. Check for changes in weather, crops, area and salinity.',
    fieldPrompt: 'Date, boundary confirmed, outcome, action and well readings (m³)',
    gapPlan: 'Take the shortlist into the field', caseStart: 'First check for Farm {id}.',
    visitCount: '{n} visits', visitSingle: '1 visit',
    prioritize: 'Why Farm {id}?',
    priority: 'This site ranks {rank} by modeled water gap and {size} by area.',
    consistent: 'Farm {id} ranks {rank} by water gap in all {tests} scenarios, from {lo} to {hi} m³ per palm per year.',
    varying: 'Farm {id} makes this shortlist in {kept} of {tests} scenarios, from {lo} to {hi} m³ per palm per year.',
    retained: 'Of the {n} sites on your list, {kept} stay on it under all {tests} assumptions about palm water use.',
    testOne: 'This site stays first in {kept} of the {tests} scenarios we tested.',
    checkAssumptions: 'See how we tested this',
    tourStart: 'Which farms should we visit first?',
    tourSites: 'Excess pumping can make wells saltier. You have {visits} for {all} sites in Liwa. Use this satellite map to plan irrigation checks. Each light marks a possible palm.',
    tourPlan: 'Check {share}% of the estimated water gap',
    tourGap: 'Going by size covers {area}%. Liwa Twin prioritizes loss to air above an assumed {need} m³ per palm per year.',
    tourFarm: 'Why use Farm {id} as an example?',
    tourCase: 'Farm {id} ranks {size} by area and {rank} by water gap. The estimate is {volume} m³ a year above palm needs.',
    tourStable: 'It stays on the list in {kept} of {tests} palm-use scenarios.',
    tourDepth: '{depth} cm across Farm {id}',
    tourScale: 'That’s the annual gap spread across the site. Other crops, wet soil or a leak could explain it. A field check comes next.',
    tourField: 'On site at Farm {id}',
    tourVerify: 'Ask about salt flushing before changing irrigation. If you fix a leak, compare daily pumping on the same well meter before and after.',
    tourPlanLink: 'Build a field sheet', tourInspect: 'Open the inspection record',
    tourNext: 'Next', tourPause: 'Pause', tourPlay: 'Resume', tourExit: 'Explore the map',
    compareOpen: 'Compare visit plans', returnPlan: 'Back to the visit plan',
    mapNote: 'Highlighted sites in Liwa, north up. Boundaries follow groups of possible palms.',
    areaMap: 'By farm size', modelMap: 'By water gap',
    changeH: 'Which visits change?', change: 'The two lists overlap at {common} of {n} sites. Farm {id} moves from number {size} by area to number {rank} by water gap.',
    noChange: 'Both methods select the same sites. The order of visits can differ.',
    caseLink: 'Inspect Farm {id}',
    fieldH: 'Test the shortlist in the field', fieldSummary: 'Visit the {union} sites on the size and gap lists once each. Use the same checks everywhere. Each result counts in every list containing that site.',
    fieldWhy: 'Give inspectors only the printed checklist. After the visits, select “Paper checklist” in each record. Confirm the boundary, date and outcome with the grower. Results by strategy appear once every site has a result.',
    byLoss: 'Highest total loss to air first',
    fieldThird: 'Test three ways to choose {n} visits by checking {union} sites once each. The same sheet covers the largest farms, the highest total loss to air and the highest gap after allowing for palms.',
    paperPrompt: 'Paper checklist',
    paperHelp: 'Use only if the inspector saw neither rankings nor map advice before recording the outcome.',
    paperProgress: 'Paper checklist · {done} of {n} sites complete',
    allChecks: 'All visits on these sites, including paper checks',
    paperOther: 'This record belongs to a different checklist. Editing the notes will keep that assignment.',
    fieldRates: 'Daily use fell in {lower} of {done} meter records with readings before and after a visit. A change alone cannot prove savings.',
    fieldWells: 'Among wells serving a single plot, {lower} of {done} showed lower daily pumping after the visit.',
    fieldNoWells: 'No before-and-after readings yet from wells serving a single confirmed plot.',
    fieldPrivate: 'Only dated outcomes saved in this browser appear here. They are self-reported. Visits awaiting follow-up stay open.',
    fieldEmpty: 'No completed visits recorded on this device for these sites.',
    fieldTally: '{done} of {n} reviewed · {issues} with an issue',
    fieldBlocked: 'This browser cannot read inspection records.',
    otherSites: 'Enter results from the printed sheet',
    printPlan: 'Print field sheet', printTitle: 'Liwa Twin · Inspection plan', printLocation: 'Latitude, longitude', printCheck: 'Check first', printNotes: 'Date, meter (m³) and findings',
    siteId: 'Map ID', fieldStep: 'Record a visit', sharePlan: 'Copy plan link',
    frozen: 'Share of the revised gap covered by the original {n} visits',
    stressH: 'What if we undercounted palms and overestimated water loss?',
    stress: 'With both changes, <b>{both} of {n}</b> sites stay on the list. The modeled gap across Liwa falls to {v} per year.',
    stressNote: 'We multiplied palm counts by {a} using the hand counts and water loss by {b} using FAO WaPOR. Changing only the palm count keeps {trees} sites. Changing only the water estimate keeps {water}. These scenarios test the ranking. They cannot verify savings.',
    visit: 'Inspection record', privateNote: 'One record per site, saved in this browser only. Download a copy before clearing browser data.',
    printKey: 'North is up. Shading marks where to start if the data supports a suggestion.',
    checkSite: 'Confirm the boundary and crops. Check the irrigation lines and schedule with the grower. Ask if extra water is needed to flush salts from the soil.',
    result: 'Visit outcome', pending: 'Awaiting visit', issue: 'Issue found', clear: 'No issue found', revisit: 'Follow-up needed',
    date: 'Visit date', notes: 'Findings and action taken', meter: 'Meter reading (m³)', follow: 'Follow-up date', meter2: 'Follow-up reading (m³)',
    observation: 'What did you see where you checked?', unknown: 'Still to check', wetSoil: 'Wet bare soil', growth: 'Weeds or other crops', equipment: 'Leak or equipment issue', other: 'Other or nothing unusual',
    track: 'Track meter readings', baseline: 'Earlier date (optional)', meter0: 'Earlier reading (m³)',
    saltFlush: 'Grower reports flushing salts',
    promptSource: 'What prompted this check?', noSource: 'Reason not recorded',
    mapPrompt: 'Liwa Twin suggestion', otherPrompt: 'Routine check or known issue',
    repair: 'Action on visit date', unreported: 'No action recorded', fixedLine: 'Repaired a leak or equipment', fixedSchedule: 'Corrected the irrigation schedule',
    conditions: 'Similar weather, crops, irrigated area and salinity?', notChecked: 'Still to check', comparable: 'Yes, similar in both periods', changedConditions: 'No, conditions changed',
    repairH: 'Pumping after a recorded action',
    repairEmpty: 'To compare an action, confirm the boundary, issue, action and similar conditions. Add three dated readings from a well serving only this plot.',
    pumpedLess: 'Over {period} after the action, the well pumped {v} m³ less than expected at the earlier rate.',
    pumpedMore: 'Over {period} after the action, the well pumped {v} m³ more than expected at the earlier rate.',
    pumpedSame: 'Over {period} after the action, pumping matched the earlier rate.',
    repairLimit: 'This comparison uses your entries. It cannot establish what caused the change.',
    meterSource: 'What does this meter measure?', unconfirmed: 'Source unconfirmed',
    wellOnly: 'Well for this plot only', sharedWell: 'Well shared by several plots', otherWater: 'Other or mixed water supply',
    trackHelp: 'Use the same cumulative meter. Record a reading before, during and after the visit to compare daily use.',
    pumpingRates: 'This well pumped an average of {before} m³/day before the visit and {after} m³/day afterward.',
    sharedLimit: 'This meter also covers other plots. It cannot show the change for this plot alone.',
    usage: 'The meter recorded {v} m³ between readings, averaging {rate} m³/day.',
    rates: 'Daily use before the visit was {before} m³. After the visit it was {after} m³.',
    lowerRate: 'Daily use fell by {p}%.', higherRate: 'Daily use rose by {p}%.', equalRate: 'The daily rate stayed the same.',
    rateLimit: 'Check weather, crops and salinity before attributing a change to a repair.',
    invalid: 'Pair readings with dates up to today. Dates must increase and the meter cannot run backwards. A visit outcome needs a visit date.',
    localFail: 'Browser storage unavailable. Download your report before leaving this page.',
    report: 'Download report', resetVisit: 'Clear record', confirmClear: 'Delete this site’s record from this browser?',
    sourceLine: 'Liwa Twin · Inferred boundary and possible palms from Meta and WRI CHMv2 (CC BY 4.0), {years}. Water model from Landsat and FAO WaPOR, {year}.',
    about: `Date palms account for 60% of agricultural groundwater use in Abu Dhabi emirate. <a href="https://www.ead.gov.ae/-/media/Project/EAD/EAD/English-EAD-Annual-Report-2025.pdf#page=51">Environment Agency – Abu Dhabi, 2025</a>.`,
    flight: 'Flying to Liwa…', alt: `{v}${NB}km above the ground`,
    lead: `possible palms. We grouped {inside} into <b>{farms}</b> farm sites. Across the {measured} sites with full water coverage, estimated annual loss to air exceeds the {need} m³ per palm benchmark by <b>{beyond}</b> in total.`,
    // what water above need is, wherever a figure of it stands (the sheet, the label, the sum, the key, the about page)
    aboveWhat: `The model subtracts assumed palm use from estimated water lost to air, with a floor of zero. Check other crops and salinity before considering any change to irrigation.`,
    aboveIncl: `Soil and other plants contribute. Pumping, waste and savings remain unmeasured.`,
    leadDry: `possible palms. We grouped {inside} into {farms} inferred farms. No water data yet.`,
    m3: 'm³', million: `{v}${NB}million${NB}m³`, mm: 'mm', cm: 'cm', m: 'm', km: 'km',
    mPalms: 'Palms', mWater: 'Water', mPalmsKey: 'Palms (key 1)', mWaterKey: 'Water (key 2)', mDepth: 'Depth', mDepthKey: 'Depth (key 3)',
    keyHeight: `Heights not to scale: 1${NB}cm of water${NB}=${NB}{n}${NB}m of column.`,
    legendPalms: 'Each point of light is a possible palm, at the top of its crown.',
    whatLost: `Satellite heat helps estimate vapour from plants and soil. Irrigation, drainage, salt flushing and leaks cannot be measured separately here.`,
    keyColour: `Each lighter tint: 30${NB}cm more water a year lost to the air above need.`,
    keyDepth: `Depth: that water spread over the farm; 30${NB}cm over one hectare is 3,000${NB}m³.`,
    needRule: `Need: {need}${NB}m³ a palm a year, the same for every palm, whatever its age or size.`,
    conf: 'Map coverage — {level}', confLevel: ['low', 'medium', 'high'],
    confRule: `Map coverage depends on area and valid 30 m cells. High requires {hHa} ha and {hP} cells, medium {mHa} ha and {mP}. Smaller or incomplete samples count as low. Heat resolution is 100 m. Coverage cannot establish accuracy.`,
    lookSparse: 'Few palms for the water lost: check soil evaporation, weeds and other plants first.',
    lookDense: 'Many palms and a lot of water: check the irrigation schedule and leaks first.',
    lookUnsure: 'Our estimate is least certain here: check on site first.',
    lookLess: 'Less water lost than most farms in Liwa.',
    lookRule: `A prompt to look, not a finding. The rule: low coverage means check on site first; otherwise water above need is set against the oasis median, {med}${NB}cm (here {cm}${NB}cm), and above it {dense} palms a hectare or more counts as dense (here {d}).`,
    whatIf: `Illustration only. A <b class="num">{x}%</b> share of the modeled difference equals`,
    whatIfAria: 'Share of modeled volume in percent',
    whatIfSaved: `<b>{v}</b> per year, about <b>{pools}</b> Olympic pools. No savings have been verified.`,
    whatIfConf: `Share by map coverage — high {h}%, medium {m}%, low {l}%.`,
    oman: 'Trials in Oman reported savings of up to 40% by switching from bubblers to subsurface drip, with no loss of fruit.',
    omanSrc: 'Separate field trial in Oman · <a href="https://repo.mel.cgiar.org/items/38632fc0-553f-4f6c-ba1b-73e8de8183cd">Al Wahaibi et al. (2018)</a>',
    navLabel: 'Pages', navMap: 'Map', navOverview: 'What it is', navHow: 'How it works', navProof: 'Proof', navAct: 'Plan visits',
    overviewH: 'What is Liwa Twin?',
    exampleLabel: 'Example · Farm {id}', seeExample: 'See the Farm {id} example',
    overviewExample: 'Liwa Twin helps date growers protect groundwater in Al Dhafra. Compare farms by water loss per hectare, find where to check irrigation and plan visits within budget. Farm {id} is our example.',
    overviewLead: 'Liwa Twin is a 3D map and inspection planner for Liwa’s date farms. Growers get a place to start checking irrigation. Field teams get a ranked list of farms and a printable checklist.',
    overviewProblem: 'We compare the water that plants and soil release into the air with the amount palms are expected to use. A large difference tells a field team where to look first.',
    navImpact: 'Impact', impactLink: 'Water impact',
    impactH: 'Protecting Al Dhafra’s water and nature.',
    managerLink: 'How the map could help with routine checks',
    managerQuote: '“this would help speed up routine checks and show where I actually am losing water”',
    managerAttribution: 'A farm manager on how the prototype could help',
    scopeH: 'How much ground should a grower check first?',
    scopeCoverage: 'The 2025 model flags a starting area on <b>{n} of {of} sites</b> with full water data. Those first checks cover <b>{share}%</b> of the land on those sites, <b>{first} of {whole} hectares</b>.',
    laterH: 'What did the 2026 images show?',
    laterTest: 'Evaporation can cool the ground. We took all {total} inspection areas from the 2025 model and checked four later Landsat images. How often did each method pick the coolest section on at least three dates?',
    laterModel: '2025 suggestion', laterArea: 'Largest section', laterDense: 'Densest palms',
    laterStrict: 'Require a 0.5 °C lead for all three methods',
    laterHalf: 'Underlines mark a section at least 0.5 °C cooler than every other eligible section.',
    laterScope: 'Blue marks where to start. Gold marks a 2025 suggestion that needs a whole-site check. North is up. Each outline has its own scale.',
    laterLimit: 'One site lacked enough readings. With the larger margin, Liwa Twin’s count falls from {hits} to {clear} of {n}.',
    laterExplain: 'Shade, crops and soil can also explain a cool patch. These images cannot confirm a leak or measure pumping.',
    laterMore: 'How we compared the sections',
    laterRules: 'We compared eligible sections inside each outline by estimated loss to air, mapped area and detected palms per hectare. We excluded {missingGreen} sites from the greenness test for incomplete coverage. Ties after rounding never count. The 0.5 °C cutoff tests sensitivity. Landsat senses heat over roughly 100 m, so nearby sections can overlap.',
    laterGreen: 'On four separate Sentinel-2 dates, the suggested area was greenest at least three times at {hits} of {n} sites. Higher NDVI usually means more green vegetation. Neither test verifies the visit ranking or water savings.',
    laterSources: 'USGS Landsat · Contains modified Copernicus Sentinel data 2026',
    laterMethod: 'Review the data and method', laterOpen: 'Check this area against 2026', laterCases: 'Compare a match and a miss in 2026',
    laterMiss: 'See a miss · Farm 259', laterBack: 'Back to Farm 53',
    laterHeat: 'Surface °C', laterNDVI: 'Greenness', laterChoice: 'Choose a satellite measurement',
    laterCount: 'The {side} was coolest on {hits} of 4 dates in 2026. The lead reached 0.5 °C on {clear} of 4.',
    laterFew: 'The {side} was coolest on {hits} of 4 dates in 2026.',
    laterMap: 'In {year}, estimated loss to air in the {side} was {p}% above average. Thermal readings span roughly 100 m.',
    laterWider: 'Check the whole site. The 2025 pattern did not repeat consistently.',
    laterSmall: 'Small differences may reflect sensor limits. Compare the ground cover and irrigation lines on both sides.',
    laterCompare: 'Compare crops, shade and irrigation lines before drawing conclusions.',
    laterMissing: 'Too few clear readings in 2026. Check the whole site.',
    laterSummary: 'In 2026 the {side} was greenest on {hits} of 4 dates. More vegetation can also explain higher water loss.',
    laterCloud: 'Incomplete coverage. This site is excluded from the greenness comparison.',
    laterHead: '{farm} · {side} flagged in 2025',
    laterHeatKey: 'Mean surface temperature (°C). Underlined values mark the coolest section on each date.',
    laterGreenKey: 'Mean vegetation index (NDVI). Underlined values mark the greenest section on each date.',
    laterKey: 'Blue row = 2025 suggestion. No underline for ties or missing data. A dash means too few valid pixels.',
    laterPlot: 'In {year}, estimated loss to air in the {side} was {p}% above average across this farm. The highlighted area covers {ha} of {total} ha.',
    laterStop: 'Check across the site before choosing a section.',
    laterMark: 'Light blue marks the {side} flagged in 2025. Check the whole site.',
    laterLink: 'See the 2026 readings',
    laterUnavailable: 'The 2026 check is unavailable. Reload to try again. The 2025 suggestions are still available above.',
    scopeHint: 'Choose a farm. Blue marks where to start. North is up. Each outline has its own scale.',
    chooseFocus: 'Choose a farm',
    focusNote: 'Start in the {side}, on {first} of {whole} hectares. In {year}, estimated water loss to air there was {p}% above Farm {id}’s average.',
    scopeEligible: 'We look for a positive modeled gap, full water coverage, at least {ha} hectares and at least {pixels} cells.',
    scopeMethod: 'How we measure the starting area',
    scopeLimits: 'We count only the part of the suggested quarter inside the mapped farm. The rest may still need checking. This percentage measures land area. Time and water savings remain unmeasured.',
    impactStatus: 'Our first field test is still ahead. No grower has acted on a suggestion yet, so water savings remain unverified.',
    recordFarm: 'Record a visit to Farm {id}',
    overviewUse: 'Liwa’s date farms draw on groundwater. Wildlife in remote parts of Abu Dhabi also depends on it. A survey in Liwa North rated irrigation water use per hectare as high. Excess pumping can make groundwater saltier.',
    liwaSource: 'Liwa North survey, Table 15',
    groundwaterH: 'What’s at risk?',
    groundwaterSource: 'Environment Agency – Abu Dhabi, 2024, pp. 94–95',
    soilH: 'What can a grower do?',
    soilReason: 'Start where the map highlights unusually high water loss to air. Look for a leaking line or wet bare soil. Confirm the cause before adjusting irrigation. Some extra water may be flushing salts away from roots.',
    soilSource: 'FAO guidance on salt management',
    pumpingH: 'How will we know if pumping fell?',
    pumpingReason: 'Take three readings from the same well meter serving one plot. Record one before the repair, one on the day and one afterward. Liwa Twin compares daily pumping across the two periods. Check that weather, crops, irrigated area and salinity are comparable.',
    pumpingLink: 'Test the visit lists',
    overviewFinding: 'Start in the <b>{side} of Farm {id}</b>. In {year}, estimated water loss there was <b>{p}% above the farm average</b>.',
    overviewVerify: 'Inspect the irrigation lines before assuming there’s a leak.',
    overviewKey: 'Lighter squares show higher estimated loss to air. Grid spacing is 30 m. Heat readings cover about 100 m.',
    chooseView: 'Choose whose decision to explore', oneFarm: 'For growers', acrossLiwa: 'For field teams',
    growerQuestion: 'Where should I check first?', teamQuestion: 'Which farms should we visit?',
    regionTitle: 'Liwa’s date farms', regionKey: '{n} priority sites in blue, selected from {all} sites with complete water estimates.',
    regionFinding: 'With <b>{visits}</b>, the team can investigate <b>{share}% of the estimated water loss above palm needs</b>. Visiting the largest farms covers {area}%.',
    regionCheck: 'Farm {id} moves from {size} by area to {rank} by water gap. A size-based list would miss it.',
    overviewOpen: 'Open Farm {id} in 3D', overviewNorth: 'N',
    rankMore: 'Show more', rankLess: 'Show fewer',
    whatIfOpen: 'Explore a share of the estimate', whatIfClose: 'Hide the what-if',
    /* the about page (about.html) */
    abTitle: 'Liwa Twin: how it works, proof and what to do',
    picCredit: 'Map imagery from <a href="https://s2maps.eu">Sentinel-2 cloudless 2024</a> by EOX IT Services, containing modified Copernicus Sentinel data.',
    splitOpen: 'Open Farm {id}', splitControl: 'Compare possible palms and estimated water loss on the example site, Farm {id}',
    splitPosition: '{left}% of the view shows palms, {right}% shows estimated loss to air',
    splitPalms: '{palms} possible palms', splitWater: 'Estimated loss · {year}',
    splitHint: 'Drag to compare palms and water loss',
    splitFinding: 'In the {side}, estimated water loss to air was <b>{p}% above the farm average</b>.',
    splitDetail: 'Higher columns show greater estimated loss. Check this area on site before changing irrigation.',
    tryCheck: 'Try the first check', tryFind: 'Try the search', tryNumbers: 'Test the calculation', tryLimits: 'Review the limits',
    userLink: 'See what users told us',
    claim: 'Protect Liwa’s groundwater.', openMap: 'Open the map',
    openSub: 'Liwa Twin is a 3D map of date farms in Al Dhafra. Use satellite estimates to guide irrigation checks and well readings to see if a repair reduced pumping.',
    showOne: 'Show the first site',
    showTop: 'Show the {n} farms', showAll: 'Show all the farms',
    // find my farm: by the device's location (asked for only when pressed), by farm number, or by place name
    findBtn: 'Find my farm', findWhy: 'Uses your location once, on this device only, to find your farm. It is not sent or kept.',
    findL: 'Search by farm, light, place or coordinates', findPh: 'Farm 53, P31569, place or coordinates', findGo: 'Search',
    findLooking: 'Finding where you are…', findDenied: 'Location was not allowed. Search by map ID or place instead.',
    findNoGeo: 'This browser cannot give a location. Search by map ID or place instead.',
    findOn: 'This point is inside the mapped outline of Farm {id}.', findNear: 'Nearest farm: Farm {id}, about {d} away.', findFar: 'This point is about {d} from the nearest farm in the twin, Farm {id}.',
    findNone: 'No farm {q} in the twin: the farms are numbered 1 to {max}.', findPlace: 'Searching places…',
    findPlaceNone: 'No place called “{q}” found near Liwa.', findPlaceHit: 'Nearest farm to {place}: Farm {id}.',
    findFail: 'The place search could not be reached. Search by map ID instead.',
    findNote: `IDs belong to this map only. Place names go to OpenStreetMap. Your location and map ID stay on this device.`,
    placeCredit: 'Place search: OpenStreetMap Nominatim (© OpenStreetMap contributors).',
    // the depth view: the tallest columns named on the scene
    colLabel: 'Farm {id}, {v} estimated',
    // the farm label's first block
    // the one thing to check first, from the "where to look first" rule, and why
    doL: 'First thing to check', doDense: 'Check the irrigation schedule and leaks.', doSparse: 'Look for wet bare soil, weeds and other crops.',
    doUnsure: 'Check on site: our estimate is least certain here.', doLess: 'Check the meter against your usual irrigation schedule.',
    doRule: 'The map suggests {why}. Verify this on site.',
    whyDense: 'dense palms and above-median water loss per hectare', whySparse: 'few palms and above-median water loss per hectare',
    whyUnsure: `limited map coverage or a small site`,
    qRankL: 'Water lost per hectare, compared with similar farms', qMm: '{mm} a year above need, estimated', qNone: 'No positive difference under this assumption.',
    qRankMore: 'Higher than {n} of {k} similar sites.', qRankLess: 'Lower than {n} of {k} similar sites.', qRankEqual: 'All {k} similar sites have the same estimate.',
    qRankHighest: 'Higher than all {k} similar sites.', qRankLowest: 'Lower than all {k} similar sites.',
    peerLead: 'Estimated loss above palm needs per hectare · {comparison}',
    qRankNote: 'The median gap for sites with similar palm density is {mm} mm a year. Satellite estimates can be uncertain at farm scale.',
    nw: 'northwest', ne: 'northeast', sw: 'southwest', se: 'southeast',
    startSection: 'Start in the {side}.', sectionWhy: 'In {year}, estimated loss to the air here was {p}% above this site’s average. Heat is measured over about 100 m. Check the area on foot.',
    sectionMap: 'Show the area on the boundary map', sectionKey: 'Light blue marks the {side} section to check.',
    sectionRule: 'We divide the box around the farm into quarters. At least two quarters must each contain {cells} or more cells and at least {share}% of all cells on the site. We suggest the one with the highest average loss to air only if it leads outright and exceeds the site average by at least {diff}%.',
    qRankR: ': {r} agreement with FAO WaPOR on which areas are wetter',
    // inside the farm: its 30 m squares against its own average
    inL: 'Inside the farm', inKey: `Lighter squares lose more water than the rest of this farm, darker ones less. Heat is read in 100${NB}m squares, so this is a rough guide, not block by block.`,
    inDrier: 'drier', inAvg: 'about average', inWetter: 'wetter', inRule: 'By rule: a square within 20% of the farm’s average counts as about average.',
    inDepth: 'Switch to Water or Palms to see which parts of the farm lose more.',
    week: `Weekly model example, <b>{l} litres per palm per day</b> from the {need} m³ assumption and Liwa’s weather (Open-Meteo). Check local conditions before irrigating.`,
    share: 'Share this farm', copied: 'Link copied', copyFail: 'Copy this link: {url}',
    depthOver: 'Spread over its {ha} ha, that is {cm} of water a year above need.',
    backMap: 'Back to the map',
    // the about page, read in order: what it does, where the numbers come from, why believe them, what to do, the limits
    abLead: 'How many inspections cover <b><bdi>{share}%</bdi></b> of the estimated water loss above palm needs?',
    targetNote: 'Each block represents one inspection. Confirming water savings takes well meter readings.',
    effortLink: 'Why size takes {visits}', laterHome: 'Test against 2026 imagery',
    seeProof: 'See the evidence',
    qHow: 'How do we rank the farms?', qProof: 'What changes in the field?', qAct: 'Where should we inspect?', qLimits: 'What needs a field check?',
    navLimits: 'Limits', skip: 'Skip to the explanation',
    methodsH: 'Data sources and methods', methodCheck: 'How we checked each step',
    calcH: 'Try the calculation for Farm {id}',
    calcSub: 'We detected {n} possible palms here. Test how water use per palm affects the {year} ranking. Your inspection plan stays the same.',
    calcControl: 'Assumed annual water use per palm', needChoice: '{v} m³', baseChoice: '{v} m³ · default', resetChoice: 'Reset',
    calcLoss: 'Estimated loss to air', calcNeed: 'Minus expected palm use', calcGap: 'Modeled annual gap',
    palmMath: '{n} palms × {need} m³', calcResult: 'Farm {id} ranks {rank} among {all} sites under this assumption.',
    noGap: 'This assumption leaves no positive gap. The site drops out of the shortlist.',
    testRanking: 'See how all five assumptions affect the list',
    methods: [['CHMv2 canopy height map', `Every tree’s height in 1${NB}m squares, from satellite pictures.`, 'Meta and the World Resources Institute, CC BY 4.0'],
      ['Landsat 8 and 9', `The heat of the ground in every clear picture of the year, in 30${NB}m squares, read by the satellite at 100${NB}m.`, 'USGS and NASA'],
      ['Our heat-to-water scale', 'Inspired by SSEBop (USGS) and SEBAL/METRIC: in each picture dry sand loses none and the greenest farms the full rate, in SSEBop’s linear form. Bare ground counts as losing no water.', 'Our own variant, not the published methods'],
      ['FAO WaPOR v3', `Reference evaporation month by month, worked out with the FAO Penman–Monteith equation from daily sun, temperature, humidity and wind on a grid about 30${NB}km across, so it cannot tell nearby farms apart; and a second water map to check ours against. <a href="https://data.apps.fao.org/catalog/iso/6f487301-9731-4317-b620-faeccc976443">Its catalogue entry</a>.`, 'Food and Agriculture Organization of the UN'],
      ['What a palm needs', `{need}${NB}m³ a palm a year, every palm the same. Our assumption: not a measurement, and not taken from one study. The proof tries {list}${NB}m³.`, 'Our assumption'],
      ['Date palms and groundwater', 'Date palms account for 60% of agricultural groundwater use across Abu Dhabi emirate. This does not give the share in Liwa alone.', '<a href="https://www.ead.gov.ae/-/media/Project/EAD/EAD/English-EAD-Annual-Report-2025.pdf#page=51">Environment Agency – Abu Dhabi, Annual Report 2025, pp. 100–101</a>'],
      ['Groundwater', 'The Liwa Crescent holds fresh groundwater. Excessive pumping can increase salinity.', '<a href="https://www.ead.gov.ae/-/media/Project/EAD/EAD/Biodiversity/ADSOE-2024.pdf#page=48">Environment Agency – Abu Dhabi, 2024, pp. 94–95</a>'],
      ['Open-Meteo', 'Reference evaporation for Liwa, this week’s forecast and a whole year’s total, used to share out a palm’s yearly need on the map’s line “Weekly model example”. The map asks Open-Meteo for Liwa’s location only, the middle of the oasis from our data, never yours.', `Open-Meteo, CC${NB}BY${NB}4.0`]],
    palmsH: 'How close are the palm counts?',
    proofWhy: `Why the twin finds fewer: its tree-height map comes from pictures taken {years}, so it misses farms planted since then and palms under 3${NB}m.`,
    waterH: 'How does our estimate compare with FAO WaPOR?',
    needIfQ: 'What if each palm needs more water?',
    needIfLead: `Need is our assumption, so we worked the oasis total and the top {n} out again at {list}${NB}m³ a palm. A what-if, not a finding.`,
    needMostly: 'Changing the assumption from {ours} to {need} m³ per palm cuts the modeled gap from {base} to {v}.',
    needRow: `{need}${NB}m³ a palm`, needOurs: 'our assumption', needKept: '{k} of the top {n} stay', needTotal: '{v} a year above need',
    needKey: 'Each square represents a site on the original list at {need} m³. A filled square means it stays in the top {n}.',
    heardH: 'How feedback changed the map', heardNote: 'Feedback from a farm manager and an agricultural reviewer, quoted by role. Verifying water savings still takes field measurements.', changedL: 'What we changed:',
    heard: [['Give me something I can actually act on.', 'A date-palm farm manager in Al Dhafra', 'Each farm label now opens with the one thing to check first.'],
      ['Let me search my farm number or drop a pin.', 'A date-palm farm manager in Al Dhafra', '“Find my farm” now finds a farm by its map ID, a place name or your location.'],
      ['I’d be cautious about interpreting all evapotranspiration as wasted water.', 'An agricultural reviewer', 'We explain how soil, crops and salt flushing affect the estimate. The visit record checks pumping separately.'],
      ['I think explaining the methodology and its limitations will be important if you want farmers or water-management professionals to take the results seriously.', 'An agricultural reviewer', 'This page sets out the method, the proof and the limits, with our assumptions marked.']],
    roles: `The shortlist is a prototype for field teams and growers in Al Dhafra. No agency endorsement or verified groundwater savings are claimed.`,
    startH: 'Inspection list ({n})', startNote: 'Each row suggests a first check. Open the site to record a visit and download the field report.',
    startBtn: 'Show the {n} farms on the map',
    abWhatIfH: 'Explore a share of the estimated gap',
    // about-pass2: how it works as five steps, each figure tagged by where it comes from; the band heads and their takeaways
    howLead: 'We compare water lost to the air with what the palms are expected to use. The bigger the gap, the higher a farm moves up the inspection list.',
    tags: {C: 'Detected', E: 'Estimated', A: 'Assumed'},
    tagKeys: {C: 'from the satellite, checked by hand', E: 'from heat, compared with FAO WaPOR', A: `our {need}${NB}m³ a palm a year`},
    flowAlt: 'Five steps from satellite imagery to an inspection priority.',
    flow: [['Palms', `We flag a possible palm at each peak at least 3${NB}m tall in a 1${NB}m tree-height map made from satellite pictures.`,
        'Counted by hand on {k} {farmsN}: the twin finds {found}% of the palms and is off by {off}% on average, using older pictures ({years}).',
        'We look for distinct tree crowns in satellite images.'],
      ['Farms', `We group nearby crowns, separate wide groves linked by narrow rows and trace each block of 30 or more possible palms. Where the outer rows fit a rectangle, we use its straight sides.`,
        'Outlines and map IDs come from clustering. Confirm parcel boundaries locally.',
        'Nearby palms form a site. Growers confirm the outline.'],
      ['Heat', 'Landsat reads how hot the ground is in every clear picture of the year: the cooler a square, the more water is leaving it.',
        'On which areas are wetter, it agrees with FAO WaPOR’s water map at {r} ({year}).',
        'Cooler patches can signal more evaporation. Heat readings span about 100 m.'],
      ['Water lost', 'Each square’s heat is turned into water with FAO’s reference evaporation, then added up over the year.',
        `It reads higher than WaPOR on the same farmland ({ours}${NB}mm against {theirs}${NB}mm a year), so verify on site.`,
        'We estimate evaporation from soil and water released by plants.'],
      ['Water gap', `We take away {need}${NB}m³ a palm a year. What is left is the water above need, drawn as a depth over the farm. Soil and other crops contribute. The model cannot separate pumping, drainage or flushing salts.`,
        `Across our tests, {lo} to {hi}${NB}m³ a palm: at least {k} of the {n} stay.`,
        'We subtract an assumed {need} m³ per palm and rank the positive gaps.']],
    heatFig: 'grid spacing', cellSize: '30 m',
    capHow: 'Yellow lights mark possible palms.', capProof: 'Farm {id}, one of the farms counted by hand: its outline in white.',
    capAct: 'Earlier model view with {n} sites highlighted. The current shortlist appears below.',
    picHowAlt: 'The heart of the Liwa oasis in the twin, seen from a low angle: every yellow light is a palm found in the tree-height map.',
    picProofAlt: 'Farm {id} in the twin, one of the farms counted by hand: its outline in white, the palms the twin found in yellow.',
    picActAlt: 'The depth view with the {n} farms that lose the most standing as columns of water above need; the other farms stepped back.',
    proofLead: 'Liwa Twin helps growers decide where to check irrigation. Here’s how we tested the estimates behind those decisions.',
    proofQuestion: 'What do {visits} cover?',
    proofCoverage: 'Across {of} sites, Liwa Twin’s shortlist covers <b><bdi>{share}%</bdi></b> of the estimated water loss above palm needs. The {n} largest sites cover <bdi>{area}%</bdi>. Going by size takes <b>{match}</b> to match Liwa Twin.',
    proofFarm: 'An example from Farm {id}',
    proofRank: 'Farm {id} ranks <b>{size} by area</b> and <b>{rank} by water gap</b>. A team going by size would skip it and visit Farm {other} instead.',
    proofGrower: 'The grower can start in the {side}. In {year}, estimated water loss there was {p}% above the farm average.',
    proofField: 'Check for leaks on site. If you repair one, compare well readings to see whether groundwater pumping fell.',
    proofArea: '{ha} ha', proofInspect: 'Inspect Farm {id}', proofPlan: 'Compare visit plans',
    proofScale: 'Outlines share one scale. Bars show the annual water gap in m³, the estimated loss to air above an assumed {need} m³ per palm.',
    proofTable: 'View hand counts and method',
    lossQuestion: 'Would satellite water loss alone pick the same farms?',
    lossAnswer: '<b>{common} of {n}</b> sites match. Ranking by total loss to air covers {raw}% of the modeled gap. Allowing for palm use raises that to {share}%.',
    lossSwitch: 'Farms {in} enter the list and {out} leave. We subtract {need} m³ a year for each detected palm, so a site with more palms gets a larger deduction.',
    lossLimit: 'Ranking by the gap maximizes that measure by design. Whether it finds more irrigation issues is still untested.',
    lossPair: 'Compare Farms {a} and {b}',
    proofPilotH: 'Would these visits find more problems?',
    proofPilot: 'The size and gap lists share {common} farms. A team can test both by visiting {union} sites once each. Use the same checklist and compare confirmed irrigation issues per visit. Water savings still need meter evidence.',
    proofPilotLink: 'Open the field test',
    palmsTake: 'Across {k} earlier outlines, Liwa Twin detected <b><bdi>{found}%</bdi></b> of the hand-count total. The average difference per site was <bdi>{off}%</bdi>.',
    needStable: 'All <b>{n} sites</b> stay on the list across {tests} assumptions, from {lo} to {hi} m³ per palm per year.',
    needTake: 'Across {lo} to {hi} m³ per palm per year, at least <b>{k} of {n}</b> sites stay on the list.',
    moreDetail: 'More detail', waterOurs: 'Ours', waterTheirs: 'FAO WaPOR', waterUnit: 'mm a year on the same farmland, {year}',
    actLead: 'Set a visit budget. Compare farms by size and water gap, then print your field sheet or open a farm to record a visit.',
    shareOf: '{p}% of the gap', shareCap: 'Each bar compares a site’s annual gap with the first site on the list. Percentages refer to the total modeled gap across Liwa.',
    limitsLead: 'The map points to a farm. A grower checks the cause. A well meter shows whether daily pumping changed after a repair.',
    abWhatIf: `A <b class="num">{x}%</b> share of the modeled difference equals`,
    limitList: ['Verify a suspected leak on site. Satellite estimates alone cannot establish water savings.',
      'Check palm age and size. The model assigns every palm the same annual water need.',
      'Confirm the irrigated area. The outline can include paths and other crops.',
      'Ask about salt flushing. The map cannot measure well salinity.',
      `Treat small sites cautiously. Each thermal reading covers roughly 100${NB}m.`,
      'Check for missed palms. Overlapping crowns can make the count too low and the gap too high.'],
    // what each step gave on this oasis, read from site/data
    howRes: ['{palms} possible palms', '{farms} mapped farm sites', '{eta} lost to air each year across {measured} sites', '{beyond} total modeled gap per year'],
    chartCap: 'The counts use the original outlines. The map now splits some groves into smaller sites.',
    chartUnit: 'palms on the farm',
    // what-if, not a finding: the need a palm worked out again (RULES.needWhatIf)
    needIfSame: 'The same {n} farms lose the most at every need tried.', needIfDiff: 'The top {n} is not the same at every need tried. The most farms replaced at any one need: {k}.',
    proofIntro: 'We counted palms by hand on {k} {farmsN} in Google Earth, on outlines alone, without seeing the twin’s count, and set the counts against the twin.',
    proofTwice: 'Farms {ids} were counted twice, blind: by two people who did not see each other’s count. The table shows the average of the two.',
    proofNone: 'No hand counts yet.',
    colFarm: 'Farm', colTwin: 'In the twin', colHand: 'By hand', colDiff: 'Difference', colPic: 'Picture',
    total: 'All {k} {farmsN}',
    proofFewer: 'In total the twin finds {twin} palms where the hand counts find {hand}: {p}% fewer.',
    proofMore: 'In total the twin finds {twin} palms where the hand counts find {hand}: {p}% more.',
    proofWaterNote: 'Both estimates use satellite data and share a reference for evaporation. Neither measures pumping at a well.',
    gapHigher: 'Ours is {p}% higher.', gapLower: 'Ours is {p}% lower.',
    agree: 'The two maps agree on which areas are wetter (correlation {r}).',
    gapReading: `The gap makes the volume uncertain. Both methods use satellite data and share a reference evaporation source.`,
    lookRulesH: 'How we choose the first check',
    lookIf: {lookUnsure: 'Low coverage', lookLess: `Medium or high coverage, water above need at or below the oasis median of {med}${NB}cm`,
      lookDense: 'Above the median, {dense} palms a hectare or more', lookSparse: 'Above the median, fewer than {dense} palms a hectare'},
    lookAbout: 'Each rule suggests what to check on arrival. The counts show how many farm sites meet each rule.',
    lookNone: 'When there is no positive gap or no estimate, check the meter on site.',
    lookCount: '{n} {farmsN}',
    top: 'Inspection priorities by modeled volume', topRow: 'Farm {id}, {v}, coverage {level}',
    hintClick: 'Click any light or farm for details.', hintTap: 'Tap any light or farm for details.',
    farm: 'Farm {id}', sub: `{n} palms on {ha}${NB}ha`,
    depthL: 'of water a year lost to the air above assumed palm use, estimated.', within: 'No positive difference under this assumption.',
    notMeasured: 'Water estimate unavailable for this site.',
    rLost: 'Lost to the air', rNeed: 'Assumed palm use', rBeyond: 'Above need', eq: 'about {pools} Olympic pools',
    noteFar: 'Fly down to watch the water rise around the palms to that depth, to scale.',
    noteClose: `The water is that deep, to scale: it reaches the {part} of the person standing in it, 1.75${NB}m tall.`,
    noteOver: `The water is that deep, to scale: over the head of the person standing in it, 1.75${NB}m tall.`,
    body: ['ankles', 'knees', 'waist', 'chest', 'shoulders', 'chin'],
    film: 'Watch the 42-second video', story: 'Watch the 3D demo', stop: 'Stop',
    checkFarm: 'On the original outline, the {pic} hand count was {n} palms. The original model counted {ours}.',
    checkPalms: 'On {k} earlier outlines, palm detections differed from hand counts by {p}% on average.',
    checkWater: `Compared with FAO WaPOR on the same farmland in {year}: {ours}${NB}mm a year here, {theirs}${NB}mm in WaPOR.`,
    more: 'Show the sum', less: 'Hide the sum', moreBelow: 'More below', legendMore: 'More about these numbers', legendLess: 'Fewer notes',
    abPicAlt: 'Liwa from above in the depth view: each farm stands as a column as tall as the water it loses to the air above assumed palm use; the lighter and taller, the more.', worst: 'Open the first inspection site', view: 'View',
    fly: 'Fly down to the palms', back: 'Back up to the farms', close: 'Close', lang: 'عربي', north: 'Point north',
    noData: 'The farm map didn’t load. Reload or use the inspection planner.', sample: 'Test data: these are not real palms.',
    mapOffline: '3D is unavailable. Field checks and visit plans still work.',
    credits: [`Palms: CHMv2 1${NB}m canopy height map by Meta and WRI <span class="nw">(CC BY 4.0)</span>, made from pictures taken <span class="nw">{years}</span>. Farms planted since then and young palms under 3${NB}m are not counted.`,
      'Water: <span class="nw">Landsat 8/9</span> heat and greenness, <span class="nw">FAO WaPOR</span>. Terrain: <span class="nw">AWS Terrain Tiles</span>, heights ×{x}',
      'Picture: <a class="nw" href="https://s2maps.eu">Sentinel-2 cloudless 2024</a> by <span class="nw">EOX IT Services</span> (contains modified Copernicus Sentinel data)'],
    creditsNoYears: `Palms: CHMv2 1${NB}m canopy height map by Meta and WRI <span class="nw">(CC BY 4.0)</span>. Newer farms and young palms under 3${NB}m are not counted.`,
    creditShort: `Palms: Meta and WRI <span class="nw">(CC BY 4.0)</span>. Picture: <a class="nw" href="https://s2maps.eu">Sentinel-2 cloudless 2024</a> by <span class="nw">EOX IT Services</span> (contains modified Copernicus Sentinel data). Water: Landsat, <span class="nw">FAO WaPOR</span>. Terrain: AWS, <span class="nw">heights ×{x}</span>.`,
    sourcesOpen: 'All sources', sourcesClose: 'Hide sources', sourcesBtn: 'Sources', showDetails: 'Show details', hideDetails: 'Hide details'},
  ar: {
    issueZone: 'أين تأكّدت من المشكلة؟', zoneUnknown: 'لم يُسجّل المكان',
    zoneInside: 'داخل المنطقة المحدّدة لعام 2025', zoneElse: 'في مكان آخر من الموقع',
    zoneResults: 'فحوص بتوجيه الخريطة ضمن حدود مؤكّدة ({n}) · مشكلة داخل المنطقة المحدّدة {inside} · خارجها {other} · مكان غير مسجّل {unknown} · بلا مشكلة {clear}',
    fieldFilm: 'عرض ميداني · 53 ث', filmLabel: 'شاهد العرض الميداني بالإنجليزية في 53 ثانية',
    shortMap: 'استكشف الخريطة', shortTour: 'جولة ثلاثية الأبعاد',
    pairTitle: "قارن المزارع",
    pairStory: "قارن مزرعتَي المثال",
    pairExample: "مثال · المزرعتان {a} و{b}",
    pairLead: "قارن فقد المياه في الهواء لكل هكتار. قد تفقد المزرعة الأكبر مياهاً أكثر لمجرّد اتّساع مساحتها.",
    pairA: "المزرعة الأولى",
    pairB: "المزرعة الثانية",
    pairMatch: "اختر مزرعة مماثلة في كثافة النخيل",
    pairMatched: "المزرعة {b} هي الأقرب إلى المزرعة {a} في عدد النخيل المحتمل لكل هكتار بين المواقع المكتملة البيانات المائية.",
    pairScale: "المقياس نفسه والشمال إلى الأعلى. المربعات الأفتح تشير إلى فقد أكبر للمياه في الهواء عام {year}.",
    pairOutline: "المقياس نفسه والشمال إلى الأعلى. تتوفر الحدود التقديرية فقط لهذه المقارنة.",
    pairWater: "الفقد في الهواء لكل هكتار (م³/هكتار)",
    pairRatio: 'بلغ فقد المياه المقدّر في الهواء لكل هكتار في المزرعة {high} ما يعادل {ratio} ضعف قيمته في المزرعة {low} عام {year}.',
    pairHigh: "في عام {year}، تجاوز فقد المياه المقدّر في الهواء لكل هكتار في المزرعة {high} نظيره في المزرعة {low} بمقدار {diff} م³.",
    pairEqual: "تتساوى تقديرات الفقد لكل هكتار في المزرعتين عند هذه الدقّة.",
    pairNoData: "بيانات المياه غير مكتملة لإحدى المزرعتين على الأقل. قارن الحدود وكثافة النخيل فقط.",
    pairTotal: "إجمالي الفقد في الهواء (م³)",
    pairArea: "المساحة المقدّرة (هكتار)",
    pairDensity: "النخيل المحتمل لكل هكتار",
    pairGap: "الفجوة المقدّرة (م³)",
    pairPalms: "عدد النخيل المحتمل",
    pairUse: "الاستهلاك المفترض بمعدل {need} م³ لكل نخلة (م³)",
    pairCheck: "افحص المزرعة {id}",
    pairReason: "تقديرات فضائية للتبخّر ونتح النبات. لا تقيس الضخّ أو منسوب المياه الجوفية أو الهدر. تحقّق مع المزارع من المحاصيل والتربة وغسل الأملاح.",
    pairHow: "كيف تقرأ المقارنة؟",
    pairMethod: "نقسم حجم المياه السنوي المقدّر على مساحة المزرعة بالهكتار. لحساب الفجوة نطرح احتياجاً مفترضاً قدره {need} م³ لكل نخلة محتملة من الإجمالي. لا تكفي كثافة النخيل المتقاربة لإثبات تماثل ظروف الزراعة.",
    pairCopy: "انسخ رابط المقارنة",
    pairCopied: "تم نسخ الرابط",
    pairSwitch: "اختر مزرعتين مختلفتين من الخريطة.",
    pairInvalid: "هذه المقارنة غير متاحة. اختر مزرعتين أخريين.",
    pairWhy: "لماذا نقارن مزرعتين؟",
    reviewH: "جرّب شخصان البحث عن المزارع",
    managerH: "مدير مزرعة في الظفرة",
    managerTest: "استخدم المدير صور الأقمار الصناعية لمقارنة مزرعته بأخرى وتعرّف إلى الخطر على المياه الجوفية. لذلك أضفنا خريطتين متجاورتين بمقياس واحد ومقارنة لكل هكتار.",
    reviewerH: "مراجع زراعي",
    reviewerTest: "قال المراجع الثاني إن الصفحة شرحت الغرض بوضوح وإن الواجهة سهلة الاستخدام. دفعنا تحفّظه على اعتبار التبخّر هدراً إلى الفصل بين التقديرات والمشاهدات.",
    reviewNotes: "ملاحظات المستخدمين وسجلّ التعديلات",
    reviewQualifier: "رأى المدير أن تقدير المياه قريب من رقمه. لا تتوفّر قراءات عدّاد متطابقة للتحقّق من انطباعه.",
    operations: 'كيف نجري التجربة الميدانية؟',
    running: 'ينسّق المشرف دخول المزارع ويزوّد كل مفتش بقائمة الفحص نفسها دون ترتيب للأولوية. يؤكّد المزارع الحدود والمحاصيل وأي إجراء اتّخذه. يجمع المنسّق النتائج على جهاز واحد. قارن عدد المشكلات المؤكّدة لكل زيارة ثم راجع تغيّر قراءات العدّاد.',
    upkeep: 'يحدّث المسؤول بيانات المسح عند توفّر المدخلات السنوية الجديدة. تخضع صور الخريطة ثلاثية الأبعاد لشروط الاستخدام غير التجاري. يتطلب التشغيل التجاري ميزانية للاستضافة والصور أيضاً.',
    costGo: "قدّر الوقت والتكلفة",
    costH: "ما عدد الزيارات التي تسمح بها الميزانية؟",
    costLead: "يختار مدير المزرعة المواقع ويفحصها فريق ميداني مع المزارعين. يؤكّد المزارعون الإصلاحات ويقرؤون عدّاد البئر. تعمل الخريطة على الهاتف بلا اشتراك أو حسّاسات جديدة.",
    costSample: "تكاليف افتراضية بالدرهم. أدخل أرقام فريقك واحسب وقت التنقل ضمن مدّة الزيارة.",
    costMin: "دقائق لكل موقع",
    costRate: "تكلفة الفريق في الساعة",
    costFuel: "تكلفة التنقّل لكل موقع",
    costBase: "تكلفة التجهيز لمرة واحدة",
    costBudget: "الميزانية المتاحة (درهم)",
    costPlan: "خطة الزيارات",
    costN: "المواقع",
    costTime: "الساعات",
    costAED: "درهم",
    costChosen: "القائمة الحالية",
    costSize: "الأكبر أولاً لنفس التغطية المستهدفة",
    costTrial: "اختبار طرق الترتيب دون تكرار",
    costFoot: "تشمل كل خطة التجهيز مرة واحدة. الهدف تغطية الحصة نفسها من الفجوة المقدّرة. لا تشمل التكاليف الإصلاحات أو العدّادات الجديدة أو زيارات المتابعة.",
    costFit: "خطّط لـ {n} زيارة",
    costFits: "تكفي الميزانية لفحص {n} من أصل {max} موقعاً بفجوة موجبة.",
    costLow: "لا تكفي الميزانية للتجهيز وزيارة واحدة.",
    costError: "أدخل أعداداً صحيحة من 0 إلى 1,000,000 ومدّة من دقيقة واحدة إلى 1,440 دقيقة لكل موقع.",
    costReset: "استعد التكاليف الافتراضية",
    costPilot: "اطبع قائمة الفحص دون ترتيب",
    fieldTry: 'جرّب الفحص الميداني', fieldHeading: 'الفحص الميداني', fieldUnit: 'هكتار',
    selectField: 'تغيير المزرعة',
    fieldMissing: 'تعذّر تحميل المزرعة. تحقّق من رقمها على الخريطة أو أعد المحاولة عند الاتصال.',
    fieldRetry: 'إعادة التحميل', fieldSelect: 'اختر مزرعة للبدء', fieldChoose: 'افتح الفحص الميداني',
    fieldFirst: 'ابدأ الفحص في {side}', fieldGeneral: 'افحص الموقع بأكمله',
    fieldSignal: 'في عام {year} تجاوز فقد المياه المقدّر في الهواء في {side} متوسّط المزرعة بنسبة {p}٪. ابدأ بفحص {ha} من أصل {total} هكتاراً.',
    fieldOther: 'لم تُحدّد الخريطة منطقة واضحة لبدء الفحص. تأكّد من الحدود ثم افحص نظام الري مع المزارع.',
    fieldSafety: 'اسأل عن غسل الأملاح قبل تعديل الري. لا تؤكّد قراءات الأقمار الصناعية وجود تسرّب.',
    fieldLegend: 'المربّعات الأفتح تعني فقداً أعلى للمياه في الهواء. الحدود تقديرية والشمال إلى الأعلى.',
    fieldPlain: 'حدود المزرعة تقديرية والشمال إلى الأعلى. لا تستوفي أي منطقة شروط اقتراح الفحص.',
    fieldCompare: 'قارن المناطق', fieldBase: 'فقد المياه المقدّر في الهواء مقارنة بمتوسّط المزرعة',
    fieldValue: 'في {side} يبلغ متوسّط الفقد في {count} خلية {mm} مم سنوياً. متوسّط المزرعة {avg} مم.',
    fieldThin: 'لا توجد خلايا كافية لمقارنة هذه المنطقة بدقّة.', fieldMethod: 'كيف اخترنا منطقة الفحص الأولى؟',
    fieldDensity: 'تستخدم شبكة الـ30 متراً قياسات حرارة تغطّي نحو 100 متر. قارن مناطق واسعة ثم تحقّق من السبب ميدانياً.',
    fieldMark: 'تحقّق من موقعي', fieldPrivateFix: 'تحقّق لمرة واحدة على هذا الجهاز. لا يظهر موقعك في التقرير.',
    fieldAccuracy: 'دقّة الموقع المعلنة ±{m} م.', fieldUncertain: 'يتقاطع نطاق دقّة الموقع مع الحدود. تأكّد من مكانك ميدانياً.',
    fieldInside: 'يبدو أنّك داخل منطقة الفحص الأولى المقترحة.',
    fieldElse: 'يبدو أنّك داخل المزرعة وخارج منطقة الفحص الأولى المقترحة.',
    fieldInPlot: 'يبدو أنّك داخل حدود المزرعة المرسومة.', fieldOutside: 'أنت خارج الحدود المرسومة. تأكّد من رقم المزرعة على الخريطة.',
    fieldDenied: 'تعذّر تحديد الموقع. لا يزال بإمكانك مقارنة الخريطة بالمزرعة وتسجيل الزيارة.',
    fieldClear: 'امسح الموقع', fieldJump: 'سجّل هذه الزيارة', fieldPrintMap: 'اطبع الخريطة أو احفظها بصيغة PDF',
    fieldCentre: 'مركز الموقع على الخريطة (خط العرض، خط الطول)',
    fieldBlank: 'عدّاد البئر نفسه (م³) · سجّل التاريخ والقراءة قبل الزيارة ويومها وبعدها.',
    fieldFindings: 'تأكّد من الحدود. سجّل أي مشكلة ومكانها والإجراء المتخذ وأي تغيّر في الظروف.',
    fieldNoMatch: 'رقم المزرعة غير متاح. اختر مزرعة من القائمة.',
    fieldPoint: 'سجّل قراءة عدّاد البئر نفسه قبل الإصلاح ويومه وبعده. دوّن ما أصلحته وما إذا تغيّرت الظروف.',
    fieldStepOne: 'ما الذي تفحصه؟', fieldAttribution: 'البيانات والمنهجية', fieldEstimate: 'الإطار الذهبي يحدّد المنطقة المختارة. المربّعات الأفتح تعني فقداً أعلى والشمال إلى الأعلى.',
    invalidCoords: 'أدخل خط العرض ثم خط الطول بالدرجات العشرية مثل 23.125, 53.790.',
    fieldStepTwo: 'ما الذي تقيسه؟', fieldWait: 'جارٍ تحميل خريطة المزرعة…',
    exportShape: 'نزّل الحدود (GeoJSON)', exportPlan: 'نزّل مواقع الأولوية (GeoJSON)',
    shapeQuestion: 'هل يغيّر رسم الحدود البساتين التي نزورها؟',
    shapeFinding: 'من أصل {selected} نخلة محتملة في قائمة الأولويات، تبقى {shared} نخلة في القائمة عند دمج البساتين التي تربطها صفوف ضيقة.',
    shapeMethod: 'باستخدام بيانات الأقمار الصناعية نفسها وميزانية قدرها {n} زيارات، قارنّا {separate} موقعاً مع {joined} مجموعة أكبر. يختبر ذلك تغيّر القائمة ويبقى تأكيد الحدود مع المزارع ضرورياً.',
    shapeLink: 'شاهد التقسيم عند المزرعة {id}', siteMore: 'تفاصيل الموقع', siteLess: 'أخفِ التفاصيل',
    inspectShape: 'تحقّق من الحدود', shapeLabel: 'المزرعة {id} · الشمال في الأعلى',
    shapeNote: 'النقاط الذهبية تبيّن النخيل المحتمل في هذا الموقع. اختر حدود موقع آخر لفحصه.',
    shapeSolo: 'النقاط الذهبية تبيّن النخيل المحتمل. تأكّد من الحدود مع المزارع.',
    shapeSplit: 'قسّم النموذج هذا البستان إلى {n} كتل زراعية عند الصفوف الضيقة. تأكد من التقسيم مع المزارع.',
    shapeContour: 'تتبع الحدود نمط الزراعة. تأكّد من حدود الملكية في الميدان.',
    shapeRectangle: 'توحي الصفوف الخارجية بقطعة مستطيلة. تأكّد من حدود الملكية في الميدان.',
    neighbors: 'المواقع المجاورة', boundary: 'هل تطابق الحدود القطعة المرويّة؟',
    unchecked: 'لم يتم التحقّق', matches: 'تطابق القطعة', merged: 'تشمل قطعاً أخرى',
    split: 'تستبعد جزءاً من القطعة', shifted: 'الحدود في غير موضعها',
    markShape: 'سجّل نتيجة التحقّق من الحدود', boundaryWarning: 'تحقّق من الحدود قبل استخدام تقدير المياه. أضف التصحيح إلى ملاحظاتك.',
    flagged: 'عدد المواقع التي تحتاج حدودها إلى مراجعة {n}. تُستبعد زياراتها من مقارنة النتائج.',
    coverageLine: 'تغطّي خريطة المياه {n} موقعاً بالكامل من أصل {all}. تقتصر المقارنة على هذه المواقع.',
    unranked: 'تغطية المياه للمزرعة {id} غير مكتملة، لذا استُبعدت من القائمتين.',
    pointNoWater: 'لا تغطّي خريطة المياه هذا الموقع.',
    pointName: 'نخلة محتملة P{id}', pointHeight: 'ارتفاع التاج {h} م · {years}',
    picked: 'P{id} · ارتفاع التاج {h} م', pointLocation: 'شارك موقع النقطة', pointZoom: 'قرّب هذه النقطة',
    pointBack: 'اعرض البساتين المحيطة', pointNearest: 'افتح المزرعة {id} · تبعد حدودها {d}',
    pointSingle: 'نقطة منفردة', pointGroup: 'عدد النخيل المحتمل في هذه المجموعة {n}',
    pointOutside: 'خارج حدود المزارع المرسومة',
    pointRule: 'نرسم حدود المزرعة إذا ضمّت المجموعة {minimum} نخلة محتملة على الأقل. هذه المجموعة أصغر، فلا نحسب لها إجمالي المياه أو ترتيباً للزيارة.',
    pointNoGroup: 'لم تُرسم حدود مزرعة هنا. تحقّق ميدانياً من المزروعات ومساحتها قبل تقدير استهلاك المياه.',
    pointCell: 'الفقد المقدّر للمياه في الهواء عام {year}', pointMm: '{mm} مم في الخلية المحيطة',
    pointLimit: 'يشمل التقدير النباتات والتربة في خلية عرضها 30 م. تُقاس الحرارة بدقة 100 م، فلا يمكن تحديد استهلاك نخلة واحدة.',
    pointZero: 'قد تعكس القيمة الصفرية وجود تربة مكشوفة في الخلية. ولا تعني أن النخلة لم تستخدم المياه.',
    pointCheck: 'تحقّق ممّا إذا كانت هذه الأشجار جزءاً من قطعة أرض مرويّة أكبر.',
    pointMissing: 'لا توجد نقطة بهذا الرقم. جرّب رقماً من P1 إلى P{max}.',
    pointHint: 'اختر أي نقطة ضوء لفحصها. عدد النقاط خارج حدود المزارع المرسومة {n}.',
    annual: 'الفقد المقدّر في الهواء · {year}', annualGap: 'فجوة المياه المقدّرة',
    zeroAction: 'قارن قراءة العدّاد بسجلّات الري الأخيرة.',
    zeroReason: 'الفقد المقدّر ضمن حاجة النخيل المفترضة. لا يكفي ذلك وحده لإثبات كفاءة الري.',
    missingAction: 'تحقّق من الحدود والعدّاد في الموقع.', missingReason: 'لا تغطّي خريطة المياه الموقع بالكامل، لذلك لا يُحسب له مجموع أو ترتيب.',
    whyLess: 'فجوة للهكتار أصغر ممّا في كثير من المواقع المجاورة',
    previewOpen: 'افتح المزرعة {id} على الخريطة ثلاثية الأبعاد', previewInfo: '{n} نخلة محتملة · {area} هكتار',
    previewGap: 'فجوة المياه المقدّرة {v} م³', previewNone: 'لا يتوفّر تقدير للمياه', previewLabel: 'اختر موقعاً على الخريطة لمعرفة ما تفحصه أولاً.',
    previewSearch: 'اختر مزرعة برقمها على الخريطة', previewReset: 'عُد إلى المثال',
    budget: 'كم موقعاً تستطيع زيارته؟', fewer: 'احذف زيارة واحدة', extra: 'أضف زيارة واحدة',
    compare: 'تغطّي المواقع المختارة ({n}) <b>{share}%</b> من فجوة المياه المقدّرة.',
    compareOne: 'يمثّل الموقع الأول <b>{share}%</b> من فجوة المياه المقدّرة.',
    equalVisits: 'لبلوغ هذه النسبة عند البدء بأكبر المزارع، يلزم إجراء {count} زيارة.',
    sameVisits: 'تصل الطريقتان إلى هذه النسبة بالعدد نفسه من الزيارات.',
    modelScope: 'بلغت حصة المواقع المختارة {volume} من أصل {total} م³ في نموذج {year}. لم يُثبت أي توفير للمياه.',
    markedIn: 'المزرعة {id} ضمن القائمة.', markedOut: 'المزرعة {id} خارج القائمة.',
    gapDefinition: 'الفجوة هي ما تفقده النباتات والتربة من مياه في الهواء فوق افتراض {need} م³ سنوياً لكل نخلة مرصودة. نجمع التقديرات الموجبة فقط.',
    compareNote: 'الترتيب حسب الفجوة يغطّي أكبر حصة منها بحكم طريقة الحساب. قد تكشف الزيارة محصولاً آخر أو خطأ في العدّ أو مشكلة فعلية في الري. إثبات التوفير يتطلب قياسات متابعة.',
    byModel: 'توأم ليوا', byArea: 'المزارع الأكبر أولاً', byChance: 'متوسط الاختيار العشوائي',
    shareLabel: 'الحصة من إجمالي فجوة المياه المقدّرة', switchMap: 'مقارنة قوائم الزيارات',
    planIntro: 'قد يرفع الضخّ المفرط ملوحة مياه الآبار. يحدّد توأم ليوا أين تفحص الري في مزارع نخيل الظفرة ببيانات الأقمار الصناعية. خطّط لزياراتك بين {all} موقعاً وقارن قراءات عدّاد البئر قبل الإصلاح وبعده.',
    reach: 'حصّة الفقد المقدّر فوق حاجة النخيل التي تغطّيها <b>{visits}</b>',
    planAction: 'خطّط للزيارات', exploreMap: 'استكشف الخريطة',
    findIntro: 'أدخل رقم الخريطة أو اسم المكان أو خط العرض وخط الطول. قارن مزرعتك بغيرها وافحص خطوط الري وسجّل كمّية المياه التي تضخّها.',
    findExample: 'جرّب مثال المزرعة {id}', findBack: 'رجوع', locate: 'استخدم موقعي',
    findAgain: 'ابحث عن مزرعة أخرى', farmPlan: 'خطّط لزيارات في أنحاء ليوا',
    examplePair: 'مساحة المزرعة {first} هي {small} هكتار وفجوتها المقدّرة {high} م³. مساحة المزرعة {second} هي {large} هكتار وفجوتها {low} م³. تظهر الثانية فقط في قائمة المساحة.',
    areaLink: 'قارن بالمزرعة {id}',
    fieldPrint: 'اطبع استمارة موحّدة دون ترتيب بالأولوية', fieldTitle: 'توأم ليوا · المقارنة الميدانية',
    fieldCheck: 'تحقّق من الحدود والمحاصيل والري وغسل الأملاح. دوّن وجود مشكلة أو عدمها أو الحاجة للمتابعة. عند الإصلاح سجّل الإجراء وقراءات مؤرّخة لعدّاد البئر نفسه قبل الزيارة ويومها وبعدها. قارن الطقس والمحاصيل والمساحة والملوحة.',
    fieldPrompt: 'التاريخ وتأكيد الحدود والنتيجة والإجراء وقراءات عدّاد البئر (م³)',
    gapPlan: 'خذ قائمة الأولويات إلى الميدان', caseStart: 'الفحص الأول للمزرعة {id}.',
    visitCount: '{n} {unit}', visitSingle: 'زيارة واحدة',
    prioritize: 'لماذا المزرعة {id}؟',
    priority: 'ترتيبها {rank} حسب فجوة المياه المقدّرة و{size} حسب المساحة.',
    consistent: 'تحتل المزرعة {id} المرتبة {rank} حسب فجوة المياه في جميع السيناريوهات ({tests})، من {lo} إلى {hi} م³ للنخلة سنوياً.',
    varying: 'تظهر المزرعة {id} في القائمة في {kept} من أصل {tests} سيناريوهات، من {lo} إلى {hi} م³ للنخلة سنوياً.',
    retained: 'المواقع التي تبقى في القائمة في جميع سيناريوهات استهلاك النخيل ({tests}) · {kept} من أصل {n}',
    testOne: 'يحتفظ هذا الموقع بالمرتبة الأولى في {kept} من أصل {tests} سيناريوهات.',
    checkAssumptions: 'اطّلع على الافتراضات الخمسة',
    tourStart: 'أيّ المزارع نزور أولاً؟',
    tourSites: 'قد يرفع الضخّ المفرط ملوحة مياه الآبار. أمامك {visits} لتفحّص {all} موقعاً في ليوا. خطّط لفحص الري على خريطة الأقمار الصناعية. كل ضوء يمثّل نخلة محتملة.',
    tourPlan: 'افحص مواقع تمثّل {share}٪ من الفجوة المقدّرة',
    tourGap: 'تغطّي أكبر المزارع {area}٪. يرتّب توأم ليوا المواقع حسب الفقد في الهواء فوق حاجة مفترضة تبلغ {need} م³ للنخلة سنوياً.',
    tourFarm: 'لماذا اخترنا المزرعة {id} مثالاً؟',
    tourCase: 'تأتي المزرعة {id} في المرتبة {size} بالمساحة و{rank} بفجوة المياه. يُقدّر الفقد فوق حاجة النخيل بنحو {volume} م³ سنوياً.',
    tourStable: 'تبقى المزرعة في القائمة في {kept} من أصل {tests} افتراضات لاستهلاك النخيل.',
    tourDepth: 'عمق {depth} سم في المزرعة {id}',
    tourScale: 'هذا عمق الفجوة السنوية لو وُزّعت على الموقع. قد يكون السبب محاصيل أخرى أو تربة مبلّلة أو تسرّباً. الخطوة التالية هي الفحص الميداني.',
    tourField: 'عند زيارة المزرعة {id}',
    tourVerify: 'اسأل عن غسل الأملاح قبل تغيير الري. إذا أصلحت تسرّباً، فقارن متوسّط الضخّ اليومي من عدّاد البئر نفسه قبل الإصلاح وبعده.',
    tourPlanLink: 'أعدّ استمارة الزيارة', tourInspect: 'افتح سجلّ الفحص',
    tourNext: 'التالي', tourPause: 'إيقاف مؤقت', tourPlay: 'متابعة', tourExit: 'استكشف الخريطة',
    compareOpen: 'قارن خطط الزيارات', returnPlan: 'العودة إلى خطة الزيارات',
    mapNote: 'المواقع المختارة في ليوا مميّزة على الخريطة. الشمال في الأعلى والحدود تقديرية حسب تجمّعات النخيل المحتمل.',
    areaMap: 'حسب المساحة', modelMap: 'حسب فجوة المياه',
    changeH: 'أيّ الزيارات تتغيّر؟', change: 'تشترك القائمتان في {common} من أصل {n}. ترتيب المزرعة {id} حسب الفجوة {rank} وحسب المساحة {size}.',
    noChange: 'المواقع نفسها في القائمتين، وقد يختلف ترتيب الزيارات.',
    caseLink: 'افحص المزرعة {id}',
    fieldH: 'اختبر القائمة ميدانياً', fieldSummary: 'زُر كل موقع من المواقع الـ{union} في قائمتي المساحة والفجوة مرة واحدة. استخدم الفحوص نفسها واحتسب النتيجة في كل قائمة تضمّ الموقع.',
    fieldWhy: 'أعطِ المفتشين الاستمارة المطبوعة فقط. بعد الزيارات اختر «استمارة ورقية» في كل سجلّ. تأكّد مع المزارع من الحدود والتاريخ والنتيجة. تظهر المقارنة بين طرق الاختيار بعد اكتمال نتائج كل مواقع الاستمارة.',
    byLoss: 'الأعلى في إجمالي الفقد في الهواء أولاً',
    fieldThird: 'اختبر ثلاث طرق لاختيار {n} زيارات بفحص {union} موقعاً مرة واحدة. تشمل الاستمارة المزارع الأكبر مساحة والأعلى في إجمالي الفقد في الهواء والأعلى في الفجوة بعد احتساب حاجة النخيل.',
    paperPrompt: 'استمارة ورقية',
    paperHelp: 'اختر هذا الخيار فقط إذا سجّل المفتش النتيجة قبل الاطّلاع على الترتيب أو توصيات الخريطة.',
    paperProgress: 'الاستمارة الورقية · اكتمل فحص {done} من {n} موقعاً',
    allChecks: 'كل الزيارات في هذه المواقع بما فيها الفحوص الورقية',
    paperOther: 'هذا السجلّ تابع لاستمارة أخرى. تعديل الملاحظات لا يغيّر الاستمارة.',
    fieldRates: 'عدد السجلات التي تشمل قراءات قبل الزيارة وبعدها {done}. انخفض الاستهلاك اليومي في {lower} منها. لا يكفي هذا التغيّر وحده لإثبات التوفير.',
    fieldWells: 'عدد الآبار التي تخدم كلّ منها قطعة واحدة وتتوفّر لها قراءات للفترتين {done}. انخفض الضخّ اليومي بعد الزيارة في {lower} منها.',
    fieldNoWells: 'لا تتوفّر بعد قراءات قبل الزيارة وبعدها لبئر تخدم قطعة واحدة مؤكّدة الحدود.',
    fieldPrivate: 'تظهر هنا النتائج المؤرّخة المسجّلة ذاتياً في هذا المتصفح فقط. تبقى الزيارات التي تتطلب متابعة مفتوحة.',
    fieldEmpty: 'لم تُسجّل زيارات مكتملة لهذه المواقع على هذا الجهاز.',
    fieldTally: 'تم فحص {done} من {n} · رُصدت مشكلة في {issues}',
    fieldBlocked: 'تعذّرت قراءة سجلات الفحص في هذا المتصفح.',
    otherSites: 'أدخل النتائج من الاستمارة المطبوعة',
    printPlan: 'اطبع ورقة الزيارات', printTitle: 'توأم ليوا · خطة الفحص', printLocation: 'خط العرض، خط الطول', printCheck: 'افحص أولاً', printNotes: 'التاريخ والعدّاد (م³) والملاحظات',
    siteId: 'رقم الخريطة', fieldStep: 'سجّل زيارة', sharePlan: 'انسخ رابط الخطة',
    frozen: 'حصّة كلّ قائمة من الفجوة المعدّلة عند تثبيت الزيارات الأصلية وعددها {n}',
    stressH: 'ماذا لو قلّلنا من عدد النخيل وبالغنا في تقدير فقد المياه؟',
    stress: 'عند الجمع بين التغييرين، يبقى في القائمة <b>{both} من أصل {n}</b> مواقع. وتنخفض فجوة المياه المقدّرة في ليوا إلى {v} سنوياً.',
    stressNote: 'ضربنا أعداد النخيل في {a} استناداً إلى العدّ اليدوي، وفقد المياه في {b} استناداً إلى <bdi>FAO WaPOR</bdi>. بتعديل العدد فقط يبقى {trees} من المواقع، وبتعديل تقدير المياه فقط يبقى {water} منها. تختبر السيناريوهات الترتيب ولا تُثبت التوفير.',
    visit: 'سجل الفحص', privateNote: 'سجل واحد لكل موقع يُحفظ في هذا المتصفح فقط. نزّل نسخة قبل مسح بيانات المتصفح.',
    printKey: 'الشمال إلى الأعلى. يوضّح التظليل من أين تبدأ الفحص حين تكفي البيانات.',
    checkSite: 'تحقّق من الحدود والمحاصيل. افحص خطوط الري وراجع جدول الري مع المزارع. اسأله إن كان يحتاج إلى مياه إضافية لغسل الأملاح من التربة.',
    result: 'نتيجة الزيارة', pending: 'بانتظار الزيارة', issue: 'وُجدت مشكلة', clear: 'لم تُرصد مشكلة', revisit: 'تحتاج إلى متابعة',
    date: 'تاريخ الزيارة', notes: 'الملاحظات والإجراء المتّخذ', meter: 'قراءة العدّاد (م³)', follow: 'تاريخ المتابعة', meter2: 'قراءة المتابعة (م³)',
    observation: 'ماذا لاحظت في منطقة الفحص؟', unknown: 'لم أفحص بعد', wetSoil: 'تربة مكشوفة مبلّلة', growth: 'أعشاب أو محاصيل أخرى', equipment: 'تسرّب أو عطل في المعدات', other: 'شيء آخر أو لا شيء غير عادي',
    track: 'تابع قراءات العدّاد', baseline: 'تاريخ سابق (اختياري)', meter0: 'القراءة السابقة (م³)',
    saltFlush: 'أفاد المزارع بأنه يغسل الأملاح',
    promptSource: 'ما الذي دفعك إلى الفحص؟', noSource: 'لم يُسجّل السبب',
    mapPrompt: 'اقتراح من توأم ليوا', otherPrompt: 'فحص دوري أو مشكلة معروفة',
    repair: 'الإجراء يوم الزيارة', unreported: 'لم يُسجّل إجراء', fixedLine: 'إصلاح تسرّب أو عطل في المعدّات', fixedSchedule: 'تصحيح جدول الري',
    conditions: 'هل تشابه الطقس والمحاصيل والمساحة المرويّة والملوحة؟', notChecked: 'لم أتحقّق بعد', comparable: 'نعم، تشابهت في الفترتين', changedConditions: 'لا، تغيّرت الظروف',
    repairH: 'الضخّ بعد الإجراء المسجّل',
    repairEmpty: 'لتقييم الإجراء، أكّد الحدود والمشكلة والإجراء وتشابه الظروف وسجّل ثلاث قراءات مؤرّخة لعدّاد بئر يخدم هذه القطعة فقط.',
    pumpedLess: 'خلال {period} بعد الإجراء، كان حجم الضخّ أقلّ بمقدار {v} م³ ممّا كان سيُضخّ بالمعدّل السابق.',
    pumpedMore: 'خلال {period} بعد الإجراء، كان حجم الضخّ أكبر بمقدار {v} م³ ممّا كان سيُضخّ بالمعدّل السابق.',
    pumpedSame: 'على مدى {period} بعد الإجراء، بقي الضخّ بالمعدّل السابق.',
    repairLimit: 'تستند المقارنة إلى بياناتك ولا تثبت سبب التغيّر.',
    meterSource: 'ماذا يقيس هذا العدّاد؟', unconfirmed: 'مصدر المياه غير مؤكّد',
    wellOnly: 'بئر لهذه القطعة فقط', sharedWell: 'بئر مشتركة بين عدة قطع', otherWater: 'مصدر آخر أو مصادر متعدّدة',
    trackHelp: 'استخدم العدّاد التراكمي نفسه. سجّل قراءة قبل الزيارة وأخرى أثناءها وثالثة بعدها لمقارنة الاستهلاك اليومي.',
    pumpingRates: 'بلغ متوسّط الضخّ من هذه البئر {before} م³ يومياً قبل الزيارة و{after} م³ يومياً بعدها.',
    sharedLimit: 'يشمل هذا العدّاد قطعاً أخرى، فلا يبيّن التغيّر في هذه القطعة وحدها.',
    usage: 'سجّل العدّاد استهلاك {v} م³ بين القراءتين بمتوسط {rate} م³ يومياً.',
    rates: 'بلغ متوسط الاستهلاك اليومي {before} م³ قبل الزيارة و{after} م³ بعدها.',
    lowerRate: 'انخفض الاستهلاك اليومي بنسبة {p}٪.', higherRate: 'ارتفع الاستهلاك اليومي بنسبة {p}٪.', equalRate: 'لم يتغيّر الاستهلاك اليومي.',
    rateLimit: 'تحقّق من تغيّر الطقس والمحاصيل والملوحة قبل ربط الفرق بالإصلاح.',
    invalid: 'أدخل لكل قراءة تاريخاً لا يتجاوز اليوم. رتّب التواريخ تصاعدياً وتأكد من أن قراءة العدّاد لا تنقص. يلزم تاريخ لتسجيل نتيجة الزيارة.',
    localFail: 'التخزين غير متاح. نزّل تقريرك قبل مغادرة الصفحة.',
    report: 'نزّل التقرير', resetVisit: 'امسح السجل', confirmClear: 'هل تريد حذف سجل هذا الموقع من المتصفح؟',
    sourceLine: 'توأم ليوا · حدود تقديرية ونخيل محتمل من Meta وWRI CHMv2 (CC BY 4.0)، {years}. نموذج المياه من لاندسات ووابور، {year}.',
    about: `يستهلك نخيل التمر 60% من المياه الجوفية المستخدمة في الزراعة في إمارة أبوظبي. <a href="https://www.ead.gov.ae/-/media/Project/EAD/EAD/English-EAD-Annual-Report-2025.pdf#page=51">هيئة البيئة – أبوظبي، 2025</a>.`,
    flight: 'في الطريق إلى ليوا…', alt: `{v}${NB}كم فوق الأرض`,
    lead: `نخلة محتملة. جمعنا {inside} منها في <b>{farms}</b> موقعاً زراعياً. في المواقع ذات التغطية الكاملة وعددها {measured}، تبلغ فجوة الفقد السنوي المقدّرة فوق افتراض {need} م³ للنخلة <b>{beyond}</b>.`,
    aboveWhat: `يطرح النموذج استهلاك النخيل المفترض من الفقد المقدّر في الهواء بحد أدنى صفر. تحقّق من المحاصيل الأخرى والملوحة قبل التفكير في تغيير الري.`,
    aboveIncl: `تسهم التربة ونباتات أخرى في ذلك. لم تُقَس كميات الضخ أو الهدر أو التوفير.`,
    leadDry: `نخلة محتملة، منها {inside} في {farms} مزرعة تقديرية. لا بيانات مياه بعد.`,
    m3: 'م³', million: `{v}${NB}مليون${NB}م³`, mm: 'مم', cm: 'سم', m: 'م', km: 'كم',
    mPalms: 'النخيل', mWater: 'المياه', mPalmsKey: 'النخيل (المفتاح 1)', mWaterKey: 'المياه (المفتاح 2)', mDepth: 'العمق', mDepthKey: 'العمق (المفتاح 3)',
    keyHeight: `الارتفاعات ليست بمقياس حقيقي: كل 1${NB}سم من الماء${NB}=${NB}{n}${NB}م من العمود.`,
    legendPalms: 'كل نقطة ضوء نخلة محتملة، عند قمة تاجها.',
    whatLost: `نقدّر بخار الماء من التربة والنباتات باستخدام حرارة السطح. لا يمكن قياس الري والصرف وغسل الأملاح والتسربات كلّاً على حدة هنا.`,
    keyColour: `كل درجة أفتح: 30${NB}سم إضافية سنوياً من المياه المفقودة في الهواء فوق الحاجة.`,
    keyDepth: `العمق: تلك المياه موزعةً على المزرعة؛ و30${NB}سم على هكتار واحد تساوي 3,000${NB}م³.`,
    needRule: `الحاجة: {need}${NB}م³ لكل نخلة سنوياً، وهي واحدة لكل نخلة مهما كان عمرها أو حجمها.`,
    conf: 'التغطية — {level}', confLevel: ['منخفضة', 'متوسطة', 'عالية'],
    confRule: `تعتمد التغطية على المساحة وخلايا 30 م الصالحة. العالية تتطلب {hHa} هكتارات و{hP} خلية، والمتوسطة {mHa} هكتار و{mP} خلية. العينات الأصغر أو الناقصة تغطيتها منخفضة. دقة الحرارة 100 م والتغطية لا تثبت صحة التقدير.`,
    lookSparse: 'نخيل قليل مقابل المياه المفقودة: افحص أولاً التبخر من التربة والأعشاب والنباتات الأخرى.',
    lookDense: 'نخيل كثير ومياه كثيرة: افحص أولاً جدول الري والتسربات.',
    lookUnsure: 'تقديرنا أقل يقيناً هنا: تحقّق في الموقع أولاً.',
    lookLess: 'تفقد مياهاً أقل مما تفقده معظم مزارع ليوا.',
    lookRule: `دعوة إلى البحث، لا نتيجة. القاعدة: التغطية المنخفضة تعني التحقق في الموقع أولاً؛ وإلا تُقارَن المياه فوق الحاجة بوسيط الواحة، {med}${NB}سم (هنا {cm}${NB}سم)، وفوقه تُعدّ {dense} نخلة أو أكثر في الهكتار كثافة عالية (هنا {d}).`,
    whatIf: `مثال توضيحي. حصة <b class="num">{x}%</b> من الفرق المقدّر تعادل`,
    whatIfAria: 'نسبة من الحجم المقدّر',
    whatIfSaved: `<b>{v}</b> سنوياً، نحو <b>{pools}</b> {poolsN}. لم يتم التحقق من أي توفير.`,
    whatIfConf: `الحصص حسب التغطية — عالية {h}%، متوسطة {m}%، منخفضة {l}%.`,
    oman: 'أفادت تجارب في عُمان بتوفير يصل إلى 40% عند التحول من الري بالفوّارات إلى الري بالتنقيط تحت السطحي، دون نقص في الثمار.',
    omanSrc: 'تجربة ميدانية مستقلة في عُمان · <a href="https://repo.mel.cgiar.org/items/38632fc0-553f-4f6c-ba1b-73e8de8183cd"><bdi>Al Wahaibi et al. (2018)</bdi></a>',
    navLabel: 'الصفحات', navMap: 'الخريطة', navOverview: 'ما هو؟', navHow: 'كيف يعمل', navProof: 'الإثبات', navAct: 'خطّة الزيارات',
    overviewH: 'ما هو توأم ليوا؟',
    exampleLabel: 'مثال · المزرعة {id}', seeExample: 'شاهد مثال المزرعة {id}',
    overviewExample: 'يساعد توأم ليوا مزارعي النخيل على حماية المياه الجوفية في الظفرة. قارن فقد المياه لكل هكتار وحدّد أين تفحص الري وخطّط للزيارات ضمن ميزانيتك. نستخدم المزرعة {id} مثالاً.',
    overviewLead: 'توأم ليوا خريطة ثلاثية الأبعاد وأداة لتخطيط الزيارات إلى مزارع نخيل ليوا. يعرف المزارع أين يبدأ فحص الري، وتحصل الفرق الميدانية على قائمة أولويات واستمارة فحص قابلة للطباعة.',
    overviewProblem: 'نقارن ما تفقده النباتات والتربة من مياه في الهواء باحتياجات النخيل المتوقّعة. تدلّ الفجوة الكبيرة الفريق على مكان يبدأ فيه الفحص.',
    navImpact: 'الأثر', impactLink: 'أثرنا على المياه',
    impactH: 'حماية مياه الظفرة وطبيعتها',
    managerLink: 'كيف تساعد الخريطة في الفحوصات الدورية؟',
    managerQuote: '«سيساعدني هذا على تسريع الفحوصات الدورية ومعرفة أين أفقد المياه فعلاً»',
    managerAttribution: 'مدير مزرعة يصف الفائدة المتوقعة من النموذج الأوّلي (ترجمة عن الإنجليزية)',
    scopeH: 'ما مساحة الأرض التي يبدأ المزارع بفحصها؟',
    scopeCoverage: 'يقترح نموذج 2025 منطقة لبدء الفحص في <b>{n} من أصل {of} موقعاً</b> مكتمل البيانات. تبلغ مساحة مناطق الفحص الأولى <b>{first} من أصل {whole} هكتاراً</b>، أي <b>{share}٪</b> من المساحة المرسومة لهذه المواقع الـ{n}.',
    laterH: 'ماذا أظهرت صور 2026؟',
    laterTest: 'قد يبرّد التبخّر سطح الأرض. فحصنا أربع صور لاحقة من لاندسات للمواقع الـ{total} التي حدّدها نموذج 2025. في كم موقعاً اختارت كل طريقة المنطقة الأبرد في ثلاثة تواريخ على الأقل؟',
    laterModel: 'اقتراح 2025', laterArea: 'المنطقة الأكبر', laterDense: 'أعلى كثافة نخيل',
    laterStrict: 'اشترط فارق نصف درجة مئوية للطرق الثلاث',
    laterHalf: 'يشير الخط أسفل الرقم إلى منطقة أبرد من كل منطقة مؤهّلة أخرى بنصف درجة مئوية على الأقل.',
    laterScope: 'الأزرق يبيّن أين تبدأ الفحص. الذهبي يبيّن اقتراحاً من 2025 يستدعي فحص الموقع بأكمله. الشمال إلى الأعلى ولكل مزرعة مقياس رسم خاص.',
    laterLimit: 'لم تتوفّر قراءات كافية لموقع واحد. مع زيادة الفارق المطلوب تتراجع نتيجة توأم ليوا من {hits} إلى {clear} من أصل {n}.',
    laterExplain: 'قد يفسّر الظلّ أو المحاصيل أو التربة انخفاض الحرارة أيضاً. لا تؤكّد الصور وجود تسرّب ولا تقيس حجم الضخّ.',
    laterMore: 'كيف قارنّا المناطق؟',
    laterRules: 'قارنّا المناطق المؤهّلة داخل كل مزرعة بحسب الفقد المقدّر في الهواء والمساحة وعدد النخيل المرصود في الهكتار. استبعدنا موقعين من اختبار الخضرة لنقص التغطية. لا نحتسب التعادل بعد التقريب. استخدمنا فارق نصف درجة لاختبار حساسية النتيجة. يقيس لاندسات الحرارة على نطاق يقارب 100 متر، لذلك قد تتداخل القراءات بين المناطق المتجاورة.',
    laterGreen: 'في أربع صور أخرى من سنتينل 2، كانت المنطقة المقترحة الأكثر خضرة ثلاث مرّات على الأقل في {hits} من أصل {n} موقعاً. يشير ارتفاع مؤشر NDVI عادة إلى زيادة الغطاء النباتي الأخضر. لا يثبت أيّ من الاختبارين صحّة ترتيب الزيارات أو توفير المياه.',
    laterSources: 'لاندسات من هيئة المسح الجيولوجي الأمريكية · تتضمّن بيانات كوبرنيكوس سنتينل معدّلة لعام 2026',
    laterMethod: 'راجع البيانات والمنهجية', laterOpen: 'قارن المنطقة ببيانات 2026', laterCases: 'قارن بين حالة تطابق وحالة اختلاف في 2026',
    laterMiss: 'شاهد الاختلاف في المزرعة 259', laterBack: 'عُد إلى المزرعة 53',
    laterHeat: 'حرارة السطح (°م)', laterNDVI: 'الخضرة', laterChoice: 'اختر قياس القمر الاصطناعي',
    laterCount: 'في 2026 كانت منطقة {side} الأبرد في {hits} من أصل 4 تواريخ، وبلغ الفارق نصف درجة مئوية أو أكثر في {clear} منها.',
    laterFew: 'في 2026 كانت منطقة {side} الأبرد في {hits} من أصل 4 تواريخ.',
    laterMap: 'في {year} تجاوز الفقد المقدّر في الهواء في {side} المتوسّط بنسبة {p}٪. تغطّي القراءات الحرارية نحو 100 متر.',
    laterWider: 'افحص الموقع بأكمله. لم يتكرّر نمط 2025 بانتظام.',
    laterSmall: 'قد تعكس الفروق الصغيرة حدود دقّة المستشعر. قارن الغطاء الأرضي وخطوط الريّ على الجانبين.',
    laterCompare: 'قارن المحاصيل والظلّ وخطوط الريّ قبل استخلاص النتائج.',
    laterMissing: 'قراءات 2026 الواضحة غير كافية. افحص الموقع بأكمله.',
    laterSummary: 'في 2026 كانت منطقة {side} الأكثر خضرة في {hits} من أصل 4 تواريخ. قد تفسّر كثافة النبات أيضاً زيادة فقد المياه.',
    laterCloud: 'التغطية ناقصة. استبعدنا هذا الموقع من مقارنة الخضرة.',
    laterHead: '{farm} · حدّدنا منطقة {side} في 2025',
    laterHeatKey: 'متوسّط حرارة السطح بالدرجة المئوية. يشير الخط أسفل الرقم إلى المنطقة الأبرد في ذلك التاريخ.',
    laterGreenKey: 'متوسّط مؤشر الغطاء النباتي (NDVI). يشير الخط أسفل الرقم إلى المنطقة الأكثر خضرة في ذلك التاريخ.',
    laterKey: 'الصفّ الأزرق هو اقتراح 2025. لا نضع خطاً عند التعادل أو نقص البيانات. تعني الشرطة أن عدد الخلايا الصالحة غير كافٍ.',
    laterPlot: 'في {year} تجاوز فقد المياه المقدّر في الهواء في {side} متوسّط المزرعة بنسبة {p}٪. تشمل المنطقة الملوّنة {ha} من أصل {total} هكتاراً.',
    laterStop: 'افحص الموقع بأكمله قبل اختيار منطقة.',
    laterMark: 'يشير الأزرق الفاتح إلى جهة {side} التي حدّدناها في 2025. افحص الموقع بأكمله.',
    laterLink: 'اطّلع على قراءات 2026',
    laterUnavailable: 'تعذّر تحميل قراءات 2026. أعد تحميل الصفحة للمحاولة مجدّداً. لا تزال اقتراحات 2025 متاحة أعلاه.',
    scopeHint: 'اختر مزرعة. يبيّن اللون الأزرق أين تبدأ الفحص. الشمال إلى الأعلى ولكل مزرعة مقياس رسم خاص.',
    chooseFocus: 'اختر مزرعة',
    focusNote: 'ابدأ في {side} بفحص {first} من أصل {whole} هكتاراً. في عام {year} تجاوز فقد المياه المقدّر في الهواء هناك متوسط المزرعة {id} بنسبة {p}٪.',
    scopeEligible: 'نشترط فجوة مياه موجبة في النموذج وتغطية كاملة للمياه ومساحة لا تقلّ عن {ha} هكتارات و{pixels} خلية على الأقل.',
    scopeMethod: 'كيف نحسب مساحة الفحص الأولى؟',
    scopeLimits: 'نحسب فقط مساحة الجزء من الربع المقترح الذي يقع داخل حدود المزرعة المرسومة. قد تحتاج بقية المزرعة إلى الفحص أيضاً. تقيس النسبة مساحة الأرض، ولم نقس بعد مقدار التوفير في الوقت أو المياه.',
    impactStatus: 'الاختبار الميداني الأول هو الخطوة التالية. لم يتّخذ أيّ مزارع إجراءً بناءً على اقتراح من توأم ليوا بعد، لذا لم نتحقّق من أيّ توفير في المياه.',
    recordFarm: 'سجّل زيارة للمزرعة {id}',
    overviewUse: 'تعتمد مزارع النخيل في ليوا على المياه الجوفية، وكذلك الحياة الفطرية في المناطق النائية من إمارة أبوظبي. وصنّفت دراسة في شمال ليوا استهلاك مياه الري لكل هكتار بأنه مرتفع. وقد يزيد الضخّ المفرط ملوحة المياه الجوفية.',
    liwaSource: 'دراسة شمال ليوا، الجدول 15',
    groundwaterH: 'ما الذي يتهدّده الخطر؟',
    groundwaterSource: 'هيئة البيئة – أبوظبي، 2024، ص 94–95',
    soilH: 'ماذا يمكن للمزارع أن يفعل؟',
    soilReason: 'ابدأ حيث تُظهر الخريطة ارتفاعاً في فقد المياه في الهواء. ابحث عن تسرّب في الأنابيب أو تربة مكشوفة مبلّلة. تأكّد من السبب قبل تعديل الري، فقد تكون المياه الإضافية ضرورية لغسل الأملاح وإبعادها عن الجذور.',
    soilSource: 'إرشادات منظمة الأغذية والزراعة بشأن الملوحة',
    pumpingH: 'كيف نعرف إن انخفض الضخّ؟',
    pumpingReason: 'سجّل ثلاث قراءات لعدّاد بئر يخدم قطعة واحدة، قبل الإصلاح ويومه وبعده. يقارن توأم ليوا متوسّط الضخّ اليومي بين الفترتين. تأكّد من تشابه الطقس والمحاصيل والمساحة المرويّة والملوحة.',
    pumpingLink: 'اختبر قائمتي الزيارات',
    overviewFinding: 'ابدأ في <b>جهة {side} من المزرعة {id}</b>. في عام {year} تجاوز الفقد المقدّر هناك <b>متوسّط المزرعة بنسبة <bdi>{p}٪</bdi></b>.',
    overviewVerify: 'افحص خطوط الري ميدانياً للتأكّد من وجود تسرّب.',
    overviewKey: 'المربّعات الأفتح تدلّ على فقد أعلى للمياه في الهواء. عرض المربّع 30 متراً وتغطّي قراءات الحرارة نحو 100 متر.',
    chooseView: 'اختر نوع الفحص', oneFarm: 'للمزارعين', acrossLiwa: 'للفرق الميدانية',
    growerQuestion: 'أين أبدأ الفحص؟', teamQuestion: 'أيّ المزارع نزور أولاً؟',
    regionTitle: 'مزارع النخيل في ليوا', regionKey: 'بالأزرق {n} مواقع ذات أولوية من بين {all} موقعاً تتوفّر لها تقديرات المياه كاملة.',
    regionFinding: 'في <b>{visits}</b> يمكن للفريق فحص مواقع تمثّل <b><bdi>{share}٪</bdi> من فقد المياه المقدّر فوق حاجة النخيل</b>. وتغطّي زيارة أكبر المزارع <bdi>{area}٪</bdi>.',
    regionCheck: 'تنتقل المزرعة {id} من المرتبة {size} حسب المساحة إلى المرتبة {rank} حسب الفجوة. الاعتماد على المساحة وحدها يستبعدها من القائمة.',
    overviewOpen: 'افتح المزرعة {id} بالأبعاد الثلاثة', overviewNorth: 'ش',
    rankMore: 'اعرض المزيد', rankLess: 'اعرض أقل',
    whatIfOpen: 'استكشف حصة من التقدير', whatIfClose: 'أخفِ الافتراض',
    abTitle: 'توأم ليوا: كيف يعمل، والإثبات، وماذا نفعل',
    picCredit: 'الصورة: رسمنا للتوأم على <a href="https://s2maps.eu"><bdi>Sentinel-2 cloudless 2024</bdi></a> من <bdi>EOX IT Services</bdi>، وتتضمن بيانات معدّلة من <bdi>Copernicus Sentinel</bdi>.',
    splitOpen: 'افتح المزرعة {id}', splitControl: 'قارن النخيل المحتمل بفقد المياه المقدّر في مثال المزرعة {id}',
    splitPosition: '{left}٪ من العرض للنخيل و{right}٪ للفقد المقدّر في الهواء',
    splitPalms: '{palms} نخلة محتملة', splitWater: 'الفقد المقدّر · {year}',
    splitHint: 'اسحب للمقارنة بين النخيل وفقد المياه',
    splitFinding: 'في جهة {side}، تجاوز فقد المياه المقدّر في الهواء <b>متوسّط المزرعة بنسبة {p}٪</b>.',
    splitDetail: 'تشير الأعمدة الأعلى إلى فقد مقدّر أكبر. افحص المنطقة ميدانياً قبل تعديل الري.',
    tryCheck: 'جرّب الفحص الأول', tryFind: 'جرّب البحث', tryNumbers: 'جرّب الحساب', tryLimits: 'راجع حدود التقديرات',
    userLink: 'اقرأ ملاحظات المستخدمين',
    claim: 'لنحمِ مياه ليوا الجوفية', openMap: 'افتح الخريطة',
    openSub: 'توأم ليوا خريطة ثلاثية الأبعاد لمزارع النخيل في الظفرة. استعن بتقديرات الأقمار الصناعية لفحص الري وبقراءات عدّاد البئر للتحقّق من انخفاض الضخّ بعد الإصلاح.',
    showOne: 'اعرض الموقع الأول',
    showTop: 'اعرض القائمة ({n})', showAll: 'اعرض كل المزارع',
    findBtn: 'اعثر على مزرعتي', findWhy: 'يستخدم موقعك مرة واحدة، على هذا الجهاز فقط، ليجد مزرعتك. لا يُرسَل ولا يُحفظ.',
    findL: 'ابحث برقم المزرعة أو النقطة أو المكان أو الإحداثيات', findPh: 'المزرعة 53 أو P31569 أو مكان أو إحداثيات', findGo: 'ابحث',
    findLooking: 'جارٍ تحديد موقعك…', findDenied: 'لم يُسمح بالوصول إلى الموقع. ابحث برقم الخريطة أو اسم المكان بدلاً من ذلك.',
    findNoGeo: 'لا يستطيع هذا المتصفح تحديد الموقع. ابحث برقم الخريطة أو اسم المكان بدلاً من ذلك.',
    findOn: 'تقع هذه النقطة داخل الحدود المرسومة للمزرعة {id}.', findNear: 'أقرب مزرعة: المزرعة {id}، على بعد نحو {d}.', findFar: 'تبعد هذه النقطة نحو {d} عن أقرب مزرعة في التوأم، المزرعة {id}.',
    findNone: 'لا توجد مزرعة رقم {q} في التوأم: أرقام المزارع من 1 إلى {max}.', findPlace: 'جارٍ البحث عن المكان…',
    findPlaceNone: 'لم يُعثر على مكان باسم «{q}» قرب ليوا.', findPlaceHit: 'أقرب مزرعة إلى {place}: المزرعة {id}.',
    findFail: 'تعذّر الوصول إلى البحث عن الأماكن. ابحث برقم الخريطة بدلاً من ذلك.',
    findNote: `الأرقام خاصة بهذه الخريطة فقط. تُرسل أسماء الأماكن إلى OpenStreetMap. يبقى موقعك ورقم الخريطة على جهازك.`,
    placeCredit: 'البحث عن الأماكن: <bdi>OpenStreetMap Nominatim</bdi> (© المساهمون في <bdi>OpenStreetMap</bdi>).',
    colLabel: 'المزرعة {id}، {v} تقديراً',
    doL: 'أول ما يُفحص', doDense: 'افحص جدول الري والتسربات.', doSparse: 'ابحث عن تربة مكشوفة مبلّلة وأعشاب ومحاصيل أخرى.',
    doUnsure: 'تحقّق في الموقع: تقديرنا أقل يقيناً هنا.', doLess: 'قارن قراءة العدّاد بجدول الري المعتاد.',
    doRule: 'نقترح هذا الفحص بناءً على {why}. تحقّق ميدانياً.',
    whyDense: 'نخيل كثير، ومياه مفقودة للهكتار أكثر من وسيط الواحة', whySparse: 'نخيل قليل مقابل المياه المفقودة للهكتار، وهي فوق وسيط الواحة',
    whyUnsure: `التغطية محدودة أو المساحة صغيرة`,
    qRankL: 'المياه المفقودة للهكتار، مقارنةً بالمزارع المشابهة', qMm: '{mm} سنوياً فوق الحاجة، تقديراً', qNone: 'لا فرق موجب بهذا الافتراض.',
    qRankMore: 'أعلى من {n} من أصل {k} موقعاً مشابهاً.', qRankLess: 'أقل من {n} من أصل {k} موقعاً مشابهاً.', qRankEqual: 'التقدير نفسه في جميع المواقع المشابهة وعددها {k}.',
    qRankHighest: 'أعلى من جميع المواقع المشابهة وعددها {k}.', qRankLowest: 'أقل من جميع المواقع المشابهة وعددها {k}.',
    peerLead: 'الفقد المقدّر فوق حاجة النخيل لكل هكتار · {comparison}',
    qRankNote: 'وسيط الفجوة في المواقع المشابهة في كثافة النخيل {mm} مم سنوياً. قد تختلف تقديرات الأقمار الصناعية عن الواقع على مستوى المزرعة.',
    nw: 'الشمال الغربي', ne: 'الشمال الشرقي', sw: 'الجنوب الغربي', se: 'الجنوب الشرقي',
    startSection: 'ابدأ في جهة {side}.', sectionWhy: 'في {year} تجاوز الفقد المقدّر للمياه في الهواء هنا متوسط الموقع بنسبة {p}٪. تُقاس الحرارة على نطاق يقارب 100 متر. افحص المنطقة ميدانياً.',
    sectionMap: 'شاهد المنطقة على خريطة الحدود', sectionKey: 'يشير الأزرق الفاتح إلى منطقة الفحص في جهة {side}.',
    sectionRule: 'نقسّم المستطيل المحيط بالموقع إلى أربعة أرباع. يجب أن يضمّ كلّ من ربعين على الأقل {cells} خلية على الأقل و{share}٪ على الأقل من خلايا الموقع. نختار الربع الأعلى في متوسط الفقد في الهواء إذا انفرد بالصدارة وتجاوز متوسط الموقع بنسبة {diff}٪ على الأقل.',
    inL: 'داخل المزرعة', inKey: `المربعات الأفتح تفقد مياهاً أكثر من بقية هذه المزرعة، والأغمق أقل. تُقرأ الحرارة في مربعات عرضها 100${NB}م، فهذا دليل تقريبي، لا قراءة لكل قطعة.`,
    inDrier: 'أجفّ', inAvg: 'قرب المتوسط', inWetter: 'أرطب', inRule: 'بقاعدة: المربع الذي يقع ضمن 20% من متوسط المزرعة يُعدّ قرب المتوسط.',
    inDepth: 'انتقل إلى المياه أو النخيل لترى أي أجزاء المزرعة تفقد أكثر.',
    qRankR: '؛ إذ يبلغ الاتفاق مع <bdi>FAO WaPOR</bdi> على المناطق الأكثر رطوبة {r}',
    week: `مثال أسبوعي من النموذج، <b>{l} {litresN} يومياً للنخلة</b> حسب افتراض {need} م³ وطقس ليوا (Open-Meteo). تحقّق من ظروف المزرعة قبل الري.`,
    share: 'شارك هذه المزرعة', copied: 'نُسخ الرابط', copyFail: 'انسخ هذا الرابط: {url}',
    depthOver: 'موزعةً على مساحتها البالغة {ha} هكتار، يساوي ذلك {cm} من المياه سنوياً فوق الحاجة.',
    backMap: 'العودة إلى الخريطة',
    abLead: 'كم زيارة تغطّي <b><bdi>{share}٪</bdi></b> من فقد المياه المقدّر فوق حاجة النخيل؟',
    targetNote: 'كل مستطيل يمثّل زيارة ميدانية. إثبات التوفير يتطلّب قراءات عدّادات الآبار.',
    effortLink: 'لماذا تتطلّب المساحة {visits}؟', laterHome: 'اختبر النتيجة بصور 2026',
    seeProof: 'اطّلع على الأدلة',
    qHow: 'كيف نرتّب المزارع؟', qProof: 'ما الذي يتغيّر في الميدان؟', qAct: 'أين نبدأ الفحص؟', qLimits: 'ما الذي يحتاج إلى فحص ميداني؟',
    navLimits: 'الحدود', skip: 'انتقل إلى النص',
    methodsH: 'مصادر البيانات والطريقة', methodCheck: 'كيف تحقّقنا من كلّ خطوة؟',
    calcH: 'جرّب الحساب للمزرعة {id}',
    calcSub: 'رصدنا هنا {n} نخلة محتملة. جرّب أثر استهلاك النخلة في ترتيب المزرعة لعام {year}. تبقى خطة زياراتك كما هي.',
    calcControl: 'الاستهلاك السنوي المفترض لكلّ نخلة', needChoice: '{v} م³', baseChoice: '{v} م³ · الافتراضي', resetChoice: 'إعادة الضبط',
    calcLoss: 'الفقد المقدّر في الهواء', calcNeed: 'نطرح احتياج النخيل المتوقّع', calcGap: 'الفجوة السنوية المقدّرة',
    palmMath: '{n} نخلة × {need} م³', calcResult: 'وفق هذا الافتراض تأتي المزرعة {id} في المرتبة {rank} من بين {all} موقعاً.',
    noGap: 'لا توجد فجوة موجبة وفق هذا الافتراض، فتخرج المزرعة من قائمة الأولويات.',
    testRanking: 'شاهد أثر الافتراضات الخمسة في القائمة',
    methods: [['خريطة ارتفاع الأشجار <bdi>CHMv2</bdi>', 'ارتفاع كل شجرة في مربعات من متر واحد، من صور الأقمار الصناعية.', `ميتا ومعهد الموارد العالمية، <bdi class="nw">CC${NB}BY${NB}4.0</bdi>`],
      ['لاندسات 8 و9', `حرارة الأرض في كل صورة صافية خلال السنة، في مربعات من 30${NB}متراً، يقرؤها القمر الصناعي بدقة 100${NB}متر.`, 'هيئة المسح الجيولوجي الأمريكية وناسا'],
      ['مقياسنا لتحويل الحرارة إلى مياه', 'مستوحى من <bdi>SSEBop</bdi> (هيئة المسح الجيولوجي الأمريكية) ومن <bdi>SEBAL/METRIC</bdi>: في كل صورة لا يفقد الرمل الجاف شيئاً، وتفقد أكثر المزارع اخضراراً المعدل كاملاً، بالصيغة الخطية لـ<bdi>SSEBop</bdi>. وتُحسب الأرض الجرداء كأنها لا تفقد ماءً.', 'صيغة خاصة بنا، لا الطرق المنشورة نفسها'],
      ['<bdi>FAO WaPOR</bdi> الإصدار 3', `التبخر المرجعي شهراً بشهر، محسوباً بمعادلة بنمان–مونتيث من الفاو من بيانات يومية للشمس والحرارة والرطوبة والرياح على شبكة يبلغ عرض خليتها نحو 30${NB}كم، فلا يميّز بين المزارع المتجاورة؛ وخريطة مياه ثانية نقارن خريطتنا بها. <a href="https://data.apps.fao.org/catalog/iso/6f487301-9731-4317-b620-faeccc976443">مدخله في الفهرس</a>.`, 'منظمة الأغذية والزراعة للأمم المتحدة'],
      ['ما تحتاجه النخلة', `{need}${NB}م³ للنخلة سنوياً، والنخيل كله سواء. افتراض منا: ليس قياساً، ولم يُؤخذ من دراسة بعينها. ويجرّب الإثبات {list}${NB}م³.`, 'افتراض منا'],
      ['النخيل والمياه الجوفية', 'يستهلك نخيل التمر 60% من المياه الجوفية المستخدمة في الزراعة على مستوى إمارة أبوظبي. النسبة لا تخص ليوا وحدها.', '<a href="https://www.ead.gov.ae/-/media/Project/EAD/EAD/English-EAD-Annual-Report-2025.pdf#page=51">هيئة البيئة – أبوظبي، التقرير السنوي 2025، ص 100–101</a>'],
      ['المياه الجوفية', 'يضمّ هلال ليوا مياهاً جوفية عذبة. وقد يؤدي الضخّ المفرط إلى ارتفاع ملوحتها.', '<a href="https://www.ead.gov.ae/-/media/Project/EAD/EAD/Biodiversity/ADSOE-2024.pdf#page=48">هيئة البيئة – أبوظبي، 2024، ص 94–95</a>'],
      ['<bdi>Open-Meteo</bdi>', 'التبخر المرجعي في ليوا، توقعات هذا الأسبوع ومجموع سنة كاملة، وبهما تُوزَّع حاجة النخلة السنوية في سطر «هذا الأسبوع تحتاج النخلة في ليوا» على الخريطة. ولا تسأل الخريطة <bdi>Open-Meteo</bdi> إلا عن موقع ليوا، أي وسط الواحة من بياناتنا، لا عن موقعك أبداً.', `<bdi>Open-Meteo</bdi>، <bdi class="nw">CC${NB}BY${NB}4.0</bdi>`]],
    palmsH: 'ما مدى دقّة عدّ النخيل؟',
    proofWhy: `لماذا يجد التوأم عدداً أقل: خريطة ارتفاع الأشجار مأخوذة من صور التُقطت في <bdi class="nw">{years}</bdi>، فلا تظهر فيها المزارع التي زُرعت بعدها ولا النخيل الأقصر من 3${NB}أمتار.`,
    waterH: 'كيف يقارن تقديرنا بتقدير <bdi>FAO WaPOR</bdi>؟',
    needIfQ: 'ماذا لو احتاجت النخلة إلى مياه أكثر؟',
    needIfLead: `الحاجة افتراض منا، فأعدنا حساب مجموع الواحة وأعلى {n} {farmsN} بحاجة {list}${NB}م³ للنخلة. افتراض، لا نتيجة.`,
    needMostly: 'عند رفع الاستهلاك المفترض للنخلة من {ours} إلى {need} م³ تنخفض الفجوة المقدّرة من {base} إلى {v}.',
    needRow: `{need}${NB}م³ للنخلة`, needOurs: 'افتراضنا', needKept: 'يبقى {k} من أعلى {n}', needTotal: '{v} سنوياً فوق الحاجة',
    needKey: 'يمثّل كل مربّع موقعاً في القائمة الأصلية عند {need} م³. والمربّع الممتلئ يعني بقاء الموقع ضمن أول {n} مواقع.',
    heardH: 'كيف غيّرت الملاحظات الخريطة؟', heardNote: 'ملاحظات شخصين، مترجمة عن الإنجليزية مع ذكر الصفة فقط. أسهمت في تطوير النموذج، ويبقى إثبات التوفير مرهوناً بالقياس الميداني.', changedL: 'ما غيّرناه:',
    heard: [['أعطني شيئاً أستطيع أن أعمل به فعلاً.', 'مدير مزرعة نخيل في الظفرة (مترجم)', 'صارت بطاقة كل مزرعة تبدأ بأول ما يُفحص فيها.'],
      ['دعني أبحث برقم مزرعتي أو أضع دبوساً على الخريطة.', 'مدير مزرعة نخيل في الظفرة (مترجم)', 'صار «اعثر على مزرعتي» يجد المزرعة برقمها على الخريطة أو باسم المكان أو بموقعك.'],
      ['سأكون حذراً من تفسير كل التبخر والنتح على أنه ماء مهدور.', 'مراجِع زراعي (مترجم)', 'نوضّح أثر التربة والمحاصيل وغسل الأملاح في التقدير، ونتتبّع الضخّ منفصلاً في سجلّ الزيارة.'],
      ['أظن أن شرح المنهجية وحدودها سيكون مهماً إذا أردتم أن يأخذ المزارعون أو المختصون في إدارة المياه النتائج على محمل الجد.', 'مراجِع زراعي (مترجم)', 'تعرض هذه الصفحة الطريقة والإثبات والحدود، مع تمييز افتراضاتنا.']],
    roles: `القائمة نموذج أولي للفرق الميدانية والمزارعين في الظفرة. لا ندّعي اعتماد أي جهة للمشروع أو إثبات أي توفير للمياه الجوفية.`,
    startH: 'مواقع الفحص ذات الأولوية ({n})', startNote: 'يقترح كلّ صفّ ما تبدأ بفحصه. افتح الموقع لتسجيل الزيارة وتنزيل تقريرها.',
    startBtn: 'اعرضها على الخريطة',
    abWhatIfH: 'استكشف جزءاً من فجوة المياه المقدّرة',
    howLead: 'نقارن المياه التي تفقدها المزرعة في الهواء باحتياجات النخيل المتوقّعة. كلما اتّسعت الفجوة، ارتفعت أولوية فحص المزرعة.',
    tags: {C: 'مرصود', E: 'مقدّر', A: 'مفترض'},
    tagKeys: {C: 'من القمر الصناعي، وتحققنا منه بالعدّ اليدوي', E: 'من الحرارة، وقارنّاه بـ<bdi>FAO WaPOR</bdi>', A: `افتراضنا {need}${NB}م³ للنخلة سنوياً`},
    flowAlt: 'خمس خطوات من صورة قمر صناعي إلى رقم لمزرعتك: النخيل، المزارع، الحرارة، المياه المفقودة، فوق الحاجة.',
    flow: [['النخيل', `نرصد نخلة محتملة عند كل قمة لا يقل ارتفاعها عن 3${NB}أمتار في خريطة لارتفاع الأشجار بدقة متر واحد، مأخوذة من صور الأقمار الصناعية.`,
        'عددنا النخيل يدوياً في {k} {farmsN}: يجد التوأم {found}% من النخيل، ويختلف عددُه بنسبة {off}% في المتوسط، باستخدام صور أقدم ({years}).',
        'نحدّد قمم الأشجار المتميّزة في صور الأقمار الصناعية.'],
      ['المزارع', `نجمع التيجان المتقاربة ونفصل البساتين الواسعة التي تربطها صفوف ضيّقة. نرسم حدود كل كتلة تضمّ 30 نخلة محتملة أو أكثر، ونستخدم خطوطاً مستقيمة عندما تناسب الصفوف الخارجية شكلاً مستطيلاً.`,
        'الحدود والأرقام ناتجة عن التجميع. تحقّق من حدود الملكية محلياً.',
        'نجمّع النخيل المتقارب في موقع ويتحقّق المزارع من حدوده.'],
      ['الحرارة', 'يقرأ <bdi>Landsat</bdi> حرارة الأرض في كل صورة صافية خلال السنة: كلما برد المربع، زادت المياه التي تغادره.',
        'في تحديد المناطق الأكثر رطوبة، يتفق مع خريطة المياه من <bdi>FAO WaPOR</bdi> بمعامل {r} ({year}).',
        `قد تشير المناطق الأبرد إلى تبخّر أكبر. تغطّي قراءات الحرارة نحو 100 متر.`],
      ['المياه المفقودة', 'تُحوَّل حرارة كل مربع إلى مياه بالتبخر المرجعي من الفاو، ثم تُجمع على مدار السنة.',
        `تقديرنا أعلى من <bdi>WaPOR</bdi> على الأراضي الزراعية نفسها ({ours}${NB}مم مقابل {theirs}${NB}مم سنوياً)، فتحقّق ميدانياً.`,
        'نقدّر تبخّر المياه من التربة وما تطلقه النباتات إلى الهواء.'],
      ['فجوة المياه', `نطرح {need}${NB}م³ للنخلة سنوياً، وما يبقى هو المياه فوق الحاجة، مرسومةً عمقاً من الماء فوق المزرعة. تسهم التربة ومحاصيل أخرى في ذلك ولا يميّز النموذج الضخ أو الصرف أو غسل الأملاح.`,
        `عند تغيير الحاجة، من {lo} إلى {hi}${NB}م³ للنخلة: يبقى {k} على الأقل من أعلى {n} {farmsN}.`,
        'نطرح احتياجاً مفترضاً قدره {need} م³ للنخلة ونرتّب الفجوات الموجبة.']],
    heatFig: 'عرض مربّع الشبكة', cellSize: '30 م',
    capHow: 'كل نقطة صفراء نخلة محتملة.', capProof: 'المزرعة {id}، وهي من المزارع التي عددنا نخيلها يدوياً: حدودها بالأبيض.',
    capAct: 'لقطة سابقة للنموذج تبرز {n} مواقع. القائمة الحالية أدناه.',
    picHowAlt: 'قلب واحة ليوا في التوأم من زاوية منخفضة: كل نقطة صفراء نخلة وُجدت في خريطة ارتفاع الأشجار.',
    picProofAlt: 'المزرعة {id} في التوأم، وهي من المزارع التي عُدّ نخيلها يدوياً: حدودها بالأبيض، والنخيل الذي وجده التوأم بالأصفر.',
    picActAlt: 'عرض العمق، وفيه المزارع التي تفقد أكثر ({n}) قائمةً أعمدةً من المياه فوق الحاجة، والمزارع الأخرى في الخلف.',
    proofLead: 'يساعد توأم ليوا المزارعين على تحديد أين يبدؤون فحص الري. هكذا اختبرنا التقديرات التي يستند إليها القرار.',
    proofQuestion: 'ماذا تغطّي {visits}؟',
    proofCoverage: 'تغطّي قائمة توأم ليوا <b><bdi>{share}٪</bdi></b> من الفقد المقدّر فوق حاجة النخيل في {of} موقعاً. وتغطّي أكبر {n} مزارع <bdi>{area}٪</bdi>. ولبلوغ حصة توأم ليوا بالاعتماد على المساحة يلزم إجراء <b>{match}</b>.',
    proofFarm: 'مثال من المزرعة {id}',
    proofRank: 'تحتلّ المزرعة {id} المرتبة <b>{size} حسب المساحة</b> والمرتبة <b>{rank} حسب فجوة المياه</b>. لو اعتمد الفريق على المساحة وحدها لزار المزرعة {other} بدلاً منها.',
    proofGrower: 'يمكن للمزارع أن يبدأ الفحص في جهة {side}. في عام {year} تجاوز الفقد المقدّر هناك متوسّط المزرعة بنسبة <bdi>{p}٪</bdi>.',
    proofField: 'تحقّق من وجود تسرّب ميدانياً. إذا أصلحته، فقارن قراءات عدّاد البئر لمعرفة هل انخفض ضخّ المياه الجوفية.',
    proofArea: '{ha} هكتار', proofInspect: 'افحص المزرعة {id}', proofPlan: 'قارن خطط الزيارات',
    proofScale: 'رسمنا حدود المزرعتين بالمقياس نفسه. تبيّن الأشرطة فجوة المياه السنوية بالمتر المكعّب، وهي الفقد المقدّر في الهواء فوق حاجة مفترضة تبلغ {need} م³ لكل نخلة.',
    proofTable: 'اعرض الأعداد اليدوية وطريقة العدّ',
    lossQuestion: 'هل يكفي تقدير الفقد بالأقمار الاصطناعية لاختيار المزارع نفسها؟',
    lossAnswer: 'تتطابق <b>{common} من {n}</b> مواقع. يغطي الترتيب حسب إجمالي الفقد في الهواء {raw}٪ من الفجوة المقدّرة. وترتفع النسبة إلى {share}٪ عند احتساب حاجة النخيل.',
    lossSwitch: 'تدخل المزرعتان {in} القائمة وتخرج منها المزرعتان {out}. كلما زاد عدد النخيل زاد ما نخصمه من الفقد، بواقع {need} م³ لكل نخلة مرصودة سنوياً.',
    lossLimit: 'يضمن الترتيب حسب الفجوة أعلى تغطية لها بحكم طريقة الحساب. لم نختبر بعد ما إذا كان يكشف مشكلات ريّ أكثر.',
    lossPair: 'قارن المزرعتين {a} و{b}',
    proofPilotH: 'هل تكشف هذه الزيارات مشكلات أكثر؟',
    proofPilot: 'تشترك القائمتان في {common} مزارع، فيكفي فحص {union} موقعاً مرة واحدة لاختبارهما. استخدم استمارة موحّدة وقارن عدد مشكلات الري المؤكّدة لكل زيارة. ولا يزال إثبات التوفير يتطلّب قراءات العدّادات.',
    proofPilotLink: 'افتح الاختبار الميداني',
    palmsTake: 'في {k} مواقع بحدودها السابقة، رصد توأم ليوا <b><bdi>{found}٪</bdi></b> من إجمالي العدّ اليدوي. وبلغ متوسّط الفرق لكل موقع <bdi>{off}٪</bdi>.',
    needStable: 'بقيت <b>المواقع الـ{n} كلّها</b> في القائمة في {tests} اختبارات تراوح فيها استهلاك النخلة بين {lo} و{hi} م³ سنوياً.',
    needTake: 'عند افتراض استهلاك بين {lo} و{hi} م³ للنخلة سنوياً، يبقى في القائمة ما لا يقلّ عن <b>{k} من أصل {n}</b> مواقع.',
    moreDetail: 'مزيد من التفاصيل', waterOurs: 'تقديرنا', waterTheirs: '<bdi>FAO WaPOR</bdi>', waterUnit: 'مم سنوياً على الأراضي الزراعية نفسها، {year}',
    actLead: 'حدّد عدد الزيارات وقارن بين طريقتي اختيار المزارع. اطبع استمارة الفحص أو افتح مزرعة لتسجيل الزيارة.',
    shareOf: '{p}٪ من الفجوة', shareCap: 'يقارن طول الشريط الفجوة السنوية في كل موقع بفجوة الموقع الأول. تبيّن النسبة حصة الموقع من إجمالي الفجوة المقدّرة في ليوا.',
    limitsLead: 'تحدّد الخريطة المزرعة ويفحص المزارع السبب. تكشف قراءات عدّاد البئر ما إذا تغيّر الضخّ اليومي بعد الإصلاح.',
    abWhatIf: `حصة <b class="num">{x}%</b> من الفرق المقدّر تعادل`,
    limitList: ['تحقّق من أي تسرّب محتمل في الموقع. لا تكفي تقديرات الأقمار الصناعية لإثبات توفير المياه.',
      'تحقّق من عمر النخيل وحجمه. يفترض النموذج احتياجاً سنوياً واحداً لكل نخلة.',
      'أكّد حدود المساحة المرويّة. قد تشمل حدود الخريطة ممرات ومحاصيل أخرى.',
      'اسأل عن غسل الأملاح. لا تقيس الخريطة ملوحة مياه الآبار.',
      `تعامل بحذر مع تقديرات المزارع الصغيرة. تغطّي كل قراءة حرارية نحو 100${NB}م.`,
      'راجع عدد النخيل. قد يؤدي تداخل التيجان إلى عدّ نخيل أقلّ وتقدير فجوة أكبر.'],
    howRes: ['{palms} نخلة محتملة', '{farms} موقعاً زراعياً', '{eta} تُفقد في الهواء سنوياً في {measured} موقعاً', '{beyond} إجمالي الفجوة السنوية المقدّرة'],
    chartCap: 'تعتمد الأعداد على الحدود السابقة. تقسم الخريطة الآن بعض البساتين إلى مواقع أصغر.',
    chartUnit: 'نخلة في المزرعة',
    needIfSame: 'أعلى {n} مزارع هي نفسها عند كل حاجة جُرّبت.', needIfDiff: 'لا تبقى أعلى {n} مزارع نفسها عند كل حاجة جُرّبت. أكبر عدد استُبدل منها عند حاجة واحدة: {k}.',
    proofIntro: 'عددنا النخيل يدوياً في {k} {farmsN} على <bdi>Google Earth</bdi>، على الحدود وحدها ودون رؤية عدّ التوأم، وقارنّا العدّ بالتوأم.',
    proofTwice: 'عُدّت المزارع {ids} مرتين دون اطلاع: عدّها شخصان لم يرَ أحدهما عدّ الآخر. ويعرض الجدول متوسط العدّين.',
    proofNone: 'لا يوجد عدّ يدوي بعد.',
    colFarm: 'المزرعة', colTwin: 'في التوأم', colHand: 'يدوياً', colDiff: 'الفرق', colPic: 'الصورة',
    total: 'كل {k} {farmsN}',
    proofFewer: 'في المجموع يجد التوأم {twin} {twinN} حيث يجد العدّ اليدوي {hand}: أقل بنسبة {p}%.',
    proofMore: 'في المجموع يجد التوأم {twin} {twinN} حيث يجد العدّ اليدوي {hand}: أكثر بنسبة {p}%.',
    proofWaterNote: 'يعتمد التقديران على بيانات الأقمار الصناعية ومرجع مشترك للتبخّر. لا يقيس أيّ منهما ضخّ المياه من البئر.',
    gapHigher: 'تقديرنا أعلى بنسبة {p}%.', gapLower: 'تقديرنا أقل بنسبة {p}%.',
    agree: 'وتتفق الخريطتان على المناطق الأكثر رطوبة (معامل الارتباط {r}).',
    gapReading: `الفارق يجعل الحجم غير مؤكد. تعتمد الطريقتان على الأقمار الصناعية وتشتركان في مصدر التبخر المرجعي.`,
    lookRulesH: 'كيف نختار ما نفحصه أولاً؟',
    lookIf: {lookUnsure: 'تغطية منخفضة', lookLess: `تغطية متوسطة أو عالية، والمياه فوق الحاجة عند وسيط الواحة {med}${NB}سم أو دونه`,
      lookDense: 'فوق الوسيط، و{dense} نخلة أو أكثر في الهكتار', lookSparse: 'فوق الوسيط، وأقل من {dense} نخلة في الهكتار'},
    lookAbout: 'تقترح كل قاعدة ما ينبغي فحصه عند الوصول. تبيّن الأعداد كم موقعاً زراعياً تنطبق عليه كل قاعدة.',
    lookNone: 'عند غياب فجوة موجبة أو تقدير للمياه، تحقّق من العدّاد في الموقع.',
    lookCount: '{n} {farmsN}',
    top: 'المزارع التي تفقد أكثر المياه فوق الحاجة', topRow: 'المزرعة {id}، {v}، التغطية {level}',
    hintClick: 'اضغط على أي نقطة ضوء أو مزرعة للتفاصيل.', hintTap: 'المس أي نقطة ضوء أو مزرعة للتفاصيل.',
    farm: 'المزرعة {id}', sub: `{n} {palmsN} على {ha}${NB}هكتار`,
    depthL: 'من المياه سنوياً تفقدها المزرعة في الهواء فوق حاجة نخيلها، تقديراً.', within: 'لا فرق موجب بهذا الافتراض.',
    notMeasured: 'لا يتوفّر تقدير للمياه في هذا الموقع.',
    rLost: 'المفقود في الهواء', rNeed: 'الحاجة المفترضة', rBeyond: 'فوق الحاجة', eq: 'أي نحو {pools} {poolsN}',
    noteFar: 'انزل لترى الماء يرتفع حول النخيل إلى هذا العمق، بمقياس حقيقي.',
    noteClose: `الماء بهذا العمق، بمقياس حقيقي: يبلغ مستوى {part} لشخص يقف فيه طوله 1.75${NB}م.`,
    noteOver: `الماء بهذا العمق، بمقياس حقيقي: يغمر رأس شخص يقف فيه طوله 1.75${NB}م.`,
    body: ['الكاحلين', 'الركبتين', 'الخصر', 'الصدر', 'الكتفين', 'الذقن'],
    film: 'شاهد الفيديو بالإنجليزية (42 ثانية)', story: 'شاهد العرض ثلاثي الأبعاد', stop: 'إيقاف',
    checkFarm: 'عدّ يدوي ضمن الحدود السابقة على صورة {pic}: {n} {palmsN} (عدّنا: {ours}).',
    checkPalms: 'اختلف عدّنا عن العدّ اليدوي بنسبة {p}% في المتوسط ضمن الحدود السابقة لـ {k} {farmsN}.',
    checkWater: `قارنّاها بـ<bdi>FAO WaPOR</bdi> على الأراضي الزراعية نفسها في {year}: {ours}${NB}مم سنوياً هنا، و{theirs}${NB}مم في <bdi>WaPOR</bdi>.`,
    more: 'اعرض الحساب', less: 'أخفِ الحساب', moreBelow: 'المزيد أدناه', legendMore: 'المزيد عن هذه الأرقام', legendLess: 'ملاحظات أقل',
    abPicAlt: 'ليوا من الأعلى في عرض العمق: كل مزرعة عمودٌ بطول المياه التي تفقدها في الهواء فوق حاجة نخيلها؛ كلما كان أفتح وأطول كان الفقد أكبر.', worst: 'اعرض المزرعة التي تفقد أكثر المياه', view: 'العرض',
    fly: 'انزل إلى النخيل', back: 'اصعد إلى المزارع', close: 'إغلاق', lang: 'English', north: 'اتجه شمالاً',
    noData: 'تعذّر تحميل خريطة المزارع. أعد تحميل الصفحة أو استخدم مخطّط الزيارات.', sample: 'بيانات اختبار: هذه ليست نخيلاً حقيقياً.',
    mapOffline: 'الخريطة ثلاثية الأبعاد غير متاحة. لا يزال بإمكانك مقارنة المواقع وطباعة استمارة الزيارة الميدانية.',
    credits: [`النخيل: خريطة <bdi>CHMv2</bdi> لارتفاع الأشجار بدقة متر من ميتا ومعهد الموارد العالمية <bdi>(CC BY 4.0)</bdi>، مأخوذة من صور التُقطت في <bdi class="nw">{years}</bdi>. لا تُحسب المزارع التي زُرعت بعدها ولا النخيل الصغير الأقصر من 3${NB}أمتار.`,
      'المياه: حرارة السطح واخضراره من <bdi class="nw">Landsat 8/9</bdi>، و<bdi class="nw">FAO WaPOR</bdi>. التضاريس: <bdi class="nw">AWS Terrain Tiles</bdi>، الارتفاعات ×{x}',
      'الصورة: <a class="nw" href="https://s2maps.eu"><bdi>Sentinel-2 cloudless 2024</bdi></a> من <bdi class="nw">EOX IT Services</bdi> (تتضمن بيانات معدّلة من <bdi class="nw">Copernicus Sentinel</bdi>)'],
    creditsNoYears: `النخيل: خريطة <bdi>CHMv2</bdi> لارتفاع الأشجار بدقة متر من ميتا ومعهد الموارد العالمية <bdi>(CC BY 4.0)</bdi>. لا تُحسب المزارع الأحدث ولا النخيل الصغير الأقصر من 3${NB}أمتار.`,
    creditShort: `النخيل: ميتا ومعهد الموارد العالمية <bdi class="nw">(CC BY 4.0)</bdi>. الصورة: <a class="nw" href="https://s2maps.eu"><bdi>Sentinel-2 cloudless 2024</bdi></a> من <bdi class="nw">EOX IT Services</bdi> (تتضمن بيانات معدّلة من <bdi class="nw">Copernicus Sentinel</bdi>). المياه: <bdi>Landsat</bdi> و<bdi class="nw">FAO WaPOR</bdi>. التضاريس: <bdi>AWS</bdi>، <span class="nw">الارتفاعات ×{x}</span>.`,
    sourcesOpen: 'كل المصادر', sourcesClose: 'إخفاء المصادر', sourcesBtn: 'المصادر', showDetails: 'اعرض التفاصيل', hideDetails: 'أخفِ التفاصيل'},
};
/* Arabic nouns after a number change form with its last two digits:
   3–10 take the plural, 11–99 the singular with -an, whole hundreds the plain singular. */
function arN(n, [one, two, few, many]) {
  n = Math.round(Math.abs(n)); const r = n % 100;
  return n === 2 ? two : r >= 3 && r <= 10 ? few : r >= 11 ? many : one;
}
const NOUNS = {
  en: {palms: n => n === 1 ? 'date palm' : 'date palms', farms: n => n === 1 ? 'farm' : 'farms', pools: () => '', litres: () => '', palm: () => '', hectares: () => ''},
  ar: {palms: n => arN(n, ['نخلة', 'نخلتان', 'نخلات', 'نخلة']), farms: n => arN(n, ['مزرعة', 'مزرعتين', 'مزارع', 'مزرعة']),
    pools: n => arN(n, ['مسبح أولمبي', 'مسبحين أولمبيين', 'مسابح أولمبية', 'مسبحاً أولمبياً']),
    litres: n => arN(n, ['لتر', 'لترين', 'لترات', 'لتراً']), palm: n => arN(n, ['نخلة', 'نخلتين', 'نخلات', 'نخلة']),
    // for whole numbers only (the confidence thresholds), always after a preposition, so the dual is genitive;
    // a decimal keeps the singular
    hectares: n => Number.isInteger(n) ? arN(n, ['هكتار', 'هكتارين', 'هكتارات', 'هكتاراً']) : 'هكتار'},
};

const nf = new Intl.NumberFormat('en-US'), fmt = n => nf.format(Math.round(n));
const approx = n => n < 100 ? Math.round(n) : Number(n.toPrecision(2));     // "about" numbers: 1,098 -> 1,100
const order = new Intl.PluralRules('en', {type: 'ordinal'});
function rankLabel(lang, n) {
  if (lang !== 'en') return fmt(n);
  return fmt(n) + ({one: 'st', two: 'nd', few: 'rd', other: 'th'})[order.select(n)];
}
function visitCount(lang, n) {
  const t = words(lang);
  if (lang === 'ar' && n === 2) return 'زيارتان';
  return t(n === 1 ? 'visitSingle' : 'visitCount', {n: fmt(n), unit: arN(n, ['زيارة', 'زيارتان', 'زيارات', 'زيارة'])});
}
const words = lang => (k, v = {}) => Object.entries(v).reduce((s, [a, b]) => s.split(`{${a}}`).join(b), TX[lang][k] ?? TX.en[k] ?? k);
/* the date of a picture: "March 2024" from 2024-03, or the year alone as written */
const pictureDate = (v, lang) => {
  const m = /^(\d{4})-(\d{2})/.exec(v || '');
  return m ? new Intl.DateTimeFormat(lang === 'ar' ? 'ar-AE' : 'en-GB', {month: 'long', year: 'numeric', numberingSystem: 'latn'}).format(new Date(+m[1], +m[2] - 1, 15)) : (v || '');
};
/* water above need as a depth over the farm, in mm */
const depthMmOf = f => f.beyond_mm ?? (f.beyond_m3 != null ? f.beyond_m3 / (f.area_ha * 1e4) * 1000 : null);
// Compare equal numbers of visits. Zero-gap sites remain eligible for area and random selection.
// Base the matching visit count on unrounded volumes, never on the rounded percentages shown.
function inspectionPlan(farms, budget = RULES.top) {
  const measured = farms.filter(f => Number.isFinite(f.beyond_m3));
  const priority = measured.filter(f => f.beyond_m3 > 0).sort((a, b) => b.beyond_m3 - a.beyond_m3);
  if (!priority.length) return null;
  const n = Math.min(priority.length, Number.isSafeInteger(budget) && budget > 0 ? budget : RULES.top);
  const byArea = [...measured].sort((a, b) => b.area_ha - a.area_ha);
  const top = priority.slice(0, n), largest = byArea.slice(0, n);
  const sum = sites => sites.reduce((s, f) => s + Math.max(0, f.beyond_m3), 0);
  const total = sum(priority), volume = sum(top);
  let matched = 0, count = 0;
  while (matched < volume && count < byArea.length) matched += Math.max(0, byArea[count++].beyond_m3);
  const extra = largest.filter(f => !top.includes(f));
  const example = top.find(f => !largest.includes(f));
  return {n, total, volume, top, byArea, largest, extra, example, count, max: priority.length,
    rank: top.indexOf(example) + 1, size: byArea.indexOf(example) + 1,
    of: measured.length, p: +(n / measured.length * 100).toFixed(1),
    share: +(volume / total * 100).toFixed(1), area: +(sum(largest) / total * 100).toFixed(1),
    random: +(100 * n / measured.length).toFixed(1)};
}

// Is the palm adjustment changing the decision? Hold coverage and visit count fixed.
function lossBaseline(plan) {
  if (!plan || plan.byArea.some(f => !Number.isFinite(f.eta_m3))) return null;
  const sites = [...plan.byArea].sort((a,b) => b.eta_m3 - a.eta_m3 || a.id - b.id).slice(0, plan.n);
  const added = plan.top.filter(f => !sites.includes(f));
  const dropped = sites.filter(f => !plan.top.includes(f));
  const volume = sites.reduce((sum,f) => sum + Math.max(0, f.beyond_m3), 0);
  // No extra site visits. The same sheet can test a third distinct list only
  // if every additional ID from total loss is already on the area list.
  const onSheet = dropped.length > 0 && dropped.every(f => plan.extra.includes(f)) &&
    sites.some(f => !plan.largest.includes(f));
  return {added, dropped, common: plan.n - added.length, volume, share: +(volume / plan.total * 100).toFixed(1),
    comparison: onSheet ? sites : null};
}

// Keep the budget fixed and rerank after changing only the annual palm-use assumption.
// A zero gap has no rank. Repeated selection is a sensitivity check, not field validation.
function shortlistTest(farms, plan) {
  if (!plan || !RULES.needWhatIf.length || farms.some(f => f.beyond_m3 != null &&
      (!Number.isFinite(f.eta_m3) || !Number.isFinite(f.palms)))) return null;
  const data = farms.filter(f => Number.isFinite(f.beyond_m3));
  const runs = RULES.needWhatIf.map(need => needWhatIf(data, need, plan.n).top);
  const kept = plan.top.filter(f => runs.every(ids => ids.includes(f.id))).length;
  function site(f) {
    const rank = plan.top.indexOf(f) + 1;
    const ranks = runs.map(ids => ids.indexOf(f.id) + 1);
    return {id: f.id, rank, size: plan.byArea.indexOf(f) + 1, kept: ranks.filter(Boolean).length,
      stable: rank > 0 && ranks.every(r => r === rank), tests: runs.length,
      lo: Math.min(...RULES.needWhatIf), hi: Math.max(...RULES.needWhatIf)};
  }
  return {tests: runs.length, n: plan.n, kept, site};
}
function rankCopy(lang, site) {
  return {...site, rank: rankLabel(lang, site.rank), size: rankLabel(lang, site.size)};
}

// Export only public fields. Never serialize live deck.gl objects, visit drafts or the current URL.
function siteGeoJSON(sites, meta, lang, ranked, check) {
  const tr = words(lang), years = meta.image_years || [];
  const source = tr('sourceLine', {years: [...new Set([years[0], years.at(-1)])].filter(Boolean).join('–') || '—',
    year: meta.eta_year || '—'});
  return {type: 'FeatureCollection', features: sites.map(f => {
    // GeoJSON uses longitude first and counterclockwise outer rings.
    const ring = f.outline, [x0, y0] = ring[0];
    let area = 0;
    for (let i = 1; i < ring.length; i++) {
      const [x, y] = ring[i-1], [u, v] = ring[i];
      area += (x-x0)*(v-y0) - (u-x0)*(y-y0);
    }
    const rank = ranked.indexOf(f) + 1;
    return {type: 'Feature', id: f.id, geometry: {type: 'Polygon', coordinates: [area < 0 ? [...ring].reverse() : ring]},
      properties: {site_id: f.id, name: tr('farm', {id: f.id}), inferred_boundary: true, area_ha: f.area_ha,
        possible_palms: f.palms, water_year: f.eta_m3 == null ? null : meta.eta_year,
        estimated_loss_m3: f.eta_m3, assumed_m3_per_palm: meta.need_m3_per_palm,
        modeled_gap_m3: f.beyond_m3, priority_rank: rank || null, first_check: check(f), source}};
  })};
}
function downloadBoundaries(filename, collection) {
  const file = new Blob([JSON.stringify(collection)], {type: 'application/geo+json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = filename + '.geojson';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

// The planner and the map refer to the same local draft. No field notes are included in shared URLs.
const disputed = record => ['merged', 'split', 'shifted'].includes(record?.boundary);
// Compare counts only on the historical outlines where the hand counts were taken.
function historicalChecks(checks, farms) {
  return (checks?.palms || []).flatMap(x => {
    const f = farms.find(farm => String(farm.id) === String(x.farm));
    if (!f || !(x.by_hand > 0)) return [];
    return [[x, {id: f.id, palms: f.original_palms ?? f.palms}]];
  });
}

const visitKeyFor = f => `liwa:visit:${f.id}:${(f.palm_mean || f.center).join(',')}`;

const liwaToday = () => new Date().toLocaleDateString('sv-SE', {timeZone: 'Asia/Dubai'});
// One cumulative meter, three optional readings. A dated visit without a meter is still useful.
// UTC midnight differences give elapsed calendar days regardless of the viewer's timezone.
function meterPeriods(record, today = liwaToday()) {
  const {baseline, date, follow, meter0, meter, meter2, result} = record;
  const filled = v => v != null && v !== '';
  const validDay = day => /^\d{4}-\d\d-\d\d$/.test(day) && day <= today &&
    Number.isFinite(Date.parse(day)) && new Date(day).toISOString().startsWith(day);
  if ([baseline, date, follow].some(d => d && !validDay(d)) ||
      [meter0, meter, meter2].some(v => filled(v) && (!Number.isFinite(+v) || +v < 0)) ||
      (!date && (filled(meter) || follow || baseline || (result && result !== 'pending'))) ||
      (!!baseline !== filled(meter0)) || (baseline && (baseline >= date || !filled(meter) || +meter0 > +meter)) ||
      (follow && follow <= date) || (filled(meter2) && (!follow || !filled(meter) || +meter2 < +meter))) return null;
  if (!filled(meter2)) return {};
  const days = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000;
  const elapsed = days(date, follow), volume = +meter2 - +meter;
  const before = baseline ? (+meter - +meter0) / days(baseline, date) : null;
  return {elapsed, volume, before, after: volume / elapsed};
}

// Estimate the difference from continuing at the pre-visit rate, only
// over the recorded follow-up interval. Never extrapolate to a year.
function repairComparison(record, periods) {
  if (periods?.before == null || record.boundary !== 'matches' || record.result !== 'issue' ||
      record.meterSource !== 'wellOnly' || record.conditions !== 'comparable' ||
      !['fixedLine', 'fixedSchedule'].includes(record.repair)) return null;
  const difference = periods.before * periods.elapsed - periods.volume;
  if (!Number.isFinite(difference)) return null;
  return {days:periods.elapsed, difference:+difference.toFixed(6)};
}

function repairText(lang, comparison) {
  const {days, difference} = comparison;
  const num = new Intl.NumberFormat(lang, {maximumFractionDigits: 6});
  const period = lang === 'ar'
    ? days === 1 ? 'يوم واحد' : days === 2 ? 'يومين' : num.format(days) + ' ' + arN(days, ['يوم','يومين','أيام','يوماً'])
    : num.format(days) + (days === 1 ? ' day' : ' days');
  return words(lang)(difference > 0 ? 'pumpedLess' : difference < 0 ? 'pumpedMore' : 'pumpedSame',
    {period, v:num.format(Math.abs(difference))});
}

function meterText(lang, periods, source, comparison) {
  const t = words(lang);
  if (!periods) return t('invalid');
  const {elapsed, volume, before, after} = periods;
  if (!elapsed) return '';
  const num = new Intl.NumberFormat(lang, {maximumFractionDigits: 6});
  const base = t('usage', {v: num.format(volume), rate: num.format(after)});
  if (before == null) return base;
  const rates = t(source === 'wellOnly' ? 'pumpingRates' : 'rates', {before: num.format(before), after: num.format(after)});
  const percent = before > 0 ? +(100 * Math.abs(after - before) / before).toFixed(1) : null;
  const change = before === after ? t('equalRate') : percent && Number.isFinite(percent)
    ? t(before > after ? 'lowerRate' : 'higherRate', {p: percent}) : '';
  if (comparison) return [rates, change, repairText(lang, comparison), t('repairLimit')].filter(Boolean).join(' ');
  return [rates, change, source === 'sharedWell' && t('sharedLimit'), t('rateLimit')].filter(Boolean).join(' ');
}

// A different visit budget or a new ranking must not silently reuse a paper test.
function checklistKey(plan) {
  if (!plan) return null;
  const ids = sites => sites.map(f => f.id).join(',');
  return [plan.n, plan.total, ids(plan.top), ids(plan.largest)].join(':');
}

// A site shared by the strategies contributes to both tallies but only one metered comparison.
function fieldResults(plan, read, today = liwaToday(), cells = null) {
  const results = new Map(), paper = new Map(), sheet = checklistKey(plan);
  const repairs = [];
  const zones = {n:0, inside:0, other:0, unknown:0, clear:0};
  let flagged = 0, paired = 0, lower = 0, wellPaired = 0, wellLower = 0;
  for (const f of [...plan.top, ...plan.extra]) {
    const record = read(f);
    if (!record) continue;
    const reviewed = record.date && ['issue', 'clear'].includes(record.result);
    if (record.boundary !== 'matches') {
      if (reviewed || disputed(record)) flagged++;
      continue;
    }
    const periods = meterPeriods(record, today);
    if (!reviewed || !periods) continue;
    results.set(f, record.result);
    if (record.promptSource === 'paperPrompt' && record.sheet === sheet) paper.set(f, record.result);
    // GPS is never evidence of an issue. Only the grower can report where it was found.
    if (record.promptSource === 'mapPrompt' && checkSection(f,cells)) {
      zones.n++;
      if (record.result === 'clear') zones.clear++;
      else if (record.issueZone === 'zoneInside') zones.inside++;
      else if (record.issueZone === 'zoneElse') zones.other++;
      else zones.unknown++;
    }
    if (periods.before != null) {
      paired++;
      if (periods.after < periods.before) lower++;
      // Older visits have no meter source. Never infer a plot's pumping from those or shared meters.
      if (record.meterSource === 'wellOnly') {
        wellPaired++;
        if (periods.after < periods.before) wellLower++;
        const comparison = repairComparison(record, periods);
        if (comparison) {
          const prompt = ['mapPrompt', 'otherPrompt', 'paperPrompt'].includes(record.promptSource) ? record.promptSource : 'noSource';
          repairs.push({id:f.id, prompt, ...comparison});
        }
      }
    }
  }
  const tally = (sites, records = results) => ({n: sites.length, done: sites.filter(f => records.has(f)).length,
    issues: sites.filter(f => records.get(f) === 'issue').length});
  const all = tally([...plan.top, ...plan.extra]);
  const pilot = {n: all.n, done: paper.size, completed: new Set(paper.keys())};
  if (paper.size === all.n) {
    pilot.model = tally(plan.top, paper);
    pilot.area = tally(plan.largest, paper);
    const third = lossBaseline(plan)?.comparison;
    if (third) pilot.loss = tally(third, paper);
  }
  return {all, pilot, model: tally(plan.top), area: tally(plan.largest), flagged, paired, lower, wellPaired, wellLower, repairs, zones};
}

/* Where a farm stands among the RULES.similar farms closest to it in palms a hectare, by water lost above need
   a hectare (its depth). Count ties in neither direction. */
function similarRank(f, farms, k = RULES.similar) {
  if (f.depth == null) return null;
  const d = f.palms / f.area_ha;
  const near = farms.filter(g => g !== f && g.depth != null).sort((a, b) => Math.abs(a.palms / a.area_ha - d) - Math.abs(b.palms / b.area_ha - d)).slice(0, k);
  if (!near.length) return null;
  return {k: near.length, below: near.filter(g => g.depth < f.depth).length,
    above: near.filter(g => g.depth > f.depth).length, middle: median(near.map(g => g.depth))};
}
/* What-if, not a finding: the water above need on all farms if each palm needed `need` m³ a year instead,
   and the RULES.top farms that would lose the most (their ids, most first). Each farm's water lost to the
   air (eta_m3) is unchanged; only what its palms need moves. null until the water is measured. */
function needWhatIf(farms, need, n = RULES.top, trees = 1, water = 1) {
  const above = farms.filter(f => f.eta_m3 != null).map(f => [f.id, Math.max(0, f.eta_m3 * water - f.palms * trees * need)]);
  if (!above.length) return null;
  return {need, total: above.reduce((s, [, v]) => s + v, 0), top: above.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map(([id]) => id)};
}
// Re-rank all comparable sites with the same assumption. Never change the field shortlist.
function farmScenario(farms, site, need) {
  if (!site || !Number.isFinite(need) || need <= 0) return null;
  const covered = farms.filter(f => Number.isFinite(f.eta_m3) && Number.isFinite(f.palms));
  const target = covered.find(f => f.id === site.id);
  if (!target) return null;
  const use = target.palms * need;
  const {top} = needWhatIf(covered, need, covered.length);
  return {use, gap: Math.max(0, target.eta_m3 - use), rank: top.indexOf(target.id) + 1, of: covered.length};
}

/* Inside a farm: each 30 m square's water against the farm's own average, as a step 0 (much drier) to 4
   (much wetter) by RULES.inside (% from the average). null for a farm whose squares are all dry. */
function insideSteps(values, cuts = RULES.inside) {
  const avg = values.reduce((s, v) => s + v, 0) / (values.length || 1);
  if (!(avg > 0)) return null;
  return values.map(v => { const p = (v - avg) / avg * 100, k = cuts.findIndex(c => p < c); return k < 0 ? cuts.length : k; });
}
function median(values) {
  const d = values.filter(v => v != null).sort((a, b) => a - b), k = d.length >> 1;
  return !d.length ? null : d.length % 2 ? d[k] : (d[k - 1] + d[k]) / 2;
}
/* 2 high, 1 medium, 0 low: spatial support only, never a probability */
function confidence(f) {
  const {high, medium} = RULES.confidence;
  if (!f.pixels || f.valid_pixels !== f.pixels) return 0;
  const covers = level => f.area_ha >= level.ha && f.valid_pixels >= level.pixels;
  return covers(high) ? 2 : covers(medium) ? 1 : 0;
}
/* Where to look first (tests/test_pipeline.py runs this rule): no line for a farm with no water above need;
   low coverage: check on site; at or below the oasis median: less than most; above it: dense or few palms */
function lookKey(f, c, med, denseFrom) {
  if (f.depth == null || med == null || !(f.beyond_m3 > 0)) return null;
  if (c === 0) return 'lookUnsure';
  if (f.depth <= med) return 'lookLess';
  return f.palms / f.area_ha >= denseFrom ? 'lookDense' : 'lookSparse';
}

// Cells are annual ET estimates. Their centres fall inside the outline. They do not measure pumping.
// Use the same north-up quarters for the inspection prompt, boundary sketch and downloaded report.
function sectionReadings(f, cells) {
  const rows = cells?.farms?.[f.id];
  if (!rows?.length || rows.length !== f.valid_pixels || confidence(f) !== 2 ||
      !(f.eta_m3 > 0 && f.beyond_m3 > 0)) return null;
  const {minCells, minShare} = RULES.section;
  const [w, s, e, n] = f.bbox, x = (w + e) / 2, y = (s + n) / 2;
  const parts = [['nw', w,y,x,n], ['ne', x,y,e,n], ['sw', w,s,x,y], ['se', x,s,e,y]]
    .map(([side, ...box]) => ({side, box, sum: 0, count: 0}));
  let sum = 0;
  for (const [col, row, mm] of rows) {
    const east = cells.x0 + (col + .5) * cells.dx >= x;
    const south = cells.y0 + (row + .5) * cells.dy < y;
    const part = parts[Number(east) + 2 * Number(south)];
    part.sum += mm; part.count++; sum += mm;
  }
  const avg = sum / rows.length;
  if (!(avg > 0)) return null;
  return parts.map(part => {
    const mean = part.count >= Math.max(minCells, minShare * rows.length) ? part.sum / part.count : null;
    return {...part, mean, avg, p:mean == null ? null : Math.round(100 * (mean - avg) / avg)};
  });
}

function checkSection(f, cells) {
  const parts = sectionReadings(f, cells);
  if (!parts) return null;
  const qualified = parts.filter(p => p.mean != null).sort((a, b) => b.mean - a.mean);
  if (qualified.length < 2 || qualified[0].mean === qualified[1].mean) return null;
  const {side, box, mean, avg, p} = qualified[0];
  if (mean - avg < avg * RULES.section.minExcess) return null;
  return {side, box, p};
}

function fieldLink(lang, id, visits) {
  const params = new URLSearchParams({lang});
  if (Number.isInteger(id) && id > 0) params.set('farm', id);
  if (Number.isInteger(visits) && visits > 0) params.set('visits', visits);
  return 'field.html#' + params;
}

// the part of a ring inside one box (Sutherland–Hodgman; the box is convex, the ring needn't be)
function clipRing(ring, ax, ay, bx, by) {
  const edges = [[p => p[0] >= ax, (p, q) => [ax, p[1] + (q[1] - p[1]) * (ax - p[0]) / (q[0] - p[0])]],
    [p => p[0] <= bx, (p, q) => [bx, p[1] + (q[1] - p[1]) * (bx - p[0]) / (q[0] - p[0])]],
    [p => p[1] >= ay, (p, q) => [p[0] + (q[0] - p[0]) * (ay - p[1]) / (q[1] - p[1]), ay]],
    [p => p[1] <= by, (p, q) => [p[0] + (q[0] - p[0]) * (by - p[1]) / (q[1] - p[1]), by]]];
  let out = ring;
  for (const [inside, cut] of edges) {
    const src = out; out = [];
    for (let k = 0; k < src.length; k++) {
      const p = src[k], q = src[(k + 1) % src.length];
      if (inside(q)) { if (!inside(p)) out.push(cut(p, q)); out.push(q); } else if (inside(p)) out.push(cut(p, q));
    }
    if (!out.length) break;
  }
  return out;
}

// Measure only the portion of the proposed search box inside the actual
// outline. A quarter of the bounding box can contain much more or less
// than a quarter of an irregular site. The local metre factors cancel
// in the area ratio. Shift to the first vertex to avoid cancellation.
function ringArea(ring) {
  if (ring.length < 3) return 0;
  const [x0,y0] = ring[0];
  return Math.abs(ring.reduce((sum, [x,y], i) => {
    const [a,b] = ring[(i+1) % ring.length];
    return sum + (x-x0)*(b-y0) - (y-y0)*(a-x0);
  }, 0)) / 2;
}

function firstCheckArea(farm, cells) {
  const section = checkSection(farm, cells);
  if (!section || !farm.outline?.length || !(farm.area_ha > 0)) return null;
  const polygon = clipRing(farm.outline, ...section.box);
  const fraction = ringArea(polygon) / ringArea(farm.outline);
  if (!(fraction > 0 && fraction <= 1)) return null;
  return {farm, section, polygon, ha:farm.area_ha * fraction};
}

function inspectionFootprint(farms, cells) {
  const sites = farms.map(f => firstCheckArea(f, cells)).filter(Boolean);
  if (!sites.length) return null;
  const whole = sites.reduce((total, row) => total + row.farm.area_ha, 0);
  const first = sites.reduce((total, row) => total + row.ha, 0);
  return {sites, whole, first, share:100 * first / whole};
}

// Compare the 2025 suggestion with later observations. Keep checkSection and the visit
// ranking independent of this data. Dates with ties never count as unique matches.
function scoreObservations(readings, kind, pick) {
  const days = readings.map(row => {
    const values = row.flatMap((r, i) => r ? [{i, v:r[0]}] : []);
    if (values.some(x => x.v == null)) return {incomplete:true};
    values.sort((a,b) => kind === 'heat' ? a.v-b.v : b.v-a.v);
    const [a,b] = values;
    return {winner:a.v === b.v ? null : a.i, lead:Math.round(Math.abs(a.v-b.v)*100)/100};
  });
  if (days.some(d => d.incomplete)) return {days, complete:false};
  const matches = i => days.filter(d => d.winner === i).length;
  const clear = days.filter(d => d.winner === pick && d.lead >= .5).length;
  return {days, complete:true, matches:matches(pick), clear};
}

// This optional data release must describe exactly the same directions and qualifying
// quarters as the current export. A partial file must never silently improve the score.
function recheckIndex(meta, farms, cells, data) {
  if (!cells || meta?.sample || meta?.eta_year !== 2025 || data?.year !== 2025 ||
      !Array.isArray(data.order) || data.order.join() !== 'nw,ne,sw,se' ||
      !Array.isArray(data.sites) || data.sites.length !== 49) return null;
  const kinds = ['heat','green'];
  const four = a => Array.isArray(a) && a.length === 4;
  const months = ['02','05','08','11'];
  if (kinds.some(k => !four(data[k]) || data[k].some((s,i) =>
      !/^2026-\d\d-\d\d$/.test(s?.date) || s.date.slice(5,7) !== months[i] || !Number.isFinite(Date.parse(s.date))))) return null;
  const original = farms.filter(f => checkSection(f,cells));
  if (original.length !== data.sites.length) return null;
  const index = new Map();
  for (const f of original) {
    const row = data.sites.find(s => s?.id === f.id);
    if (!row || row.side !== checkSection(f,cells).side || !four(row.count)) return null;
    const sections = sectionReadings(f,cells);
    if (sections.some((s,i) => row.count[i] !== (s.mean == null ? 0 : s.count))) return null;
    if (!four(row.palms) || row.palms.some(v => !Number.isInteger(v) || v < 0) ||
        row.palms.reduce((a,b)=>a+b,0) !== f.palms) return null;
    // Match the area calculation on the inspection sheet. The local projection factor
    // is constant within a farm, so cancels for both the area and density comparisons.
    const area = sections.map(q => q.mean == null ? 0 : ringArea(clipRing(f.outline,...q.box)));
    if (area.some((a,i) => row.count[i] && !a)) return null;
    const firstMax = values => values.indexOf(Math.max(...values));
    const pick = data.order.indexOf(row.side), largest = firstMax(area);
    const densest = firstMax(area.map((a,i) => a ? row.palms[i]/a : -1));
    const result = {row,pick,largest,densest};
    for (const k of kinds) {
      const valid = (r,i) => {
        if (!row.count[i]) return r === null;
        if (!Array.isArray(r) || r.length !== 3) return false;
        const [v,n,total] = r;
        if (!Number.isInteger(n) || !Number.isInteger(total) || n < 0 || total < n) return false;
        if (n < Math.max(.8*total, k === 'heat' ? 9 : 80)) return v === null;
        return Number.isFinite(v) && (k === 'heat' ? v >= -100 && v <= 100 : Math.abs(v) <= 1);
      };
      if (!four(row[k]) || !row[k].every(d => four(d) && d.every(valid))) return null;
      result[k] = scoreObservations(row[k],k,pick);
    }
    index.set(f.id,result);
  }
  return index;
}

function recheckTotals(index, kind, minLead = 0) {
  const all = [...index.values()].filter(r => r[kind].complete);
  const count = key => all.filter(r => r[kind].days.filter(
    day => day.winner === r[key] && day.lead >= minLead).length >= 3).length;
  return {n:all.length, hits:count('pick'), largest:count('largest'), densest:count('densest'), omitted:index.size-all.length};
}

function checkWholeSite(review) {
  return !!review && (!review.heat.complete || review.heat.matches < 3);
}

function laterAdvice(review,t) {
  const {heat, row} = review;
  if (!heat.complete) return t('laterMissing');
  const result = t(heat.matches ? 'laterCount' : 'laterFew',{side:t(row.side), hits:heat.matches, clear:heat.clear});
  return result + ' ' + t(checkWholeSite(review) ? 'laterWider' : heat.clear < 3 ? 'laterSmall' : 'laterCompare');
}

function inspectionCheck(f, cells, med, t, review) {
  const key = lookKey(f, confidence(f), med, RULES.denseFrom);
  const section = checkSection(f, cells);
  const action = key ? t('do' + key.slice(4)) : t(f.beyond_m3 == null ? 'missingAction' : 'zeroAction');
  const first = checkWholeSite(review) ? t('laterStop') : section && t('startSection', {side:t(section.side)});
  const text = first ? first + ' ' + action : action;
  return {key, section, text, action};
}

function sectionMethod(t) {
  const rule = RULES.section;
  return t('sectionRule', {cells: rule.minCells, share: rule.minShare * 100, diff: rule.minExcess * 100});
}
/* how far our yearly water is from FAO WaPOR's, in words: the gap (worked out here, never typed in), how
   closely the two maps agree (r, from the Earth Engine Console), and how we read a gap where ours is higher */
function waterGap(water, t, full = true) {
  if (!(water?.ours_mm > 0 && water?.wapor_mm > 0)) return '';
  const g = (water.ours_mm - water.wapor_mm) / water.wapor_mm * 100, p = Math.abs(g) < 10 ? Math.abs(g).toFixed(1) : fmt(Math.abs(g));
  const out = [t(g >= 0 ? 'gapHigher' : 'gapLower', {p})];
  if (water.r != null) out.push(t('agree', {r: water.r}));
  if (full && g > 0) out.push(t('gapReading'));
  return out.join(' ');
}
/* What-if, not a forecast: the estimated water above need on all farms, cut by x percent, and how much of it
   comes from farms of each confidence (low, medium, high), in percent */
function whatIf(farms, x) {
  const measured = farms.filter(f => f.beyond_m3 > 0), total = measured.reduce((s, f) => s + f.beyond_m3, 0);
  const share = [0, 0, 0]; measured.forEach(f => { share[confidence(f)] += f.beyond_m3; });
  const saved = total * x / 100;
  return {n: measured.length, saved, pools: approx(saved / RULES.pool), share: share.map(v => total ? Math.round(v / total * 100) : 0)};
}

// Compare two sites in the same survey. Area-normalised loss is the annual ET
// volume divided by mapped hectares. A missing observation is never a zero.
function pairMetrics(farms, first, second) {
  if (!first) return null;
  const rate = f => Number.isFinite(f.eta_m3) && f.area_ha > 0 ? Math.round(f.eta_m3 / f.area_ha) : null;
  const density = f => f.palms / f.area_ha;
  const distance = f => Math.abs(density(f) - density(first));
  const peer = farms.filter(g => g.id !== first.id && rate(g) !== null)
    .sort((a,b) => distance(a) - distance(b) || a.id - b.id)[0];
  const other = second || peer;
  if (!other || first.id === other.id) return null;
  const sites = [first,other], rates = sites.map(rate);
  return {sites, peer, rates, density:sites.map(f => Math.round(density(f))),
    delta:rates.includes(null) ? null : rates[0]-rates[1]};
}

function pairLink(lang, first, second, visits, example = false) {
  const query = new URLSearchParams({lang});
  for (const [key,v] of [['farm',first],['with',second],['visits',visits]]) {
    if (Number.isSafeInteger(v) && v > 0) query.set(key,v);
  }
  if (example) query.set('example','1');
  return 'pair.html#'+query;
}

// Plan against one team budget. Use integer AED-minutes to avoid rounding a
// fractional hourly cost before deciding how many complete visits will fit.
function fieldCosts(plan, {minutes, hourly, travel, setup, budget}) {
  if (!plan || ![minutes,hourly,travel,setup,budget].every(v => Number.isSafeInteger(v) && v>=0 && v<=1e6)
      || minutes < 1 || minutes > 1440) return null;
  const unit = minutes * hourly + travel * 60;
  const affordable = budget < setup ? 0 : unit ? Math.floor((budget-setup)*60 / unit) : plan.max;
  const rows = [plan.n,plan.count,plan.n+plan.extra.length].map(n =>
    ({n, hours:n*minutes/60, cost:setup+n*unit/60}));
  return {fits:Math.min(plan.max,affordable), rows};
}
