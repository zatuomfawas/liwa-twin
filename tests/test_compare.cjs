// Run with node tests/test_compare.cjs. Exercise the exact inputs of the home page.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const farms = require('../site/data/farms.json');
const cells = require('../site/data/cells.json');
const raw = fs.readFileSync(require.resolve('../site/data/palms.bin'));
const script = ['shared','compare'].map(name =>
  fs.readFileSync(require.resolve('../site/' + name + '.js'), 'utf8')).join('\n');
const {compareGeometry, inspectionPlan, words, TX} =
  vm.runInNewContext(script + '\n({compareGeometry, inspectionPlan, words, TX})');

const site = inspectionPlan(farms).example, fi = farms.indexOf(site);
const palms = [];
for (let n = 0; n < raw.length; n += 16) {
  if (raw.readFloatLE(n + 12) === fi) palms.push([0,4,8].map(k => raw.readFloatLE(n + k)));
}
const model = compareGeometry(site, palms, cells);
assert.equal(site.id, 53);
assert.equal(model.trees.length, 765);
assert.equal(model.grid.length, 167);
assert.equal(model.section.side, 'ne');
assert.equal(model.section.p, 19);
assert.equal(compareGeometry(site, palms.slice(1), cells), null);
assert.equal(compareGeometry(site, palms, null), null);
assert.equal(compareGeometry({...site, valid_pixels: 0}, palms, cells), null);
assert.equal(compareGeometry({...site, beyond_m3: 0}, palms, cells), null);
assert.equal(compareGeometry({...site, eta_m3: null}, palms, cells), null);
assert.equal(model.outline.length, site.outline.length);
for (const [x,y] of [...model.outline, ...model.trees, ...model.grid.flatMap(c => c.base)]) {
  assert.ok(x > 0 && x < 1000 && y > 98 && y < 635, 'data must fit the canvas');
}
const quarter = model.section.box;
let total = 0, chosen = 0, count = 0;
for (const [i,j,mm] of cells.farms[site.id]) {
  const x = cells.x0 + (i + .5) * cells.dx, y = cells.y0 + (j + .5) * cells.dy;
  total += mm;
  if (x >= quarter[0] && x <= quarter[2] && y >= quarter[1] && y <= quarter[3]) {
    chosen += mm;
    count++;
  }
}
assert.equal(model.grid.reduce((s,c) => s+c.mm,0), total);
assert.equal(Math.round(100*(chosen/count/(total/site.valid_pixels)-1)), model.section.p);
for (const lang of ['en','ar']) {
  const t = words(lang);
  for (const name of ['exampleLabel','overviewExample','seeExample','findExample','tourFarm','splitControl']) {
    assert.ok(TX[lang][name],name);
    const example = t(name, {id:site.id});
    assert.match(example, lang === 'en' ? /example/i : /مثال/);
    assert.ok(example.includes(String(site.id)));
    assert.ok(t(name, {id:17}).includes('17'), 'use the current map ID for ' + name);
  }
  for (const name of ['film','splitOpen','splitControl','splitPosition','splitPalms','splitWater','splitHint','splitFinding',
    'splitDetail','tryCheck','tryFind','tryNumbers','tryLimits','userLink']) {
    assert.ok(TX[lang][name],name);
    const line = t(name,{id:site.id,side:t(model.section.side),year:2025,p:19,palms:site.palms,left:45,right:55});
    assert.doesNotMatch(line,/\{\w+\}|undefined|NaN/);
  }
}
console.log('Farm 53 comparison matched the exported palms, water cells, northeast estimate and both languages.');
