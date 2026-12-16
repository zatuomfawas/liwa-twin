// Run with node tests/test_farm.cjs. All meter records below are hypothetical.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const farms = require('../site/data/farms.json');
const cells = require('../site/data/cells.json');
const source = fs.readFileSync(require.resolve('../site/shared.js'), 'utf8');
const {depthMmOf, similarRank, inspectionPlan, median, inspectionCheck, checkSection, confidence,
  firstCheckArea, inspectionFootprint, meterPeriods, meterText, repairComparison, repairText, fieldResults, words, TX} = vm.runInNewContext(source +
  '\n({depthMmOf, similarRank, inspectionPlan, median, inspectionCheck, checkSection, confidence, firstCheckArea, inspectionFootprint, meterPeriods, meterText, repairComparison, repairText, fieldResults, words, TX})');

farms.forEach(f => { f.depth = depthMmOf(f); });
const med = median(farms.map(f => f.depth));
const plan = inspectionPlan(farms);
const f = plan.example;
assert.equal(f.id, 53);
assert.equal(plan.extra[0].id, 146);
const peers = similarRank(f, farms);
assert.equal(peers.k, 40);
assert.equal(peers.below, 40);
assert.equal(peers.middle, 215.5);
const tied = similarRank(f, [f, {...f}]);
assert.equal(tied.below + tied.above, 0);
assert.equal(similarRank({...f, depth: null}, farms), null);
assert.equal(similarRank(f, [f]), null);
assert.equal(checkSection(f, cells).side, 'ne');
assert.equal(checkSection(f, cells).p, 19);
for (const lang of ['en', 'ar']) {
  const t = words(lang), check = inspectionCheck(f, cells, med, t);
  for (const key of ['navOverview', 'overviewH', 'overviewLead', 'overviewProblem', 'overviewUse',
    'groundwaterH', 'groundwaterSource', 'soilH', 'soilReason', 'soilSource', 'pumpingH', 'pumpingReason', 'pumpingLink',
    'navImpact','impactLink','impactH','scopeH','scopeCoverage','scopeHint','chooseFocus','focusNote','scopeMethod',
    'scopeEligible','scopeLimits','managerLink','managerQuote','managerAttribution','impactStatus','recordFarm',
    'overviewFinding', 'overviewVerify', 'overviewKey', 'overviewOpen', 'overviewNorth']) assert.ok(TX[lang][key]);
  const finding = t('overviewFinding', {year: 2025, id: f.id, side: t(check.section.side), p: check.section.p});
  assert.ok(finding.includes(t('ne')) && finding.includes('19') && finding.includes('53'));
  assert.ok(check.text.endsWith(check.action));
  assert.doesNotMatch(finding, /undefined|NaN|\{\w+\}/);
}
assert.equal(checkSection(f, null), null);
assert.equal(checkSection({...f, area_ha: 1}, cells), null);
assert.equal(checkSection({...f, beyond_m3: 0}, cells), null);
assert.equal(checkSection({...f, valid_pixels: f.valid_pixels - 1}, cells), null);
const constant = {...cells, farms: {[f.id]: cells.farms[f.id].map(([x,y]) => [x,y,100])}};
assert.equal(checkSection(f, constant), null);

// Irregular sites can have substantially more or less than a quarter of
// their area inside a suggested quadrant. A rectangular outline is exact.
const [w,s,e,n] = f.bbox;
const box = [[w,s],[w,n],[e,n],[e,s]];
assert.ok(Math.abs(firstCheckArea({...f,outline:box},cells).ha - f.area_ha/4) < 1e-8);
assert.equal(firstCheckArea({...f,outline:[]},cells),null);
assert.equal(firstCheckArea({...f,outline:box.slice(0,2)},cells),null);
assert.equal(firstCheckArea(f,constant),null);
assert.equal(inspectionFootprint(farms,null),null);
const footprint = inspectionFootprint(farms,cells);
assert.equal(footprint.sites.length,49);
assert.equal(firstCheckArea(f,cells).ha.toFixed(2),'3.78');
assert.equal(footprint.first.toFixed(1),'184.7');
assert.equal(footprint.whole.toFixed(1),'659.9');
assert.equal(Math.round(footprint.share),28);
for (const {farm,section,polygon,ha} of footprint.sites) {
  assert.ok(ha > 0 && ha <= farm.area_ha && farm.eta_m3 != null);
  const [w,s,e,n] = section.box;
  assert.ok(polygon.every(([x,y]) => x>=w && x<=e && y>=s && y<=n));
}

for (const site of farms) {
  const sector = checkSection(site, cells);
  if (sector) {
    assert.equal(confidence(site), 2);
    assert.ok(site.beyond_m3 > 0 && sector.p >= 10);
    const [w,s,e,n] = sector.box, rows = cells.farms[site.id];
    const within = rows.filter(([i,j]) => {
      const x = cells.x0 + cells.dx * (i + .5), y = cells.y0 + cells.dy * (j + .5);
      return w <= x && x < e && s < y && y <= n;
    });
    assert.ok(within.length >= Math.max(12, rows.length * .1));
    const mean = a => a.reduce((sum,r) => sum + r[2], 0) / a.length;
    assert.equal(sector.p, Math.round((mean(within) / mean(rows) - 1) * 100));
  }
  for (const lang of ['ar', 'en']) {
    const t = words(lang), prompt = inspectionCheck(site, cells, med, t);
    assert.doesNotMatch(prompt.text, /undefined|NaN|\{\w+\}/);
    if (sector) assert.ok(prompt.text.includes(t(sector.side)));
    if (site.eta_m3 == null) assert.equal(prompt.text, t('missingAction'));
    if (site.beyond_m3 === 0) assert.equal(prompt.text, t('zeroAction'));
  }
}

const today = '2025-05-01';
const visit = {result:'issue', boundary:'matches', date:'2025-04-11', meter:'600',
  follow:'2025-04-16', meter2:'640'};
const paired = {...visit, baseline:'2025-04-01', meter0:'500'};
const readings = meterPeriods(paired, today);
assert.equal(readings.before, 10);
assert.equal(readings.after, 8);
assert.equal(readings.elapsed, 5);
assert.equal(readings.volume, 40);
assert.equal(meterPeriods(visit, today).before, null); // prior saved records
assert.ok(meterPeriods({result:'pending'}, today));
assert.ok(meterPeriods({result:'clear', date:today}, today));
for (const change of [{meter:'-5'}, {meter:'xxx'}, {meter:''}, {date:''}, {follow:visit.date},
  {date:'2025-02-30'}, {follow:'2025-05-02'}, {meter2:'590'}, {meter0:'601'}, {baseline:''},
  {meter0:''}, {baseline:'2025-04-12'}, {baseline:visit.date}, {follow:''}]) {
  assert.equal(meterPeriods({...paired, ...change}, today), null);
}
for (const lang of ['en','ar']) {
  for (const k of ['startSection','sectionRule','sectionWhy','track','observation','meter0','fieldRates','fieldPrint','gapPlan','findIntro','rates','examplePair',
    'saltFlush','meterSource','unconfirmed','wellOnly','sharedWell','otherWater','pumpingRates','sharedLimit','fieldWells','fieldNoWells'])
    assert.ok(TX[lang][k]);
  const t = words(lang);
  const well = meterText(lang, readings, 'wellOnly');
  assert.ok(well.startsWith(t('pumpingRates', {before:10, after:8})));
  assert.ok(well.includes(t('rateLimit')));
  assert.ok(meterText(lang, readings, 'sharedWell').includes(t('sharedLimit')));
  for (const source of ['unconfirmed', 'otherWater', 'unknownSource']) {
    assert.equal(meterText(lang, readings, source), meterText(lang, readings));
  }
  assert.match(meterText(lang, readings), /20/);
  assert.match(meterText(lang, meterPeriods({...paired, meter2:'660'}, today)), /20/);
  assert.doesNotMatch(meterText(lang, meterPeriods({...paired, meter0:'600'}, today)), /Infinity|NaN|%|٪/);
  assert.ok(meterText(lang, meterPeriods({...paired, meter2:'650'}, today)).includes(words(lang)('equalRate')));
}
const common = plan.top.find(site => plan.largest.includes(site));
const records = new Map([[common, paired], [plan.example, {...visit, result:'clear'}],
  [plan.extra[0], {...visit, boundary:'merged'}], [plan.extra[1], {...visit, boundary:'unchecked'}],
  [plan.extra[2], {...visit, result:'revisit'}], [plan.extra[3], {...visit, date:'2026-01-01'}]]);
const tally = fieldResults(plan, site => records.get(site), today);
assert.equal(tally.model.done, 2);
assert.equal(tally.model.issues, 1);
assert.equal(tally.area.done, 1);
assert.equal(tally.area.issues, 1);
assert.equal(tally.paired, 1);
assert.equal(tally.lower, 1);
assert.equal(tally.flagged, 2);
assert.equal(tally.wellPaired, 0); // A legacy record has no known source.
const well = {...paired, meterSource:'wellOnly'};
records.set(common, well); // The same site appears in both lists.
records.set(plan.example, {...paired, meterSource:'sharedWell'});
records.set(plan.extra[0], {...well, boundary:'merged'});
records.set(plan.extra[1], {...well, meter2:'660'});
records.set(plan.extra[2], {...well, result:'revisit'});
records.set(plan.extra[3], {...well, meter2:'590'}); // Invalid meter sequence.
const wells = fieldResults(plan, site => records.get(site), today);
assert.equal(wells.paired, 3);
assert.equal(wells.lower, 2);
assert.equal(wells.wellPaired, 2);
assert.equal(wells.wellLower, 1);
assert.equal(wells.repairs.length, 0);
const repaired = {...well,promptSource:'mapPrompt',repair:'fixedLine',conditions:'comparable',notes:'private'};
const comparison = record => repairComparison(record, meterPeriods(record,today));
assert.equal(comparison(repaired).days,5);
assert.equal(comparison(repaired).difference,10); // 50 m³ at the earlier rate, 40 m³ metered.
assert.equal(comparison({...repaired,repair:'fixedSchedule',meter2:'660'}).difference,-10);
assert.equal(comparison({...repaired,meter2:'650'}).difference,0);
for (const change of [{boundary:'merged'},{boundary:'unchecked'},{result:'clear'},{result:'revisit'},
  {meterSource:'sharedWell'},{meterSource:'otherWater'},{meterSource:'unconfirmed'},{repair:'unreported'},
  {conditions:'notChecked'},{conditions:'changedConditions'},{baseline:'',meter0:''},{meter2:''},{meter2:'590'}]) {
  assert.equal(comparison({...repaired,...change}),null);
}
records.set(common,repaired);
records.set(plan.example,{...repaired,meterSource:'sharedWell'});
const after = fieldResults(plan,site => records.get(site),today);
assert.equal(after.repairs.length,1);
assert.equal(after.repairs[0].id,common.id);
assert.equal(after.repairs[0].difference,10);
assert.equal(after.repairs[0].prompt,'mapPrompt');
for (const promptSource of [undefined,'otherPrompt','unrecognized']) {
  const result = fieldResults(plan,site => site === common && {...repaired,promptSource},today);
  assert.equal(result.repairs[0].prompt,promptSource === 'otherPrompt' ? 'otherPrompt' : 'noSource');
}
assert.ok(!('notes' in after.repairs[0]));
for (const lang of ['en','ar']) {
  const t = words(lang);
  for (const key of ['promptSource','mapPrompt','otherPrompt','noSource','repair','unreported','fixedLine','fixedSchedule','conditions','notChecked','comparable',
    'changedConditions','repairH','repairEmpty','pumpedLess','pumpedMore','pumpedSame','repairLimit']) assert.ok(TX[lang][key]);
  assert.match(repairText(lang,{days:1,difference:0}), lang === 'ar' ? /يوم واحد/ : /1 day after/);
  assert.match(repairText(lang,{days:2,difference:0}), lang === 'ar' ? /يومين/ : /2 days after/);
  for (const [meter2,key] of [['640','pumpedLess'],['650','pumpedSame'],['660','pumpedMore']]) {
    const r = {...repaired,meter2}, effect = comparison(r), num = new Intl.NumberFormat(lang);
    const summary = meterText(lang,meterPeriods(r,today),'wellOnly',effect);
    assert.equal(repairText(lang,effect), t(key,{period:num.format(5) + (lang==='ar' ? ' أيام' : ' days'),v:num.format(Math.abs(effect.difference))}));
    assert.ok(summary.includes(repairText(lang,effect)) && summary.includes(t('repairLimit')));
    assert.doesNotMatch(summary, /undefined|NaN|\{\w+\}/);
  }
}
console.log('Checked bilingual farm prompts, 49 clipped inspection areas, meter periods, recorded actions and overlapping lists.');
