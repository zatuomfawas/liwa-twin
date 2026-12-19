// Verify every published 2025 selection, geographic baseline and later observation offline.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const {recheckIndex, recheckTotals, scoreObservations, checkWholeSite, laterAdvice, words, inspectionCheck} =
  vm.runInNewContext(fs.readFileSync(require.resolve('../site/shared.js'),'utf8') +
    '\n({recheckIndex,recheckTotals,scoreObservations,checkWholeSite,laterAdvice,words,inspectionCheck})');
const data = require('../site/data/recheck.json');
const meta = require('../site/data/meta.json');
const farms = require('../site/data/farms.json');
const cells = require('../site/data/cells.json');
const published = d => recheckIndex(meta,farms,cells,d);
const index = published(data);
assert.equal(index.size,49);
const read = name => fs.readFileSync(require.resolve('../site/data/'+name));
for (const file of ['farms.json','cells.json','palms.bin']) {
  assert.equal(crypto.createHash('sha256').update(read(file)).digest('hex'),data.inputs[file]);
}
const binary = read('palms.bin');
const counts = farms.map(()=>[0,0,0,0]);
for (let i=0; i<binary.length; i+=16) {
  const farm = binary.readFloatLE(i+12);
  if (farm < 0) continue;
  const [w,s,e,n] = farms[farm].bbox;
  const east = binary.readFloatLE(i) >= (w+e)/2, south = binary.readFloatLE(i+4) < (s+n)/2;
  counts[farm][Number(east) + 2*Number(south)]++;
}
for (const [id,r] of index) {
  assert.deepEqual(counts[farms.findIndex(f=>f.id===id)],r.row.palms);
  for (const k of ['heat','green']) {
    assert.equal(r[k].days.length,4);
    // Check independently, comparing the flagged value against every other eligible quarter.
    if (!r[k].complete) continue;
    const hits = r.row[k].filter(day => day.every((v,i) => !v || i===r.pick ||
      (k==='heat' ? day[r.pick][0]<v[0] : day[r.pick][0]>v[0])));
    assert.equal(hits.length,r[k].matches);
  }
  for (const lang of ['en','ar']) {
    const t = words(lang);
    assert.doesNotMatch(laterAdvice(r,t),/[{}]|^later/);
    const f = farms.find(a=>a.id===id);
    const action = inspectionCheck(f,cells,0,t,r);
    assert.equal(action.text.startsWith(t('laterStop')),checkWholeSite(r));
    assert.equal(action.section.side,r.row.side);
  }
}
const tally = (k,min) => ({...recheckTotals(index,k,min)});
assert.deepEqual(tally('heat'),{n:48,hits:36,largest:20,densest:17,omitted:1});
assert.deepEqual(tally('heat',.5),{n:48,hits:22,largest:7,densest:12,omitted:1});
assert.deepEqual(tally('green'),{n:47,hits:26,largest:16,densest:17,omitted:2});
assert.equal([...index.values()].filter(checkWholeSite).length,13);
assert.equal([...index.values()].filter(r=>r.heat.matches===4).length,31);
assert.equal([...index.values()].filter(r=>r.heat.matches>=3 && r.green.matches>=3).length,22);
assert.equal(index.get(53).heat.matches,4);
assert.equal(index.get(53).heat.clear,1);
assert.equal(index.get(53).green.matches,0);
assert.equal(index.get(259).heat.matches,0);
assert.equal(index.get(180).heat.complete,false);
assert.equal(index.get(96).green.complete,false);
assert.equal(index.get(122).green.matches,4);
const tie = scoreObservations([[[10],[10],null,[11]]],'heat',0);
assert.equal(tie.matches,0);
assert.equal(tie.days[0].winner,null);
for (const change of [
  d=>d.sites.pop(), d=>d.year++, d=>d.order.reverse(), d=>d.sites[1].count[1]++,
  d=>d.sites[0].side='se', d=>d.sites[0].palms[0]++, d=>d.sites[0].heat[0][0][1]=0,
  d=>d.green[2].date='2025-08-13', d=>d.sites[1].green[0].pop(), d=>d.sites[1].heat=null
]) {
  const invalid = JSON.parse(JSON.stringify(data));
  change(invalid);
  assert.equal(published(invalid),null);
}
assert.equal(published(null),null);
assert.equal(recheckIndex({...meta,sample:true},farms,cells,data),null);
assert.equal(recheckIndex(meta,farms,null,data),null);
console.log('Verified all 49 directions, three baselines including Liwa Twin, thresholds, exclusions and field guidance.');
