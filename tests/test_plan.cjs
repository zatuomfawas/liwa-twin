// Run with Node, no browser or dependencies required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const farms = require('../site/data/farms.json');
const source = fs.readFileSync(require.resolve('../site/shared.js'), 'utf8');
const {inspectionPlan, shortlistTest, words, rankCopy, visitCount, TX} = vm.runInNewContext(source + '\n({inspectionPlan, shortlistTest, words, rankCopy, visitCount, TX})');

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
const byArea = [...farms].sort((a, b) => b.area_ha - a.area_ha);
const sum = rows => rows.reduce((total, f) => total + f.beyond_m3, 0);
assert.equal(plan.n, 10);
assert.equal(plan.volume, 4185792);
assert.equal(plan.share, 49.4);
assert.equal(plan.area, 40.7);
assert.equal(plan.random, 4.2);
assert.equal(plan.count, 15);
assert.equal(plan.extra.length, 4);
assert.equal(plan.example.id, 82);
assert.equal(plan.size, 17);
assert.equal(plan.rank, 4);
const test = shortlistTest(farms, plan);
const farm82 = test.site(plan.example);
assert.equal(test.tests, 5);
assert.equal(test.kept, 8);
assert.equal(farm82.kept, 5);
assert.equal(farm82.stable, true);
assert.equal(test.site(plan.top[7]).stable, false);
assert.equal(test.site(plan.top[7]).kept, 3);
assert.equal(shortlistTest(sample, one), null);
assert.equal(shortlistTest([], null), null);
assert.equal(rankCopy('en', farm82).rank, '4th');
assert.equal(rankCopy('en', farm82).size, '17th');
assert.equal(rankCopy('ar', farm82).size, '17');
assert.equal(visitCount('en', 1), '1 visit');
assert.equal(visitCount('en', 15), '15 visits');
assert.equal(visitCount('ar', 10), '10 زيارات');
assert.equal(visitCount('ar', 15), '15 زيارة');
for (let n = 1; n <= plan.max; n++) {
  const x = inspectionPlan(farms, n);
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
  for (const key of ['compare','compareOne','equalVisits','modelScope','markedIn','markedOut','fieldTally','change','frozen','mapOffline',
      'claim','planIntro','reach','priority','consistent','varying','retained','abLead','tourSites','tourPlan','tourGap','tourCase','tourDepth','tourField']) {
    assert.ok(TX[lang][key], key);
    const message = t(key, {...plan, ...farm82, visits: visitCount(lang, plan.n), all: plan.of, need: 50, depth: 221, palms: 82006, match: visitCount(lang, plan.count), common: 6, done: 2, issues: 1, year: 2025, model: 61.1});
    assert.doesNotMatch(message, /\{\w+\}|undefined|NaN/);
  }
}
console.log('Visit plan checks passed for all ' + plan.max + ' budgets and both languages.');
