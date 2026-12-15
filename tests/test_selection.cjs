// Exercise the actual browser selection helpers with the shipped binary, without a GPU.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const data = require('../site/data/palm-context.json');
const farms = require('../site/data/farms.json');
const meta = require('../site/data/meta.json');
const raw = fs.readFileSync(require.resolve('../site/data/palms.bin'));
const read = file => fs.readFileSync(require.resolve('../site/' + file), 'utf8');
const helpers = ['mapTarget', 'palmTarget', 'indexPalmContext', 'closestSite', 'insideFarm', 'words', 'lookKey', 'confidence', 'median', 'TX'];
const {mapTarget, palmTarget, indexPalmContext, closestSite, insideFarm, words, lookKey, confidence, median, TX} =
  vm.runInNewContext(read('shared.js') + '\n' + read('selection.js') + '\n({' + helpers.join(',') + '})');
const state = {n: raw.length / 16, farm: [], farms, near: [0], selected: 42};
for (let i = 0; i < state.n; i++) state.farm.push(raw.readFloatLE(i * 16 + 12));
const context = indexPalmContext(data, state.farm, meta.eta_year);
assert.equal(context.size, state.n - meta.palms_in_farms);
assert.equal(indexPalmContext(null, state.farm, meta.eta_year).size, 0);
assert.equal(indexPalmContext({...data, palms: 1}, state.farm, meta.eta_year).size, 0);
assert.equal(indexPalmContext(data, state.farm, 2019).values().next().value.mm, null);
const pick = (id, index, object) => mapTarget({layer: {id}, index, object}, state);
assert.equal(pick('palms', -1), null);
assert.equal(pick('palms', state.n), null);
assert.equal(pick('palms-3d', 0).palm, 0);
assert.equal(pick('terrain', 42), null);
assert.equal(pick('farm-inside', 11).farm, 42);
const selected = new Set();
let outside = 0, zeros = 0;
for (let i = 0; i < state.n; i++) {
  const light = pick('palms', i);
  assert.equal(light.palm, i);
  assert.equal(light.farm, state.farm[i]);
  assert.equal(pick('palms-3d', 0, i).farm, light.farm);
  assert.equal(pick('palms-3d-crowns', 0, i).palm, i);
  if (light.farm >= 0) {
    selected.add(light.farm);
    assert.equal(context.has(i), false);
  } else {
    outside++;
    const point = context.get(i);
    assert.ok(point.members.includes(i));
    assert.ok(point.members.length < point.minimum);
    assert.ok(point.mm === null || Number.isFinite(point.mm));
    if (point.mm === 0) zeros++;
  }
}
assert.equal(outside, context.size);
assert.equal(selected.size, farms.length);
const square = {bbox: [0,0,1,1], outline: [[0,0],[1,0],[1,1],[0,1],[0,0]]};
assert.equal(closestSite([square], 0.5, 0.5)[1], 0);
assert.ok(Math.abs(closestSite([square], 0.5, -0.001)[1] - 110.574) < 0.001);
assert.equal(closestSite([], 0, 0)[0], -1);
const med = median(farms.map(f => f.beyond_mm));
for (const [i, f] of farms.entries()) {
  assert.ok(insideFarm(f, ...f.center));
  assert.equal(closestSite(farms, ...f.center)[0], i);
  for (const name of ['farm-water','farm-depth','farm-lines','farm-lines-fill']) assert.equal(pick(name, i).farm, i);
  const key = lookKey({...f, depth: f.beyond_mm}, confidence(f), med, 60);
  for (const lang of ['en','ar']) {
    for (const k of key ? ['why'+key.slice(4),'do'+key.slice(4)] : ['zeroAction','zeroReason']) assert.ok(TX[lang][k], k);
    for (const k of ['pointGroup','pointSingle','pointHeight','pointRule','pointName','pointCell','pointNearest','pointMm','pointZoom','pointOutside','previewGap','previewInfo','picked']) {
      assert.ok(TX[lang][k], k);
      assert.doesNotMatch(words(lang)(k,{n: 1, id: 1, h: 4, mm: 0, years: '2016–2019', year: 2025, minimum: 30, d:'50 m', area: 4, v: 0}), /\{\w+\}|undefined/);
    }
  }
}
console.log('Checked',state.n,'light and mesh selections,',outside,'outside mapped sites,',zeros,'zero pixel values and',selected.size,'farms.');
