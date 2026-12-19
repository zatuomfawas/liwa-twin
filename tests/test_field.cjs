// No browser, location permissions or network required. GPS positions below are synthetic.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const farms = require('../site/data/farms.json');
const cells = require('../site/data/cells.json');
const code = ['shared','selection'].map(file => fs.readFileSync(require.resolve('../site/'+file+'.js'),'utf8')).join('\n');
const {sectionReadings, firstCheckArea, fieldPosition, mapIdentifier,coordinatePair, insideFarm, fieldLink, TX} =
  vm.runInNewContext(code+'\n({sectionReadings,firstCheckArea,fieldPosition,mapIdentifier,coordinatePair,insideFarm,fieldLink,TX})',{URLSearchParams});

const site = farms.find(f=>f.id===53);
const sections = sectionReadings(site,cells);
assert.equal(sections.map(r=>r.p).join(','),'-5,19,-20,1');
assert.equal(sections[1].count,49);
assert.equal(Math.round(sections[1].mean),2449);
assert.equal(Math.round(sections[1].avg),2057);
assert.equal(sectionReadings(site,null),null);
assert.equal(sectionReadings({...site,valid_pixels:0},cells),null);
let checks = 0;
for (const f of farms) {
  const a = firstCheckArea(f,cells);
  const pos = (lon,lat,m) => fieldPosition(f,a?.section,{longitude:lon,latitude:lat,accuracy:m});
  assert.equal(pos(...f.center,5000),'fieldUncertain');
  assert.equal(pos(53,22,5),'fieldOutside');
  assert.equal(pos(...f.outline[0],1),'fieldUncertain');
  assert.equal(pos(NaN,0,2),'fieldDenied');
  if (!a) {
    assert.equal(pos(...f.center,0),'fieldInPlot');
    continue;
  }
  const parts = sectionReadings(f,cells);
  assert.equal(parts.reduce((n,r)=>n+r.count,0),f.valid_pixels);
  assert.equal(parts.find(p=>p.side===a.section.side).p,a.section.p);
  const [w,s,e,n] = a.section.box;
  const outcomes = new Set();
  for (const [i,j] of cells.farms[f.id]) {
    const x = cells.x0+(i+.5)*cells.dx, y = cells.y0+(j+.5)*cells.dy;
    if (!insideFarm(f,x,y)) continue;
    const result = pos(x,y,2);
    if (result === 'fieldUncertain') continue;
    assert.equal(result,x>w && x<e && y>s && y<n?'fieldInside':'fieldElse');
    outcomes.add(result);
  }
  assert.equal(outcomes.size,2);
  checks++;
}
assert.equal(checks,49);
for (const q of ['23.125, 53.79','23.125° N, 53.79° E','٢٣٫١٢٥، ٥٣٫٧٩','۲۳.۱۲۵ ۵۳.۷۹']) {
  assert.equal(coordinatePair(q).lat,23.125);
  assert.equal(coordinatePair(q).lon,53.79);
}
for (const q of ['100,53.7','23.122,','23.2,181','23.12.1 53.2']) assert.ok(coordinatePair(q).invalid);
for (const q of ['Liwa','P31569','53','المزرعة ٥٣']) assert.equal(coordinatePair(q),null);
for (const lang of ['ar','en']) {
  assert.equal(fieldLink(lang,53,7),'field.html#lang='+lang+'&farm=53&visits=7');
  const src = ['field.html','field.js','visits.js'].map(file=>fs.readFileSync(require.resolve('../site/'+file),'utf8')).join('\n');
  for (const match of src.matchAll(/(?:data-t="|\bt\(')(\w+)/g)) assert.ok(TX[lang][match[1]],lang+' '+match[1]);
}
console.log('Verified field checks across 397 sites, 49 directional comparisons, position uncertainty and bilingual coordinate input.');

const {fieldResults,inspectionPlan} = vm.runInNewContext(code+'\n({fieldResults,inspectionPlan})');
const plan = inspectionPlan(farms);
const [common,other,third,fourth] = plan.top;
const records = new Map([[common,'zoneInside'],[other,'zoneElse'],[third,'zoneUnknown'],[fourth,'clear']]);
const read = f => records.has(f) && {date:'2025-05-01', boundary:'matches', promptSource:'mapPrompt',
  result:f===fourth?'clear':'issue',issueZone:records.get(f)};
const tally = reader => fieldResults(plan,reader,'2025-05-03',cells).zones;
assert.deepEqual({...tally(read)}, {n:4,inside:1,other:1,unknown:1,clear:1});
assert.equal(tally(f=>({...read(f),boundary:'merged'})).n,0);
assert.equal(tally(f=>({...read(f),promptSource:'otherPrompt'})).n,0);
assert.equal(fieldResults(plan,read,'2025-05-03').zones.n,0);

for (const q of ['#53','Farm #53','Farm No. 53','المزرعة رقم ٥٣','مزرعة ۵۳','53']) assert.equal(mapIdentifier(q).farm,53);
for (const q of ['P-001','Palm #1','نخلة ١']) assert.equal(mapIdentifier(q).palm,1);
for (const q of ['23.125N, east','23;53','23°07′N','geo:23,53','https://maps.app.goo.gl/private','maps.google.com/?q=23.125,53.79','-23N, 53E']) {
  assert.equal(mapIdentifier(q),null);
  assert.ok(coordinatePair(q)?.invalid,q);
}
assert.equal(coordinatePair('23S 53W').lon,-53);

const key = vm.runInNewContext(code+'\nchecklistKey');
const paper = f => ({date:'2025-05-01', boundary:'matches', result:plan.top.includes(f)?'issue':'clear',
  promptSource:'paperPrompt', sheet:key(plan)});
const trial = reader => fieldResults(plan,reader,'2025-05-03',cells);
const full = trial(paper);
assert.equal(full.all.done,15);
assert.equal(full.pilot.done,15);
assert.equal(full.pilot.model.issues,10);
assert.equal(full.pilot.area.issues,5);
assert.equal(full.pilot.loss.issues,8);
assert.equal(full.zones.n,0);
for (const invalid of [{promptSource:'mapPrompt'},{promptSource:'otherPrompt'},{promptSource:null},{date:'2025-05-04'},
    {date:''},{result:'revisit'},{boundary:'split'},{sheet:null},{sheet:key(inspectionPlan(farms,9))}]) {
  const {pilot} = trial(f => f===common ? {...paper(f), ...invalid} : paper(f));
  assert.equal(pilot.done,14);
  assert.equal(pilot.model,undefined);
  assert.equal(pilot.area,undefined);
  assert.equal(pilot.loss,undefined);
}
assert.equal(fieldResults(inspectionPlan(farms,9),paper,'2025-05-03').pilot.done,0);
console.log('Checked paper-only comparison, overlap, plan changes and local search inputs.');
