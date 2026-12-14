/* Liwa Twin: what the map (app.js) and the about page (about.js) share: the words on screen in English and
   Arabic, the Arabic nouns after a number, and the rules behind the figures. Loaded before either script. */
'use strict';

/* ---------- rules: each one is a choice we made, shown on screen as a rule, not a measurement ---------- */
const RULES = {
  needPerPalm: 50,                                      // m³ a palm a year: our assumption, from published date-palm water-use studies (not a measurement)
  pool: 2500,                                           // m³ in an Olympic pool
  top: 10,                                              // the sheet's first line and the about page: the farms that lose the most above need
  similar: 40,                                          // a farm is compared with the 40 farms closest to it in palms a hectare (a rule)
  // How far to trust a farm's water, by its size alone: Landsat reads heat in 100 m squares (1 ha each),
  // so a small farm is only a few squares, partly mixed with the sand around it. A rule, not a measurement.
  confidence: {high: {ha: 5, palms: 300}, medium: {ha: 2, palms: 100}},
  // Where to look first on a farm, by rule: 60 palms a hectare or more is dense, and its water above need (per
  // hectare) is set against the oasis median. A prompt for where to look, not a finding.
  denseFrom: 60,
  cuts: [0, 40, 10, 10],                                // the what-if slider: from 0% to 40% in steps of 10%, opening at 10%
  exaggeration: 1.5,                                    // dunes drawn 1.5 times taller; the credits say so
  depthScale: 2,                                        // the depth view: 1 cm of water stands as 2 m of column; the key says so
  labels: 3,                                            // the depth view: the tallest columns named on the scene
  // inside a farm: each 30 m square against the farm's own average, in five steps (% from the average); a rule
  inside: [-50, -20, 20, 50],
  // what-if, not a finding: the need a palm worked out again at these values (m³ a year), beside our 50
  needWhatIf: [35, 50, 65],
};

/* ---------- words, English and Arabic ----------
   Numbers and units are joined by a no-break space so they never split across lines.
   Inside Arabic, Latin names sit in <bdi> so they keep their order; names with a hyphen never split. */
const NB = ' ';                                    // no-break space
const TX = {
  en: {
    about: `Liwa’s farms are watered mostly from groundwater. Each point of light is one real palm in Liwa, Al Dhafra, found in a 1${NB}m <span class="nw">tree-height</span> map made by Meta and the World Resources Institute. The water comes from Landsat’s heat readings, measured in <span class="nw">Google Earth Engine</span>.`,
    flight: 'Flying to Liwa…', alt: `{v}${NB}km above the ground`,
    lead: '{palmsN} counted from space, on <b>{farms}</b> {farmsN}. Above what their palms need, the farms lose an estimated <b>{beyond}</b> of water to the air a year, about <b>{pools}</b> Olympic pools.',
    // what water above need is, wherever a figure of it stands (the sheet, the label, the sum, the key, the about page)
    aboveWhat: 'Lost to the air above what its palms need: includes soil, other plants, windbreaks and irrigation losses, and some is deliberate (growers add extra to flush salts). Estimated.',
    aboveIncl: 'That includes soil, other plants, windbreaks and irrigation losses, and some is deliberate (growers add extra to flush salts).',
    leadDry: '{palmsN} counted from space, on <b>{farms}</b> {farmsN}. Their water is not measured yet.',
    m3: 'm³', million: `{v}${NB}million${NB}m³`, mm: 'mm', cm: 'cm', m: 'm', km: 'km',
    mPalms: 'Palms', mWater: 'Water', mPalmsKey: 'Palms (key 1)', mWaterKey: 'Water (key 2)', mDepth: 'Depth', mDepthKey: 'Depth (key 3)',
    keyHeight: `Heights not to scale: 1${NB}cm of water${NB}=${NB}{n}${NB}m of column.`,
    legendPalms: 'Each point of light is one palm, at the top of its crown.',
    whatLost: 'Lost to the air means water that leaves the farm as vapour from its leaves and soil, estimated from satellite heat. It is not the amount irrigated. Above need, it includes soil, other plants, windbreaks and irrigation losses, and some is deliberate (growers add extra to flush salts).',
    keyColour: `Each lighter tint: 30${NB}cm more water a year lost to the air above need.`,
    keyDepth: `Depth: that water spread over the farm; 30${NB}cm over one hectare is 3,000${NB}m³.`,
    needRule: `Need: {need}${NB}m³ a palm a year, the same for every palm, whatever its age or size.`,
    conf: 'Confidence: {level}', confLevel: ['low', 'medium', 'high'],
    confRule: `Confidence comes from a rule on size, not a measurement: high from {hHa}${NB}ha and {hP} palms, medium from {mHa}${NB}ha and {mP}, low below that, as satellite heat is read in 100${NB}m squares.`,
    lookSparse: 'Few palms for the water lost: check soil evaporation, weeds and other plants first.',
    lookDense: 'Many palms and a lot of water: check the irrigation schedule and leaks first.',
    lookUnsure: 'Our estimate is least certain here: check on site first.',
    lookLess: 'Less water lost than most farms in Liwa.',
    lookRule: `A prompt to look, not a finding. The rule: low confidence means check on site first; otherwise water above need is set against the oasis median, {med}${NB}cm (here {cm}${NB}cm), and above it {dense} palms a hectare or more counts as dense (here {d}).`,
    whatIf: 'What-if, not a forecast. Some water above need is deliberate, to flush salts. If farms cut it by <b class="num">{x}%</b>:',
    whatIfAria: 'Cut in the water above need, in percent',
    whatIfSaved: 'an estimated <b>{v}</b> a year saved, about <b>{pools}</b> Olympic pools.',
    whatIfConf: 'Confidence of the farms behind that estimate, by their share of the water: high {h}%, medium {m}%, low {l}%.',
    oman: 'Trials in Oman reported savings of up to 40% by switching from bubblers to subsurface drip, with no loss of fruit.',
    omanSrc: 'Sources: Al Wahaibi et al. 2018, Oman, subsurface drip irrigation on date palm; ICARDA.',
    navLabel: 'Pages', navMap: 'Map', navHow: 'How it works', navProof: 'Proof', navAct: 'Act', navAbout: 'About',
    rankMore: 'Show more', rankLess: 'Show fewer',
    whatIfOpen: 'What if farms cut the water above need?', whatIfClose: 'Hide the what-if',
    /* the about page (about.html) */
    abTitle: 'Liwa Twin: how it works, proof and what to do',
    picCredit: 'Picture: our render of the twin on <a href="https://s2maps.eu">Sentinel-2 cloudless 2024</a> by EOX IT Services, contains modified Copernicus Sentinel data.',
    claim: 'See where Liwa’s water goes, farm by farm.', openMap: 'Open the map',
    openSub: 'Find the farms to visit first, and what each palm needs this week.',
    topShare: '<b>{n}</b> farms ({p}% of all) hold about <b>{share}%</b> of the estimated water above need: start here.', topHow: 'How it is worked out',
    showTop: 'Show the {n} farms', showAll: 'Show all the farms',
    // find my farm: by the device's location (asked for only when pressed), by farm number, or by place name
    findBtn: 'Find my farm', findWhy: 'Uses your location once, on this device only, to find your farm. It is not sent or kept.',
    findL: 'Or search by farm number or place', findPh: 'Farm number or place', findGo: 'Search',
    findLooking: 'Finding where you are…', findDenied: 'Location was not allowed. Search by farm number or place instead.',
    findNoGeo: 'This browser cannot give a location. Search by farm number or place instead.',
    findOn: 'You are on Farm {id}.', findNear: 'Nearest farm: Farm {id}, about {d} away.', findFar: 'You are about {d} from the nearest farm in the twin, Farm {id}.',
    findNone: 'No farm {q} in the twin: the farms are numbered 1 to {max}.', findPlace: 'Searching places…',
    findPlaceNone: 'No place called “{q}” found near Liwa.', findPlaceHit: 'Nearest farm to {place}: Farm {id}.',
    findFail: 'The place search could not be reached. Search by farm number instead.',
    findNote: 'A place name you type is sent to OpenStreetMap to look it up. Farm numbers and your location stay on this device.',
    placeCredit: 'Place search: OpenStreetMap Nominatim (© OpenStreetMap contributors).',
    // the depth view: the tallest columns named on the scene
    colLabel: 'Farm {id}, {v} estimated',
    // the farm label's first block
    // the one thing to check first, from the "where to look first" rule, and why
    doL: 'First thing to check', doDense: 'Check the irrigation schedule and leaks.', doSparse: 'Check soil evaporation, weeds and other plants.',
    doUnsure: 'Check on site: our estimate is least certain here.', doLess: 'Lower priority: it loses less water a hectare than most farms in Liwa.',
    doRule: 'Why: {why}. A prompt by rule, not a finding.',
    whyDense: 'many palms, and more water lost a hectare than the oasis median', whySparse: 'few palms for the water lost a hectare, which is above the oasis median',
    whyUnsure: `a small farm, read in few 100${NB}m heat squares`, whyLess: 'its water lost a hectare is at or below the oasis median',
    qRankL: 'Water lost per hectare, compared with similar farms', qMm: '{mm} a year above need, estimated', qNone: 'None above need: within what its palms need.',
    qRankMore: 'More than {p}% of the {k} most similar farms', qRankLess: 'Less than {p}% of the {k} most similar farms',
    qRankNote: 'Similar means closest in palms a hectare. Comparing farms is more reliable than the figure itself{r}.',
    qRankR: ': {r} agreement with FAO WaPOR on which areas are wetter',
    // inside the farm: its 30 m squares against its own average
    inL: 'Inside the farm', inKey: `Lighter squares lose more water than the rest of this farm, darker ones less. Heat is read in 100${NB}m squares, so this is a rough guide, not block by block.`,
    inDrier: 'drier', inAvg: 'about average', inWetter: 'wetter', inRule: 'By rule: a square within 20% of the farm’s average counts as about average.',
    inDepth: 'Switch to Water or Palms to see which parts of the farm lose more.',
    qWeekL: 'A palm needs this week', qWeek: '{l} litres a day', qWeekLive: 'Open-Meteo forecast for Liwa.', qWeekTyp: 'Typical for {mon}; the live forecast was not reachable.',
    share: 'Share this farm', copied: 'Link copied', copyFail: 'Copy this link: {url}',
    depthOver: 'Spread over its {ha} ha, that is {cm} of water a year above need.',
    usersNote: 'What each could do. No farmer, agency or institution uses, supports or endorses the twin.',
    abHead: 'How the twin is made, how far to trust it, and where to start.',
    backMap: 'Back to the map',
    // the case, as the Track 1 brief asks for it: what we protect, what threatens it, how the twin cuts the harm
    caseLabel: 'The case in three lines',
    case: [['What we protect', 'Liwa’s groundwater. The oasis’s date farms are watered mostly from groundwater, and the UAE has a hyper-arid climate.', 'How it is measured', 'how'],
      ['What threatens it', 'Water use in a hyper-arid climate. The twin estimates {beyond} a year lost to the air above what the palms need, about {pools} Olympic pools{poolsN}. That includes soil, other plants, windbreaks and irrigation losses, and some is deliberate, to flush salts.', 'How far to trust it', 'proof'],
      ['How the twin cuts the harm', 'It finds the farms that lose the most and says what to check first on each. What-if: if they cut the water above need by {x}%, about {saved} a year less would be lost.', 'Where to start', 'act']],
    // what the method rests on: each source, what it gives the twin, and who publishes it
    basisH: 'What it rests on',
    basis: [['CHMv2 canopy height map', `Every tree’s height in 1${NB}m squares, from satellite pictures.`, 'Meta and the World Resources Institute'],
      ['Landsat 8 and 9', `The heat of the ground in every clear picture of the year, in 30${NB}m squares.`, 'USGS and NASA'],
      ['Our heat-to-water scale', 'Inspired by SSEBop (USGS) and SEBAL/METRIC: in each picture dry sand loses none and the greenest farms the full rate, in SSEBop’s linear form.', 'Our own variant, not the published methods'],
      ['FAO WaPOR v3', 'Reference evaporation month by month, and a second water map to check ours against.', 'Food and Agriculture Organization of the UN'],
      ['What a palm needs', `50${NB}m³ a palm a year, every palm the same: an assumption drawn from published date-palm water-use studies, not a measurement.`, 'Our assumption']],
    // the proof in three figures, read from checks.json
    proofStats: ['farms counted by hand, on outlines alone', 'of them counted twice, by two people who did not see each other’s count', 'agreement with FAO WaPOR’s water map on which areas are wetter (correlation, {year})'],
    // who it could help, and what each could do with it; no one named here uses, supports or endorses the twin
    usersH: 'Who gets what',
    users: [['A farmer', 'Could open their farm and see how it ranks against farms with a similar palm density, what a palm needs this week, and where to look first.'],
      ['An inspector or regulator', 'Could start with the {n} farms that lose the most above need, which hold about {share}% of the estimated total, and plan visits from there.'],
      ['A researcher', 'Could check the method and its data limits on this page, and run every step again from the open code.']],
    howH: 'How it works',
    how: [`<b>Palms.</b> Every palm is a peak in Meta and WRI’s 1${NB}m canopy height map (CHMv2) at least 3${NB}m tall, with nothing taller within 3${NB}m.`,
      `<b>Farms.</b> Palms within about 15${NB}m of each other are joined into one farm, and a group of at least 30 palms is drawn as a farm with an outline around it.`,
      `<b>Water lost to the air.</b> Landsat 8/9 reads the heat of the ground. In each picture the greenest farms (cool) and dry sand (hot) set the two ends of a scale; every 30${NB}m square is placed on that scale and multiplied by FAO WaPOR’s reference evaporation, then the pictures are added up over the year.`,
      `<b>Need.</b> Each palm is given {need}${NB}m³ a year, the same for every palm. What a farm loses to the air above that is its water above need, drawn as a depth of water over the farm. It includes soil, other plants, windbreaks and irrigation losses, and some is deliberate, to flush salts.`],
    // what each step gave on this oasis, read from site/data
    howRes: ['{palms} {palmsN} found', '{farms} {farmsN}, holding {inFarms} of the palms', '{eta} a year lost to the air on those farms', '{beyond} a year above what their palms need, estimated'],
    chartCap: 'Each farm counted by hand, against the twin’s count for the same outline.',
    chartUnit: 'palms on the farm', tableShow: 'The numbers as a table',
    limitsH: 'Assumptions and limits',
    limits: ['The palms come from pictures taken {years}: farms planted since then, and palms under 3${NB}m, are missing.'.replace('${NB}', NB),
      `Landsat reads heat in 100${NB}m squares, so a small farm is only a few squares, partly mixed with the sand around it.`,
      `The need is one number for every palm, {need}${NB}m³ a year: a young offshoot and a 25-year-old palm count the same, whatever their size or variety.`,
      'A farm’s outline holds ground that is not palm: soil, paths, windbreaks and other crops. Their water is counted in the farm’s figure, so water above need is not water the palms drank.',
      'We don’t know how salty each farm’s well water is, so we can’t tell how much of the water above need is deliberate, used to flush salts from the soil.',
      `The reference evaporation comes from FAO WaPOR v3 (<a href="https://data.apps.fao.org/catalog/iso/6f487301-9731-4317-b620-faeccc976443">its catalogue entry</a>): worked out with the FAO Penman–Monteith equation from daily solar radiation and weather data (temperature, humidity and wind) on a grid about 30${NB}km across, so it cannot show differences between nearby farms.`,
      'Bare ground is counted as losing no water, so a farm’s loss comes from its green parts only.'],
    // what-if, not a finding: the need a palm worked out again (RULES.needWhatIf)
    needIfH: 'What-if: a different need a palm',
    needIfIntro: 'The need of {need}${NB}m³ a palm a year is our assumption. What-if, not a finding: the oasis total above need and the {n} farms that lose the most, worked out again at other needs.'.replace('${NB}', NB),
    colNeed: 'Need a palm a year', colTotal: 'Above need, all farms, estimated', colTop: 'Of the top {n} at {need}${NB}m³, still in the top {n}'.replace('${NB}', NB), colOrder: 'Their order',
    ofN: '{k} of {n}', orderSame: 'unchanged', orderChanged: 'changes',
    needIfSame: 'The same {n} farms lose the most at every need tried.', needIfDiff: 'The top {n} is not the same at every need tried. The most farms replaced at any one need: {k}.',
    // what a farm manager told us: quoted exactly, by role only
    mgrH: 'What a farm manager told us',
    mgrQuotes: [['Give me something I can actually act on.', 'A date-palm farm manager in Al Dhafra'],
      ['Let me search my farm number or drop a pin.', 'A date-palm farm manager in Al Dhafra']],
    mgrNote: 'Quoted in their own words, by role only.',
    mgrChanged: 'What we changed: each farm label now starts with the one thing to check, and “Find my farm” finds a farm by number, by place or by your location.',
    proofH: 'Proof',
    proofIntro: 'We counted palms by hand on {k} {farmsN} in Google Earth, on outlines alone, without seeing the twin’s count, and set the counts against the twin.',
    proofTwice: 'Farms {ids} were counted twice, blind: by two people who did not see each other’s count. The table shows the average of the two.',
    proofNone: 'No hand counts yet.',
    colFarm: 'Farm', colTwin: 'In the twin', colHand: 'By hand', colDiff: 'Difference', colPic: 'Picture',
    total: 'All {k} {farmsN}',
    proofFewer: 'In total the twin finds {twin} palms where the hand counts find {hand}: {p}% fewer.',
    proofMore: 'In total the twin finds {twin} palms where the hand counts find {hand}: {p}% more.',
    proofWaterNote: 'WaPOR is FAO’s own satellite estimate, so this compares two estimates; it is not a measurement on the ground.',
    gapHigher: 'Ours is {p}% higher.', gapLower: 'Ours is {p}% lower.',
    agree: 'The two maps agree on which areas are wetter (correlation {r}).',
    gapReading: 'We read the gap as our scale giving the greenest farms the full reference rate, so treat our figure as the upper end of the range.',
    testersH: 'What testers told us',
    testersNote: 'Quoted in their own words.',
    quotes: [['I’d be cautious about interpreting all evapotranspiration as wasted water.', 'An agricultural reviewer'],
      ['I think explaining the methodology and its limitations will be important if you want farmers or water-management professionals to take the results seriously.', 'An agricultural reviewer'],
      ['Being able to see individual palms across Liwa makes the scale of the project much clearer.', 'A first-time user']],
    changed: `What we changed: the map now says what “lost to the air” means and that not all of it can be saved, states the {need}${NB}m³ need next to the figures, marks each farm’s confidence, and this page sets out the method and its limits.`,
    actH: 'Act',
    actIntro: 'Two prompts for where to start. Both are rules, not findings.',
    lookRulesH: 'Where to look first, farm by farm',
    lookIf: {lookUnsure: 'Low confidence', lookLess: `Medium or high confidence, water above need at or below the oasis median of {med}${NB}cm`,
      lookDense: 'Above the median, {dense} palms a hectare or more', lookSparse: 'Above the median, fewer than {dense} palms a hectare'},
    lookAbout: 'A prompt to look, not a finding: each farm with water above need gets one line on its label, by this rule. The number of farms that get each line is in brackets.',
    lookNone: 'A farm with no water above need gets no line.',
    lookCount: '{n} {farmsN}',
    actMap: 'Open a farm on the map to read its own line.',
    sourcesH: 'Sources',
    top: 'The farms that lose the most above need', topRow: 'Farm {id}, {v}, confidence {level}',
    hintClick: 'Click a farm to read its water.', hintTap: 'Tap a farm to read its water.',
    farm: 'Farm {id}', sub: `{n} palms on {ha}${NB}ha`,
    depthL: 'of water a year lost to the air above what its palms need, estimated.', within: 'All of it within what its palms need.',
    notMeasured: 'Water not measured yet (Step 4 of the guide).',
    rLost: 'Lost to the air', rNeed: 'What the palms need', rBeyond: 'Above need', eq: 'about {pools} Olympic pools',
    weekLive: 'This week each palm needs about {l} litres a day (<span class="nw">Open-Meteo</span> forecast for Liwa).',
    weekTyp: 'This week each palm needs about {l} litres a day, typical for {mon}; the live forecast was not reachable.',
    noteFar: 'Fly down to watch the water rise around the palms to that depth, to scale.',
    noteClose: `The water is that deep, to scale: it reaches the {part} of the person standing in it, 1.75${NB}m tall.`,
    noteOver: `The water is that deep, to scale: over the head of the person standing in it, 1.75${NB}m tall.`,
    body: ['ankles', 'knees', 'waist', 'chest', 'shoulders', 'chin'],
    story: 'Watch it play by itself, 40 seconds', stop: 'Stop',
    checkFarm: 'Counted by hand on a {pic} picture: {n} palms (ours: {ours}).',
    checkPalms: 'Checked by hand on {k} {farmsN}: our counts differ by {p}% on average.',
    checkWater: `Compared with FAO WaPOR on the same farmland in {year}: {ours}${NB}mm a year here, {theirs}${NB}mm in WaPOR.`,
    more: 'Show the sum', less: 'Hide the sum', legendMore: 'More about these numbers', legendLess: 'Fewer notes',
    abPicAlt: 'Liwa from above in the depth view: each farm stands as a column as tall as the water it loses to the air above what its palms need; the lighter and taller, the more.', worst: 'Show the farm that loses the most', view: 'View',
    fly: 'Fly down to the palms', back: 'Back up to the farms', close: 'Close', lang: 'عربي', north: 'Point north',
    noData: 'No palm data yet. Run Step 2 of the build guide.', sample: 'Test data: these are not real palms.',
    noWebgl: 'This view needs WebGL 2, which is off or missing in this browser. Open it in a recent Chrome, Edge, Safari or Firefox.',
    credits: [`Palms: CHMv2 1${NB}m canopy height map by Meta and WRI <span class="nw">(CC BY 4.0)</span>, made from pictures taken <span class="nw">{years}</span>. Farms planted since then and young palms under 3${NB}m are not counted.`,
      'Water: <span class="nw">Landsat 8/9</span> heat and greenness, <span class="nw">FAO WaPOR</span>. Terrain: <span class="nw">AWS Terrain Tiles</span>, heights ×{x}',
      'Picture: <a class="nw" href="https://s2maps.eu">Sentinel-2 cloudless 2024</a> by <span class="nw">EOX IT Services</span> (contains modified Copernicus Sentinel data)'],
    creditsNoYears: `Palms: CHMv2 1${NB}m canopy height map by Meta and WRI <span class="nw">(CC BY 4.0)</span>. Newer farms and young palms under 3${NB}m are not counted.`,
    creditShort: `Palms: Meta and WRI <span class="nw">(CC BY 4.0)</span>. Picture: <a class="nw" href="https://s2maps.eu">Sentinel-2 cloudless 2024</a> by <span class="nw">EOX IT Services</span> (contains modified Copernicus Sentinel data). Water: Landsat, <span class="nw">FAO WaPOR</span>. Terrain: AWS, <span class="nw">heights ×{x}</span>.`,
    sourcesOpen: 'All sources', sourcesClose: 'Hide sources'},
  ar: {
    about: 'تُروى مزارع ليوا في الغالب من المياه الجوفية. كل نقطة ضوء نخلة حقيقية في ليوا بمنطقة الظفرة، وُجدت في خريطة لارتفاع الأشجار بدقة متر واحد من إعداد ميتا ومعهد الموارد العالمية. والمياه من قراءات الحرارة التي يلتقطها القمر الصناعي لاندسات، محسوبة في <bdi>Google Earth Engine</bdi>.',
    flight: 'في الطريق إلى ليوا…', alt: `{v}${NB}كم فوق الأرض`,
    lead: '{palmsN} معدودة من الفضاء، في <b>{farms}</b> {farmsN}. وفوق حاجة نخيلها، تفقد المزارع في الهواء بحسب تقديرنا <b>{beyond}</b> من المياه سنوياً، أي نحو <b>{pools}</b> {poolsN}.',
    aboveWhat: 'المفقود في الهواء فوق حاجة النخيل: يشمل التربة والنباتات الأخرى ومصدّات الرياح وفواقد الري، وبعضه مقصود (يضيف المزارعون ماءً زائداً لغسل الأملاح). وهو تقدير.',
    aboveIncl: 'ويشمل ذلك التربة والنباتات الأخرى ومصدّات الرياح وفواقد الري، وبعضه مقصود (يضيف المزارعون ماءً زائداً لغسل الأملاح).',
    leadDry: '{palmsN} معدودة من الفضاء، في <b>{farms}</b> {farmsN}. لم تُقَس مياهها بعد.',
    m3: 'م³', million: `{v}${NB}مليون${NB}م³`, mm: 'مم', cm: 'سم', m: 'م', km: 'كم',
    mPalms: 'النخيل', mWater: 'المياه', mPalmsKey: 'النخيل (المفتاح 1)', mWaterKey: 'المياه (المفتاح 2)', mDepth: 'العمق', mDepthKey: 'العمق (المفتاح 3)',
    keyHeight: `الارتفاعات ليست بمقياس حقيقي: كل 1${NB}سم من الماء${NB}=${NB}{n}${NB}م من العمود.`,
    legendPalms: 'كل نقطة ضوء نخلة واحدة، عند قمة تاجها.',
    whatLost: 'المفقود في الهواء هو الماء الذي يغادر المزرعة بخاراً من أوراقها وتربتها، ويُقدَّر من حرارة السطح في صور الأقمار الصناعية. وهو ليس كمية الري. وما فوق الحاجة منه يشمل التربة والنباتات الأخرى ومصدّات الرياح وفواقد الري، وبعضه مقصود (يضيف المزارعون ماءً زائداً لغسل الأملاح).',
    keyColour: `كل درجة أفتح: 30${NB}سم إضافية سنوياً من المياه المفقودة في الهواء فوق الحاجة.`,
    keyDepth: `العمق: تلك المياه موزعةً على المزرعة؛ و30${NB}سم على هكتار واحد تساوي 3,000${NB}م³.`,
    needRule: `الحاجة: {need}${NB}م³ لكل نخلة سنوياً، وهي واحدة لكل نخلة مهما كان عمرها أو حجمها.`,
    conf: 'الثقة: {level}', confLevel: ['منخفضة', 'متوسطة', 'عالية'],
    confRule: `تأتي الثقة من قاعدة على الحجم، لا من قياس: عالية من {hHa}${NB}{hHaN} و{hP} نخلة، ومتوسطة من {mHa}${NB}{mHaN} و{mP} نخلة، ومنخفضة دون ذلك، لأن حرارة السطح تُقرأ في مربعات عرضها 100${NB}م.`,
    lookSparse: 'نخيل قليل مقابل المياه المفقودة: افحص أولاً التبخر من التربة والأعشاب والنباتات الأخرى.',
    lookDense: 'نخيل كثير ومياه كثيرة: افحص أولاً جدول الري والتسربات.',
    lookUnsure: 'تقديرنا أقل يقيناً هنا: تحقّق في الموقع أولاً.',
    lookLess: 'تفقد مياهاً أقل مما تفقده معظم مزارع ليوا.',
    lookRule: `دعوة إلى البحث، لا نتيجة. القاعدة: الثقة المنخفضة تعني التحقق في الموقع أولاً؛ وإلا تُقارَن المياه فوق الحاجة بوسيط الواحة، {med}${NB}سم (هنا {cm}${NB}سم)، وفوقه تُعدّ {dense} نخلة أو أكثر في الهكتار كثافة عالية (هنا {d}).`,
    whatIf: 'افتراض، لا توقّع. بعض المياه فوق الحاجة مقصود لغسل الأملاح. لو خفّضتها المزارع بنسبة <b class="num">{x}%</b>:',
    whatIfAria: 'نسبة الخفض في المياه فوق الحاجة',
    whatIfSaved: 'يُوفَّر بحسب تقديرنا <b>{v}</b> سنوياً، أي نحو <b>{pools}</b> {poolsN}.',
    whatIfConf: 'الثقة في المزارع التي يقوم عليها هذا التقدير، بحسب حصتها من المياه: عالية {h}%، ومتوسطة {m}%، ومنخفضة {l}%.',
    oman: 'أفادت تجارب في عُمان بتوفير يصل إلى 40% عند التحول من الري بالفوّارات إلى الري بالتنقيط تحت السطحي، دون نقص في الثمار.',
    omanSrc: 'المصادر: <bdi>Al Wahaibi et al. 2018</bdi>، عُمان، الري بالتنقيط تحت السطحي للنخيل؛ <bdi>ICARDA</bdi>.',
    navLabel: 'الصفحات', navMap: 'الخريطة', navHow: 'كيف يعمل', navProof: 'الإثبات', navAct: 'ماذا نفعل', navAbout: 'عن المشروع',
    rankMore: 'اعرض المزيد', rankLess: 'اعرض أقل',
    whatIfOpen: 'ماذا لو خفّضت المزارع المياه فوق الحاجة؟', whatIfClose: 'أخفِ الافتراض',
    abTitle: 'توأم ليوا: كيف يعمل، والإثبات، وماذا نفعل',
    picCredit: 'الصورة: رسمنا للتوأم على <a href="https://s2maps.eu"><bdi>Sentinel-2 cloudless 2024</bdi></a> من <bdi>EOX IT Services</bdi>، وتتضمن بيانات معدّلة من <bdi>Copernicus Sentinel</bdi>.',
    claim: 'اعرف أين تذهب مياه ليوا، مزرعةً مزرعة.', openMap: 'افتح الخريطة',
    openSub: 'اعرف المزارع التي تُزار أولاً، وما تحتاجه كل نخلة هذا الأسبوع.',
    topShare: 'تضم <b>{n}</b> {farmsN} ({p}% من الكل) نحو <b>{share}%</b> من المياه المقدّرة فوق الحاجة: ابدأ من هنا.', topHow: 'طريقة الحساب',
    showTop: 'اعرض أعلى {n} مزارع', showAll: 'اعرض كل المزارع',
    findBtn: 'اعثر على مزرعتي', findWhy: 'يستخدم موقعك مرة واحدة، على هذا الجهاز فقط، ليجد مزرعتك. لا يُرسَل ولا يُحفظ.',
    findL: 'أو ابحث برقم المزرعة أو اسم المكان', findPh: 'رقم المزرعة أو اسم المكان', findGo: 'ابحث',
    findLooking: 'جارٍ تحديد موقعك…', findDenied: 'لم يُسمح بالوصول إلى الموقع. ابحث برقم المزرعة أو اسم المكان بدلاً من ذلك.',
    findNoGeo: 'لا يستطيع هذا المتصفح تحديد الموقع. ابحث برقم المزرعة أو اسم المكان بدلاً من ذلك.',
    findOn: 'أنت في المزرعة {id}.', findNear: 'أقرب مزرعة: المزرعة {id}، على بعد نحو {d}.', findFar: 'أنت على بعد نحو {d} من أقرب مزرعة في التوأم، المزرعة {id}.',
    findNone: 'لا توجد مزرعة رقم {q} في التوأم: أرقام المزارع من 1 إلى {max}.', findPlace: 'جارٍ البحث عن المكان…',
    findPlaceNone: 'لم يُعثر على مكان باسم «{q}» قرب ليوا.', findPlaceHit: 'أقرب مزرعة إلى {place}: المزرعة {id}.',
    findFail: 'تعذّر الوصول إلى البحث عن الأماكن. ابحث برقم المزرعة بدلاً من ذلك.',
    findNote: 'يُرسَل اسم المكان الذي تكتبه إلى <bdi>OpenStreetMap</bdi> للبحث عنه. أما رقم المزرعة وموقعك فيبقيان على هذا الجهاز.',
    placeCredit: 'البحث عن الأماكن: <bdi>OpenStreetMap Nominatim</bdi> (© المساهمون في <bdi>OpenStreetMap</bdi>).',
    colLabel: 'المزرعة {id}، {v} تقديراً',
    doL: 'أول ما يُفحص', doDense: 'افحص جدول الري والتسربات.', doSparse: 'افحص التبخر من التربة والأعشاب والنباتات الأخرى.',
    doUnsure: 'تحقّق في الموقع: تقديرنا أقل يقيناً هنا.', doLess: 'أولوية أدنى: تفقد للهكتار مياهاً أقل مما تفقده معظم مزارع ليوا.',
    doRule: 'السبب: {why}. دعوة إلى البحث بقاعدة، لا نتيجة.',
    whyDense: 'نخيل كثير، ومياه مفقودة للهكتار أكثر من وسيط الواحة', whySparse: 'نخيل قليل مقابل المياه المفقودة للهكتار، وهي فوق وسيط الواحة',
    whyUnsure: `مزرعة صغيرة تُقرأ في مربعات حرارة قليلة عرضها 100${NB}م`, whyLess: 'مياهها المفقودة للهكتار عند وسيط الواحة أو دونه',
    qRankL: 'المياه المفقودة للهكتار، مقارنةً بالمزارع المشابهة', qMm: '{mm} سنوياً فوق الحاجة، تقديراً', qNone: 'لا شيء فوق الحاجة: كلها ضمن حاجة نخيلها.',
    qRankMore: 'أكثر من {p}% من أشبه {k} مزرعة بها', qRankLess: 'أقل من {p}% من أشبه {k} مزرعة بها',
    qRankNote: 'الأشبه هي الأقرب في عدد النخيل للهكتار. المقارنة بين المزارع أوثق من الرقم نفسه{r}.',
    inL: 'داخل المزرعة', inKey: `المربعات الأفتح تفقد مياهاً أكثر من بقية هذه المزرعة، والأغمق أقل. تُقرأ الحرارة في مربعات عرضها 100${NB}م، فهذا دليل تقريبي، لا قراءة لكل قطعة.`,
    inDrier: 'أجفّ', inAvg: 'قرب المتوسط', inWetter: 'أرطب', inRule: 'بقاعدة: المربع الذي يقع ضمن 20% من متوسط المزرعة يُعدّ قرب المتوسط.',
    inDepth: 'انتقل إلى المياه أو النخيل لترى أي أجزاء المزرعة تفقد أكثر.',
    qRankR: '؛ إذ يبلغ الاتفاق مع <bdi>FAO WaPOR</bdi> على المناطق الأكثر رطوبة {r}',
    qWeekL: 'ما تحتاجه النخلة هذا الأسبوع', qWeek: '{l} {litresN} يومياً', qWeekLive: 'توقعات <bdi class="nw">Open-Meteo</bdi> لليوا.', qWeekTyp: 'قيمة معتادة في {mon}؛ لم تتوفر التوقعات الحية.',
    share: 'شارك هذه المزرعة', copied: 'نُسخ الرابط', copyFail: 'انسخ هذا الرابط: {url}',
    depthOver: 'موزعةً على مساحتها البالغة {ha} هكتار، يساوي ذلك {cm} من المياه سنوياً فوق الحاجة.',
    usersNote: 'هذا ما يمكن لكل منهم فعله. لا يستخدم التوأمَ أيُّ مزارع أو جهة أو مؤسسة، ولا يدعمه أو يعتمده أحد منهم.',
    abHead: 'كيف صُنع التوأم، وإلى أي حد يمكن الوثوق به، ومن أين نبدأ.',
    backMap: 'العودة إلى الخريطة',
    caseLabel: 'القضية في ثلاثة أسطر',
    case: [['ما نحميه', 'المياه الجوفية في ليوا. تُروى مزارع النخيل في الواحة في الغالب من المياه الجوفية، ومناخ الإمارات شديد الجفاف.', 'كيف نقيس', 'how'],
      ['ما يهددها', 'استهلاك المياه في مناخ شديد الجفاف. يقدّر التوأم أن {beyond} سنوياً تُفقد في الهواء فوق حاجة النخيل، أي نحو {pools} {poolsN}. ويشمل ذلك التربة والنباتات الأخرى ومصدّات الرياح وفواقد الري، وبعضه مقصود لغسل الأملاح.', 'إلى أي حد نثق به', 'proof'],
      ['كيف يخفف التوأم الضرر', 'يحدد المزارع الأكثر فقداً ويقول ما يُفحص أولاً في كل منها. وعلى سبيل الافتراض: لو خفّضت المزارع المياه فوق الحاجة بنسبة {x}%، لقلّ الفقد بنحو {saved} سنوياً.', 'من أين نبدأ', 'act']],
    basisH: 'ما يستند إليه',
    basis: [['خريطة ارتفاع الأشجار <bdi>CHMv2</bdi>', `ارتفاع كل شجرة في مربعات من متر واحد، من صور الأقمار الصناعية.`, 'ميتا ومعهد الموارد العالمية'],
      ['لاندسات 8 و9', `حرارة الأرض في كل صورة صافية خلال السنة، في مربعات من 30${NB}متراً.`, 'هيئة المسح الجيولوجي الأمريكية وناسا'],
      ['مقياسنا لتحويل الحرارة إلى مياه', 'مستوحى من <bdi>SSEBop</bdi> (هيئة المسح الجيولوجي الأمريكية) ومن <bdi>SEBAL/METRIC</bdi>: في كل صورة لا يفقد الرمل الجاف شيئاً، وتفقد أكثر المزارع اخضراراً المعدل كاملاً، بالصيغة الخطية لـ<bdi>SSEBop</bdi>.', 'صيغة خاصة بنا، لا الطرق المنشورة نفسها'],
      ['<bdi>FAO WaPOR</bdi> الإصدار 3', 'التبخر المرجعي شهراً بشهر، وخريطة مياه ثانية نقارن خريطتنا بها.', 'منظمة الأغذية والزراعة للأمم المتحدة'],
      ['ما تحتاجه النخلة', `50${NB}م³ للنخلة سنوياً، والنخيل كله سواء: افتراض مأخوذ من دراسات منشورة عن استهلاك نخيل التمر للمياه، لا قياس.`, 'افتراض منا']],
    proofStats: ['مزارع عُدّت يدوياً، على الحدود وحدها', 'منها عُدّت مرتين، بشخصين لم يرَ أحدهما عدّ الآخر', 'اتفاق مع خريطة المياه من <bdi>FAO WaPOR</bdi> على المناطق الأكثر رطوبة (معامل الارتباط، {year})'],
    usersH: 'من يستفيد بماذا',
    users: [['المزارع', 'يمكنه فتح مزرعته ومعرفة ترتيبها بين المزارع ذات كثافة النخيل المشابهة، وما تحتاجه النخلة هذا الأسبوع، وأين يبحث أولاً.'],
      ['المفتش أو الجهة الرقابية', 'يمكنه البدء بالمزارع الـ{n} الأكثر فقداً فوق الحاجة، التي تضم نحو {share}% من المجموع المقدّر، وتخطيط الزيارات من هناك.'],
      ['الباحث', 'يمكنه مراجعة الطريقة وحدود البيانات في هذه الصفحة، وإعادة تشغيل كل خطوة من الشيفرة المفتوحة.']],
    howH: 'كيف يعمل',
    how: [`<b>النخيل.</b> كل نخلة قمةٌ في خريطة ارتفاع الأشجار بدقة متر من ميتا ومعهد الموارد العالمية (<bdi>CHMv2</bdi>) لا يقل ارتفاعها عن 3${NB}أمتار، ولا يعلوها شيء ضمن 3${NB}أمتار حولها.`,
      `<b>المزارع.</b> يُجمع النخيل المتقارب ضمن نحو 15${NB}متراً في مزرعة واحدة، وتُرسم كل مجموعة من 30 نخلة على الأقل مزرعةً يحيط بها خط.`,
      `<b>المياه المفقودة في الهواء.</b> يقرأ القمر الصناعي <bdi>Landsat 8/9</bdi> حرارة الأرض. في كل صورة تحدد أكثر المزارع اخضراراً (الباردة) والرمل الجاف (الحار) طرفي مقياس؛ ويوضع كل مربع عرضه 30${NB}م على هذا المقياس ويُضرب في التبخر المرجعي من <bdi>FAO WaPOR</bdi>، ثم تُجمع الصور على مدار السنة.`,
      `<b>الحاجة.</b> تُعطى كل نخلة {need}${NB}م³ سنوياً، والنخيل كله سواء. وما تفقده المزرعة في الهواء فوق ذلك هو مياهها فوق الحاجة، وتُرسم عمقاً من الماء فوق المزرعة. ويشمل ذلك التربة والنباتات الأخرى ومصدّات الرياح وفواقد الري، وبعضه مقصود لغسل الأملاح.`],
    howRes: ['{palms} {palmsN} وُجدت', '{farms} {farmsN} تضم {inFarms} من النخيل', '{eta} سنوياً تُفقد في الهواء من هذه المزارع', '{beyond} سنوياً فوق حاجة نخيلها، تقديراً'],
    chartCap: 'كل مزرعة عُدّت يدوياً، مقابل عدّ التوأم للحدود نفسها.',
    chartUnit: 'نخلة في المزرعة', tableShow: 'الأرقام في جدول',
    limitsH: 'الافتراضات والحدود',
    limits: ['النخيل مأخوذ من صور التُقطت في <bdi class="nw">{years}</bdi>: لا تظهر المزارع التي زُرعت بعدها، ولا النخيل الأقصر من 3${NB}أمتار.'.replace('${NB}', NB),
      `يقرأ <bdi>Landsat</bdi> الحرارة في مربعات عرضها 100${NB}م، فالمزرعة الصغيرة بضعة مربعات فقط، يختلط بعضها بالرمل حولها.`,
      `الحاجة رقم واحد لكل نخلة، {need}${NB}م³ سنوياً: الفسيلة الصغيرة والنخلة ذات الخمسة والعشرين عاماً سواء، مهما كان حجمها أو صنفها.`,
      'تضم حدود المزرعة أرضاً ليست نخيلاً: تربة وممرات ومصدّات رياح ومحاصيل أخرى. وتُحسب مياهها ضمن رقم المزرعة، فالمياه فوق الحاجة ليست ماءً شربه النخيل.',
      'لا نعرف ملوحة مياه الآبار في كل مزرعة، فلا نستطيع أن نقول كم من المياه فوق الحاجة مقصود لغسل الأملاح من التربة.',
      `يأتي التبخر المرجعي من <bdi>FAO WaPOR</bdi> الإصدار 3 (<a href="https://data.apps.fao.org/catalog/iso/6f487301-9731-4317-b620-faeccc976443">مدخله في الفهرس</a>): يُحسب بمعادلة بنمان–مونتيث من الفاو من بيانات يومية للإشعاع الشمسي والطقس (الحرارة والرطوبة والرياح) على شبكة يبلغ عرض خليتها نحو 30${NB}كم، فلا يُظهر الفروق بين المزارع المتجاورة.`,
      'تُحسب الأرض الجرداء كأنها لا تفقد ماءً، فيأتي فقد المزرعة من أجزائها الخضراء وحدها.'],
    needIfH: 'افتراض: حاجة مختلفة للنخلة',
    needIfIntro: 'حاجة {need}${NB}م³ للنخلة سنوياً افتراض منا. وهذا افتراض لا نتيجة: مجموع الواحة فوق الحاجة والمزارع الـ{n} الأكثر فقداً، محسوبة من جديد بحاجات أخرى.'.replace('${NB}', NB),
    colNeed: 'حاجة النخلة سنوياً', colTotal: 'فوق الحاجة، كل المزارع، تقديراً', colTop: 'من أعلى {n} عند {need}${NB}م³، ما بقي ضمن أعلى {n}'.replace('${NB}', NB), colOrder: 'ترتيبها',
    ofN: '{k} من {n}', orderSame: 'لا يتغير', orderChanged: 'يتغير',
    needIfSame: 'المزارع الـ{n} نفسها هي الأكثر فقداً عند كل حاجة جُرّبت.', needIfDiff: 'لا تبقى المزارع الـ{n} الأعلى نفسها عند كل حاجة جُرّبت. أكبر عدد استُبدل منها عند حاجة واحدة: {k}.',
    mgrH: 'ما قاله لنا مدير مزرعة',
    mgrQuotes: [['أعطني شيئاً أستطيع أن أعمل به فعلاً.', 'مدير مزرعة نخيل في الظفرة (مترجم)'],
      ['دعني أبحث برقم مزرعتي أو أضع دبوساً على الخريطة.', 'مدير مزرعة نخيل في الظفرة (مترجم)']],
    mgrNote: 'نصوص مترجمة، ويُذكر الدور فقط.',
    mgrChanged: 'ما الذي غيّرناه: صارت بطاقة كل مزرعة تبدأ بأول ما يُفحص، و«اعثر على مزرعتي» يجد المزرعة برقمها أو باسم المكان أو بموقعك.',
    proofH: 'الإثبات',
    proofIntro: 'عددنا النخيل يدوياً في {k} {farmsN} على <bdi>Google Earth</bdi>، على الحدود وحدها ودون رؤية عدّ التوأم، وقارنّا العدّ بالتوأم.',
    proofTwice: 'عُدّت المزارع {ids} مرتين دون اطلاع: عدّها شخصان لم يرَ أحدهما عدّ الآخر. ويعرض الجدول متوسط العدّين.',
    proofNone: 'لا يوجد عدّ يدوي بعد.',
    colFarm: 'المزرعة', colTwin: 'في التوأم', colHand: 'يدوياً', colDiff: 'الفرق', colPic: 'الصورة',
    total: 'كل {k} {farmsN}',
    proofFewer: 'في المجموع يجد التوأم {twin} {twinN} حيث يجد العدّ اليدوي {hand}: أقل بنسبة {p}%.',
    proofMore: 'في المجموع يجد التوأم {twin} {twinN} حيث يجد العدّ اليدوي {hand}: أكثر بنسبة {p}%.',
    proofWaterNote: '<bdi>WaPOR</bdi> تقدير الفاو نفسها من الأقمار الصناعية، فهذه مقارنة بين تقديرين، وليست قياساً على الأرض.',
    gapHigher: 'تقديرنا أعلى بنسبة {p}%.', gapLower: 'تقديرنا أقل بنسبة {p}%.',
    agree: 'وتتفق الخريطتان على المناطق الأكثر رطوبة (معامل الارتباط {r}).',
    gapReading: 'ونفسّر الفرق بأن مقياسنا يمنح أكثر المزارع اخضراراً المعدل المرجعي كاملاً، فاعتبروا رقمنا الحد الأعلى للمدى.',
    testersH: 'ما قاله المختبرون',
    testersNote: 'مترجمة عن كلماتهم بالإنجليزية.',
    quotes: [['سأكون حذراً من تفسير كل التبخر والنتح على أنه ماء مهدور.', 'مراجِع زراعي'],
      ['أظن أن شرح المنهجية وحدودها سيكون مهماً إذا أردتم أن يأخذ المزارعون أو المختصون في إدارة المياه النتائج على محمل الجد.', 'مراجِع زراعي'],
      ['رؤية كل نخلة على حدة في أنحاء ليوا توضح حجم المشروع أكثر بكثير.', 'مستخدم لأول مرة']],
    changed: `ما الذي غيّرناه: صارت الخريطة تشرح معنى «المفقود في الهواء» وأنه لا يمكن توفيره كله، وتذكر حاجة {need}${NB}م³ بجانب الأرقام، وتبيّن درجة الثقة في كل مزرعة، وتعرض هذه الصفحة المنهجية وحدودها.`,
    actH: 'ماذا نفعل',
    actIntro: 'دعوتان إلى البدء. كلتاهما قاعدة، لا نتيجة.',
    lookRulesH: 'أين تبحث أولاً، مزرعةً مزرعة',
    lookIf: {lookUnsure: 'ثقة منخفضة', lookLess: `ثقة متوسطة أو عالية، والمياه فوق الحاجة عند وسيط الواحة {med}${NB}سم أو دونه`,
      lookDense: 'فوق الوسيط، و{dense} نخلة أو أكثر في الهكتار', lookSparse: 'فوق الوسيط، وأقل من {dense} نخلة في الهكتار'},
    lookAbout: 'دعوة إلى البحث، لا نتيجة: كل مزرعة تفقد مياهاً فوق الحاجة يظهر لها سطر واحد على بطاقتها بهذه القاعدة. وبين القوسين عدد المزارع التي يظهر لها كل سطر.',
    lookNone: 'المزرعة التي لا تفقد مياهاً فوق الحاجة لا يظهر لها سطر.',
    lookCount: '{n} {farmsN}',
    actMap: 'افتح مزرعة على الخريطة لتقرأ سطرها.',
    sourcesH: 'المصادر',
    top: 'المزارع التي تفقد أكثر المياه فوق الحاجة', topRow: 'المزرعة {id}، {v}، الثقة {level}',
    hintClick: 'اضغط على مزرعة لتقرأ مياهها.', hintTap: 'المس مزرعة لتقرأ مياهها.',
    farm: 'المزرعة {id}', sub: `{n} {palmsN} على {ha}${NB}هكتار`,
    depthL: 'من المياه سنوياً تفقدها المزرعة في الهواء فوق حاجة نخيلها، تقديراً.', within: 'كلها ضمن حاجة نخيلها.',
    notMeasured: 'لم تُقَس المياه بعد (الخطوة 4 من الدليل).',
    rLost: 'المفقود في الهواء', rNeed: 'حاجة النخيل', rBeyond: 'فوق الحاجة', eq: 'أي نحو {pools} {poolsN}',
    weekLive: 'تحتاج كل نخلة هذا الأسبوع نحو {l} {litresN} يومياً (توقعات <bdi class="nw">Open-Meteo</bdi> لليوا).',
    weekTyp: 'تحتاج كل نخلة هذا الأسبوع نحو {l} {litresN} يومياً، وهي قيمة معتادة في {mon}؛ لم تتوفر التوقعات الحية.',
    noteFar: 'انزل لترى الماء يرتفع حول النخيل إلى هذا العمق، بمقياس حقيقي.',
    noteClose: `الماء بهذا العمق، بمقياس حقيقي: يبلغ مستوى {part} لشخص يقف فيه طوله 1.75${NB}م.`,
    noteOver: `الماء بهذا العمق، بمقياس حقيقي: يغمر رأس شخص يقف فيه طوله 1.75${NB}م.`,
    body: ['الكاحلين', 'الركبتين', 'الخصر', 'الصدر', 'الكتفين', 'الذقن'],
    story: 'شاهده يعرض نفسه، 40 ثانية', stop: 'إيقاف',
    checkFarm: 'عُدّت يدوياً على صورة {pic}: {n} {palmsN} (عدّنا: {ours}).',
    checkPalms: 'تحققنا يدوياً في {k} {farmsN}: يختلف عدّنا بنسبة {p}% في المتوسط.',
    checkWater: `قارنّاها بـ<bdi>FAO WaPOR</bdi> على الأراضي الزراعية نفسها في {year}: {ours}${NB}مم سنوياً هنا، و{theirs}${NB}مم في <bdi>WaPOR</bdi>.`,
    more: 'اعرض الحساب', less: 'أخفِ الحساب', legendMore: 'المزيد عن هذه الأرقام', legendLess: 'ملاحظات أقل',
    abPicAlt: 'ليوا من الأعلى في عرض العمق: كل مزرعة عمودٌ بطول المياه التي تفقدها في الهواء فوق حاجة نخيلها؛ كلما كان أفتح وأطول كان الفقد أكبر.', worst: 'اعرض المزرعة التي تفقد أكثر المياه', view: 'العرض',
    fly: 'انزل إلى النخيل', back: 'اصعد إلى المزارع', close: 'إغلاق', lang: 'English', north: 'اتجه شمالاً',
    noData: 'لا توجد بيانات نخيل بعد. نفّذ الخطوة 2 من دليل البناء.', sample: 'بيانات اختبار: هذه ليست نخيلاً حقيقياً.',
    noWebgl: 'يحتاج هذا العرض إلى WebGL 2، وهو متوقف أو غير متاح في هذا المتصفح. افتحه في إصدار حديث من Chrome أو Edge أو Safari أو Firefox.',
    credits: [`النخيل: خريطة <bdi>CHMv2</bdi> لارتفاع الأشجار بدقة متر من ميتا ومعهد الموارد العالمية <bdi>(CC BY 4.0)</bdi>، مأخوذة من صور التُقطت في <bdi class="nw">{years}</bdi>. لا تُحسب المزارع التي زُرعت بعدها ولا النخيل الصغير الأقصر من 3${NB}أمتار.`,
      'المياه: حرارة السطح واخضراره من <bdi class="nw">Landsat 8/9</bdi>، و<bdi class="nw">FAO WaPOR</bdi>. التضاريس: <bdi class="nw">AWS Terrain Tiles</bdi>، الارتفاعات ×{x}',
      'الصورة: <a class="nw" href="https://s2maps.eu"><bdi>Sentinel-2 cloudless 2024</bdi></a> من <bdi class="nw">EOX IT Services</bdi> (تتضمن بيانات معدّلة من <bdi class="nw">Copernicus Sentinel</bdi>)'],
    creditsNoYears: `النخيل: خريطة <bdi>CHMv2</bdi> لارتفاع الأشجار بدقة متر من ميتا ومعهد الموارد العالمية <bdi>(CC BY 4.0)</bdi>. لا تُحسب المزارع الأحدث ولا النخيل الصغير الأقصر من 3${NB}أمتار.`,
    creditShort: `النخيل: ميتا ومعهد الموارد العالمية <bdi class="nw">(CC BY 4.0)</bdi>. الصورة: <a class="nw" href="https://s2maps.eu"><bdi>Sentinel-2 cloudless 2024</bdi></a> من <bdi class="nw">EOX IT Services</bdi> (تتضمن بيانات معدّلة من <bdi class="nw">Copernicus Sentinel</bdi>). المياه: <bdi>Landsat</bdi> و<bdi class="nw">FAO WaPOR</bdi>. التضاريس: <bdi>AWS</bdi>، <span class="nw">الارتفاعات ×{x}</span>.`,
    sourcesOpen: 'كل المصادر', sourcesClose: 'إخفاء المصادر'},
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
const words = lang => (k, v = {}) => Object.entries(v).reduce((s, [a, b]) => s.split(`{${a}}`).join(b), TX[lang][k] ?? TX.en[k] ?? k);
/* the date of a picture: "March 2024" from 2024-03, or the year alone as written */
const pictureDate = (v, lang) => {
  const m = /^(\d{4})-(\d{2})/.exec(v || '');
  return m ? new Intl.DateTimeFormat(lang === 'ar' ? 'ar-AE' : 'en-GB', {month: 'long', year: 'numeric', numberingSystem: 'latn'}).format(new Date(+m[1], +m[2] - 1, 15)) : (v || '');
};
/* water above need as a depth over the farm, in mm */
const depthMmOf = f => f.beyond_mm ?? (f.beyond_m3 != null ? f.beyond_m3 / (f.area_ha * 1e4) * 1000 : null);
/* The farms that lose the most above need (RULES.top), and their share of the estimated total above need
   on all farms: {n, of, p (n as a share of all farms, %), share (%)}; null until the water is measured. */
function topShare(farms, n = RULES.top) {
  const beyond = farms.filter(f => f.beyond_m3 != null).map(f => Math.max(0, f.beyond_m3)).sort((a, b) => b - a);
  const total = beyond.reduce((s, v) => s + v, 0);
  if (!total || beyond.length < n) return null;
  return {n, of: farms.length, p: Math.round(n / farms.length * 100), share: Math.round(beyond.slice(0, n).reduce((s, v) => s + v, 0) / total * 100)};
}
/* Where a farm stands among the RULES.similar farms closest to it in palms a hectare, by water lost above need
   a hectare (its depth): the share of them that lose less, in %. null when either is not measured. */
function similarRank(f, farms, k = RULES.similar) {
  if (f.depth == null) return null;
  const d = f.palms / f.area_ha;
  const near = farms.filter(g => g !== f && g.depth != null).sort((a, b) => Math.abs(a.palms / a.area_ha - d) - Math.abs(b.palms / b.area_ha - d)).slice(0, k);
  if (!near.length) return null;
  return {k: near.length, below: Math.round(near.filter(g => g.depth < f.depth).length / near.length * 100)};
}
/* What-if, not a finding: the water above need on all farms if each palm needed `need` m³ a year instead,
   and the RULES.top farms that would lose the most (their ids, most first). Each farm's water lost to the
   air (eta_m3) is unchanged; only what its palms need moves. null until the water is measured. */
function needWhatIf(farms, need, n = RULES.top) {
  const above = farms.filter(f => f.eta_m3 != null).map(f => [f.id, Math.max(0, f.eta_m3 - f.palms * need)]);
  if (!above.length) return null;
  return {need, total: above.reduce((s, [, v]) => s + v, 0), top: above.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map(([id]) => id)};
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
/* 2 high, 1 medium, 0 low: from the farm's size and palm count only (RULES.confidence) */
function confidence(f) {
  const {high, medium} = RULES.confidence;
  return f.area_ha >= high.ha && f.palms >= high.palms ? 2 : f.area_ha >= medium.ha && f.palms >= medium.palms ? 1 : 0;
}
/* Where to look first (tests/test_pipeline.py runs this rule): no line for a farm with no water above need;
   low confidence: check on site; at or below the oasis median: less than most; above it: dense or few palms */
function lookKey(f, c, med, denseFrom) {
  if (f.depth == null || med == null || !(f.beyond_m3 > 0)) return null;
  if (c === 0) return 'lookUnsure';
  if (f.depth <= med) return 'lookLess';
  return f.palms / f.area_ha >= denseFrom ? 'lookDense' : 'lookSparse';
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
