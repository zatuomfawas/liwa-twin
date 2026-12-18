// The comparison and cost planner use only the survey already shipped with the site.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const farms = require('../site/data/farms.json');
const read = name => fs.readFileSync(require.resolve('../site/'+name),'utf8');
const {pairMetrics,pairLink,fieldCosts,inspectionPlan,TX} = vm.runInNewContext(read('shared.js')+
  '\n({pairMetrics,pairLink,fieldCosts,inspectionPlan,TX})',{URLSearchParams});
const plan = inspectionPlan(farms);
const sample = pairMetrics(farms,plan.example);
assert.equal(sample.peer.id,83);
assert.equal(sample.density.join(','),'55,55');
assert.equal(sample.rates.join(','),'20576,9277');
assert.equal(sample.delta,11299);
assert.equal(pairMetrics(farms,sample.peer,plan.example).delta,-11299);
assert.equal(pairMetrics(farms,plan.example,plan.example),null);
assert.equal(pairMetrics([],undefined),null);
for (const site of farms) {
  const {peer,delta,rates}=pairMetrics(farms,site);
  assert.notEqual(site.id,peer.id);
  assert.ok(Number.isFinite(peer.eta_m3));
  const distance = f => Math.abs(f.palms/f.area_ha - site.palms/site.area_ha);
  assert.ok(farms.every(f=>f===site || f.eta_m3===null || distance(peer)<=distance(f)));
  assert.equal(delta===null,site.eta_m3===null);
  assert.equal(rates[0],site.eta_m3===null?null:Math.round(site.eta_m3/site.area_ha));
}
for (const lang of ['en','ar']) {
  assert.equal(pairLink(lang,53,83,7,true),'pair.html#lang='+lang+'&farm=53&with=83&visits=7&example=1');
  for (const match of [read('pair.js'),read('pair.html'),read('about.html')].join('\n').matchAll(/(?:data-t="|\bt\(')(\w+)/g))
    assert.ok(TX[lang][match[1]],lang+' '+match[1]);
}
const example = {minutes:60,hourly:100,travel:25,setup:250,budget:1500};
const cost = fieldCosts(plan,example);
assert.equal(cost.fits,10);
assert.equal(cost.rows.map(r=>r.n).join(','),'10,16,15');
assert.equal(cost.rows.map(r=>r.cost).join(','),'1500,2250,2125');
for(let i=1;i<=plan.max;i++){
  const next = inspectionPlan(farms,i);
  const row = fieldCosts(next,{...example,budget:i*125+249});
  assert.equal(row.fits,i-1);
  assert.equal(row.rows[1].n,next.count);
  assert.equal(row.rows[2].n,new Set([...next.top,...next.largest]).size);
  assert.equal(row.rows[2].cost,250+125*row.rows[2].n);
}
assert.equal(fieldCosts(plan,{...example,minutes:20,hourly:10,travel:0,budget:260}).fits,3);
assert.equal(fieldCosts(plan,{...example,hourly:0,travel:0,budget:249}).fits,0);
assert.equal(fieldCosts(plan,{...example,hourly:0,travel:0,budget:250}).fits,plan.max);
for(const invalid of [{budget:-1},{travel:NaN},{hourly:1.1},{minutes:1441},{minutes:0},{setup:Infinity}])
  assert.equal(fieldCosts(plan,{...example,...invalid}),null);
console.log('Comparison checked for every farm, bilingual labels and costs for all budgets.');
