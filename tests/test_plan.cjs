// Run with Node, no browser or dependencies required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const farms = require('../site/data/farms.json');
const source = fs.readFileSync(require.resolve('../site/shared.js'), 'utf8');
const {inspectionPlan, lossBaseline, shortlistTest, words, rankCopy, visitCount, siteGeoJSON, farmScenario, needWhatIf, RULES, TX} =
  vm.runInNewContext(source + '\n({inspectionPlan, lossBaseline, shortlistTest, words, rankCopy, visitCount, siteGeoJSON, farmScenario, needWhatIf, RULES, TX})');

// Missing data are ineligible. Measured zeros are eligible for the two baselines.
const site = (area_ha, beyond_m3) => ({area_ha, beyond_m3});
const small = site(1, 10000), big = site(2, 9999), dry = site(3, 0);
const sample = [dry, small, big, site(10, null)];
const one = inspectionPlan(sample, 1);
assert.equal(one.of, 3);
assert.equal(one.max, 2);
assert.equal(one.top[0], small);
assert.equal(one.largest[0], dry);
assert.equal(one.count, 3); // 9999 and 10000 both round to 50% but they do not match.
assert.equal(one.random, 33.3);
assert.equal(inspectionPlan(sample, 500).n, 2);
assert.equal(inspectionPlan([dry]), null);
assert.equal(inspectionPlan([]), null);
const same = inspectionPlan([small]);
assert.equal(same.count, 1);
assert.equal(same.example, undefined);
assert.equal(same.extra.length, 0);

const plan = inspectionPlan(farms);
const byLoss = lossBaseline(plan);
assert.equal(byLoss.share, 37.6);
assert.equal(byLoss.volume, 3087944);
assert.equal(byLoss.common, 8);
assert.deepEqual(Array.from(byLoss.added,f=>f.id),[122,293]);
assert.deepEqual(Array.from(byLoss.dropped,f=>f.id),[146,59]);
assert.equal(lossBaseline(one), null);
assert.equal(lossBaseline(null), null);
const byArea = farms.filter(f => f.beyond_m3 != null).sort((a, b) => b.area_ha - a.area_ha);
const sum = rows => rows.reduce((total, f) => total + f.beyond_m3, 0);
assert.equal(plan.n, 10);
assert.equal(plan.of, 303);
assert.equal(plan.max, 222);
assert.equal(plan.byArea.length, byArea.length);
assert.ok(plan.byArea.every(f => f.eta_m3 !== null));
assert.ok(farms.filter(f => f.eta_m3 === null).every(f => !plan.byArea.includes(f)));
assert.equal(plan.volume, 3192731);
assert.equal(plan.share, 38.9);
assert.equal(plan.area, 33);
assert.equal(plan.random, 3.3);
assert.equal(plan.count, 16);
assert.equal(plan.extra.length, 5);
assert.equal(plan.example.id, 53);
assert.equal(plan.extra[0].id, 146);
assert.equal(plan.n + plan.extra.length, 15);
assert.ok(plan.example.area_ha < plan.extra[0].area_ha);
assert.ok(plan.example.beyond_m3 > plan.extra[0].beyond_m3);
assert.equal(plan.size, 17);
assert.equal(plan.rank, 6);
// The interactive example must agree with the sensitivity analysis without editing the plan.
const original = JSON.stringify(farms);
const worked = farmScenario(farms, plan.example, RULES.needPerPalm);
assert.equal(worked.use, 38250);
assert.equal(worked.gap, 247963);
assert.equal(worked.rank, plan.rank);
assert.equal(worked.of, plan.of);
for (const need of RULES.needWhatIf) {
  const scenario = farmScenario(farms, plan.example, need);
  const ranking = needWhatIf(farms, need, plan.of);
  assert.equal(scenario.rank, ranking.top.indexOf(plan.example.id) + 1);
  assert.equal(scenario.gap, 286213 - 765 * need);
}
assert.equal(farmScenario(farms, plan.example, 140).rank, 5);
const below = farmScenario(farms, plan.example, 400);
assert.equal(below.gap, 0);
assert.equal(below.rank, 0);
assert.equal(farmScenario(farms, farms.find(f => f.eta_m3 === null), 50), null);
assert.equal(farmScenario([], plan.example, 50), null);
assert.equal(farmScenario(farms, null, 50), null);
assert.equal(farmScenario(farms, plan.example, NaN), null);
assert.equal(JSON.stringify(farms), original);
const test = shortlistTest(farms, plan);
const example = test.site(plan.example);
assert.equal(test.tests, 5);
assert.equal(test.kept, 10);
assert.equal(example.kept, 5);
assert.equal(example.stable, false);
assert.equal(test.site(plan.top[7]).stable, true);
assert.equal(test.site(plan.top[7]).kept, 5);
assert.equal(shortlistTest(sample, one), null);
assert.equal(shortlistTest([], null), null);
assert.equal(rankCopy('en', example).rank, '6th');
assert.equal(rankCopy('en', example).size, '17th');
assert.equal(rankCopy('ar', example).size, '17');
assert.equal(visitCount('en', 1), '1 visit');
assert.equal(visitCount('en', 15), '15 visits');
assert.equal(visitCount('ar', 10), '10 زيارات');
assert.equal(visitCount('ar', 15), '15 زيارة');
for (let n = 1; n <= plan.max; n++) {
  const x = inspectionPlan(farms, n);
  const comparison = lossBaseline(x);
  assert.equal(comparison.common + comparison.added.length, n);
  assert.equal(comparison.added.length, comparison.dropped.length);
  assert.ok(comparison.volume <= x.volume);
  const unadjusted = [...byArea].sort((a,b)=>b.eta_m3-a.eta_m3 || a.id-b.id).slice(0,n);
  const union = new Set([...x.top,...x.largest]);
  const distinct = [x.top,x.largest].every(list => unadjusted.some(f=>!list.includes(f)));
  assert.equal(Boolean(comparison.comparison), distinct && unadjusted.every(f=>union.has(f)));
  const trial = shortlistTest(farms, x);
  assert.equal(trial.kept, x.top.filter(f => trial.site(f).kept === trial.tests).length);
  assert.ok(x.top.every(f => trial.site(f).kept >= 1));
  assert.equal(x.top.length, n);
  assert.equal(x.largest.length, n);
  assert.equal(new Set([...x.top, ...x.largest]).size, n + x.extra.length);
  assert.ok(sum(byArea.slice(0, x.count)) >= x.volume);
  assert.ok(sum(byArea.slice(0, x.count - 1)) < x.volume);
  assert.ok(x.share >= x.area && x.share >= x.random);
}
for (const lang of ['en','ar']) {
  const t = words(lang);
  const unranked = {...farms.find(f => f.eta_m3 == null), notes: 'PRIVATE', meter: 123};
  const meta = require('../site/data/meta.json');
  const data = siteGeoJSON([...plan.top, unranked], meta, lang, plan.top, () => t('checkSite'));
  assert.equal(data.features.length, plan.n + 1);
  assert.equal(data.features[0].properties.priority_rank, 1);
  assert.equal(data.features[0].properties.name, t('farm', {id: plan.top[0].id}));
  assert.equal(data.features.at(-1).properties.priority_rank, null);
  assert.equal(data.features.at(-1).properties.modeled_gap_m3, null);
  assert.equal(data.features.at(-1).properties.water_year, null);
  assert.doesNotMatch(JSON.stringify(data), /PRIVATE|\{\w+\}|undefined/);
  for (const feature of data.features) {
    const ring = feature.geometry.coordinates[0];
    assert.deepEqual(ring[0], ring.at(-1));
    assert.ok(ring.slice(1).reduce((a, [x,y], i) => a + ring[i][0]*y - x*ring[i][1], 0) > 0);
  }
  for (const key of ['compare','compareOne','equalVisits','modelScope','markedIn','markedOut','fieldTally','change','frozen','mapOffline',
      'proofQuestion','proofCoverage','proofFarm','proofRank','proofGrower','proofField','proofArea','proofInspect',
      'proofPlan','proofScale','proofTable','proofPilotH','proofPilot','proofPilotLink','palmsTake','needStable',
      'targetNote','effortLink','oneFarm','acrossLiwa','chooseView','growerQuestion','teamQuestion','regionTitle','regionKey','regionFinding','regionCheck',
      'calcH','calcSub','calcControl','baseChoice','needChoice','calcLoss','calcNeed','calcGap','palmMath','calcResult','caseStart',
      'testRanking','tourStable','methodCheck','noGap','resetChoice',
      'claim','planIntro','reach','priority','consistent','varying','retained','abLead','tourSites','tourPlan','tourGap','tourCase','tourDepth','tourField']) {
    assert.ok(TX[lang][key], key);
    const message = t(key, {...plan, ...example, v: 50, other: plan.extra[0].id, ha: plan.example.area_ha,
      side: t('ne'), p: 19, union: plan.n + plan.extra.length, k: 8, found: 74, off: 31, lo: 35, hi: 140,
      visits: visitCount(lang, plan.n), all: plan.of, need: 50, depth: 178, palms: 97181, match: visitCount(lang, plan.count), common: 5, done: 2, issues: 1, year: 2025, model: 61.1});
    assert.doesNotMatch(message, /\{\w+\}|undefined|NaN/);
  }
}
console.log('Visit plan checks passed for all ' + plan.max + ' budgets and both languages.');
