/* Phone field check. Only local assets, with no WebGL or remote base map.
   All coordinates are public site data except for an explicit one-time location fix. */
'use strict';
const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.hash.slice(1));
let lang = ['en','ar'].includes(params.get('lang')) ? params.get('lang') :
  navigator.language.startsWith('ar') ? 'ar' : 'en';
const t = (key,args) => words(lang)(key,args);
const visit = $('#visit'), editor = visitEditor(visit, () => lang);
let meta, farms, cells, reviewIndex, med, site, area, readings, project, scale, selected, plan;
let example = !params.has('farm') || params.get('example')==='1';
let request = 0, failure = false, visits = RULES.top;

function resetPosition() {
  request++;
  $('#position').textContent = '';
  $('#clear').hidden = true;
  $('#locate').disabled = false;
  $('#pin')?.replaceChildren();
}

function render() {
  resetPosition();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
  $('#lang').textContent = t('lang');
  $('#lang').lang = lang === 'ar' ? 'en' : 'ar';
  $('#planner').href = $('#visitReturn').href = 'about.html#planner&lang='+lang+'&visits='+visits;
  $('#home').href = 'index.html#lang='+lang;
  $('#sources').href = 'about.html#sources&lang='+lang;
  $('#state').hidden = !!site;
  $('#work').hidden = !site;
  $('#retry').hidden = !failure;
  if (farms?.length && $('#site').lang !== lang) {
    const list = $('#site');
    list.lang = lang;
    const prompt = new Option(t('fieldSelect'), '');
    prompt.disabled = true;
    list.replaceChildren(prompt, ...farms.map(f => new Option(t('farm',{id:f.id}), f.id)));
    list.disabled = false;
  }
  if (!site) {
    $('#state p').textContent = t(failure ? 'fieldMissing' : farms?.length ? 'fieldNoMatch' : 'fieldWait');
    return;
  }
  const id = site.id, year = meta.eta_year;
  const link = fieldLink(lang,id,visits)+(example?'&example=1':'')+(params.has('sheet')?'&sheet=1':'');
  history.replaceState(null,'',link);
  $('#site').value = id;
  $('#pairLink').hidden = false;
  $('#pairLink').href = pairLink(lang,id,undefined,visits,example);
  $('#centre').textContent = site.center[1].toFixed(5)+', '+site.center[0].toFixed(5);
  $('#siteName').textContent = t(example?'exampleLabel':'farm',{id});
  document.title = [$('#siteName').textContent,t('fieldHeading'),'Liwa Twin'].join(' · ');
  $('#year').textContent = site.area_ha.toFixed(2)+' '+t('fieldUnit')+(site.eta_m3 == null ? '' : ' · '+year);
  $('#three').textContent = t('overviewOpen',{id});
  $('#three').href = 'index.html#lang='+lang+'&farm='+id+'&grower=1&shape=1&visits='+visits;
  $('#visitReturn').textContent = t(params.has('sheet') ? 'fieldH' : 'returnPlan');
  if (params.has('sheet')) $('#visitReturn').href = 'about.html#field&lang='+lang+'&visits='+visits;
  area = firstCheckArea(site,cells);
  readings = area && sectionReadings(site,cells);
  const side = area && t(area.section.side);
  const review = reviewIndex?.get(id), wider = checkWholeSite(review);
  $('#later').hidden = !review;
  $('#laterText').textContent = review ? laterAdvice(review,t) : '';
  $('#laterLink').href = 'about.html#recheck&lang='+lang+'&farm='+id;
  $('#start').textContent = area && !wider ? t('fieldFirst',{side}) : t('fieldGeneral');
  $('#reason').textContent = area ? t(wider ? 'laterPlot' : 'fieldSignal',{side,p:area.section.p,year,ha:area.ha.toFixed(2),total:site.area_ha.toFixed(2)})
    : t(site.eta_m3 == null ? 'missingReason' : 'fieldOther');
  $('#look').textContent = inspectionCheck(site,cells,med,t).action;
  $('#criteria').textContent = t('scopeEligible',RULES.confidence.high)+' '+sectionMethod(t);
  $('#source').textContent = t('sourceLine',{years:[...new Set([meta.image_years?.[0],meta.image_years?.at(-1)])].join('–'),year:year || '—'});
  $('#key').textContent = t(area ? 'fieldEstimate' : 'fieldPlain');
  $('#compare').hidden = !area;
  draw();
  editor.select(site, area?.section, plan);
}

function draw() {
  const [w,s,e,n] = site.bbox, k = 111320*Math.cos(site.center[1]*Math.PI/180);
  scale = Math.min(522/((e-w)*k),264/((n-s)*110574));
  project = (lon,lat) => [300+(lon-(w+e)/2)*scale*k,166-(lat-(n+s)/2)*scale*110574];
  const points = ring => ring.map(p => project(...p).map(v=>v.toFixed(2)).join(',')).join(' ');
  const outline = points(site.outline);
  let raster = '', parts = '';
  if (area) {
    const {dx,dy,x0,y0} = cells, rows = cells.farms[site.id];
    const shades = insideSteps(rows.map(r=>r[2]));
    raster = rows.map(([col,row],i) => {
      const [x,y] = project(x0+col*dx, y0+row*dy);
      const rgb = TINTS[shades[i]][1].slice(0,3);
      return `<rect x="${x}" y="${y}" width="${dx*k*scale}" height="${-dy*110574*scale}" fill="rgb(${rgb})"/>`;
    }).join('');
    parts = readings.map(r => {
      const path = points(clipRing(site.outline,...r.box));
      return path ? `<path data-side="${r.side}" d="M${path}Z" fill="#12202a" stroke="#12202a"/>` : '';
    }).join('');
  }
  const metres = [500,200,100,50,20,10,5,1].find(v=>v*scale<=115) || 1;
  $('#plot').innerHTML = `
    <defs><clipPath id="bounds"><polygon points="${outline}"/></clipPath></defs>
    <polygon points="${outline}" fill="#324b59" stroke="#f3f5f4" stroke-width="3"/>
    <g clip-path="url(#bounds)" stroke="#12202a" stroke-width=".7">${raster}</g>
    <g>${parts}</g>
    <g fill="#f3f5f4"><text x="577" y="31" text-anchor="middle">${t('overviewNorth')}</text>
      <text x="${20+metres*scale}" y="346">${metres} ${t('m')}</text>
      <path d="M577 75V43m-9 12 9-12 9 12M5 335v7h${metres*scale}v-7" stroke="#f3f5f4" stroke-width="2" fill="none"/></g>
    <g id="pin" pointer-events="none"></g>`;
  if (!area) { $('#zones').replaceChildren(); $('#readout').textContent = ''; return; }
  $('#zones').setAttribute('aria-label',t('fieldCompare'));
  $('#zones').replaceChildren(...readings.map(r => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.side = r.side;
    const value = document.createElement('b');
    value.textContent = r.p == null ? '—' : (r.p>0?'+':'')+r.p+(lang==='ar'?'٪':'%');
    button.append(t(r.side)+' ',value);
    return button;
  }));
  highlight(selected || area.section.side);
}

function highlight(side) {
  const r = readings?.find(a=>a.side===side);
  if (!r) return;
  selected = side;
  $('#plot').querySelectorAll('[data-side]').forEach(path=>{
    const active = path.dataset.side === side;
    path.setAttribute('fill-opacity',active ? '0' : '.08');
    path.setAttribute('stroke',active ? '#f5cf5f' : '#12202a');
    if (active) path.parentNode.append(path);
  });
  for (const b of $('#zones').children) b.setAttribute('aria-pressed',String(b.dataset.side===side));
  $('#readout').textContent = r.p == null ? t('fieldThin') : t('fieldValue',
    {side:t(r.side),count:r.count,mm:fmt(r.mean),avg:fmt(r.avg)});
}
$('#zones').onclick = $('#plot').onclick = e => {
  const side = e.target.closest('[data-side]')?.dataset.side;
  if (side) highlight(side);
};

$('#locate').onclick = () => {
  resetPosition();
  const token = request;
  $('#locate').disabled = true;
  $('#position').textContent = t('findLooking');
  $('#clear').hidden = false;
  const finish = coords => {
    if (token !== request) return;
    $('#locate').disabled = false;
    const result = coords ? fieldPosition(site,checkWholeSite(reviewIndex?.get(site.id)) ? null : area?.section,coords) : 'fieldDenied';
    $('#position').textContent = t(result);
    if (result === 'fieldDenied') return;
    const {accuracy,longitude,latitude} = coords;
    $('#position').textContent += ' '+t('fieldAccuracy',{m:fmt(Math.ceil(accuracy))});
    if (area) highlight(area.section.side);
    const [x,y] = project(longitude,latitude);
    if (x<0 || y<0 || x>600 || y>365) return;
    $('#pin').innerHTML = `<circle cx="${x}" cy="${y}" r="${Math.min(720,scale*accuracy)}" fill="#fff" fill-opacity=".12" stroke="#fff" stroke-dasharray="5 4"/>
      <circle cx="${x}" cy="${y}" r="10" fill="#12202a" stroke="white" stroke-width="5"/>`;
  };
  try {
    navigator.geolocation.getCurrentPosition(p=>finish(p.coords),()=>finish(null),
      {enableHighAccuracy:true,timeout:12000,maximumAge:0});
  } catch { finish(null); }
};
$('#clear').onclick = resetPosition;
addEventListener('pagehide',resetPosition);
$('#site').onchange = e => {
  site = farms.find(f=>f.id===Number(e.target.value));
  example = false;
  selected = null;
  render();
};
$('#lang').onclick = () => { lang = lang==='en' ? 'ar' : 'en'; render(); };
$('#retry').onclick = () => location.reload();
$('#record').onclick = () => {
  visit.open = true;
  visit.querySelector('summary').focus({preventScroll:true});
  visit.scrollIntoView({block:'start'});
};
visit.ontoggle = editor.update;
addEventListener('beforeprint', () => { if (area) highlight(area.section.side); });
$('#print').onclick = () => {
  window.print();
};
$('#report').onclick = () => {
  const {doc,add} = visitDocument(lang);
  add('h1',document.title);
  add('p',$('#start').textContent+' · '+$('#reason').textContent);
  if (!$('#later').hidden) add('p',$('#laterText').textContent);
  // Rebuild the public sketch without the visitor's position or a manually selected quarter.
  const map = $('#plot').cloneNode(true);
  map.querySelector('#pin').remove();
  map.querySelectorAll('[data-side]').forEach(path=>{
    const active = path.dataset.side===area?.section.side;
    path.setAttribute('stroke',active?'#f5cf5f':'#12202a');
    path.setAttribute('fill-opacity',active?'0':'.08');
  });
  map.setAttribute('style','background:#12202a;direction:ltr');
  doc.body.append(map);
  add('p',t(area?'fieldLegend':'fieldPlain'));
  add('p',$('#look').textContent+' '+t('fieldSafety'));
  add('p',$('#source').textContent);
  editor.download(site,doc,add);
};

render();
(async()=>{
  const get = name => fetch('data/'+name+'.json').then(r=>r.ok?r.json():null).catch(()=>null);
  let later;
  [meta,farms,cells,later] = await Promise.all(['meta','farms','cells','recheck'].map(get));
  if (!meta || meta.sample || !Array.isArray(farms) || !farms.length || farms.length!==meta.farms) {
    failure = true;
    farms = null;
  } else {
    farms.forEach(f=>{ f.depth=depthMmOf(f); });
    reviewIndex = recheckIndex(meta,farms,cells,later);
    med = median(farms.map(f=>f.depth));
    plan = inspectionPlan(farms,Number(params.get('visits')));
    visits = plan?.n || RULES.top;
    site = params.has('farm') ? farms.find(f=>f.id===Number(params.get('farm'))) : plan?.example || farms[0];
  }
  render();
  if (site && params.has('sheet')) $('#record').click();
})();
